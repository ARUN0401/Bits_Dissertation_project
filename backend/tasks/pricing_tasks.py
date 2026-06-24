"""Background tasks for dynamic pricing updates."""

from celery_app import celery_app
from loguru import logger


@celery_app.task(name="tasks.pricing_tasks.bulk_update_prices")
def bulk_update_prices():
    """Hourly task: update optimized prices for top products."""
    from core.database import SessionLocal
    from services.pricing_service import pricing_service
    import asyncio

    logger.info("Running bulk price optimization...")
    db = SessionLocal()
    try:
        result = asyncio.run(pricing_service.bulk_optimize(limit=100, db=db))
        logger.info(f"Optimized {result['count']} product prices")
        return result["count"]
    except Exception as e:
        logger.error(f"Bulk pricing failed: {e}")
        return 0
    finally:
        db.close()
