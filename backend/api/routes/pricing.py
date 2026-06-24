"""Dynamic pricing routes."""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from core.database import get_db

router = APIRouter()


@router.get("/optimize/{product_id}")
async def optimize_price(product_id: int, db: Session = Depends(get_db)):
    """Run dynamic pricing optimization for a product."""
    from services.pricing_service import pricing_service
    return await pricing_service.optimize(product_id=product_id, db=db)


@router.get("/bulk-optimize")
async def bulk_optimize(limit: int = 50, db: Session = Depends(get_db)):
    """Run pricing optimization for top products."""
    from services.pricing_service import pricing_service
    return await pricing_service.bulk_optimize(limit=limit, db=db)
