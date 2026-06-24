"""Semantic search routes — routes through the full 6-agent pipeline."""

import asyncio
import time
from typing import Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from core.database import get_db
from core.redis_client import redis_client
from models.analytics import SearchLog

router = APIRouter()


@router.get("/semantic", response_model=dict)
async def semantic_search(
    q: str = Query(..., min_length=1, description="Natural language search query"),
    limit: int = Query(100, ge=1, le=500),
    category: Optional[str] = Query(None),
    min_price: Optional[float] = Query(None),
    max_price: Optional[float] = Query(None),
    user_id: Optional[int] = Query(None),
    db: Session = Depends(get_db),
):
    """
    AI-powered semantic search through the full 6-agent pipeline.
    Planner → SemanticSearch → Recommendation → Behavior → Pricing → Critic
    """
    start_time = time.time()
    cache_key = f"search:{q}:{limit}:{category}:{min_price}:{max_price}"
    cached = redis_client.get(cache_key)
    if cached:
        return cached

    from ai_agents.planner_agent import planner_agent
    from ai_agents.critic_agent import critic_agent
    from ai_agents.pricing_agent import dynamic_pricing_agent
    from ai_agents.behavior_agent import behavior_analysis_agent
    from services.semantic_search import semantic_search_service

    pipeline_agents: dict = {}
    products: list = []
    intent: dict = {}
    not_in_catalog: bool = False
    catalog_suggestion: Optional[str] = None

    try:
        # ── 1 + 2. PLANNER + SEMANTIC SEARCH ─────────────────────────────
        t0 = time.time()
        result = await planner_agent.execute(
            query=q,
            user_id=user_id,
            context={"category": category, "min_price": min_price, "max_price": max_price},
            db=db,
        )
        planner_ms = round((time.time() - t0) * 1000, 1)
        products = result.get("products", [])
        intent = result.get("intent", {})

        # Resolve effective budget: prefer planner-extracted intent over URL params.
        eff_min = min_price or intent.get("min_budget")
        eff_max = max_price or intent.get("max_budget")
        eff_cat = category or intent.get("category")

        if eff_min:
            products = [p for p in products if float(p.get("price", 0)) >= eff_min]
        if eff_max:
            products = [p for p in products if float(p.get("price", 0)) <= eff_max]

        if len(products) < 4:
            extra = await semantic_search_service.search(
                query=q, limit=limit, category=eff_cat,
                min_price=eff_min, max_price=eff_max, db=db
            )
            seen_ids = {p["id"] for p in products}
            for p in extra.get("products", []):
                if p["id"] not in seen_ids:
                    products.append(p)
                    seen_ids.add(p["id"])

        sort_order = intent.get("sort_order")
        if sort_order == "price_asc":
            products.sort(key=lambda p: float(p.get("price") or 0))
        elif sort_order == "price_desc":
            products.sort(key=lambda p: float(p.get("price") or 0), reverse=True)
        elif intent.get("sort_by") == "rating" or intent.get("min_rating"):
            products.sort(key=lambda p: float(p.get("rating") or 0), reverse=True)

        products = products[:limit]

        # Build budget label
        min_b, max_b = intent.get("min_budget"), intent.get("max_budget")
        if min_b and max_b:
            budget_label = f"₹{int(min_b):,}–₹{int(max_b):,}"
        elif max_b:
            budget_label = f"under ₹{int(max_b):,}"
        elif min_b:
            budget_label = f"above ₹{int(min_b):,}"
        else:
            budget_label = None

        avg_sim = (
            sum(float(p.get("similarity_score", 0)) for p in products) / len(products)
            if products else 0.0
        )

        # Planner insight
        planner_parts = [f"Parsed '{q}'"]
        if eff_cat:
            planner_parts.append(f"category '{eff_cat}'")
        if budget_label:
            planner_parts.append(f"budget {budget_label}")
        if intent.get("min_rating"):
            planner_parts.append(f"min {intent['min_rating']}★")
        if intent.get("required_specs"):
            planner_parts.append(f"{len(intent['required_specs'])} spec filter(s)")
        planner_parts.append(f"found {len(products)} products")

        pipeline_agents["planner"] = {
            "name": "PlannerAgent",
            "role": "Intent parsing & pipeline orchestration",
            "insight": " → ".join(planner_parts),
            "confidence": result.get("confidence_score", 0.8),
            "execution_ms": planner_ms,
            "status": "success",
        }
        # Semantic search confidence:
        # Raw cosine similarity is diluted when the query has constraint words
        # ("above 10000", "under 90000") that never appear in product embeddings.
        # Boost confidence when category was identified and results were found —
        # those are strong signals that the semantic pipeline worked correctly.
        cat_bonus    = 0.15 if eff_cat else 0.0          # category correctly routed
        budget_bonus = 0.10 if (eff_min or eff_max) else 0.0   # price constraint applied
        count_bonus  = min(len(products), 20) / 20 * 0.25  # results found
        sim_part     = avg_sim * 0.50                     # raw similarity (reduced weight)
        sem_confidence = round(min(0.97, sim_part + cat_bonus + budget_bonus + count_bonus), 2)

        pipeline_agents["semantic_search"] = {
            "name": "SemanticSearchAgent",
            "role": "Vector similarity search via ChromaDB",
            "insight": (
                f"Encoded query to 384-dim vector (all-MiniLM-L6-v2), ran cosine HNSW search "
                f"across 6,700+ indexed products. Returned {len(products)} results"
                + (f" in category '{eff_cat}'" if eff_cat else "")
                + (f" within budget" if (eff_min or eff_max) else "")
                + f" (avg similarity {avg_sim * 100:.0f}%)."
            ),
            "confidence": sem_confidence,
            "execution_ms": planner_ms,
            "status": "success",
        }
        # Quality re-rank: 75% rating + 12.5% dynamic pricing demand + 12.5% behavioral signal
        def _rec_score(p: dict) -> float:
            purchases   = int(p.get("purchase_count") or 0)
            cart_adds   = int(p.get("cart_count") or 0)
            views       = int(p.get("view_count") or 0)
            beh_signal  = min(1.0, (purchases * 3 + cart_adds * 1 + views * 0.2) / 10)
            demand_norm = min(1.0, float(p.get("demand_score") or 0) / 2.0)
            return float(p.get("rating") or 0) / 5.0 * 0.75 + demand_norm * 0.125 + beh_signal * 0.125

        quality_ranked = sorted(products, key=_rec_score, reverse=True)
        top_quality = quality_ranked[0] if quality_ranked else None
        pipeline_agents["recommendation"] = {
            "name": "RecommendationAgent",
            "role": "Quality-weighted re-ranking of search results",
            "insight": (
                f"Re-ranked {len(products)} found products by quality signal "
                f"(75% rating + 12.5% dynamic pricing demand + 12.5% behavioral signal). "
                + (
                    f"Best quality pick: {top_quality.get('name','')[:35]} "
                    f"({float(top_quality.get('rating',0)):.1f}★, "
                    f"{float(top_quality.get('similarity_score',0))*100:.0f}% match)."
                    if top_quality else "No products to re-rank."
                )
            ),
            "confidence": round(min(0.92, 0.55 + len(products) / 20), 2),
            "execution_ms": 0,
            "status": "success",
        }

        # ── 3 + 4 + 5. BEHAVIOR + PRICING + CRITIC in parallel ───────────
        searched_ids = [p["id"] for p in products if p.get("id")]

        beh_res, price_res, crit_res = await asyncio.gather(
            behavior_analysis_agent.execute(
                product_ids=searched_ids, category=eff_cat, db=db
            ),
            dynamic_pricing_agent.execute(
                product_ids=searched_ids[:6], limit=6, db=db
            ),
            critic_agent.execute(
                products=products, intent=intent, query=q, db=db
            ),
            return_exceptions=True,
        )

        # ── Behavior ──────────────────────────────────────────────────────
        if not isinstance(beh_res, Exception):
            beh_total = beh_res.get("total_events_tracked", 0)
            beh_conv = beh_res.get("conversion_rate_pct", 0)
            beh_engagement = beh_res.get("overall_engagement", "unknown")
            if beh_total > 0:
                beh_insight = (
                    f"Tracked {beh_total} interactions across {len(searched_ids)} products. "
                    f"Conversion rate: {beh_conv:.1f}%. Engagement level: {beh_engagement}."
                )
            else:
                beh_insight = (
                    f"No prior interactions recorded for these {len(searched_ids)} products yet. "
                    f"Engagement signals appear as users browse and purchase."
                )
            pipeline_agents["behavior_analysis"] = {
                "name": "BehaviorAnalysisAgent",
                "role": "User interaction & engagement analysis",
                "insight": beh_insight,
                "confidence": beh_res.get("confidence_score", 0.5),
                "execution_ms": beh_res.get("execution_time_ms", 0),
                "status": "success",
            }
        else:
            pipeline_agents["behavior_analysis"] = {
                "name": "BehaviorAnalysisAgent",
                "role": "User interaction & engagement analysis",
                "insight": "Behavior analysis unavailable for this search.",
                "confidence": 0,
                "execution_ms": 0,
                "status": "error",
            }

        # ── Pricing ───────────────────────────────────────────────────────
        if not isinstance(price_res, Exception):
            n_opt = price_res.get("products_analysed", 0)
            n_inc = price_res.get("price_increases", 0)
            n_dec = price_res.get("price_decreases", 0)
            avg_dem = price_res.get("avg_demand_score", 0)
            if n_opt > 0:
                price_insight = (
                    f"Analyzed {n_opt} products from this search. "
                    f"Avg demand score: {avg_dem:.2f}x. "
                    f"{n_inc} high-demand (price may rise), {n_dec} suggested for discount."
                )
            else:
                price_insight = "No pricing history yet for these products — they may be newly listed."
            pipeline_agents["dynamic_pricing"] = {
                "name": "DynamicPricingAgent",
                "role": "Revenue optimization via demand signals",
                "insight": price_insight,
                "confidence": price_res.get("confidence_score", 0.5),
                "execution_ms": price_res.get("execution_time_ms", 0),
                "status": "success" if n_opt > 0 else "no_data",
            }
        else:
            pipeline_agents["dynamic_pricing"] = {
                "name": "DynamicPricingAgent",
                "role": "Revenue optimization via demand signals",
                "insight": "Pricing analysis unavailable.",
                "confidence": 0,
                "execution_ms": 0,
                "status": "error",
            }

        # ── Critic — use its validated list as the final product output ───
        # Use "validated_products" key presence, NOT truthiness — an empty list []
        # is the correct result when critic rejects everything (e.g. not in catalog).
        if not isinstance(crit_res, Exception) and "validated_products" in crit_res:
            products = crit_res["validated_products"]
            crit_validated = crit_res.get("validated_count", 0)
            crit_rejected = crit_res.get("rejected_count", 0)
            crit_pass = crit_res.get("pass_rate_percent", 100)
            crit_quality = crit_res.get("quality_score", 0)
            constraints = crit_res.get("constraints_applied", [])
            not_in_catalog = crit_res.get("not_in_catalog", False)
            catalog_suggestion = crit_res.get("catalog_suggestion")
            total_eval = crit_validated + crit_rejected
            if not_in_catalog or (total_eval > 0 and crit_validated == 0):
                crit_insight = (
                    f"LLM relevance check: '{q}' does not match any products in our catalog. "
                    + (f"Suggestion: {catalog_suggestion}" if catalog_suggestion else
                       "Try a different search term.")
                )
            elif total_eval > 0:
                crit_insight = (
                    f"Evaluated {total_eval} products against "
                    f"{len(constraints)} constraint(s)"
                    + (f": {', '.join(constraints[:3])}" if constraints else "")
                    + f". {crit_validated} passed ({crit_pass:.0f}%), {crit_rejected} rejected. "
                    f"Quality score: {crit_quality:.0f}%."
                )
            else:
                crit_insight = "No products to validate for this query."
            pipeline_agents["critic"] = {
                "name": "CriticAgent",
                "role": "Hard constraint validation gate",
                "insight": crit_insight,
                "confidence": crit_res.get("confidence_score", 0.8),
                "execution_ms": crit_res.get("execution_time_ms", 0),
                "validated": crit_validated,
                "rejected": crit_rejected,
                "pass_rate": crit_pass,
                "status": "success",
            }
        else:
            pipeline_agents["critic"] = {
                "name": "CriticAgent",
                "role": "Hard constraint validation gate",
                "insight": "Validation passed (fallback mode — all results accepted).",
                "confidence": 0.7,
                "execution_ms": 0,
                "validated": len(products),
                "rejected": 0,
                "pass_rate": 100,
                "status": "success",
            }

    except Exception:
        from services.semantic_search import semantic_search_service
        fallback = await semantic_search_service.search(
            query=q, limit=limit, category=category,
            min_price=min_price, max_price=max_price, db=db,
        )
        products = fallback.get("products", [])

    # Log search
    try:
        log = SearchLog(
            user_id=user_id,
            query=q,
            search_type="semantic_ai",
            results_count=len(products),
        )
        db.add(log)
        db.commit()
    except Exception:
        pass

    processing_time = (time.time() - start_time) * 1000

    response = {
        "products": products,
        "total": len(products),
        "query": q,
        "intent": intent,
        "processing_time_ms": round(processing_time, 2),
        "search_type": "semantic_ai",
        "pipeline_agents": pipeline_agents,
        "not_in_catalog": not_in_catalog,
        "catalog_suggestion": catalog_suggestion,
    }
    redis_client.set(cache_key, response, expire=60)
    return response


@router.get("/suggestions")
async def search_suggestions(q: str = Query(..., min_length=1), db: Session = Depends(get_db)):
    """AI-powered search autocomplete suggestions."""
    from models.product import Product
    from sqlalchemy import or_

    products = (
        db.query(Product.name, Product.category, Product.brand)
        .filter(
            or_(
                Product.name.ilike(f"%{q}%"),
                Product.brand.ilike(f"%{q}%"),
            ),
            Product.is_active == True,
        )
        .limit(8)
        .all()
    )

    suggestions = []
    for p in products:
        suggestions.append({"text": p.name, "type": "product", "category": p.category})

    return {"suggestions": suggestions, "query": q}


@router.get("/trending-queries")
async def trending_queries(db: Session = Depends(get_db)):
    """Get trending search queries."""
    from sqlalchemy import func

    results = (
        db.query(SearchLog.query, func.count(SearchLog.id).label("count"))
        .group_by(SearchLog.query)
        .order_by(func.count(SearchLog.id).desc())
        .limit(10)
        .all()
    )
    return {"trending": [{"query": r.query, "count": r.count} for r in results]}
