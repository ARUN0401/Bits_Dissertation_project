"""Background tasks for recommendation cache refresh."""

from celery_app import celery_app
from loguru import logger


@celery_app.task(name="tasks.recommendation_tasks.refresh_recommendations")
def refresh_recommendations():
    """Daily task: refresh recommendation cache for active users."""
    from core.database import SessionLocal
    from core.redis_client import redis_client
    from models.analytics import UserBehavior
    from sqlalchemy import func

    logger.info("Refreshing recommendation cache...")
    db = SessionLocal()
    try:
        # Clear stale recommendation caches
        redis_client.flush_pattern("recs:user:*")
        logger.info("Recommendation cache cleared")

        # Get most active users to pre-warm cache
        active_users = (
            db.query(UserBehavior.user_id, func.count(UserBehavior.id).label("activity"))
            .group_by(UserBehavior.user_id)
            .order_by(func.count(UserBehavior.id).desc())
            .limit(50)
            .all()
        )
        logger.info(f"Found {len(active_users)} active users for cache warm-up")
        return len(active_users)
    except Exception as e:
        logger.error(f"Recommendation refresh failed: {e}")
        return 0
    finally:
        db.close()
