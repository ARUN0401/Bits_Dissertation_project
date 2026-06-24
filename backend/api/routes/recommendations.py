"""Recommendation routes powered by multi-agent AI."""

import time
from typing import Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from core.database import get_db
from core.redis_client import redis_client
from services.recommendation_service import recommendation_service

router = APIRouter()


@router.get("/user/{user_id}")
async def get_user_recommendations(
    user_id: int,
    limit: int = Query(10, ge=1, le=50),
    recommendation_type: str = Query("hybrid"),
    db: Session = Depends(get_db),
):
    """Get personalized recommendations for a user."""
    cache_key = f"recs:user:{user_id}:{limit}:{recommendation_type}"
    cached = redis_client.get(cache_key)
    if cached:
        return cached

    start_time = time.time()
    result = await recommendation_service.get_user_recommendations(
        user_id=user_id, limit=limit, rec_type=recommendation_type, db=db
    )
    result["processing_time_ms"] = round((time.time() - start_time) * 1000, 2)
    redis_client.set(cache_key, result, expire=300)
    return result


@router.get("/product/{product_id}/similar")
async def get_similar_products(
    product_id: int,
    limit: int = Query(8, ge=1, le=20),
    db: Session = Depends(get_db),
):
    """Get products similar to a given product."""
    cache_key = f"recs:similar:{product_id}:{limit}"
    cached = redis_client.get(cache_key)
    if cached:
        return cached

    result = await recommendation_service.get_similar_products(
        product_id=product_id, limit=limit, db=db
    )
    redis_client.set(cache_key, result, expire=600)
    return result


@router.get("/trending")
async def get_trending_recommendations(
    category: Optional[str] = Query(None),
    limit: int = Query(12, ge=1, le=50),
    db: Session = Depends(get_db),
):
    """Get trending product recommendations."""
    result = await recommendation_service.get_trending(category=category, limit=limit, db=db)
    return result


@router.get("/frequently-bought-together/{product_id}")
async def frequently_bought_together(
    product_id: int,
    limit: int = Query(4, ge=1, le=10),
    db: Session = Depends(get_db),
):
    """Products frequently bought with the given product."""
    result = await recommendation_service.get_frequently_bought_together(
        product_id=product_id, limit=limit, db=db
    )
    return result


@router.post("/query")
async def query_recommendations(
    request: dict,
    db: Session = Depends(get_db),
):
    """Multi-agent recommendation pipeline triggered by a natural language query."""
    from ai_agents.planner_agent import planner_agent

    result = await planner_agent.execute(
        query=request.get("query", ""),
        user_id=request.get("user_id"),
        context=request.get("context", {}),
        db=db,
    )
    return result
