"""
Dynamic Pricing Agent — Revenue optimization through demand analysis.
Wraps pricing_service as a proper BaseAgent so every run is logged to AIAgentLog.
"""

from typing import Any, Dict, Optional
from sqlalchemy.orm import Session

from ai_agents.base_agent import BaseAgent


class DynamicPricingAgent(BaseAgent):
    def __init__(self):
        super().__init__(
            name="DynamicPricingAgent",
            description="Revenue optimization via demand signals, inventory, and seasonality",
        )

    async def _run(
        self,
        product_ids: list = None,
        limit: int = 10,
        db: Optional[Session] = None,
        **kwargs,
    ) -> Dict[str, Any]:
        from services.pricing_service import pricing_service

        if not db:
            return {"error": "No DB session", "optimized": [], "confidence_score": 0.0}

        # If specific product IDs given, optimize those; else bulk-optimize top products
        if product_ids:
            results = []
            for pid in product_ids[:limit]:
                r = await pricing_service.optimize(product_id=pid, db=db)
                if "error" not in r:
                    results.append(r)
        else:
            bulk = await pricing_service.bulk_optimize(limit=limit, db=db)
            results = bulk.get("optimized", [])

        if not results:
            return {"optimized": [], "count": 0, "confidence_score": 0.4}

        # Summarise what the agent did
        price_changes = [r for r in results if abs(r.get("price_change_percent", 0)) > 0]
        increases = [r for r in results if r.get("recommendation") == "increase"]
        decreases = [r for r in results if r.get("recommendation") == "decrease"]
        avg_confidence = sum(r.get("confidence_score", 0) for r in results) / len(results)

        return {
            "optimized": results,
            "count": len(results),
            "price_increases": len(increases),
            "price_decreases": len(decreases),
            "products_analysed": len(results),
            "avg_demand_score": round(
                sum(r.get("demand_score", 0) for r in results) / len(results), 3
            ),
            "confidence_score": round(avg_confidence, 3),
            "summary": (
                f"Analysed {len(results)} products — "
                f"{len(increases)} price increases recommended, "
                f"{len(decreases)} decreases recommended based on demand signals."
            ),
        }


dynamic_pricing_agent = DynamicPricingAgent()
