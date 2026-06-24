"""Product Pydantic schemas."""

from datetime import datetime
from typing import Any, Dict, List, Optional

from pydantic import BaseModel, Field


class ProductBase(BaseModel):
    name: str
    brand: Optional[str] = None
    description: Optional[str] = None
    category: str
    subcategory: Optional[str] = None
    price: float = Field(gt=0)
    original_price: Optional[float] = None
    discount_percent: float = Field(default=0, ge=0, le=100)
    rating: float = Field(default=0, ge=0, le=5)
    reviews_count: int = Field(default=0, ge=0)
    image_url: Optional[str] = None
    tags: List[str] = []
    specifications: Dict[str, Any] = {}
    inventory_count: int = Field(default=100, ge=0)
    popularity_score: float = Field(default=0, ge=0, le=100)


class ProductCreate(ProductBase):
    pass


class ProductResponse(ProductBase):
    id: int
    product_id: str
    is_featured: bool
    is_trending: bool
    created_at: datetime

    class Config:
        from_attributes = True


class ProductListResponse(BaseModel):
    products: List[ProductResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class ProductFilter(BaseModel):
    category: Optional[str] = None
    brand: Optional[str] = None
    min_price: Optional[float] = None
    max_price: Optional[float] = None
    min_rating: Optional[float] = None
    is_featured: Optional[bool] = None
    is_trending: Optional[bool] = None
    tags: Optional[List[str]] = None
    sort_by: str = "popularity_score"
    sort_order: str = "desc"
    page: int = Field(default=1, ge=1)
    page_size: int = Field(default=20, ge=1, le=100)
