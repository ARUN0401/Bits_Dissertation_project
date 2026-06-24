"""User analytics and behavior tracking routes."""

from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session

from core.database import get_db
from models.analytics import UserBehavior

router = APIRouter()


class BehaviorEvent(BaseModel):
    user_id: int
    product_id: int = None
    action: str
    metadata: dict = {}
    session_id: str = None


@router.post("/track")
async def track_behavior(event: BehaviorEvent, db: Session = Depends(get_db)):
    """Track user behavior events (views, clicks, etc.)"""
    behavior = UserBehavior(
        user_id=event.user_id,
        product_id=event.product_id,
        action=event.action,
        event_metadata=event.metadata,
        session_id=event.session_id,
    )
    db.add(behavior)
    db.commit()
    return {"status": "tracked"}


@router.get("/user/{user_id}/profile")
async def get_user_profile(user_id: int, db: Session = Depends(get_db)):
    """Get analyzed user behavior profile."""
    from services.behavior_service import behavior_service
    return await behavior_service.get_user_profile(user_id=user_id, db=db)


@router.get("/user/{user_id}/recent-interactions")
async def get_recent_interactions(
    user_id: int,
    limit: int = 20,
    db: Session = Depends(get_db),
):
    """Get recent user interaction timeline for behavior profile visualization."""
    from services.behavior_service import behavior_service
    interactions = await behavior_service.get_recent_interactions(
        user_id=user_id, db=db, limit=limit
    )
    return {"interactions": interactions, "user_id": user_id}
