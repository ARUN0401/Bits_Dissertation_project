"""Product database model."""

from datetime import datetime
from sqlalchemy import (
    Boolean, Column, DateTime, Float, ForeignKey, Integer,
    JSON, String, Text, ARRAY
)
from sqlalchemy.orm import relationship

from core.database import Base


class Product(Base):
    __tablename__ = "products"

    id = Column(Integer, primary_key=True, index=True)
    product_id = Column(String(50), unique=True, index=True)
    name = Column(String(500), nullable=False, index=True)
    brand = Column(String(200), index=True)
    description = Column(Text)
    category = Column(String(100), index=True)
    subcategory = Column(String(100))
    price = Column(Float, nullable=False)
    original_price = Column(Float)
    discount_percent = Column(Float, default=0)
    rating = Column(Float, default=0)
    reviews_count = Column(Integer, default=0)
    image_url = Column(String(500))
    product_url = Column(String(500))
    tags = Column(JSON, default=list)
    specifications = Column(JSON, default=dict)
    inventory_count = Column(Integer, default=100)
    popularity_score = Column(Float, default=0)
    is_active = Column(Boolean, default=True)
    is_featured = Column(Boolean, default=False)
    is_trending = Column(Boolean, default=False)
    # Seller ownership — NULL means platform/admin-managed product
    seller_id = Column(Integer, ForeignKey("users.id"), nullable=True, index=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    reviews = relationship("Review", back_populates="product")
    cart_items = relationship("CartItem", back_populates="product")
    order_items = relationship("OrderItem", back_populates="product")
    behaviors = relationship("UserBehavior", back_populates="product")
    pricing_logs = relationship("PricingLog", back_populates="product")
    seller = relationship("User", back_populates="products", foreign_keys=[seller_id])
