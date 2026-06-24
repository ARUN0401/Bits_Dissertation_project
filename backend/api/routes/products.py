"""Product CRUD and listing routes."""

from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func, or_
from sqlalchemy.orm import Session

from core.database import get_db
from core.redis_client import redis_client
from models.product import Product
from schemas.product import ProductFilter, ProductListResponse, ProductResponse

router = APIRouter()


@router.get("", response_model=ProductListResponse)
async def list_products(
    category: Optional[str] = Query(None),
    brand: Optional[str] = Query(None),
    min_price: Optional[float] = Query(None),
    max_price: Optional[float] = Query(None),
    min_rating: Optional[float] = Query(None),
    is_featured: Optional[bool] = Query(None),
    is_trending: Optional[bool] = Query(None),
    search: Optional[str] = Query(None),
    sort_by: str = Query("popularity_score"),
    sort_order: str = Query("desc"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    cache_key = f"products:{category}:{brand}:{min_price}:{max_price}:{page}:{page_size}:{sort_by}"
    cached = redis_client.get(cache_key)
    if cached:
        return cached

    query = db.query(Product).filter(Product.is_active == True)

    if category:
        query = query.filter(Product.category.ilike(f"%{category}%"))
    if brand:
        query = query.filter(Product.brand.ilike(f"%{brand}%"))
    if min_price is not None:
        query = query.filter(Product.price >= min_price)
    if max_price is not None:
        query = query.filter(Product.price <= max_price)
    if min_rating is not None:
        query = query.filter(Product.rating >= min_rating)
    if is_featured is not None:
        query = query.filter(Product.is_featured == is_featured)
    if is_trending is not None:
        query = query.filter(Product.is_trending == is_trending)
    if search:
        query = query.filter(
            or_(
                Product.name.ilike(f"%{search}%"),
                Product.brand.ilike(f"%{search}%"),
                Product.description.ilike(f"%{search}%"),
            )
        )

    sort_column = getattr(Product, sort_by, Product.popularity_score)
    if sort_order == "desc":
        query = query.order_by(sort_column.desc())
    else:
        query = query.order_by(sort_column.asc())

    total = query.count()
    total_pages = (total + page_size - 1) // page_size
    products = query.offset((page - 1) * page_size).limit(page_size).all()

    result = ProductListResponse(
        products=[ProductResponse.model_validate(p) for p in products],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )
    redis_client.set(cache_key, result.model_dump(), expire=120)
    return result


@router.get("/featured", response_model=List[ProductResponse])
async def get_featured_products(limit: int = Query(12, le=50), db: Session = Depends(get_db)):
    products = (
        db.query(Product)
        .filter(Product.is_featured == True, Product.is_active == True)
        .order_by(Product.popularity_score.desc())
        .limit(limit)
        .all()
    )
    return [ProductResponse.model_validate(p) for p in products]


@router.get("/trending", response_model=List[ProductResponse])
async def get_trending_products(limit: int = Query(12, le=50), db: Session = Depends(get_db)):
    products = (
        db.query(Product)
        .filter(Product.is_trending == True, Product.is_active == True)
        .order_by(Product.popularity_score.desc())
        .limit(limit)
        .all()
    )
    return [ProductResponse.model_validate(p) for p in products]


@router.get("/categories", response_model=List[str])
async def get_categories(db: Session = Depends(get_db)):
    cached = redis_client.get("categories")
    if cached:
        return cached
    categories = db.query(Product.category).filter(Product.is_active == True).distinct().all()
    result = sorted([c[0] for c in categories if c[0]])
    redis_client.set("categories", result, expire=3600)
    return result


@router.get("/{product_id}", response_model=ProductResponse)
async def get_product(product_id: int, db: Session = Depends(get_db)):
    product = db.query(Product).filter(Product.id == product_id, Product.is_active == True).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    return ProductResponse.model_validate(product)
