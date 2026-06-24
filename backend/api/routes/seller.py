"""Seller dashboard routes — analytics scoped to the logged-in seller's products."""

from datetime import datetime, timedelta
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy import func
from sqlalchemy.orm import Session

from core.database import get_db
from core.security import get_current_seller
from models.analytics import PricingLog, UserBehavior
from models.order import Order, OrderItem
from models.product import Product
from models.user import User


# ── Pydantic schemas ──────────────────────────────────────────────────────────

class ProductCreate(BaseModel):
    name: str
    brand: Optional[str] = None
    category: str
    description: Optional[str] = None
    price: float
    original_price: Optional[float] = None
    inventory_count: int = 50
    image_url: Optional[str] = None
    tags: Optional[List[str]] = []
    specifications: Optional[dict] = {}

router = APIRouter()


# ── helpers ────────────────────────────────────────────────────────────────

def _seller_product_ids(seller_id: int, db: Session) -> list[int]:
    return [r[0] for r in db.query(Product.id).filter(Product.seller_id == seller_id, Product.is_active == True).all()]


# ── Dashboard ───────────────────────────────────────────────────────────────

@router.get("/dashboard")
async def seller_dashboard(
    current_user=Depends(get_current_seller),
    db: Session = Depends(get_db),
):
    """Seller's KPI overview — only their products."""
    seller_id = current_user.id
    product_ids = _seller_product_ids(seller_id, db)

    total_products = len(product_ids)

    # Revenue: sum of order items for seller's products
    revenue = (
        db.query(func.sum(OrderItem.total_price))
        .filter(OrderItem.product_id.in_(product_ids))
        .scalar() or 0
    ) if product_ids else 0

    # Orders: distinct orders containing seller's products
    order_count = (
        db.query(func.count(func.distinct(OrderItem.order_id)))
        .filter(OrderItem.product_id.in_(product_ids))
        .scalar() or 0
    ) if product_ids else 0

    # Unique customers who bought seller's products
    customer_count = (
        db.query(func.count(func.distinct(Order.user_id)))
        .join(OrderItem, OrderItem.order_id == Order.id)
        .filter(OrderItem.product_id.in_(product_ids))
        .scalar() or 0
    ) if product_ids else 0

    # Behavior interactions on seller's products
    total_interactions = (
        db.query(func.count(UserBehavior.id))
        .filter(UserBehavior.product_id.in_(product_ids))
        .scalar() or 0
    ) if product_ids else 0

    # Top 5 products by behavior interactions
    top_products = []
    if product_ids:
        top_rows = (
            db.query(
                Product.id, Product.name, Product.category, Product.price,
                func.count(UserBehavior.id).label("interactions"),
            )
            .outerjoin(UserBehavior, UserBehavior.product_id == Product.id)
            .filter(Product.seller_id == seller_id, Product.is_active == True)
            .group_by(Product.id)
            .order_by(func.count(UserBehavior.id).desc())
            .limit(5)
            .all()
        )
        top_products = [
            {"id": r.id, "name": r.name, "category": r.category,
             "price": float(r.price), "interactions": r.interactions}
            for r in top_rows
        ]

    # Revenue last 7 days
    revenue_trend = []
    for i in range(7, 0, -1):
        day = datetime.utcnow() - timedelta(days=i)
        day_start = day.replace(hour=0, minute=0, second=0)
        day_end = day.replace(hour=23, minute=59, second=59)
        if product_ids:
            rev = (
                db.query(func.sum(OrderItem.total_price))
                .join(Order, Order.id == OrderItem.order_id)
                .filter(
                    OrderItem.product_id.in_(product_ids),
                    Order.created_at.between(day_start, day_end),
                )
                .scalar() or 0
            )
        else:
            rev = 0
        revenue_trend.append({"date": day.strftime("%Y-%m-%d"), "revenue": float(rev)})

    return {
        "seller": {
            "id": current_user.id,
            "full_name": current_user.full_name,
            "business_name": current_user.business_name or current_user.full_name,
            "email": current_user.email,
        },
        "kpis": {
            "total_products": total_products,
            "total_revenue": round(revenue, 2),
            "total_orders": order_count,
            "total_customers": customer_count,
            "total_interactions": total_interactions,
        },
        "top_products": top_products,
        "revenue_trend": revenue_trend,
    }


# ── Products ─────────────────────────────────────────────────────────────────

@router.get("/products")
async def seller_products(
    page: int = 1,
    page_size: int = 20,
    category: str = None,
    current_user=Depends(get_current_seller),
    db: Session = Depends(get_db),
):
    """List all products owned by this seller."""
    q = db.query(Product).filter(Product.seller_id == current_user.id)
    if category:
        q = q.filter(Product.category == category)
    total = q.count()
    products = q.order_by(Product.created_at.desc()).offset((page - 1) * page_size).limit(page_size).all()

    # Attach behavior counts
    product_ids = [p.id for p in products]
    behavior_counts = {}
    if product_ids:
        rows = (
            db.query(UserBehavior.product_id, func.count(UserBehavior.id).label("cnt"))
            .filter(UserBehavior.product_id.in_(product_ids))
            .group_by(UserBehavior.product_id)
            .all()
        )
        behavior_counts = {r.product_id: r.cnt for r in rows}

    return {
        "products": [
            {
                "id": p.id,
                "name": p.name,
                "brand": p.brand,
                "category": p.category,
                "price": float(p.price),
                "original_price": float(p.original_price) if p.original_price else None,
                "inventory_count": p.inventory_count,
                "rating": p.rating,
                "reviews_count": p.reviews_count,
                "is_active": p.is_active,
                "is_featured": p.is_featured,
                "image_url": p.image_url,
                "interactions": behavior_counts.get(p.id, 0),
                "created_at": p.created_at.isoformat() if p.created_at else None,
            }
            for p in products
        ],
        "total": total,
        "page": page,
        "page_size": page_size,
        "pages": (total + page_size - 1) // page_size,
    }


@router.post("/products", status_code=201)
async def seller_add_product(
    product_data: ProductCreate,
    current_user=Depends(get_current_seller),
    db: Session = Depends(get_db),
):
    """Seller adds a new product to their store. Immediately indexed in ChromaDB."""
    new_product = Product(
        name=product_data.name,
        brand=product_data.brand,
        category=product_data.category,
        description=product_data.description,
        price=product_data.price,
        original_price=product_data.original_price or product_data.price * 1.15,
        inventory_count=product_data.inventory_count,
        image_url=product_data.image_url or f"https://picsum.photos/seed/{abs(hash(product_data.name)) % 1000}/400/400",
        tags=product_data.tags or [],
        specifications=product_data.specifications or {},
        rating=0.0,
        reviews_count=0,
        is_active=True,
        is_featured=False,
        seller_id=current_user.id,
        created_at=datetime.utcnow(),
    )
    db.add(new_product)
    db.commit()
    db.refresh(new_product)

    # Index in ChromaDB so it's immediately searchable
    try:
        from services.semantic_search import semantic_search_service
        semantic_search_service.index_product(new_product)
    except Exception as e:
        pass  # Product is in DB even if indexing fails

    return {
        "id": new_product.id,
        "name": new_product.name,
        "brand": new_product.brand,
        "category": new_product.category,
        "price": float(new_product.price),
        "original_price": float(new_product.original_price) if new_product.original_price else None,
        "inventory_count": new_product.inventory_count,
        "image_url": new_product.image_url,
        "is_active": new_product.is_active,
        "seller_id": new_product.seller_id,
        "created_at": new_product.created_at.isoformat(),
        "message": f"Product '{new_product.name}' added successfully and is now live in the store!",
    }


@router.delete("/products/{product_id}", status_code=200)
async def seller_deactivate_product(
    product_id: int,
    current_user=Depends(get_current_seller),
    db: Session = Depends(get_db),
):
    """Soft-delete (deactivate) a product owned by this seller."""
    product = db.query(Product).filter(
        Product.id == product_id,
        Product.seller_id == current_user.id
    ).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found or not owned by you")
    product.is_active = False
    db.commit()
    return {"message": f"Product '{product.name}' deactivated successfully"}


# ── Customer Behavior (scoped to seller's products) ───────────────────────────

@router.get("/customers")
async def seller_customers(
    current_user=Depends(get_current_seller),
    db: Session = Depends(get_db),
):
    """Customers who interacted with or purchased seller's products."""
    product_ids = _seller_product_ids(current_user.id, db)
    if not product_ids:
        return {"customers": [], "summary": {"total": 0, "buyers": 0, "browsers": 0}}

    # Users who have behavior on seller's products
    user_ids = [
        r[0] for r in
        db.query(func.distinct(UserBehavior.user_id))
        .filter(UserBehavior.product_id.in_(product_ids), UserBehavior.user_id.isnot(None))
        .all()
    ]

    customers = []
    buyers = 0
    for uid in user_ids:
        user = db.query(User).filter(User.id == uid).first()
        if not user or user.role != "customer":
            continue

        behaviors = (
            db.query(UserBehavior)
            .filter(UserBehavior.user_id == uid, UserBehavior.product_id.in_(product_ids))
            .all()
        )
        views = sum(1 for b in behaviors if b.action == "view")
        cart_adds = sum(1 for b in behaviors if b.action == "add_to_cart")
        purchases = sum(1 for b in behaviors if b.action == "purchase")
        engagement_score = purchases * 10 + cart_adds * 5 + views

        # Revenue from this user on seller's products
        revenue = (
            db.query(func.sum(OrderItem.total_price))
            .join(Order, Order.id == OrderItem.order_id)
            .filter(Order.user_id == uid, OrderItem.product_id.in_(product_ids))
            .scalar() or 0
        )

        if purchases > 0:
            profile = "high_value_buyer" if engagement_score >= 80 else "occasional_buyer"
            buyers += 1
        elif cart_adds > 0:
            profile = "consideration_stage"
        else:
            profile = "browser"

        last_action = max(behaviors, key=lambda b: b.timestamp or datetime.min)

        customers.append({
            "user_id": uid,
            "full_name": user.full_name or user.username,
            "email": user.email,
            "profile_type": profile,
            "engagement_score": engagement_score,
            "views": views,
            "cart_adds": cart_adds,
            "purchases": purchases,
            "revenue": round(float(revenue), 2),
            "last_active": last_action.timestamp.isoformat() if last_action.timestamp else None,
        })

    customers.sort(key=lambda c: c["engagement_score"], reverse=True)
    return {
        "customers": customers,
        "summary": {
            "total": len(customers),
            "buyers": buyers,
            "browsers": len(customers) - buyers,
        },
    }


@router.get("/customers/{user_id}/behavior")
async def seller_customer_behavior(
    user_id: int,
    current_user=Depends(get_current_seller),
    db: Session = Depends(get_db),
):
    """Detailed behavior of a specific customer on this seller's products."""
    product_ids = _seller_product_ids(current_user.id, db)
    if not product_ids:
        raise HTTPException(status_code=404, detail="No products found")

    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    behaviors = (
        db.query(UserBehavior)
        .filter(UserBehavior.user_id == user_id, UserBehavior.product_id.in_(product_ids))
        .order_by(UserBehavior.timestamp.desc())
        .limit(30)
        .all()
    )

    product_map = {p.id: p for p in db.query(Product).filter(Product.id.in_(product_ids)).all()}

    timeline = [
        {
            "action": b.action,
            "timestamp": b.timestamp.isoformat() if b.timestamp else None,
            "product_id": b.product_id,
            "product_name": product_map[b.product_id].name[:55] if b.product_id in product_map else "Unknown",
            "product_image": product_map[b.product_id].image_url if b.product_id in product_map else None,
            "category": product_map[b.product_id].category if b.product_id in product_map else None,
            "price": float(product_map[b.product_id].price) if b.product_id in product_map else None,
        }
        for b in behaviors
    ]

    views = sum(1 for b in behaviors if b.action == "view")
    cart_adds = sum(1 for b in behaviors if b.action == "add_to_cart")
    purchases = sum(1 for b in behaviors if b.action == "purchase")
    score = purchases * 10 + cart_adds * 5 + views

    return {
        "user": {"id": user.id, "full_name": user.full_name, "email": user.email},
        "profile": {
            "engagement_score": score,
            "views": views,
            "cart_adds": cart_adds,
            "purchases": purchases,
            "conversion_rate": round(purchases / views * 100, 1) if views > 0 else 0,
        },
        "timeline": timeline,
    }


# ── Pricing Analytics (scoped to seller's products) ───────────────────────────

@router.get("/pricing-analytics")
async def seller_pricing_analytics(
    current_user=Depends(get_current_seller),
    db: Session = Depends(get_db),
):
    """Dynamic pricing analytics for this seller's products only."""
    product_ids = _seller_product_ids(current_user.id, db)

    if not product_ids:
        return {
            "summary": {"total_analyzed": 0, "price_increases": 0, "price_decreases": 0, "stable": 0, "avg_demand_score": 0},
            "recent_decisions": [],
            "high_demand_products": [],
            "low_demand_products": [],
        }

    logs = (
        db.query(PricingLog)
        .filter(PricingLog.product_id.in_(product_ids))
        .order_by(PricingLog.created_at.desc())
        .limit(50)
        .all()
    )

    # If no logs yet, generate them
    if len(logs) < 3:
        from services.pricing_service import pricing_service
        for pid in product_ids[:8]:
            try:
                await pricing_service.optimize(pid, db)
            except Exception:
                pass
        logs = (
            db.query(PricingLog)
            .filter(PricingLog.product_id.in_(product_ids))
            .order_by(PricingLog.created_at.desc())
            .limit(50)
            .all()
        )

    product_map = {p.id: p for p in db.query(Product).filter(Product.id.in_(product_ids)).all()}

    increases = sum(1 for l in logs if l.recommended_price > l.original_price)
    decreases = sum(1 for l in logs if l.recommended_price < l.original_price)
    stable = sum(1 for l in logs if l.recommended_price == l.original_price)
    avg_demand = sum(l.demand_score for l in logs) / len(logs) if logs else 0

    recent_decisions = [
        {
            "product_id": l.product_id,
            "product_name": product_map.get(l.product_id, Product()).name[:55] if l.product_id in product_map else "Unknown",
            "category": product_map[l.product_id].category if l.product_id in product_map else None,
            "original_price": float(l.original_price),
            "recommended_price": float(l.recommended_price),
            "price_change_pct": round((l.recommended_price - l.original_price) / l.original_price * 100, 1),
            "demand_score": round(l.demand_score, 3),
            "multiplier": round(l.multiplier, 3),
            "decision": "increase" if l.recommended_price > l.original_price else ("decrease" if l.recommended_price < l.original_price else "stable"),
            "created_at": l.created_at.isoformat() if l.created_at else None,
        }
        for l in logs
        if l.product_id in product_map
    ]

    # High and low demand
    high_demand = sorted(
        [d for d in recent_decisions if d["demand_score"] >= 1.0],
        key=lambda x: x["demand_score"], reverse=True
    )[:5]
    low_demand = sorted(
        [d for d in recent_decisions if d["demand_score"] < 0.85],
        key=lambda x: x["demand_score"]
    )[:5]

    return {
        "summary": {
            "total_analyzed": len(logs),
            "price_increases": increases,
            "price_decreases": decreases,
            "stable": stable,
            "avg_demand_score": round(avg_demand, 3),
        },
        "recent_decisions": recent_decisions[:25],
        "high_demand_products": high_demand,
        "low_demand_products": low_demand,
    }
