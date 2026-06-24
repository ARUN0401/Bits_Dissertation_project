"""
User Behavior Analysis Service.

Tracks and interprets user interactions (views, clicks, cart adds, purchases, wishlists)
to build behavioral profiles used by the BehaviorAnalysisAgent and the recommendation engine.

User Profile Types (classified by engagement score and action history):
  - high_value_buyer    : score > 50  (frequent purchaser, high CLV)
  - occasional_buyer    : at least 1 purchase
  - consideration_stage : browsing seriously, 3+ cart adds but no purchase yet
  - browser             : views only, no purchase intent signals yet

Engagement Score Formula:
  score = (purchases × 10) + (cart_adds × 5) + (views × 1)
"""

from typing import Any, Dict
from sqlalchemy import func
from sqlalchemy.orm import Session

from models.analytics import UserBehavior
from models.product import Product


class BehaviorService:

    async def get_user_profile(self, user_id: int, db: Session) -> Dict[str, Any]:
        """
        Build a behavioral profile for a specific user based on their last 100 interactions.

        Returns:
          - action_breakdown:   count of each action type (view, click, add_to_cart, purchase, wishlist)
          - top_categories:     categories the user has shown the most interest in
          - preferred_brands:   brands that appear most in the user's history
          - engagement_score:   weighted score reflecting purchase intent depth
          - profile_type:       one of: high_value_buyer, occasional_buyer, consideration_stage, browser
          - predicted_interests: top 3 categories predicted from history (used by RecommendationAgent)
        """
        behaviors = (
            db.query(UserBehavior)
            .filter(UserBehavior.user_id == user_id)
            .order_by(UserBehavior.timestamp.desc())
            .limit(100)
            .all()
        )

        # New user — no history yet
        if not behaviors:
            return {"user_id": user_id, "profile": "new_user", "interests": [], "actions": {}}

        # Count each interaction type
        action_counts = {}
        for b in behaviors:
            action_counts[b.action] = action_counts.get(b.action, 0) + 1

        # Extract category and brand preferences from viewed products
        product_ids = [b.product_id for b in behaviors if b.product_id]
        viewed_products = db.query(Product).filter(Product.id.in_(product_ids[:20])).all()
        categories = list({p.category for p in viewed_products if p.category})
        brands     = list({p.brand     for p in viewed_products if p.brand})

        # Compute engagement score — purchases carry 10x weight vs simple views
        engagement_score = (
            action_counts.get("purchase",    0) * 10 +
            action_counts.get("add_to_cart", 0) * 5 +
            action_counts.get("view",        0) * 1
        )

        return {
            "user_id":            user_id,
            "total_interactions": len(behaviors),
            "action_breakdown":   action_counts,
            "top_categories":     categories[:5],
            "preferred_brands":   brands[:5],
            "engagement_score":   engagement_score,
            "profile_type":       self._classify_user(action_counts, engagement_score),
            "predicted_interests": categories[:3],   # passed to RecommendationAgent
        }

    def _classify_user(self, actions: dict, score: float) -> str:
        """
        Classify a user into one of four behavioral segments based on their
        engagement score and specific action counts.

        Segments:
          high_value_buyer    — engagement > 50
          occasional_buyer    — has made at least one purchase
          consideration_stage — 3+ cart adds, no purchase yet (near-conversion)
          browser             — views only, no purchase intent
        """
        if score > 50:
            return "high_value_buyer"
        elif actions.get("purchase", 0) > 0:
            return "occasional_buyer"
        elif actions.get("add_to_cart", 0) > 3:
            return "consideration_stage"
        else:
            return "browser"

    async def get_recent_interactions(self, user_id: int, db: Session, limit: int = 20) -> list:
        """
        Return a user's most recent interactions with full product context.
        Used on the profile page to show "recently viewed" and "recently purchased" history.
        """
        behaviors = (
            db.query(UserBehavior)
            .filter(UserBehavior.user_id == user_id)
            .order_by(UserBehavior.timestamp.desc())
            .limit(limit)
            .all()
        )

        # Batch-fetch product details to avoid N+1 query problem
        product_ids = [b.product_id for b in behaviors if b.product_id]
        products = {
            p.id: p for p in
            db.query(Product).filter(Product.id.in_(product_ids)).all()
        }

        result = []
        for b in behaviors:
            p = products.get(b.product_id)
            result.append({
                "action":        b.action,
                "timestamp":     b.timestamp.isoformat() if b.timestamp else None,
                "product_id":    b.product_id,
                "product_name":  p.name[:60] if p else "Unknown Product",
                "product_image": p.image_url if p else None,
                "category":      p.category  if p else None,
                "price":         float(p.price) if p else None,
                "brand":         p.brand     if p else None,
            })
        return result


behavior_service = BehaviorService()
