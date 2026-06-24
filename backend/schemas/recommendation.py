"""Recommendation schemas."""

from typing import List, Optional
from pydantic import BaseModel


class RecommendationItem(BaseModel):
    product_id: int
    product_name: str
    brand: Optional[str] = None
    price: float
    rating: float
    image_url: Optional[str] = None
    category: str
    similarity_score: float
    reason: str
    recommendation_type: str


class RecommendationResponse(BaseModel):
    user_id: Optional[int] = None
    recommendations: List[RecommendationItem]
    recommendation_types: List[str]
    agent_reasoning: str
    confidence_score: float
    processing_time_ms: float


class SearchRecommendationRequest(BaseModel):
    query: str
    user_id: Optional[int] = None
    limit: int = 10
    filters: dict = {}


class AgentStatusResponse(BaseModel):
    planner: str
    semantic_search: str
    recommendation: str
    pricing: str
    behavior: str
    critic: str
    overall_status: str
