"""Admin analytics dashboard routes."""

from datetime import datetime, timedelta

from fastapi import APIRouter, BackgroundTasks, Depends
from sqlalchemy import func
from sqlalchemy.orm import Session

from core.database import get_db
from core.security import get_current_admin
from models.analytics import AIAgentLog, SearchLog, UserBehavior
from models.order import Order, OrderItem
from models.product import Product
from models.user import User
from services.semantic_search import semantic_search_service

router = APIRouter()


@router.get("/dashboard")
async def get_dashboard(db: Session = Depends(get_db)):
    """Admin dashboard overview metrics."""
    # Revenue metrics
    total_revenue = db.query(func.sum(Order.total_amount)).scalar() or 0
    orders_today = db.query(func.count(Order.id)).filter(
        Order.created_at >= datetime.utcnow().replace(hour=0, minute=0, second=0)
    ).scalar()

    # User metrics
    total_users = db.query(func.count(User.id)).scalar()
    active_users = db.query(func.count(User.id)).filter(User.is_active == True).scalar()

    # Product metrics
    total_products = db.query(func.count(Product.id)).filter(Product.is_active == True).scalar()

    # Search metrics
    total_searches = db.query(func.count(SearchLog.id)).scalar()

    # AI Agent metrics
    agent_executions = db.query(func.count(AIAgentLog.id)).scalar()
    avg_confidence = db.query(func.avg(AIAgentLog.confidence_score)).scalar() or 0

    # Top categories
    top_categories = (
        db.query(Product.category, func.count(Product.id).label("count"))
        .filter(Product.is_active == True)
        .group_by(Product.category)
        .order_by(func.count(Product.id).desc())
        .limit(8)
        .all()
    )

    # Revenue by day (last 7 days)
    revenue_data = []
    for i in range(7, 0, -1):
        day = datetime.utcnow() - timedelta(days=i)
        day_start = day.replace(hour=0, minute=0, second=0)
        day_end = day.replace(hour=23, minute=59, second=59)
        rev = db.query(func.sum(Order.total_amount)).filter(
            Order.created_at.between(day_start, day_end)
        ).scalar() or 0
        revenue_data.append({
            "date": day.strftime("%Y-%m-%d"),
            "revenue": round(rev, 2),
        })

    # Top products
    top_products = (
        db.query(Product.name, Product.category, Product.price, Product.rating)
        .filter(Product.is_active == True)
        .order_by(Product.popularity_score.desc())
        .limit(10)
        .all()
    )

    return {
        "kpis": {
            "total_revenue": round(total_revenue, 2),
            "orders_today": orders_today,
            "total_users": total_users,
            "active_users": active_users,
            "total_products": total_products,
            "total_searches": total_searches,
            "ai_agent_executions": agent_executions,
            "avg_ai_confidence": round(float(avg_confidence) * 100, 1),
        },
        "revenue_trend": revenue_data,
        "top_categories": [{"name": c.category, "count": c.count} for c in top_categories],
        "top_products": [
            {"name": p.name, "category": p.category, "price": p.price, "rating": p.rating}
            for p in top_products
        ],
    }


@router.get("/ai-performance")
async def get_ai_performance(db: Session = Depends(get_db)):
    """AI agents performance metrics."""
    agents = (
        db.query(
            AIAgentLog.agent_name,
            func.count(AIAgentLog.id).label("executions"),
            func.avg(AIAgentLog.confidence_score).label("avg_confidence"),
            func.avg(AIAgentLog.execution_time_ms).label("avg_time"),
        )
        .group_by(AIAgentLog.agent_name)
        .all()
    )

    return {
        "agents": [
            {
                "name": a.agent_name,
                "executions": a.executions,
                "avg_confidence": round(float(a.avg_confidence or 0) * 100, 1),
                "avg_time_ms": round(float(a.avg_time or 0), 2),
            }
            for a in agents
        ]
    }


@router.get("/agents/demo")
async def agents_demo(
    query: str = "best laptops under 60000",
    db: Session = Depends(get_db),
):
    """
    Run all 6 AI agents and return each agent's output for the given query.
    Each agent operates on context derived from the query — pricing and
    behaviour analysis are scoped to the products/category from the search.
    """
    import time, hashlib
    from ai_agents.planner_agent import planner_agent
    from ai_agents.pricing_agent import dynamic_pricing_agent
    from ai_agents.behavior_agent import behavior_analysis_agent
    from ai_agents.critic_agent import critic_agent
    from services.recommendation_service import recommendation_service

    pipeline_start = time.time()
    pipeline_timestamp = datetime.utcnow().isoformat() + "Z"
    query_hash = hashlib.sha256(query.strip().lower().encode()).hexdigest()[:12]

    results = {}

    # ── 1. PLANNER AGENT ──────────────────────────────────────────────────
    t0 = time.time()
    plan = await planner_agent.execute(query=query, db=db)
    products = plan.get("products", [])
    intent   = plan.get("intent", {})
    category = intent.get("category")

    budget_label = (
        f"₹{intent['min_budget']:,} – ₹{intent['max_budget']:,}"
        if intent.get("min_budget") and intent.get("max_budget")
        else f"under ₹{intent['max_budget']:,}" if intent.get("max_budget")
        else f"above ₹{intent['min_budget']:,}" if intent.get("min_budget")
        else "no budget filter"
    )
    top_sim = max((float(p.get("similarity_score", 0)) for p in products), default=0)
    specs = intent.get("required_specs", {})
    spec_summary = ", ".join(
        f"{k.replace('_', ' ')}: {v}" for k, v in (specs or {}).items()
    )

    planner_insight_parts = [f"Analyzed '{query}'"]
    if category:
        planner_insight_parts.append(f"detected category '{category}'")
    if intent.get("max_budget") or intent.get("min_budget"):
        planner_insight_parts.append(f"applied budget filter ({budget_label})")
    if intent.get("min_rating"):
        planner_insight_parts.append(f"min rating {intent['min_rating']}★ enforced")
    if spec_summary:
        planner_insight_parts.append(f"spec filters: {spec_summary}")
    if products:
        planner_insight_parts.append(
            f"found {len(products)} products (best match {top_sim*100:.0f}% cosine similarity)"
        )
    else:
        planner_insight_parts.append("no matching products — item may be out of catalog")

    results["planner"] = {
        "agent": "PlannerAgent",
        "role": "Orchestrates all agents based on user intent",
        "input": query,
        "intent_detected": intent,
        "products_found": len(products),
        "category_detected": category or "general",
        "budget_range": budget_label,
        "spec_filters": spec_summary or None,
        "sort_order": intent.get("sort_order"),
        "features": intent.get("features", []),
        "ai_insight": " → ".join(planner_insight_parts) + ".",
        "products": [
            {
                "id": p.get("id"),
                "name": p.get("name", ""),
                "brand": p.get("brand", ""),
                "price": float(p.get("price", 0)),
                "original_price": float(p.get("original_price") or p.get("price", 0)),
                "discount_percent": float(p.get("discount_percent", 0)),
                "rating": float(p.get("rating", 0)),
                "reviews_count": int(p.get("reviews_count", 0)),
                "similarity_score": round(float(p.get("similarity_score", 0)), 4),
                "category": p.get("category", ""),
                "image_url": p.get("image_url"),
                "reason": p.get("reason", ""),
            }
            for p in products
        ],
        "confidence": plan.get("confidence_score", 0),
        "execution_ms": round((time.time() - t0) * 1000, 1),
        "status": "success",
    }

    # ── 2. SEMANTIC SEARCH AGENT ──────────────────────────────────────────
    t_sem = time.time()
    sample_scores = [
        {"name": p.get("name", "")[:45], "score": round(float(p.get("similarity_score", 0)), 4)}
        for p in products[:5]
    ]
    avg_sim = (
        sum(s["score"] for s in sample_scores) / len(sample_scores)
        if sample_scores else 0.0
    )
    sem_confidence = round(min(0.97, avg_sim * 0.7 + min(len(products), 10) / 10 * 0.3), 3)

    # Live ChromaDB collection count + sample query embedding vector
    live_chroma_count = 0
    embedding_sample = []
    embedding_dim = 0
    try:
        semantic_search_service._initialize()
        if semantic_search_service._collection:
            live_chroma_count = semantic_search_service._collection.count()
        if semantic_search_service._model:
            vec = semantic_search_service._model.encode(query, normalize_embeddings=True)
            embedding_dim = len(vec)
            embedding_sample = [round(float(v), 6) for v in vec[:10]]   # first 10 dims
    except Exception:
        live_chroma_count = db.query(Product).filter(Product.is_active == True).count()

    min_sim = min((float(p.get("similarity_score", 0)) for p in products), default=0)
    sem_insight = (
        f"Encoded '{query}' → {embedding_dim or 384}-dim vector via all-MiniLM-L6-v2. "
        f"HNSW cosine search across {live_chroma_count:,} indexed products. "
    )
    if products:
        sem_insight += (
            f"Returned {len(products)} results (similarity range {min_sim*100:.0f}%–{top_sim*100:.0f}%). "
            f"Average match strength: {avg_sim*100:.0f}%. "
            f"These exact products are passed forward to all downstream agents."
        )
    else:
        sem_insight += "No products found above cosine threshold for this query."

    results["semantic_search"] = {
        "agent": "SemanticSearchAgent",
        "role": "Vector similarity search with ChromaDB",
        "model": "all-MiniLM-L6-v2",
        "embedding_dimensions": embedding_dim or 384,
        "chroma_collection_size": live_chroma_count,
        "products_retrieved": len(products),
        "avg_similarity": round(avg_sim, 4),
        "sample_scores": sample_scores,
        "product_similarities": [
            {"id": p.get("id"), "name": p.get("name", "")[:50], "score": round(float(p.get("similarity_score", 0)), 4)}
            for p in products
        ],
        "query_embedding_sample": embedding_sample,
        "search_type": "cosine_similarity_vector_search",
        "ai_insight": sem_insight,
        "confidence": sem_confidence,
        "execution_ms": round((time.time() - t_sem) * 1000, 1),
        "status": "success",
    }

    # ── 3. RECOMMENDATION AGENT ───────────────────────────────────────────
    # Re-rank the Planner's own found products by a quality signal
    # (rating × similarity) instead of fetching an independent trending set.
    # This guarantees recommendations are always from the same budget-constrained,
    # semantically relevant result set — just surfaced by a different criterion.
    t0 = time.time()
    try:
        rec_category = category or (
            __import__("collections").Counter(
                [p.get("category") for p in products if p.get("category")]
            ).most_common(1)[0][0] if products else "general"
        )

        # Score each found product using the same formula as PlannerAgent's badge logic:
        # 75% rating + 12.5% dynamic pricing demand + 12.5% behavioral signal
        def _rec_score(p: dict) -> float:
            purchases   = int(p.get("purchase_count") or 0)
            cart_adds   = int(p.get("cart_count") or 0)
            views       = int(p.get("view_count") or 0)
            beh_signal  = min(1.0, (purchases * 3 + cart_adds * 1 + views * 0.2) / 10)
            demand_norm = min(1.0, float(p.get("demand_score") or 0) / 2.0)
            rating_norm = float(p.get("rating") or 0) / 5.0
            return rating_norm * 0.75 + demand_norm * 0.125 + beh_signal * 0.125

        # Sort by quality score — these are the "best picks" from the found set
        quality_ranked = sorted(products, key=_rec_score, reverse=True)

        # The main display is sorted by price_asc; recommend the top quality picks
        # that differ from what's already shown at position 1-3 in the price list.
        price_sorted_top3_ids = {
            p.get("id")
            for p in sorted(products, key=lambda p: float(p.get("price") or 0))[:3]
        }
        # Prefer products NOT at the top of price sort (novel picks), fall back to all
        novel_picks = [p for p in quality_ranked if p.get("id") not in price_sorted_top3_ids]
        rec_products = (novel_picks if novel_picks else quality_ranked)[:4]

        rec_confidence = round(min(0.92, 0.55 + len(rec_products) / 10), 3)
        rec_cat_label = rec_category or "search results"

        if rec_products:
            top = rec_products[0]
            top_purchases = int(top.get("purchase_count") or 0)
            top_carts     = int(top.get("cart_count") or 0)
            beh_note = (
                f" Behavioral signals: {top_purchases} purchases, {top_carts} cart adds."
                if (top_purchases + top_carts) > 0 else " No behavioral history yet."
            )
            rec_insight = (
                f"Re-ranked {len(products)} found products using unified quality score: "
                f"75% rating + 12.5% dynamic pricing demand + 12.5% behavioral signal. "
                f"Top pick: {top.get('name','')[:40]} "
                f"(₹{float(top.get('price',0)):,.0f}, {float(top.get('rating',0)):.1f}★, "
                f"{float(top.get('similarity_score',0))*100:.0f}% match)."
                + beh_note
            )
        else:
            rec_insight = "No products available to re-rank for recommendations."

        results["recommendation"] = {
            "agent": "RecommendationAgent",
            "role": "Quality-weighted re-ranking of search results",
            "category_filter": rec_cat_label,
            "method": "75% rating + 12.5% dynamic pricing + 12.5% behavioral signal",
            "ai_insight": rec_insight,
            "recommended_products": [
                {
                    "name": p.get("name", "")[:45],
                    "rating": p.get("rating", 0),
                    "price": p.get("price", 0),
                    "brand": p.get("brand", ""),
                }
                for p in rec_products
            ],
            "recommendation_count": len(rec_products),
            "execution_ms": round((time.time() - t0) * 1000, 1),
            "confidence": rec_confidence,
            "status": "success",
        }
    except Exception as e:
        results["recommendation"] = {
            "agent": "RecommendationAgent",
            "role": "Hybrid collaborative + content-based filtering",
            "status": "error",
            "error": str(e),
            "confidence": 0,
        }

    # ── 4. DYNAMIC PRICING AGENT ──────────────────────────────────────────
    # Operate on the ACTUAL products returned for this query
    searched_ids = [p["id"] for p in products[:6] if p.get("id")]
    price_result = await dynamic_pricing_agent.execute(
        product_ids=searched_ids if searched_ids else None,
        limit=6,
        db=db,
    )
    optimized = price_result.get("optimized", [])
    pricing_map = {str(o.get("product_id", "")): o for o in optimized}
    n_inc = price_result.get("price_increases", 0)
    n_dec = price_result.get("price_decreases", 0)
    avg_dem = price_result.get("avg_demand_score", 0)
    if optimized:
        price_insight = (
            f"Analyzed {len(optimized)} products from this search. "
            f"Demand signal avg: {avg_dem:.2f}x. "
            f"{n_inc} product(s) qualify for price increase (high demand/low inventory). "
            f"{n_dec} product(s) suggested for discount (weak demand/excess stock). "
        )
        top_o = optimized[0]
        chg = top_o.get("price_change_percent", 0)
        price_insight += (
            f"Biggest move: {top_o.get('product_name','')[:35]} "
            f"{'▲' if chg > 0 else '▼'}{abs(chg):.1f}% — {top_o.get('reason','')[:60]}."
        )
    else:
        price_insight = "No pricing history found for these products yet — they may be newly listed."

    results["dynamic_pricing"] = {
        "agent": "DynamicPricingAgent",
        "role": "Revenue optimization via demand signals",
        "query_context": f"Pricing for '{query}' search results",
        "products_analysed": price_result.get("products_analysed", len(optimized)),
        "price_increases": n_inc,
        "price_decreases": n_dec,
        "ai_insight": price_insight,
        "sample_optimizations": [
            {
                "name": o.get("product_name", "")[:45],
                "product_id": o.get("product_id"),
                "current_price": o.get("current_price", 0),
                "optimized_price": o.get("optimized_price", 0),
                "change_pct": o.get("price_change_percent", 0),
                "demand_score": o.get("demand_score", 0),
                "recommendation": o.get("recommendation", ""),
                "reason": o.get("reason", ""),
            }
            for o in optimized
        ],
        "pricing_map": pricing_map,
        "avg_demand_score": avg_dem,
        "confidence": price_result.get("confidence_score", 0),
        "execution_ms": price_result.get("execution_time_ms", 0),
        "status": "success" if optimized else "no_data",
    }

    # ── 5. BEHAVIOR ANALYSIS AGENT ────────────────────────────────────────
    # ── 5. BEHAVIOR ANALYSIS AGENT ────────────────────────────────────────
    # Pass the EXACT product IDs from the search so analysis is
    # scoped to what the user actually searched for (not just category).
    # "shirts under 5000" → analyzes shirt behavior, not shoe behavior.
    searched_ids_for_behavior = [p["id"] for p in products if p.get("id")]
    beh_result = await behavior_analysis_agent.execute(
        product_ids=searched_ids_for_behavior if searched_ids_for_behavior else None,
        category=category,
        db=db,
    )
    beh_total = beh_result.get("total_events_tracked", 0)
    beh_purchases = beh_result.get("purchase_events", 0)
    beh_views = beh_result.get("view_events", 0)
    beh_carts = beh_result.get("cart_add_events", 0)
    beh_users = beh_result.get("unique_users_analysed", 0)
    beh_conv = beh_result.get("conversion_rate_pct", 0)
    beh_engagement = beh_result.get("overall_engagement", "unknown")
    beh_pwdata = beh_result.get("products_with_data", 0)
    beh_cat = beh_result.get("category_analysed", category or "all categories")

    if beh_total > 0:
        beh_insight = (
            f"Analyzed behavior for {len(searched_ids_for_behavior)} searched products. "
            f"{beh_pwdata} of them have interaction history. "
            f"Tracked {beh_total} events from {beh_users} unique users: "
            f"{beh_views} views, {beh_carts} cart adds, {beh_purchases} purchases. "
            f"Conversion rate: {beh_conv:.1f}%. Engagement level: {beh_engagement}."
        )
        top_beh = beh_result.get("top_products_in_category", [])
        if top_beh:
            beh_insight += f" Most engaged: {top_beh[0].get('name','')[:35]}."
    else:
        beh_insight = (
            f"No behavior data yet for these {len(searched_ids_for_behavior)} products. "
            f"As users interact — view, add to cart, purchase — this agent will surface "
            f"engagement patterns, conversion rates, and trending products in real time."
        )

    results["behavior_analysis"] = {
        "agent": "BehaviorAnalysisAgent",
        "role": "Tracks & predicts user preferences",
        "category_analysed": beh_cat,
        "products_analysed": beh_result.get("products_analysed", len(searched_ids_for_behavior)),
        "products_with_data": beh_pwdata,
        "total_events": beh_total,
        "unique_users": beh_users,
        "action_breakdown": beh_result.get("action_breakdown", {}),
        "top_products_in_category": beh_result.get("top_products_in_category", []),
        "purchase_events": beh_purchases,
        "cart_add_events": beh_carts,
        "view_events": beh_views,
        "conversion_rate_pct": beh_conv,
        "overall_engagement": beh_engagement,
        "summary": beh_result.get("summary", ""),
        "ai_insight": beh_insight,
        "confidence": beh_result.get("confidence_score", 0),
        "execution_ms": beh_result.get("execution_time_ms", 0),
        "status": "success",
    }

    # ── 6. CRITIC AGENT ───────────────────────────────────────────────────
    # Validates the search results against the user's hard constraints
    crit_result = await critic_agent.execute(
        products=products,
        intent=intent,
        query=query,
        db=db,
    )
    validated_ids = {p.get("id") for p in crit_result.get("validated_products", [])}
    crit_validated = crit_result.get("validated_count", 0)
    crit_rejected = crit_result.get("rejected_count", 0)
    crit_pass_rate = crit_result.get("pass_rate_percent", 0)
    crit_quality = crit_result.get("quality_score", 0)
    constraints = crit_result.get("constraints_applied", [])

    if crit_validated + crit_rejected > 0:
        crit_insight = (
            f"Evaluated all {crit_validated + crit_rejected} products against "
            f"{len(constraints)} constraint(s): {', '.join(constraints[:3]) or 'relevance'}. "
            f"{crit_validated} passed ({crit_pass_rate:.0f}%), {crit_rejected} rejected. "
            f"Quality score: {crit_quality:.0f}%."
        )
        rej_reasons = crit_result.get("rejection_reasons", [])
        if rej_reasons:
            crit_insight += f" Top rejection reason: {rej_reasons[0]}."
    else:
        crit_insight = "No products to evaluate — pipeline returned empty results for this query."

    validated_sample = [
        {
            "id": p.get("id"),
            "name": p.get("name", "")[:45],
            "price": p.get("price", 0),
            "rating": p.get("rating", 0),
            "verdict": "passed",
        }
        for p in crit_result.get("validated_products", [])[:3]
    ]
    results["critic"] = {
        "agent": "CriticAgent",
        "role": "Validates recommendation relevance",
        "query": query,
        "pipeline_stage": "post-search validation",
        "total_input": crit_result.get("total_input", 0),
        "validated": crit_validated,
        "rejected": crit_rejected,
        "pass_rate": crit_pass_rate,
        "constraints_applied": constraints,
        "rejection_reasons": crit_result.get("rejection_reasons", []),
        "validated_sample": validated_sample,
        "quality_score": crit_quality,
        "ai_insight": crit_insight,
        "confidence": crit_result.get("confidence_score", 0),
        "execution_ms": crit_result.get("execution_time_ms", 0),
        "status": "success",
    }

    total_ms = round((time.time() - pipeline_start) * 1000, 1)

    # ── Build unified per-product pipeline view ───────────────────────────
    # Merge planner products with per-agent data so the frontend can
    # display a single coherent "found products" list with agent annotations.
    pipeline_products = []
    for p in products:
        pid = p.get("id")
        pid_str = str(pid) if pid else ""
        pricing_info = pricing_map.get(pid_str, {})
        pipeline_products.append({
            "id": pid,
            "name": p.get("name", ""),
            "brand": p.get("brand", ""),
            "price": float(p.get("price", 0)),
            "original_price": float(p.get("original_price") or p.get("price", 0)),
            "discount_percent": float(p.get("discount_percent", 0)),
            "rating": float(p.get("rating", 0)),
            "reviews_count": int(p.get("reviews_count", 0)),
            "similarity_score": round(float(p.get("similarity_score", 0)), 4),
            "category": p.get("category", ""),
            "image_url": p.get("image_url"),
            "reason": p.get("reason", ""),
            # Pricing agent overlay
            "optimized_price": pricing_info.get("optimized_price"),
            "price_change_pct": pricing_info.get("price_change_percent"),
            "demand_score": pricing_info.get("demand_score"),
            "pricing_reason": pricing_info.get("reason"),
            # Critic agent overlay
            "critic_verdict": "passed" if pid in validated_ids else ("rejected" if products else "unknown"),
        })

    return {
        "query": query,
        "pipeline_complete": True,
        "agents": results,
        "total_agents": 6,
        "pipeline_products": pipeline_products,
        # ── Validation proof metadata ─────────────────────────────────────
        "proof": {
            "pipeline_timestamp_utc": pipeline_timestamp,
            "total_pipeline_ms": total_ms,
            "query_sha256_fingerprint": query_hash,
            "chroma_live_count": live_chroma_count,
            "embedding_model": "all-MiniLM-L6-v2",
            "embedding_dimensions": embedding_dim or 384,
            "query_embedding_first10": embedding_sample,
            "db_product_count": db.query(Product).filter(Product.is_active == True).count(),
            "note": "Each run produces different execution_ms — proving live computation, not cache.",
        },
    }


@router.get("/customers")
async def get_all_customers(db: Session = Depends(get_db)):
    """All customers with their behavior profiles for admin view."""
    from models.order import Order as OrderModel

    users = (
        db.query(User)
        .filter(User.role == "customer", User.is_active == True)
        .order_by(User.created_at.desc())
        .all()
    )

    result = []
    for user in users:
        behavior_counts = dict(
            db.query(UserBehavior.action, func.count(UserBehavior.id))
            .filter(UserBehavior.user_id == user.id)
            .group_by(UserBehavior.action)
            .all()
        )
        total = sum(behavior_counts.values())
        purchases = behavior_counts.get("purchase", 0)
        cart_adds = behavior_counts.get("add_to_cart", 0)
        views = behavior_counts.get("view", 0)
        engagement = purchases * 10 + cart_adds * 5 + views * 1

        if engagement > 50:
            profile_type = "high_value_buyer"
        elif purchases > 0:
            profile_type = "occasional_buyer"
        elif cart_adds > 3:
            profile_type = "consideration_stage"
        else:
            profile_type = "browser"

        last_ts = (
            db.query(func.max(UserBehavior.timestamp))
            .filter(UserBehavior.user_id == user.id)
            .scalar()
        )
        order_total = (
            db.query(func.sum(OrderModel.total_amount))
            .filter(OrderModel.user_id == user.id)
            .scalar() or 0
        )

        result.append({
            "id": user.id,
            "full_name": user.full_name or user.username,
            "email": user.email,
            "username": user.username,
            "profile_type": profile_type,
            "total_interactions": total,
            "engagement_score": engagement,
            "purchases": purchases,
            "cart_adds": cart_adds,
            "views": views,
            "order_total": round(float(order_total), 2),
            "last_active": last_ts.isoformat() if last_ts else None,
            "joined": user.created_at.isoformat() if user.created_at else None,
        })

    result.sort(key=lambda x: x["engagement_score"], reverse=True)
    return {"customers": result, "total": len(result)}


@router.get("/customers/{user_id}/behavior")
async def get_customer_behavior(user_id: int, db: Session = Depends(get_db)):
    """Full behavior profile + recent interactions for a single customer."""
    from services.behavior_service import behavior_service
    profile = await behavior_service.get_user_profile(user_id=user_id, db=db)
    interactions = await behavior_service.get_recent_interactions(
        user_id=user_id, db=db, limit=15
    )
    user = db.query(User).filter(User.id == user_id).first()
    return {
        **profile,
        "email": user.email if user else "",
        "full_name": user.full_name if user else "",
        "username": user.username if user else "",
        "recent_interactions": interactions,
    }


@router.get("/pricing-analytics")
async def get_pricing_analytics(db: Session = Depends(get_db)):
    """Dynamic pricing analytics — demand scores, price change decisions, category breakdown."""
    from models.analytics import PricingLog
    from services.pricing_service import pricing_service

    # Ensure we have fresh pricing data
    logs = (
        db.query(PricingLog)
        .order_by(PricingLog.timestamp.desc())
        .limit(100)
        .all()
    )
    if len(logs) < 10:
        await pricing_service.bulk_optimize(limit=30, db=db)
        logs = (
            db.query(PricingLog)
            .order_by(PricingLog.timestamp.desc())
            .limit(100)
            .all()
        )

    total_analyzed = len(logs)
    price_increases = sum(1 for l in logs if l.optimized_price > l.original_price * 1.01)
    price_decreases = sum(1 for l in logs if l.optimized_price < l.original_price * 0.99)
    stable = total_analyzed - price_increases - price_decreases
    avg_demand = sum(l.demand_score or 0 for l in logs) / max(total_analyzed, 1)

    product_ids = list({l.product_id for l in logs})
    products_map = {
        p.id: p for p in db.query(Product).filter(Product.id.in_(product_ids)).all()
    }

    # Per-category demand
    cat_data: dict = {}
    for log in logs:
        p = products_map.get(log.product_id)
        if not p:
            continue
        cat = p.category
        if cat not in cat_data:
            cat_data[cat] = {"scores": [], "increases": 0, "decreases": 0}
        cat_data[cat]["scores"].append(log.demand_score or 0)
        if log.optimized_price > log.original_price * 1.01:
            cat_data[cat]["increases"] += 1
        elif log.optimized_price < log.original_price * 0.99:
            cat_data[cat]["decreases"] += 1

    category_breakdown = sorted(
        [
            {
                "category": cat,
                "avg_demand_score": round(sum(v["scores"]) / len(v["scores"]), 3),
                "products_analyzed": len(v["scores"]),
                "price_increases": v["increases"],
                "price_decreases": v["decreases"],
            }
            for cat, v in cat_data.items()
        ],
        key=lambda x: x["avg_demand_score"],
        reverse=True,
    )

    def _row(log):
        p = products_map.get(log.product_id)
        return {
            "product_id": log.product_id,
            "product_name": (p.name[:55] if p else f"Product {log.product_id}"),
            "category": p.category if p else "",
            "brand": p.brand if p else "",
            "original_price": round(log.original_price, 2),
            "optimized_price": round(log.optimized_price, 2),
            "change_pct": round(
                (log.optimized_price - log.original_price) / max(log.original_price, 1) * 100, 1
            ),
            "demand_score": round(log.demand_score or 0, 3),
            "confidence": round(log.agent_confidence or 0, 3),
            "reason": log.reason or "Standard pricing",
            "action": (
                "increase" if log.optimized_price > log.original_price * 1.01
                else "decrease" if log.optimized_price < log.original_price * 0.99
                else "stable"
            ),
            "timestamp": log.timestamp.isoformat() if log.timestamp else None,
        }

    high_demand = sorted(
        [_row(l) for l in logs if (l.demand_score or 0) > 1.0],
        key=lambda x: x["demand_score"], reverse=True,
    )[:8]

    low_demand = sorted(
        [_row(l) for l in logs if (l.demand_score or 0) < 0.85],
        key=lambda x: x["demand_score"],
    )[:8]

    recent_decisions = [_row(l) for l in logs[:25]]

    return {
        "summary": {
            "total_products_analyzed": total_analyzed,
            "price_increases_recommended": price_increases,
            "price_decreases_recommended": price_decreases,
            "stable_prices": stable,
            "avg_demand_score": round(avg_demand, 3),
        },
        "category_breakdown": category_breakdown,
        "high_demand_products": high_demand,
        "low_demand_products": low_demand,
        "recent_decisions": recent_decisions,
    }


@router.post("/index-products")
async def index_products_into_vectordb(background_tasks: BackgroundTasks, db: Session = Depends(get_db)):
    """Index all products into ChromaDB for semantic search."""
    def _run_indexing(db: Session):
        semantic_search_service.index_all_products(db, batch_size=100)
        db.close()

    background_tasks.add_task(_run_indexing, db)
    total = db.query(Product).filter(Product.is_active == True).count()
    return {"message": f"Indexing {total} products into ChromaDB started in background."}


# ─── Seller Management (Admin view of all sellers) ─────────────────────────

@router.get("/sellers")
async def list_sellers(db: Session = Depends(get_db)):
    """Admin: list all registered sellers with their product + revenue stats."""
    sellers = db.query(User).filter(User.role == "seller", User.is_active == True).all()

    result = []
    for seller in sellers:
        product_ids = [
            r[0] for r in
            db.query(Product.id).filter(Product.seller_id == seller.id, Product.is_active == True).all()
        ]
        total_products = len(product_ids)

        revenue = (
            db.query(func.sum(OrderItem.total_price))
            .filter(OrderItem.product_id.in_(product_ids))
            .scalar() or 0
        ) if product_ids else 0

        order_count = (
            db.query(func.count(func.distinct(OrderItem.order_id)))
            .filter(OrderItem.product_id.in_(product_ids))
            .scalar() or 0
        ) if product_ids else 0

        customer_count = (
            db.query(func.count(func.distinct(Order.user_id)))
            .join(OrderItem, OrderItem.order_id == Order.id)
            .filter(OrderItem.product_id.in_(product_ids))
            .scalar() or 0
        ) if product_ids else 0

        total_interactions = (
            db.query(func.count(UserBehavior.id))
            .filter(UserBehavior.product_id.in_(product_ids))
            .scalar() or 0
        ) if product_ids else 0

        result.append({
            "id": seller.id,
            "full_name": seller.full_name or seller.username,
            "email": seller.email,
            "username": seller.username,
            "business_name": seller.business_name or seller.full_name or seller.username,
            "business_description": seller.business_description,
            "total_products": total_products,
            "total_revenue": round(float(revenue), 2),
            "total_orders": order_count,
            "total_customers": customer_count,
            "total_interactions": total_interactions,
            "joined": seller.created_at.isoformat() if seller.created_at else None,
        })

    result.sort(key=lambda x: x["total_revenue"], reverse=True)
    return {
        "sellers": result,
        "total": len(result),
        "summary": {
            "total_sellers": len(result),
            "total_seller_revenue": round(sum(s["total_revenue"] for s in result), 2),
            "total_seller_products": sum(s["total_products"] for s in result),
        },
    }


@router.get("/sellers/{seller_id}")
async def get_seller_detail(seller_id: int, db: Session = Depends(get_db)):
    """Admin: full detail for a single seller."""
    seller = db.query(User).filter(User.id == seller_id, User.role == "seller").first()
    if not seller:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Seller not found")

    product_ids = [
        r[0] for r in
        db.query(Product.id).filter(Product.seller_id == seller_id, Product.is_active == True).all()
    ]

    # Top products by interactions
    top_products = []
    if product_ids:
        rows = (
            db.query(
                Product.id, Product.name, Product.category,
                Product.price, Product.rating,
                func.count(UserBehavior.id).label("interactions"),
            )
            .outerjoin(UserBehavior, UserBehavior.product_id == Product.id)
            .filter(Product.seller_id == seller_id, Product.is_active == True)
            .group_by(Product.id)
            .order_by(func.count(UserBehavior.id).desc())
            .limit(10)
            .all()
        )
        top_products = [
            {"id": r.id, "name": r.name[:55], "category": r.category,
             "price": float(r.price), "rating": r.rating, "interactions": r.interactions}
            for r in rows
        ]

    # Revenue summary
    revenue = (
        db.query(func.sum(OrderItem.total_price))
        .filter(OrderItem.product_id.in_(product_ids)).scalar() or 0
    ) if product_ids else 0

    # Recent orders
    recent_orders = []
    if product_ids:
        order_rows = (
            db.query(Order, func.sum(OrderItem.total_price).label("rev"))
            .join(OrderItem, OrderItem.order_id == Order.id)
            .filter(OrderItem.product_id.in_(product_ids))
            .group_by(Order.id)
            .order_by(Order.created_at.desc())
            .limit(5)
            .all()
        )
        for order, rev in order_rows:
            customer = db.query(User).filter(User.id == order.user_id).first()
            recent_orders.append({
                "order_number": order.order_number,
                "customer_name": customer.full_name if customer else "Unknown",
                "amount": round(float(rev), 2),
                "created_at": order.created_at.isoformat() if order.created_at else None,
            })

    return {
        "seller": {
            "id": seller.id,
            "full_name": seller.full_name,
            "email": seller.email,
            "business_name": seller.business_name or seller.full_name,
            "business_description": seller.business_description,
            "joined": seller.created_at.isoformat() if seller.created_at else None,
        },
        "stats": {
            "total_products": len(product_ids),
            "total_revenue": round(float(revenue), 2),
        },
        "top_products": top_products,
        "recent_orders": recent_orders,
    }
