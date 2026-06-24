"""
Recommendation Service — Hybrid collaborative + content-based filtering.

Recommendation strategy (in order of preference):
  1. Hybrid (default): combines collaborative + content-based results,
     deduplicates, and ranks by similarity score.
  2. Collaborative Filtering: finds users with similar purchase/cart history
     and recommends what they interacted with next.
  3. Content-Based Filtering: recommends products in the same categories
     and price range as items the current user has viewed.
  4. Popularity-Based (fallback): used when no user history is available —
     returns highest-scoring trending products.

Confidence score scales with:
  - Depth of user history (more interactions = more signal)
  - Similarity scores of the returned recommendations
"""

from typing import Any, Dict, List, Optional

import numpy as np
from loguru import logger
from sqlalchemy import func
from sqlalchemy.orm import Session

from models.analytics import UserBehavior
from models.product import Product


class RecommendationService:
    """
    Hybrid recommendation engine:
    1. Collaborative Filtering — users who bought X also bought Y
    2. Content-Based Filtering — similar product attributes
    3. Popularity-Based — trending and highly rated products
    """

    async def get_user_recommendations(
        self,
        user_id: int,
        limit: int = 10,
        rec_type: str = "hybrid",
        db: Optional[Session] = None,
    ) -> Dict[str, Any]:
        """
        Generate personalised recommendations for a user.

        Args:
            user_id:  Target user ID.
            limit:    Maximum number of recommendations to return.
            rec_type: "hybrid" | "collaborative" | "content"
            db:       SQLAlchemy session (injected by FastAPI).
        """
        if not db:
            return {"recommendations": [], "recommendation_type": rec_type}

        # Fetch the user's last 50 interactions as the input signal
        user_history = self._get_user_history(user_id, db)

        if rec_type == "collaborative":
            recs = await self._collaborative_filtering(user_id, user_history, limit, db)
        elif rec_type == "content":
            recs = await self._content_based(user_history, limit, db)
        else:
            # Hybrid: request more from each strategy so merging produces `limit` items
            collab = await self._collaborative_filtering(user_id, user_history, limit // 2 + 2, db)
            content = await self._content_based(user_history, limit // 2 + 2, db)
            recs = self._merge_recommendations(collab, content, limit)

        return {
            "user_id": user_id,
            "recommendations": recs,
            "recommendation_type": rec_type,
            "history_size": len(user_history),
            "agent_reasoning": self._explain_recommendations(user_history, rec_type),
            "confidence_score": self._calculate_confidence(user_history, recs),
        }

    def _get_user_history(self, user_id: int, db: Session) -> List[dict]:
        """
        Retrieve the user's most recent 50 interactions from the behavior log.
        Only interactions with a linked product ID are included.
        """
        behaviors = (
            db.query(UserBehavior)
            .filter(UserBehavior.user_id == user_id)
            .order_by(UserBehavior.timestamp.desc())
            .limit(50)
            .all()
        )
        return [
            {"product_id": b.product_id, "action": b.action, "timestamp": b.timestamp}
            for b in behaviors
            if b.product_id
        ]

    async def _collaborative_filtering(
        self, user_id: int, user_history: List[dict], limit: int, db: Session
    ) -> List[dict]:
        """
        Memory-based collaborative filtering:
          1. Find users who purchased/carted the same products (co-interaction signal).
          2. From those similar users, rank products by frequency of purchases.
          3. Exclude items the current user has already seen.
        Falls back to popularity-based if no similar users are found.
        """
        viewed_ids = [h["product_id"] for h in user_history]
        if not viewed_ids:
            return await self._popularity_based(limit, db)

        # Step 1: Identify users with overlapping high-intent interactions
        similar_user_behaviors = (
            db.query(UserBehavior.user_id)
            .filter(
                UserBehavior.product_id.in_(viewed_ids[:10]),   # top 10 recently viewed
                UserBehavior.user_id != user_id,                # exclude self
                UserBehavior.action.in_(["purchase", "add_to_cart"]),
            )
            .distinct()
            .limit(20)
            .all()
        )
        similar_user_ids = [u.user_id for u in similar_user_behaviors]

        if not similar_user_ids:
            return await self._popularity_based(limit, db)

        # Step 2: Find products frequently bought by similar users that this user hasn't seen
        rec_product_ids = (
            db.query(UserBehavior.product_id, func.count(UserBehavior.id).label("freq"))
            .filter(
                UserBehavior.user_id.in_(similar_user_ids),
                UserBehavior.product_id.notin_(viewed_ids),     # exclude already-seen
                UserBehavior.action.in_(["purchase", "add_to_cart"]),
            )
            .group_by(UserBehavior.product_id)
            .order_by(func.count(UserBehavior.id).desc())
            .limit(limit)
            .all()
        )

        if not rec_product_ids:
            return await self._popularity_based(limit, db)

        product_ids = [r.product_id for r in rec_product_ids]
        freq_map = {r.product_id: r.freq for r in rec_product_ids}
        products = db.query(Product).filter(Product.id.in_(product_ids), Product.is_active == True).all()

        return [
            {
                "product_id": p.id,
                "product_name": p.name,
                "brand": p.brand,
                "price": p.price,
                "rating": p.rating,
                "image_url": p.image_url,
                "category": p.category,
                # Score = 0.5 base + frequency bonus (caps at 0.95)
                "similarity_score": min(0.95, 0.5 + freq_map.get(p.id, 1) * 0.1),
                "reason": "Users with similar taste also purchased this",
                "recommendation_type": "collaborative",
            }
            for p in products
        ]

    async def _content_based(
        self, user_history: List[dict], limit: int, db: Session
    ) -> List[dict]:
        """
        Content-based filtering:
          - Extracts categories and brands from the user's viewed products.
          - Returns top-rated active products in those same categories
            that the user has NOT already seen.
        Falls back to popularity-based if no view history exists.
        """
        if not user_history:
            return await self._popularity_based(limit, db)

        viewed_product_ids = list({h["product_id"] for h in user_history})[:10]
        viewed_products = db.query(Product).filter(Product.id.in_(viewed_product_ids)).all()
        if not viewed_products:
            return await self._popularity_based(limit, db)

        # Extract preference signals from the viewed set
        categories = list({p.category for p in viewed_products if p.category})
        brands = list({p.brand for p in viewed_products if p.brand})

        # Find similar products in the same categories, sorted by quality
        similar = (
            db.query(Product)
            .filter(
                Product.is_active == True,
                Product.category.in_(categories),
                Product.id.notin_(viewed_product_ids),  # exclude already-seen
            )
            .order_by(Product.rating.desc(), Product.popularity_score.desc())
            .limit(limit)
            .all()
        )

        return [
            {
                "product_id": p.id,
                "product_name": p.name,
                "brand": p.brand,
                "price": p.price,
                "rating": p.rating,
                "image_url": p.image_url,
                "category": p.category,
                "similarity_score": 0.72,
                "reason": f"Similar to products you've viewed in {p.category}",
                "recommendation_type": "content_based",
            }
            for p in similar
        ]

    async def _popularity_based(self, limit: int, db: Session) -> List[dict]:
        """
        Fallback strategy — used when there is no user history available
        (new users, guest sessions) or when other strategies return nothing.
        Returns the highest-popularity products platform-wide.
        """
        products = (
            db.query(Product)
            .filter(Product.is_active == True)
            .order_by(Product.popularity_score.desc(), Product.rating.desc())
            .limit(limit)
            .all()
        )
        return [
            {
                "product_id": p.id,
                "product_name": p.name,
                "brand": p.brand,
                "price": p.price,
                "rating": p.rating,
                "image_url": p.image_url,
                "category": p.category,
                "similarity_score": 0.6,
                "reason": "Trending and highly rated",
                "recommendation_type": "popularity",
            }
            for p in products
        ]

    def _merge_recommendations(
        self, collab: List[dict], content: List[dict], limit: int
    ) -> List[dict]:
        """
        Merge collaborative and content-based results into a single ranked list.
        Deduplication is done by product ID; items are ranked by similarity_score DESC.
        Both strategies' results are tagged as "hybrid" in the output.
        """
        seen_ids = set()
        merged = []
        for item in collab + content:
            pid = item["product_id"]
            if pid not in seen_ids:
                seen_ids.add(pid)
                item["recommendation_type"] = "hybrid"
                merged.append(item)
        merged.sort(key=lambda x: x.get("similarity_score", 0), reverse=True)
        return merged[:limit]

    async def get_similar_products(self, product_id: int, limit: int, db: Session) -> dict:
        """
        Return products similar to a given product — used on the product detail page.
        Similarity is based on matching category and high rating.
        """
        product = db.query(Product).filter(Product.id == product_id).first()
        if not product:
            return {"products": []}

        similar = (
            db.query(Product)
            .filter(
                Product.category == product.category,
                Product.id != product_id,
                Product.is_active == True,
            )
            .order_by(Product.rating.desc())
            .limit(limit)
            .all()
        )
        return {
            "products": [
                {
                    "id": p.id,
                    "name": p.name,
                    "brand": p.brand,
                    "price": p.price,
                    "rating": p.rating,
                    "image_url": p.image_url,
                    "category": p.category,
                    "similarity_score": 0.78,
                    "reason": f"Also in {product.category} category",
                }
                for p in similar
            ],
            "based_on": product.name,
        }

    async def get_trending(
        self,
        category: Optional[str],
        limit: int,
        db: Session,
        min_price: Optional[float] = None,
        max_price: Optional[float] = None,
    ) -> dict:
        """
        Return trending products, optionally filtered by category and price range.
        Used by the Recommendation Agent as the category-aware trending fallback.
        """
        q = db.query(Product).filter(Product.is_trending == True, Product.is_active == True)
        if category:
            q = q.filter(Product.category.ilike(f"%{category}%"))
        if min_price is not None:
            q = q.filter(Product.price >= min_price)
        if max_price is not None:
            q = q.filter(Product.price <= max_price)
        products = q.order_by(Product.popularity_score.desc()).limit(limit).all()
        return {
            "products": [
                {"id": p.id, "name": p.name, "price": p.price, "rating": p.rating,
                 "image_url": p.image_url, "category": p.category, "brand": p.brand}
                for p in products
            ],
            "category": category or "all",
        }

    async def get_frequently_bought_together(self, product_id: int, limit: int, db: Session) -> dict:
        """
        Market basket analysis — find products that appear in the same orders.
        Used on the product detail page ("Customers also bought" section).
        """
        from models.order import OrderItem

        # Get all order IDs containing this product
        order_ids = db.query(OrderItem.order_id).filter(
            OrderItem.product_id == product_id
        ).limit(50).all()
        order_ids = [o.order_id for o in order_ids]

        if not order_ids:
            # No order history yet — fall back to popularity
            return await self._popularity_based(limit, db)

        # Count co-occurrences — how often each other product appears in the same orders
        co_purchased = (
            db.query(OrderItem.product_id, func.count(OrderItem.id).label("freq"))
            .filter(
                OrderItem.order_id.in_(order_ids),
                OrderItem.product_id != product_id,  # exclude the product itself
            )
            .group_by(OrderItem.product_id)
            .order_by(func.count(OrderItem.id).desc())
            .limit(limit)
            .all()
        )
        product_ids = [r.product_id for r in co_purchased]
        products = db.query(Product).filter(
            Product.id.in_(product_ids), Product.is_active == True
        ).all()

        return {
            "products": [
                {"id": p.id, "name": p.name, "price": p.price, "rating": p.rating,
                 "image_url": p.image_url, "category": p.category}
                for p in products
            ]
        }

    def _explain_recommendations(self, history: List[dict], rec_type: str) -> str:
        """Build a human-readable explanation of why these recommendations were made."""
        if not history:
            return "No interaction history found — showing popular products"
        actions = [h["action"] for h in history]
        if "purchase" in actions:
            return (
                f"Based on your {actions.count('purchase')} purchases "
                f"and {len(history)} interactions — {rec_type} filtering applied"
            )
        return f"Based on your browsing history ({len(history)} interactions) — {rec_type} filtering applied"

    def _calculate_confidence(self, history: List[dict], recs: List[dict]) -> float:
        """
        Confidence score (0.0–0.95):
          - history_score: up to 0.40 based on interaction depth (saturates at 100 events)
          - rec_score:     up to 0.60 based on average similarity score of returned items
        """
        if not history:
            return 0.4
        if not recs:
            return 0.1
        history_score = min(0.4, len(history) / 100)
        rec_score = sum(r.get("similarity_score", 0) for r in recs) / max(len(recs), 1) * 0.6
        return round(min(0.95, history_score + rec_score), 3)


recommendation_service = RecommendationService()
