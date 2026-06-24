"""User database model."""

from datetime import datetime
from sqlalchemy import Boolean, Column, DateTime, Integer, String, Text
from sqlalchemy.orm import relationship

from core.database import Base


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, index=True, nullable=False)
    username = Column(String(100), unique=True, index=True, nullable=False)
    full_name = Column(String(255))
    hashed_password = Column(String(255))
    # role: "customer" | "seller" | "admin"
    role = Column(String(20), default="customer")
    is_active = Column(Boolean, default=True)
    avatar_url = Column(String(500))
    google_id = Column(String(255), unique=True, nullable=True)
    # Seller-specific fields
    business_name = Column(String(255), nullable=True)
    business_description = Column(Text, nullable=True)
    business_logo = Column(String(500), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    cart_items = relationship("CartItem", back_populates="user", cascade="all, delete-orphan")
    orders = relationship("Order", back_populates="user")
    reviews = relationship("Review", back_populates="user")
    behaviors = relationship("UserBehavior", back_populates="user")
    products = relationship("Product", back_populates="seller", foreign_keys="Product.seller_id")
