"""Celery application for background tasks."""

from celery import Celery
from core.config import settings

celery_app = Celery(
    "shopai",
    broker=settings.REDIS_URL,
    backend=settings.REDIS_URL,
    include=["tasks.recommendation_tasks", "tasks.pricing_tasks"],
)

celery_app.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="Asia/Kolkata",
    enable_utc=True,
    beat_schedule={
        "update-pricing-hourly": {
            "task": "tasks.pricing_tasks.bulk_update_prices",
            "schedule": 3600.0,
        },
        "refresh-recommendations-daily": {
            "task": "tasks.recommendation_tasks.refresh_recommendations",
            "schedule": 86400.0,
        },
    },
)
