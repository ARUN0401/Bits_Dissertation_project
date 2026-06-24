"""
Behavior Analysis Agent — Tracks and predicts user preferences.
Priority: product-level (for the exact products in the search results),
then category-level, then system-wide — ensures output is always
relevant to what the user searched for.
"""

from typing import Any, Dict, List, Optional
from sqlalchemy.orm import Session
from sqlalchemy import func

from ai_agents.base_agent import BaseAgent


class BehaviorAnalysisAgent(BaseAgent):
    def __init__(self):
        super().__init__(
            name="BehaviorAnalysisAgent",
            description="Tracks user shopping patterns and predicts future interests",
        )

    async def _run(
        self,
        user_id: Optional[int] = None,
        category: Optional[str] = None,
        product_ids: Optional[List[int]] = None,   # exact products from search results
        limit: int = 10,
        db: Optional[Session] = None,
        **kwargs,
    ) -> Dict[str, Any]:
        from services.behavior_service import behavior_service
        from models.analytics import UserBehavior
        from models.product import Product

        if not db:
            return {"error": "No DB session", "confidence_score": 0.0}

        # ── 1. Profile a specific user ────────────────────────────────────
        if user_id:
            profile = await behavior_service.get_user_profile(user_id=user_id, db=db)
            count = profile.get("total_interactions", 0)
            return {
                **profile,
                "confidence_score": round(min(0.95, 0.30 + count / 100), 3),
                "summary": (
                    f"User {user_id}: {profile.get('profile_type','unknown')} — "
                    f"{count} interactions, {len(profile.get('top_categories',[]))} categories."
                ),
            }

        # ── 2. Product-level analysis (searched products) ─────────────────
        if product_ids:
            return await self._product_level_analysis(product_ids, category, db)

        # ── 3. Category-scoped analysis ────────────────────────────────────
        if category:
            return await self._category_analysis(category, db)

        # ── 4. System-wide fallback ────────────────────────────────────────
        return await self._system_wide_analysis(db)

    # ── helpers ──────────────────────────────────────────────────────────────

    async def _product_level_analysis(
        self, product_ids: List[int], category: Optional[str], db: Session
    ) -> Dict[str, Any]:
        """Analyze behavior for the exact set of products returned by the search."""
        from models.analytics import UserBehavior
        from models.product import Product

        # Interaction counts per product
        rows = (
            db.query(
                UserBehavior.product_id,
                UserBehavior.action,
                func.count(UserBehavior.id).label("cnt"),
            )
            .filter(UserBehavior.product_id.in_(product_ids))
            .group_by(UserBehavior.product_id, UserBehavior.action)
            .all()
        )

        # Aggregate by product
        prod_stats: Dict[int, Dict[str, int]] = {}
        for r in rows:
            if r.product_id not in prod_stats:
                prod_stats[r.product_id] = {"view": 0, "click": 0, "add_to_cart": 0, "purchase": 0, "wishlist": 0}
            prod_stats[r.product_id][r.action] = r.cnt

        total_events = sum(
            sum(v.values()) for v in prod_stats.values()
        )
        unique_users = (
            db.query(func.count(func.distinct(UserBehavior.user_id)))
            .filter(UserBehavior.product_id.in_(product_ids))
            .scalar() or 0
        )

        # Overall action totals
        action_totals: Dict[str, int] = {}
        for stats in prod_stats.values():
            for action, cnt in stats.items():
                action_totals[action] = action_totals.get(action, 0) + cnt

        purchases = action_totals.get("purchase", 0)
        views = action_totals.get("view", 0)
        cart_adds = action_totals.get("add_to_cart", 0)
        conversion_rate = round(purchases / max(views, 1) * 100, 1)

        # Fetch product names for the top-interacted products
        top_by_interactions = sorted(
            prod_stats.items(),
            key=lambda x: sum(x[1].values()),
            reverse=True,
        )[:5]

        top_pid_list = [pid for pid, _ in top_by_interactions]
        name_map = {}
        if top_pid_list:
            prods = db.query(Product).filter(Product.id.in_(top_pid_list)).all()
            name_map = {p.id: p for p in prods}

        top_products_info = []
        for pid, stats in top_by_interactions:
            p = name_map.get(pid)
            if p:
                total = sum(stats.values())
                top_products_info.append({
                    "name": p.name[:50],
                    "interactions": total,
                    "views": stats.get("view", 0),
                    "purchases": stats.get("purchase", 0),
                    "cart_adds": stats.get("add_to_cart", 0),
                    "rating": float(p.rating or 0),
                })

        # Do NOT fall back to category analysis when specific product_ids were provided.
        # Showing unrelated category-trending products (e.g. Plum when searching L'Oreal)
        # is misleading. Show accurate product-level stats even if interaction count is low.

        # Engagement classification
        engagement = "high" if purchases > 20 else "medium" if purchases > 5 else "low"

        confidence = round(
            min(0.95, 0.35 + len(prod_stats) / 20 + total_events / 3000 + unique_users / 50),
            3,
        )

        label = f"{category} (searched products)" if category else "searched products"

        return {
            "category_analysed": label,
            "products_analysed": len(product_ids),
            "products_with_data": len(prod_stats),
            "total_events_tracked": total_events,
            "unique_users_analysed": unique_users,
            "action_breakdown": action_totals,
            "top_products_in_category": top_products_info,
            "purchase_events": purchases,
            "cart_add_events": cart_adds,
            "view_events": views,
            "conversion_rate_pct": conversion_rate,
            "overall_engagement": engagement,
            "confidence_score": confidence,
            "summary": (
                f"{len(product_ids)} searched products: {total_events:,} events, "
                f"{unique_users} users, {purchases} purchases, "
                f"conversion {conversion_rate}%, engagement: {engagement}."
            ),
        }

    async def _category_analysis(self, category: str, db: Session) -> Dict[str, Any]:
        """Category-scoped analysis when no specific product IDs available."""
        from models.analytics import UserBehavior
        from models.product import Product

        cat_ids = [
            p.id for p in
            db.query(Product.id)
            .filter(Product.category.ilike(f"%{category}%"), Product.is_active == True)
            .limit(500)
            .all()
        ]

        if not cat_ids:
            return await self._system_wide_analysis(db)

        total_events = (
            db.query(func.count(UserBehavior.id))
            .filter(UserBehavior.product_id.in_(cat_ids))
            .scalar() or 0
        )
        unique_users = (
            db.query(func.count(func.distinct(UserBehavior.user_id)))
            .filter(UserBehavior.product_id.in_(cat_ids))
            .scalar() or 0
        )
        action_breakdown = dict(
            db.query(UserBehavior.action, func.count(UserBehavior.id))
            .filter(UserBehavior.product_id.in_(cat_ids))
            .group_by(UserBehavior.action)
            .all()
        )
        top_raw = (
            db.query(UserBehavior.product_id, func.count(UserBehavior.id).label("hits"))
            .filter(UserBehavior.product_id.in_(cat_ids))
            .group_by(UserBehavior.product_id)
            .order_by(func.count(UserBehavior.id).desc())
            .limit(5)
            .all()
        )
        top_ids = [r.product_id for r in top_raw]
        hit_map = {r.product_id: r.hits for r in top_raw}
        prods = db.query(Product).filter(Product.id.in_(top_ids)).all()
        top_products_info = [
            {"name": p.name[:50], "interactions": hit_map.get(p.id, 0), "rating": float(p.rating or 0)}
            for p in prods
        ]

        purchases = action_breakdown.get("purchase", 0)
        views = action_breakdown.get("view", 0)
        cart_adds = action_breakdown.get("add_to_cart", 0)
        conversion_rate = round(purchases / max(views, 1) * 100, 1)
        engagement = "high" if purchases > 20 else "medium" if purchases > 5 else "low"
        confidence = round(min(0.93, 0.40 + unique_users / 200 + total_events / 5000), 3)

        return {
            "category_analysed": category,
            "products_analysed": len(cat_ids),
            "products_with_data": len(top_raw),
            "total_events_tracked": total_events,
            "unique_users_analysed": unique_users,
            "action_breakdown": action_breakdown,
            "top_products_in_category": top_products_info,
            "purchase_events": purchases,
            "cart_add_events": cart_adds,
            "view_events": views,
            "conversion_rate_pct": conversion_rate,
            "overall_engagement": engagement,
            "confidence_score": confidence,
            "summary": (
                f"{category}: {total_events:,} events, {unique_users} users — "
                f"{purchases} purchases, conversion {conversion_rate}%, engagement: {engagement}."
            ),
        }

    async def _system_wide_analysis(self, db: Session) -> Dict[str, Any]:
        """System-wide fallback."""
        from models.analytics import UserBehavior

        total_events = db.query(func.count(UserBehavior.id)).scalar() or 0
        unique_users = db.query(func.count(func.distinct(UserBehavior.user_id))).scalar() or 0
        action_breakdown = dict(
            db.query(UserBehavior.action, func.count(UserBehavior.id))
            .group_by(UserBehavior.action)
            .all()
        )
        purchases = action_breakdown.get("purchase", 0)
        views = action_breakdown.get("view", 0)
        conversion_rate = round(purchases / max(views, 1) * 100, 1)
        engagement = "high" if purchases > 50 else "medium" if purchases > 10 else "low"
        confidence = round(min(0.92, 0.40 + unique_users / 500 + total_events / 10000), 3)

        return {
            "category_analysed": "all categories",
            "products_analysed": 0,
            "products_with_data": 0,
            "total_events_tracked": total_events,
            "unique_users_analysed": unique_users,
            "action_breakdown": action_breakdown,
            "top_products_in_category": [],
            "purchase_events": purchases,
            "cart_add_events": action_breakdown.get("add_to_cart", 0),
            "view_events": views,
            "conversion_rate_pct": conversion_rate,
            "overall_engagement": engagement,
            "confidence_score": confidence,
            "summary": (
                f"System-wide: {total_events:,} events, {unique_users} users — "
                f"{purchases} purchases, conversion {conversion_rate}%, engagement: {engagement}."
            ),
        }


behavior_analysis_agent = BehaviorAnalysisAgent()
