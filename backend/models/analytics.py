"""Analytics and behavior tracking models."""

from datetime import datetime
from sqlalchemy import Column, DateTime, Enum, Float, ForeignKey, Integer, JSON, String, Text
from sqlalchemy.orm import relationship

from core.database import Base


class UserBehavior(Base):
    __tablename__ = "user_behaviors"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=True)
    action = Column(
        Enum("view", "click", "add_to_cart", "purchase", "search", "wishlist", "review",
             name="behavior_action", create_constraint=True),
        nullable=False,
    )
    event_metadata = Column(JSON, default=dict)
    session_id = Column(String(100))
    timestamp = Column(DateTime, default=datetime.utcnow, index=True)

    user = relationship("User", back_populates="behaviors")
    product = relationship("Product", back_populates="behaviors")


class SearchLog(Base):
    __tablename__ = "search_logs"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    query = Column(String(500), nullable=False)
    search_type = Column(String(50), default="semantic")
    results_count = Column(Integer, default=0)
    clicked_product_id = Column(Integer, ForeignKey("products.id"), nullable=True)
    session_id = Column(String(100))
    timestamp = Column(DateTime, default=datetime.utcnow, index=True)


class PricingLog(Base):
    __tablename__ = "pricing_logs"

    id = Column(Integer, primary_key=True, index=True)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False)
    original_price = Column(Float, nullable=False)
    optimized_price = Column(Float, nullable=False)
    demand_score = Column(Float)
    competitor_price = Column(Float)
    reason = Column(Text)
    agent_confidence = Column(Float)
    timestamp = Column(DateTime, default=datetime.utcnow)

    product = relationship("Product", back_populates="pricing_logs")


class AIAgentLog(Base):
    __tablename__ = "ai_agent_logs"

    id = Column(Integer, primary_key=True, index=True)
    agent_name = Column(String(100), nullable=False)
    task_type = Column(String(100))
    input_data = Column(JSON)
    output_data = Column(JSON)
    execution_time_ms = Column(Float)
    confidence_score = Column(Float)
    status = Column(String(50), default="success")
    error_message = Column(Text)
    timestamp = Column(DateTime, default=datetime.utcnow, index=True)


class Review(Base):
    __tablename__ = "reviews"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False)
    rating = Column(Float, nullable=False)
    title = Column(String(300))
    body = Column(Text)
    ai_summary = Column(Text)
    helpful_count = Column(Integer, default=0)
    verified_purchase = Column(Integer, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="reviews")
    product = relationship("Product", back_populates="reviews")
