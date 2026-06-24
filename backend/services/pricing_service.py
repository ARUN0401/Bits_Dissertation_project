"""
Dynamic Pricing Service — Revenue optimization through demand analysis.

Pricing model:
  optimized_price = base_price × combined_multiplier

  combined_multiplier = (demand × 0.4) + (inventory × 0.3) + (seasonality × 0.2) + (popularity × 0.1)

Signal components:
  • Demand score    (0.7–1.3)  — weighted sum of behavior events in last 7 days
      purchase = 1.0, add_to_cart = 0.5, wishlist = 0.3, click = 0.2, view = 0.1
  • Inventory factor (0.95–1.25) — scarcity pricing (low stock → higher price)
  • Seasonality factor (0.9–1.15) — category-level month multipliers
  • Popularity factor  (1.0–1.30) — based on platform-wide popularity_score

Price bounds: ±30% of original_price to prevent extreme adjustments.
Rounded to the nearest ₹10 for UX consistency.
"""

import random
from datetime import datetime, timedelta
from typing import Any, Dict, List, Optional

from loguru import logger
from sqlalchemy import func
from sqlalchemy.orm import Session

from models.analytics import UserBehavior, PricingLog
from models.product import Product


class PricingService:
    """
    Dynamic pricing engine that:
    1. Analyzes demand signals (views, cart adds, purchases)
    2. Considers inventory levels
    3. Applies seasonal multipliers
    4. Computes revenue-optimal price
    5. Ensures reasonable bounds (±30% of original)
    """

    # Weight of each user action when computing demand score
    # Higher weight = stronger signal that the product is in demand
    DEMAND_WEIGHTS = {
        "view":        0.1,   # passive interest
        "click":       0.2,   # active interest
        "add_to_cart": 0.5,   # strong purchase intent
        "purchase":    1.0,   # confirmed demand
        "wishlist":    0.3,   # saved for later
    }

    async def optimize(self, product_id: int, db: Session) -> Dict[str, Any]:
        """
        Compute the revenue-optimal price for a single product.

        Steps:
          1. Calculate demand score from last 7 days of behavior events.
          2. Apply inventory scarcity factor.
          3. Apply seasonal multiplier for the product's category.
          4. Blend signals into a combined multiplier.
          5. Apply ±30% price bounds and round to nearest ₹10.
          6. Persist the decision to PricingLog for audit trail.
        """
        product = db.query(Product).filter(Product.id == product_id).first()
        if not product:
            return {"error": "Product not found"}

        # ── Signal collection ──────────────────────────────────────────────
        demand_score      = self._calculate_demand_score(product_id, db)
        inventory_factor  = self._inventory_factor(product.inventory_count)
        seasonality_factor = self._seasonality_factor(product.category)
        # Popularity factor: more popular products can sustain slightly higher prices
        popularity_factor = min(1.3, 1 + product.popularity_score / 200)

        # ── Weighted blend ─────────────────────────────────────────────────
        combined_multiplier = (
            demand_score      * 0.4 +
            inventory_factor  * 0.3 +
            seasonality_factor * 0.2 +
            popularity_factor * 0.1
        )

        # ── Price computation ──────────────────────────────────────────────
        base_price = product.original_price or product.price
        optimized_price = base_price * combined_multiplier

        # Enforce ±30% guard rails to prevent extreme pricing
        min_price = base_price * 0.7
        max_price = base_price * 1.3
        optimized_price = max(min_price, min(max_price, optimized_price))
        optimized_price = round(optimized_price, -1)  # Round to nearest ₹10 for clean UX

        reason = self._build_reason(demand_score, inventory_factor, seasonality_factor)
        confidence = min(0.95, 0.5 + demand_score * 0.3 + 0.15)

        # ── Audit log ──────────────────────────────────────────────────────
        # Every pricing decision is logged so admins can review and audit
        try:
            log = PricingLog(
                product_id=product_id,
                original_price=base_price,
                optimized_price=optimized_price,
                demand_score=demand_score,
                reason=reason,
                agent_confidence=confidence,
            )
            db.add(log)
            db.commit()
        except Exception:
            pass  # Never block pricing on a logging failure

        return {
            "product_id":          product_id,
            "product_name":        product.name,
            "original_price":      base_price,
            "current_price":       product.price,
            "optimized_price":     optimized_price,
            "price_change":        round(optimized_price - base_price, 2),
            "price_change_percent": round((optimized_price - base_price) / base_price * 100, 1),
            "demand_score":        round(demand_score, 3),
            "inventory_factor":    round(inventory_factor, 3),
            "seasonality_factor":  round(seasonality_factor, 3),
            "popularity_factor":   round(popularity_factor, 3),
            "reason":              reason,
            "confidence_score":    round(confidence, 3),
            "recommendation":      "increase" if optimized_price > product.price else "decrease",
            "inventory_count":     product.inventory_count,
        }

    def _calculate_demand_score(self, product_id: int, db: Session) -> float:
        """
        Compute a normalized demand score from behavior events in the last 7 days.

        Score range: 0.7 (cold/no activity) to 1.3 (extremely high demand).
        Neutral baseline: 0.9 (returned when no recent events exist).
        Formula: 0.7 + weighted_event_sum / 20   (capped at 1.3)
        """
        cutoff = datetime.utcnow() - timedelta(days=7)
        behaviors = (
            db.query(UserBehavior.action, func.count(UserBehavior.id).label("count"))
            .filter(
                UserBehavior.product_id == product_id,
                UserBehavior.timestamp >= cutoff,
            )
            .group_by(UserBehavior.action)
            .all()
        )
        if not behaviors:
            return 0.9  # Neutral — no recent data

        total_score = sum(
            self.DEMAND_WEIGHTS.get(b.action, 0) * b.count
            for b in behaviors
        )
        # Normalize: 0 events → 0.7, 20+ weighted points → 1.3
        normalized = min(1.3, 0.7 + total_score / 20)
        return normalized

    def _inventory_factor(self, inventory: int) -> float:
        """
        Scarcity pricing — lower inventory justifies a higher price.

        Tiers:
          ≤  5 units  →  1.25x  (very scarce — premium pricing)
          ≤ 20 units  →  1.10x  (low stock — slight increase)
          ≤ 50 units  →  1.00x  (normal stock — no adjustment)
          >  50 units →  0.95x  (excess stock — slight discount to move inventory)
        """
        if inventory <= 5:
            return 1.25
        elif inventory <= 20:
            return 1.10
        elif inventory <= 50:
            return 1.00
        else:
            return 0.95

    def _seasonality_factor(self, category: str) -> float:
        """
        Monthly seasonality multipliers by product category.
        Based on Indian retail shopping patterns (Diwali, Summer, Back-to-school).

        Examples:
          Electronics in December → 1.15 (holiday season)
          Sports in June-August   → 1.10 (summer fitness peak)
          Books in June-July      → 1.10 (academic year start)
        Returns 1.0 (no adjustment) for categories or months not in the map.
        """
        month = datetime.now().month
        seasonal_map = {
            "electronics": {11: 1.05, 12: 1.15, 1: 0.9},     # Diwali + Christmas peak
            "fashion":     {3: 1.1,  4: 1.05, 10: 1.08},     # Spring and festive
            "sports":      {6: 1.1,  7: 1.1,  8: 1.05},      # Summer fitness
            "books":       {6: 1.1,  7: 1.1},                 # Academic season
        }
        category_lower = (category or "").lower()
        for cat, months in seasonal_map.items():
            if cat in category_lower:
                return months.get(month, 1.0)
        return 1.0  # No seasonal adjustment for other categories

    async def get_demand_signals(self, product_ids: List[int], db: Session) -> List[dict]:
        """
        Return demand trend signals for a list of product IDs.
        Used by the PlannerAgent to show demand context alongside search results.
        """
        signals = []
        for pid in product_ids:
            score = self._calculate_demand_score(pid, db)
            signals.append({
                "product_id":  pid,
                "demand_score": round(score, 3),
                "trend": "rising" if score > 1.0 else "stable" if score > 0.8 else "declining",
            })
        return signals

    async def bulk_optimize(self, limit: int, db: Session) -> dict:
        """
        Run price optimization on the top-N most popular products.
        Called by the Celery scheduled task every hour.
        """
        products = (
            db.query(Product)
            .filter(Product.is_active == True)
            .order_by(Product.popularity_score.desc())
            .limit(limit)
            .all()
        )
        results = []
        for product in products:
            result = await self.optimize(product.id, db)
            results.append(result)
        return {"optimized": results, "count": len(results)}

    def _build_reason(self, demand: float, inventory: float, seasonality: float) -> str:
        """Construct a human-readable explanation for the pricing decision."""
        reasons = []
        if demand > 1.1:
            reasons.append("high demand detected")
        elif demand < 0.9:
            reasons.append("low demand — competitive pricing recommended")
        if inventory > 1.1:
            reasons.append("low inventory — scarcity pricing applied")
        if seasonality != 1.0:
            reasons.append(f"seasonal factor {seasonality:.1f}x applied")
        return "; ".join(reasons) if reasons else "Standard pricing — stable market conditions"


pricing_service = PricingService()
