"""
Planner Agent — Orchestrates all other agents.
Understands user intent (budget range, rating filters, use cases) and coordinates the pipeline.
"""

import re
from typing import Any, Dict, List, Optional

from loguru import logger

from ai_agents.base_agent import BaseAgent


class PlannerAgent(BaseAgent):
    def __init__(self):
        super().__init__(
            name="PlannerAgent",
            description="Orchestrates all AI agents based on user query intent",
        )
    async def _enhance_intent_with_llm(self, query: str, regex_intent: dict) -> dict:
        """
        Use Groq LLM to understand the full natural-language intent of every query.
        Runs on EVERY query — LLM understands brand names, product descriptions,
        informal phrasing, and anything regex cannot enumerate in advance.
        Regex values always take priority; LLM only fills empty slots.
        """
        try:
            import json
            from groq import Groq
            from core.config import settings
            if not settings.GROQ_API_KEY:
                return regex_intent

            client = Groq(api_key=settings.GROQ_API_KEY)
            prompt = (
                f'Extract shopping intent from this query: "{query}"\n\n'
                f'Return ONLY valid JSON. Fields:\n'
                f'{{\n'
                f'  "category": one of [Laptops, Mobiles, Electronics, Fashion, Home Appliances, Books, Gaming, Sports, Smart Devices, Beauty Products, Grocery, Furniture, Stationery] or null,\n'
                f'  "brand": brand name if mentioned (e.g. "L\'Oreal", "Samsung", "Nike", "Lakme") or null,\n'
                f'  "product_noun": the corrected English product name the user is looking for (fix typos/misspellings, e.g. "museli"->"muesli", "labtop"->"laptop", "moble"->"mobile phone") or null,\n'
                f'  "min_price": number or null,\n'
                f'  "max_price": number or null,\n'
                f'  "min_rating": number or null,\n'
                f'  "sort_order": "price_asc" | "price_desc" | "rating_desc" | null\n'
                f'}}\n\n'
                f'Examples:\n'
                f'"loreal below 1000" -> {{"category":"Beauty Products","brand":"L\'Oreal","product_noun":"loreal beauty","max_price":1000}}\n'
                f'"nike shoes under 3000" -> {{"category":"Fashion","brand":"Nike","product_noun":"nike shoes","max_price":3000}}\n'
                f'"museli" -> {{"category":"Grocery","product_noun":"muesli"}}\n'
                f'"labtop under 50000" -> {{"category":"Laptops","product_noun":"laptop","max_price":50000}}\n'
                f'"samsung mobiles" -> {{"category":"Mobiles","brand":"Samsung","product_noun":"samsung mobile"}}\n'
                f'"playstation" -> {{"category":"Gaming","brand":"PlayStation","product_noun":"playstation console"}}\n'
                f'"xbox" -> {{"category":"Gaming","brand":"Xbox","product_noun":"xbox console"}}\n'
                f'"iphone" -> {{"category":"Mobiles","brand":"Apple","product_noun":"iphone"}}\n'
                f'"cheapest laptop" -> {{"category":"Laptops","product_noun":"laptop","sort_order":"price_asc"}}\n'
                f'"phones under 20000" -> {{"category":"Mobiles","product_noun":"mobile phone","max_price":20000}}\n'
                f'"most expensive earbuds" -> {{"category":"Electronics","product_noun":"earbuds","sort_order":"price_desc"}}\n'
                f'"top rated smartwatch" -> {{"category":"Smart Devices","product_noun":"smartwatch","sort_order":"rating_desc","min_rating":4.0}}\n'
                f'"hair care products" -> {{"category":"Beauty Products","product_noun":"hair care"}}\n'
                f'"writing instruments" -> {{"category":"Stationery","product_noun":"pen pencil"}}\n'
                f'"cooling appliances" -> {{"category":"Home Appliances","product_noun":"air conditioner fan"}}\n'
            )

            completion = client.chat.completions.create(
                model=settings.GROQ_MODEL,
                messages=[
                    {"role": "system", "content": "You are a shopping intent extractor. Return ONLY valid JSON, no markdown, no explanation. Understand brand names, informal words, and product descriptions."},
                    {"role": "user", "content": prompt},
                ],
                max_tokens=150,
                temperature=0.0,
            )

            raw = completion.choices[0].message.content.strip()
            raw = re.sub(r"```(?:json)?|```", "", raw).strip()
            llm = json.loads(raw)

            merged = dict(regex_intent)

            # LLM fills gaps — regex values always win
            if not merged.get("category"):
                cat = llm.get("category")
                if cat and cat != "null":
                    merged["category"] = cat

            # Brand: LLM detects brand names regex cannot enumerate
            if not merged.get("brand_preference"):
                brand = llm.get("brand")
                if brand and brand != "null":
                    merged["brand_preference"] = brand

            if merged.get("max_budget") is None and llm.get("max_price"):
                merged["max_budget"] = float(llm["max_price"])

            if merged.get("min_budget") is None and llm.get("min_price"):
                merged["min_budget"] = float(llm["min_price"])

            if not merged.get("sort_order"):
                so = llm.get("sort_order")
                if so == "price_asc":
                    merged["sort_order"] = "price_asc"
                elif so == "price_desc":
                    merged["sort_order"] = "price_desc"
                elif so == "rating_desc":
                    merged["sort_by"] = "rating"
                    if not merged.get("min_rating"):
                        merged["min_rating"] = llm.get("min_rating") or 4.0

            if not merged.get("min_rating") and llm.get("min_rating"):
                merged["min_rating"] = float(llm["min_rating"])

            # Only force price_asc when user explicitly asks for cheapest/minimum.
            # "under 90000" = price CEILING, not a request to sort by price.
            # The LLM already sets sort_order when the user asks for "cheapest" etc.

            # Store LLM-corrected product noun (spell-fixed, normalised English term).
            # Used by _critic_filter as authoritative keywords so misspellings like
            # "museli" are matched via the LLM's corrected form "muesli".
            product_noun = llm.get("product_noun")
            if product_noun and str(product_noun).lower() not in ("null", "none", ""):
                merged["product_noun"] = str(product_noun).lower()

            logger.info(f"[PlannerAgent] LLM enhanced intent: {merged}")
            return merged

        except Exception as e:
            logger.warning(f"[PlannerAgent] LLM intent enhancement failed: {e} — regex only")
            return regex_intent

    async def _run(self, query: str, user_id: Optional[int] = None, context: dict = {}, db=None) -> Dict[str, Any]:
        logger.info(f"[PlannerAgent] Analyzing: '{query}'")

        intent = self._parse_intent(query)
        intent = await self._enhance_intent_with_llm(query, intent)   # LLM fills gaps
        logger.info(f"[PlannerAgent] Intent: {intent}")

        # Pass through high limit so semantic search can return all matching products.
        # The final display cap is controlled by the search route (up to 500).
        limit = 500

        # Semantic search with ALL hard constraints enforced.
        # sort_order is forwarded so price-sorted queries bypass ChromaDB and go
        # straight to SQL ORDER BY — ensuring globally cheapest/most-expensive
        # results, not just the cheapest within whatever similarity happened to return.
        from services.semantic_search import semantic_search_service
        search_results = await semantic_search_service.search(
            query=query,
            limit=limit,
            category=intent.get("category"),
            min_price=intent.get("min_budget"),
            max_price=intent.get("max_budget"),
            min_rating=intent.get("min_rating"),
            sort_order=intent.get("sort_order"),
            brand=intent.get("brand_preference"),
            db=db,
        )
        products = search_results.get("products", [])

        # ── Spelling-correction retry ─────────────────────────────────────
        # When the LLM normalised the query to a different spelling (e.g.
        # "museli" → product_noun "muesli"), the initial search used the raw
        # misspelled query whose embedding differs at the neural level.
        # Retry with the corrected term so ChromaDB finds the right vectors.
        product_noun = intent.get("product_noun", "")
        if (
            not products
            and product_noun
            and product_noun.lower() != query.lower().strip()
        ):
            logger.info(
                f"[PlannerAgent] 0 results for '{query}' — "
                f"retrying with LLM-corrected term '{product_noun}'"
            )
            search_results = await semantic_search_service.search(
                query=product_noun,          # corrected spelling
                limit=limit,
                category=intent.get("category"),
                min_price=intent.get("min_budget"),
                max_price=intent.get("max_budget"),
                min_rating=intent.get("min_rating"),
                sort_order=intent.get("sort_order"),
                brand=intent.get("brand_preference"),
                db=db,
            )
            products = search_results.get("products", [])

        # Category fallback: if the detected category produced 0 results, the
        # product may live under a different category name in the DB (e.g.
        # "keyboards" maps to Electronics but DB stores them under Gaming).
        # Retry without category filter so the semantic vector match alone decides.
        if not products and intent.get("category"):
            logger.info(
                f"[PlannerAgent] 0 results for category '{intent['category']}' — "
                f"retrying without category filter"
            )
            # Use corrected term if available, otherwise original query
            retry_q = product_noun if product_noun else query
            search_results = await semantic_search_service.search(
                query=retry_q,
                limit=limit,
                category=None,
                min_price=intent.get("min_budget"),
                max_price=intent.get("max_budget"),
                min_rating=intent.get("min_rating"),
                sort_order=intent.get("sort_order"),
                brand=intent.get("brand_preference"),
                db=db,
            )
            products = search_results.get("products", [])
            # Update detected category from what actually came back
            if products:
                from collections import Counter as _Cat
                cats = [p.get("category") for p in products if p.get("category")]
                if cats:
                    intent["category"] = _Cat(cats).most_common(1)[0][0]

        # ── SQL text-search last-resort fallback ─────────────────────────
        # ChromaDB's vector index may not cover every product (e.g. Grocery
        # items seeded after the initial ChromaDB build).  When ALL vector
        # retries return nothing and we have a corrected product noun from the
        # LLM, do a direct SQL ILIKE search so the product is never silently
        # missed just because it isn't in the vector index.
        if not products and product_noun and db:
            try:
                from models.product import Product as _P
                from sqlalchemy import or_ as _or
                search_terms = list(dict.fromkeys(
                    [product_noun] + [w for w in product_noun.split() if len(w) > 3]
                ))
                sql_q = db.query(_P).filter(_P.is_active == True)
                conditions = [_P.name.ilike(f"%{t}%") for t in search_terms]
                if intent.get("category"):
                    conditions.append(_P.category.ilike(f"%{intent['category']}%"))
                sql_q = sql_q.filter(_or(*conditions))
                if intent.get("max_budget"):
                    sql_q = sql_q.filter(_P.price <= intent["max_budget"])
                if intent.get("min_budget"):
                    sql_q = sql_q.filter(_P.price >= intent["min_budget"])
                sql_results = sql_q.order_by(_P.rating.desc()).limit(limit).all()
                if sql_results:
                    products = [
                        {
                            "id": p.id, "name": p.name, "brand": p.brand or "",
                            "price": float(p.price or 0),
                            "original_price": float(p.original_price or p.price or 0),
                            "discount_percent": float(p.discount_percent or 0),
                            "rating": float(p.rating or 0),
                            "reviews_count": int(p.reviews_count or 0),
                            "category": p.category or "",
                            "description": p.description or "",
                            "image_url": p.image_url,
                            "tags": p.tags or [],
                            "specifications": p.specifications or {},
                            "is_trending": bool(p.is_trending),
                            "popularity_score": float(p.popularity_score or 0),
                            "similarity_score": 0.75,  # DB text-match confidence
                            "reason": f"Matched '{product_noun}' in product catalog",
                        }
                        for p in sql_results
                    ]
                    logger.info(
                        f"[PlannerAgent] SQL text-search found {len(products)} products "
                        f"for '{product_noun}' (ChromaDB had no vector match)"
                    )
            except Exception as _e:
                logger.warning(f"[PlannerAgent] SQL fallback failed: {_e}")

        # Personalized additions for logged-in users
        personalized = []
        if user_id:
            try:
                from services.recommendation_service import recommendation_service
                rec = await recommendation_service.get_user_recommendations(
                    user_id=user_id, limit=5, rec_type="hybrid", db=db
                )
                personalized = rec.get("recommendations", [])
            except Exception:
                pass

        # Pricing signals — get demand data for ALL found products so every card
        # can display its own trend/pricing tag, not just the first 5.
        pricing_insights = {}
        pricing_by_id: dict = {}
        try:
            from services.pricing_service import pricing_service
            signals = await pricing_service.get_demand_signals(
                product_ids=[p["id"] for p in products], db=db
            )
            pricing_insights = signals
            pricing_by_id = {s["product_id"]: s for s in signals}
        except Exception:
            pass

        # Behavior tagging — purchase + cart + view counts per product from UserBehavior table.
        # Done BEFORE recommendation scoring so behavior feeds into the quality score.
        behavior_by_id: dict = {}
        try:
            from models.analytics import UserBehavior
            from sqlalchemy import func as _func
            pid_list = [p["id"] for p in products]
            rows = (
                db.query(
                    UserBehavior.product_id,
                    UserBehavior.action,
                    _func.count(UserBehavior.id).label("cnt"),
                )
                .filter(UserBehavior.product_id.in_(pid_list))
                .group_by(UserBehavior.product_id, UserBehavior.action)
                .all()
            )
            for row in rows:
                d = behavior_by_id.setdefault(row.product_id, {"purchases": 0, "cart_adds": 0, "views": 0})
                if row.action == "purchase":
                    d["purchases"] += row.cnt
                elif row.action == "add_to_cart":
                    d["cart_adds"] += row.cnt
                elif row.action == "view":
                    d["views"] += row.cnt
        except Exception:
            pass

        # Recommendation scoring — unified quality score used by BOTH the badge and
        # the RecommendationAgent panel so they always agree on the same product.
        #
        # Formula: 75% rating + 12.5% dynamic pricing demand + 12.5% behavioral signal
        #   demand_norm    = min(1.0, demand_score / 2.0)  — demand_score is typically 0–2×
        #   beh_signal     = min(1.0, (purchases×3 + cart_adds×1 + views×0.2) / 10)
        #
        # Top-2 scoring products get is_recommended=True → "HIGHLY RECOMMENDED" badge.
        def _quality_score(p: dict) -> float:
            pid = p.get("id")
            beh = behavior_by_id.get(pid, {})
            purchases   = beh.get("purchases", 0)
            cart_adds   = beh.get("cart_adds", 0)
            views       = beh.get("views", 0)
            beh_signal  = min(1.0, (purchases * 3 + cart_adds * 1 + views * 0.2) / 10)
            demand_norm = min(1.0, float(p.get("demand_score") or 0) / 2.0)
            rating_norm = float(p.get("rating") or 0) / 5.0
            return rating_norm * 0.75 + demand_norm * 0.125 + beh_signal * 0.125

        quality_scores = {p.get("id"): _quality_score(p) for p in products}
        sorted_by_quality = sorted(products, key=lambda p: quality_scores.get(p.get("id"), 0), reverse=True)
        # Mark only top-2 as recommended so the badge stays meaningful
        recommended_ids = {p.get("id") for p in sorted_by_quality[:2]}

        # Annotate each product with per-agent tags
        for p in products:
            pid = p.get("id")

            # Recommendation agent tag
            p["is_recommended"] = (pid in recommended_ids) if recommended_ids else False

            # Pricing agent tag
            sig = pricing_by_id.get(pid, {})
            p["demand_trend"] = sig.get("trend")
            p["demand_score"] = sig.get("demand_score")

            # Behavior agent tag
            beh = behavior_by_id.get(pid, {})
            p["purchase_count"] = beh.get("purchases", 0)
            p["cart_count"] = beh.get("cart_adds", 0)
            p["view_count"] = beh.get("views", 0)

        # STRICT critic validation — enforces ALL hard constraints
        validated = self._critic_filter(products, intent, query)

        # ── SPEC FILTERING — the key AI-replaces-filters step ─────────────
        required_specs = intent.get("required_specs", {})
        if required_specs and validated:
            before = len(validated)
            validated = self._filter_by_specs(validated, required_specs)
            logger.info(
                f"[PlannerAgent] Spec filter '{required_specs}': "
                f"{before} → {len(validated)} products"
            )

        # ── SORT ORDER ─────────────────────────────────────────────────────
        # Default when no explicit sort: best-rated products first (most useful
        # to the user) — but boost "highly recommended" products to the top.
        sort_order = intent.get("sort_order")
        if sort_order == "price_asc":
            validated.sort(key=lambda p: float(p.get("price") or 0))
        elif sort_order == "price_desc":
            validated.sort(key=lambda p: float(p.get("price") or 0), reverse=True)
        elif intent.get("sort_by") == "rating" or intent.get("min_rating"):
            validated.sort(key=lambda p: float(p.get("rating") or 0), reverse=True)
        else:
            # No explicit sort — rank by composite: recommended first, then by
            # rating (primary) and popularity_score (secondary).
            validated.sort(
                key=lambda p: (
                    -(1 if p.get("is_recommended") else 0),
                    -float(p.get("rating") or 0),
                    -float(p.get("popularity_score") or 0),
                )
            )

        reasoning = self._build_reasoning(query, intent, len(validated))
        confidence = self._calculate_confidence(validated, intent)

        return {
            "query": query,
            "intent": intent,
            "products": validated[:limit],
            "personalized_additions": personalized[:3],
            "pricing_insights": pricing_insights,
            "agent_reasoning": reasoning,
            "confidence_score": confidence,
            "agents_used": ["PlannerAgent", "SemanticSearchAgent", "RecommendationAgent", "PricingAgent", "CriticAgent"],
        }

    def _parse_intent(self, query: str) -> Dict[str, Any]:
        query_lower = query.lower()
        intent = {
            "raw_query": query,
            "category": None,
            "features": [],
            "max_budget": None,
            "min_budget": None,
            "min_rating": None,
            "sort_by": None,
            "sort_order": None,       # price_asc | price_desc
            "required_specs": {},     # e.g. {"ram_gb": 12, "battery_mah": 5000}
            "brand_preference": None,
            "use_case": None,
            "out_of_catalog": False,
        }

        # --- Budget RANGE: many natural phrasings ---
        # Ordered from most specific to most generic to avoid false matches
        range_patterns = [
            # "from X to Y", "from Rs X to Y"
            r"from\s*(?:rs\.?|inr|₹)?\s*(\d[\d,]*)\s*(?:to|-)\s*(?:rs\.?|inr|₹)?\s*(\d[\d,]*)",
            # "between X and Y"
            r"between\s*(?:rs\.?|inr|₹)?\s*(\d[\d,]*)\s*(?:and|-)\s*(?:rs\.?|inr|₹)?\s*(\d[\d,]*)",
            # "X to Y budget/range/price"  OR  "price/range X to Y"
            r"(?:price|range|budget)\s*(?:of\s*)?(?:rs\.?|inr|₹)?\s*(\d[\d,]*)\s*(?:to|-)\s*(?:rs\.?|inr|₹)?\s*(\d[\d,]*)",
            r"(?:rs\.?|inr|₹)?\s*(\d[\d,]*)\s*(?:to|-)\s*(?:rs\.?|inr|₹)?\s*(\d[\d,]*)\s*(?:budget|range|price)",
            # "in price range X to Y" / "in range X to Y"
            r"in\s+(?:(?:price|budget)\s+)?range\s+(?:rs\.?|inr|₹)?\s*(\d[\d,]*)\s*(?:to|-)\s*(?:rs\.?|inr|₹)?\s*(\d[\d,]*)",
            # "Xk to Yk"
            r"(\d+)k\s*(?:to|-)\s*(\d+)k\b",
            # "X lakh to Y lakh"
            r"(\d+)\s*(?:lakh|lac)\s*(?:to|-)\s*(\d+)\s*(?:lakh|lac)",
            # Generic fallback: any "NUMBER to NUMBER" where both >= 3 digits
            r"\b(\d[\d,]{2,})\s+to\s+(\d[\d,]{2,})\b",
        ]
        for pat in range_patterns:
            m = re.search(pat, query_lower)
            if m:
                v1 = int(m.group(1).replace(",", ""))
                v2 = int(m.group(2).replace(",", ""))
                # Handle "k" suffix (20k to 25k)
                if re.search(r"\d+k\s*(?:to|-)\s*\d+k", query_lower) and v1 < 1000:
                    v1, v2 = v1 * 1000, v2 * 1000
                # Handle "lakh to lakh"
                elif re.search(r"\d+\s*(?:lakh|lac)\s*(?:to|-)\s*\d+\s*(?:lakh|lac)", query_lower):
                    v1, v2 = v1 * 100000, v2 * 100000
                # Sanity: both must be plausible prices (>= 100)
                if v1 >= 100 and v2 >= 100:
                    intent["min_budget"] = min(v1, v2)
                    intent["max_budget"] = max(v1, v2)
                    break

        # --- Single MAX budget (only if no range found) ---
        if intent["max_budget"] is None:
            max_patterns = [
                (r"under\s*(\d+)\s*(?:lakh|lac)\b",        100000),
                (r"below\s*(\d+)\s*(?:lakh|lac)\b",        100000),
                (r"budget\s*(?:of\s*)?(\d+)\s*(?:lakh|lac)\b", 100000),
                (r"under\s*(\d+)k\b",                       1000),
                (r"below\s*(\d+)k\b",                       1000),
                (r"less\s*than\s*(\d+)k\b",                 1000),
                (r"under\s*(?:rs\.?|inr|₹)?\s*(\d[\d,]*)(?:rs\.?|inr|₹|rupees?)?\b", 1),
                (r"below\s*(?:rs\.?|inr|₹)?\s*(\d[\d,]*)(?:rs\.?|inr|₹|rupees?)?\b", 1),
                (r"(?:rs\.?|inr|₹)\s*(\d[\d,]*)\b",         1),
                (r"budget\s*(?:of|is)?\s*(?:rs\.?|inr|₹)?\s*(\d[\d,]*)\b", 1),
                (r"less\s*than\s*(?:rs\.?|inr|₹)?\s*(\d[\d,]*)(?:rs\.?|inr|₹|rupees?)?\b", 1),
                (r"max(?:imum)?\s*(?:rs\.?|inr|₹)?\s*(\d[\d,]*)(?:rs\.?|inr|₹|rupees?)?\b", 1),
                (r"within\s*(?:rs\.?|inr|₹)?\s*(\d[\d,]*)(?:rs\.?|inr|₹|rupees?)?\b", 1),
                (r"(?:price|cost)\s*(?:upto?|up to)\s*(?:rs\.?|inr|₹)?\s*(\d[\d,]*)(?:rs\.?|inr|₹|rupees?)?\b", 1),
            ]
            for pat, multiplier in max_patterns:
                m = re.search(pat, query_lower)
                if m:
                    v = int(m.group(1).replace(",", "")) * multiplier
                    if v > 100:  # sanity check — ignore tiny values
                        intent["max_budget"] = v
                        break

        # --- MIN budget (only if no range found) ---
        if intent["min_budget"] is None:
            min_patterns = [
                (r"above\s*(\d+)k\b",   1000),
                (r"over\s*(\d+)k\b",    1000),
                (r"above\s*(?:rs\.?|inr|₹)?\s*(\d[\d,]*)\b", 1),
                (r"over\s*(?:rs\.?|inr|₹)?\s*(\d[\d,]*)\b",  1),
                (r"more\s*than\s*(?:rs\.?|inr|₹)?\s*(\d[\d,]*)\b", 1),
                (r"min(?:imum)?\s*(?:rs\.?|inr|₹)?\s*(\d[\d,]*)\b", 1),
                (r"starting\s*(?:from)?\s*(?:rs\.?|inr|₹)?\s*(\d[\d,]*)\b", 1),
            ]
            for pat, multiplier in min_patterns:
                m = re.search(pat, query_lower)
                if m:
                    v = int(m.group(1).replace(",", "")) * multiplier
                    if v > 100:
                        intent["min_budget"] = v
                        break

        # --- Rating / review quality filters ---
        # IMPORTANT: check specific numeric thresholds BEFORE qualitative phrases.
        # "highly rated phones above 4.5 star" must yield 4.5, not 4.0.
        # Previously "highly rated" fired first (setting 4.0) and the elif chain
        # never reached the "4.5 star" check — bug fixed by reordering.
        if re.search(r"0\s*negative|no\s*negative|zero\s*negative|no\s*bad|100%\s*positive|all\s*positive|only\s*positive", query_lower):
            intent["min_rating"] = 4.5
            intent["sort_by"] = "rating"
        elif re.search(r"4\.5\s*star|above\s*4\.5|over\s*4\.5|4\.5\+", query_lower):
            intent["min_rating"] = 4.5
        elif re.search(r"4\s*star|4\+\s*rating|above\s*4|over\s*4 |4\+\b", query_lower):
            intent["min_rating"] = 4.0
        elif re.search(r"best\s*rated|top\s*rated|highest\s*rated|most\s*popular|highly\s*rated|most\s*liked|"
                       r"best\s*quality|top\s*quality|most\s*reviewed|best\s*selling|best\s*overall", query_lower):
            intent["min_rating"] = 4.0
            intent["sort_by"] = "rating"
        elif re.search(r"good\s*review|great\s*review|positive\s*review|well\s*reviewed", query_lower):
            intent["min_rating"] = 3.8

        # --- Feature keywords ---
        feature_keywords = ["4k", "gaming", "lightweight", "fast", "waterproof", "wireless",
                             "bluetooth", "rtx", "ssd", "ram", "5g", "oled", "amoled",
                             "noise cancellation", "4k uhd", "hdr", "dolby"]
        intent["features"] = [kw for kw in feature_keywords if kw in query_lower]

        # --- Use case ---
        use_cases = {
            "machine learning": "ml_workstation",
            "video editing":    "creative_workstation",
            "gaming":           "gaming",
            "coding":           "developer",
            "programming":      "developer",
            "student":          "student",
            "office":           "office",
            "work from home":   "office",
            "photography":      "photography",
        }
        for phrase, use_case in use_cases.items():
            if phrase in query_lower:
                intent["use_case"] = use_case
                break

        # --- Sort order (price) ---
        if re.search(
            r"sort\s*(?:by)?\s*price\s*low\s*to\s*high|"
            r"cheapest(?:\s*first|\s*one|\s*option|\s*product|\s*available)?|"
            r"most\s*cheap(?:est)?|lowest\s*price(?:\s*first)?|"
            r"price\s*low(?:\s*to\s*high)?|ascending\s*price|price\s*ascending|"
            r"low\s*to\s*high|affordable\s*option|"
            r"starting\s*price|start(?:s)?\s*from|entry[\s-]level|base\s*price|"
            r"minimum\s*price|min(?:imum)?\s*cost|lowest\s*available|"
            r"budget\s*(?:option|pick|choice|friendly)|"
            r"what\s*is\s*the\s*(?:lowest|cheapest|minimum|starting|entry)",
            query_lower,
        ):
            intent["sort_order"] = "price_asc"
        elif re.search(
            r"sort\s*(?:by)?\s*price\s*high\s*to\s*low|"
            r"most\s*expensive(?:\s*first)?|highest\s*price(?:\s*first)?|"
            r"price\s*high(?:\s*to\s*low)?|descending\s*price|"
            r"price\s*descending|high\s*to\s*low|premium\s*(?:option|pick)",
            query_lower,
        ):
            intent["sort_order"] = "price_desc"

        # Default sort for budget queries: show cheapest qualifying products first.
        # Do NOT auto-set price_asc just because the user mentioned a budget.
        # "laptops under 90000" = a price CEILING filter, not a request to sort cheapest-first.
        # price_asc is only set when the user explicitly asks: "cheapest", "lowest price",
        # "minimum price", "starting price", etc. — handled by the regex block above.

        # --- Specification requirements (AI-powered filter replacement) ---
        intent["required_specs"] = self._parse_specs(query_lower)

        return intent

    def _parse_specs(self, query_lower: str) -> Dict[str, Any]:
        """
        Extract hardware/product specification requirements from natural language.
        This is the core engine that replaces traditional filter dropdowns.

        Examples:
          "mobiles with 12GB RAM"       → {"ram_gb": 12}
          "phones with 5000mAh battery" → {"battery_mah": 5000}
          "5G phones under 20000"       → {"connectivity": "5G"}
          "128GB storage phones"        → {"storage_gb": 128}
          "64MP camera phone"           → {"camera_mp": 64}
          "120Hz display phone"         → {"refresh_hz": 120}
          "laptops with RTX 4090"       → {"gpu": "RTX 4090"}
          "Snapdragon phones"           → {"processor": "snapdragon"}
        """
        specs: Dict[str, Any] = {}

        # ── RAM ────────────────────────────────────────────────────────────
        m = re.search(
            r"(\d+)\s*gb\s*ram|"
            r"ram\s*(?:of\s*)?(\d+)\s*gb|"
            r"(\d+)\s*gb\s*(?:ddr\d*)?\s*(?:ram|memory)",
            query_lower,
        )
        if m:
            val = int(next(g for g in m.groups() if g))
            specs["ram_gb"] = val

        # ── Storage / ROM / SSD ────────────────────────────────────────────
        m = re.search(
            r"(\d+)\s*gb\s*(?:storage|rom|internal\s*storage|ssd|hdd|disk)|"
            r"(?:storage|rom|ssd|hdd)\s*(?:of\s*)?(\d+)\s*gb|"
            r"(\d+)\s*tb\s*(?:storage|ssd|hdd)",
            query_lower,
        )
        if m:
            val = int(next(g for g in m.groups() if g))
            # Convert TB to GB
            if "tb" in query_lower and val < 100:
                val = val * 1024
            specs["storage_gb"] = val

        # ── Camera ────────────────────────────────────────────────────────
        m = re.search(
            r"(\d+)\s*mp\s*(?:camera|rear|back|main|lens)?|"
            r"(?:camera|rear|main)\s*(?:of\s*)?(\d+)\s*mp",
            query_lower,
        )
        if m:
            val = int(next(g for g in m.groups() if g))
            specs["camera_mp"] = val

        # ── Battery ───────────────────────────────────────────────────────
        m = re.search(
            r"(\d{4,5})\s*(?:mah|ma)\s*(?:battery)?|"
            r"battery\s*(?:of\s*)?(\d{4,5})\s*(?:mah|ma)",
            query_lower,
        )
        if m:
            val = int(next(g for g in m.groups() if g))
            specs["battery_mah"] = val

        # ── Display size ──────────────────────────────────────────────────
        m = re.search(
            r'(\d+(?:\.\d+)?)\s*(?:inch|")\s*(?:screen|display|phone|laptop)?|'
            r"(?:screen|display)\s*(?:size\s*)?(\d+(?:\.\d+)?)\s*inch",
            query_lower,
        )
        if m:
            val = float(next(g for g in m.groups() if g))
            if 4.0 <= val <= 20.0:  # sanity: valid screen size
                specs["screen_inch"] = val

        # ── Refresh rate ──────────────────────────────────────────────────
        m = re.search(
            r"(\d+)\s*hz\s*(?:refresh|display|screen)?|"
            r"(?:refresh|display)\s*(?:rate\s*)?(\d+)\s*hz",
            query_lower,
        )
        if m:
            val = int(next(g for g in m.groups() if g))
            if 30 <= val <= 500:  # sanity
                specs["refresh_hz"] = val

        # ── Connectivity ──────────────────────────────────────────────────
        if re.search(r"\b5g\b", query_lower):
            specs["connectivity"] = "5G"
        elif re.search(r"\b4g\b|\blte\b", query_lower):
            specs["connectivity"] = "4G"

        # ── Processor / Chipset ───────────────────────────────────────────
        processors = [
            "snapdragon", "dimensity", "helio", "exynos",
            "apple a1", "apple m", "bionic",
            "intel core i9", "intel core i7", "intel core i5", "intel core i3",
            "ryzen 9", "ryzen 7", "ryzen 5", "ryzen 3",
            "m1", "m2", "m3",
        ]
        for proc in processors:
            if proc in query_lower:
                specs["processor"] = proc
                break

        # ── GPU ───────────────────────────────────────────────────────────
        gpu_match = re.search(
            r"(rtx\s*\d{3,4}(?:\s*ti)?|gtx\s*\d{3,4}(?:\s*ti)?|"
            r"rx\s*\d{3,4}(?:\s*xt)?|intel\s*(?:iris|uhd|arc)|"
            r"(?:nvidia|amd)\s+\w+)",
            query_lower,
        )
        if gpu_match:
            specs["gpu"] = gpu_match.group(1).strip()

        # ── OS ────────────────────────────────────────────────────────────
        if "windows 11" in query_lower:
            specs["os"] = "windows 11"
        elif "windows 10" in query_lower:
            specs["os"] = "windows 10"
        elif "macos" in query_lower or "mac os" in query_lower:
            specs["os"] = "macos"
        elif "android" in query_lower:
            specs["os"] = "android"
        elif "ios" in query_lower:
            specs["os"] = "ios"

        # ── Display type ─────────────────────────────────────────────────
        if "amoled" in query_lower:
            specs["display_type"] = "amoled"
        elif "oled" in query_lower:
            specs["display_type"] = "oled"
        elif "ips" in query_lower or "lcd" in query_lower:
            specs["display_type"] = "ips"

        # ── Energy / other ────────────────────────────────────────────────
        m = re.search(r"(\d)\s*star\s*(?:energy|rating\s*energy|bee)|"
                      r"(\d)\s*star\s*bee", query_lower)
        if m:
            val = int(next(g for g in m.groups() if g))
            specs["energy_star"] = val

        return specs

    def _filter_by_specs(self, products: List[dict], required_specs: Dict[str, Any]) -> List[dict]:
        """
        STRICT post-filter: only return products whose specifications match
        ALL required spec values extracted from the natural language query.

        This is what replaces traditional filter dropdowns — the AI understands
        what the user wants and enforces it at the product level.

        Matching logic:
          Numeric specs (RAM, storage, camera, battery):
            ≥ required value  (e.g. "8GB RAM" shows 8GB AND 12GB AND 16GB)
          String specs (5G, processor, OS, display type):
            substring match in any spec value
        """
        if not required_specs:
            return products

        filtered = []
        for p in products:
            product_specs = p.get("specifications") or {}

            # Build a normalized search string from all spec key-value pairs
            spec_str = " ".join(
                f"{k} {v}".lower()
                for k, v in product_specs.items()
            )
            # Also search description and tags for specs not in structured data
            desc = (p.get("description") or "").lower()
            tags = " ".join(p.get("tags") or []).lower()
            full_text = f"{spec_str} {desc} {tags}"

            match = True
            for spec_key, req_val in required_specs.items():

                # ── RAM ───────────────────────────────────────────────────
                if spec_key == "ram_gb":
                    found = False
                    ram_m = re.search(r"(\d+)\s*gb\s*(?:ddr\d*)?\s*(?:ram|memory)?",
                                      spec_str)
                    if ram_m and int(ram_m.group(1)) >= req_val:
                        found = True
                    if not found:
                        match = False

                # ── Storage ───────────────────────────────────────────────
                elif spec_key == "storage_gb":
                    found = False
                    sto_m = re.search(r"(\d+)\s*(?:gb|tb)\s*(?:storage|rom|ssd|hdd|internal)?",
                                      spec_str)
                    if sto_m:
                        v = int(sto_m.group(1))
                        if "tb" in sto_m.group(0):
                            v *= 1024
                        if v >= req_val:
                            found = True
                    if not found:
                        match = False

                # ── Camera ────────────────────────────────────────────────
                elif spec_key == "camera_mp":
                    found = False
                    cam_m = re.search(r"(\d+)\s*mp", spec_str)
                    if cam_m and int(cam_m.group(1)) >= req_val:
                        found = True
                    if not found:
                        match = False

                # ── Battery ───────────────────────────────────────────────
                elif spec_key == "battery_mah":
                    found = False
                    bat_m = re.search(r"(\d{4,5})\s*(?:mah|ma|hours?)", spec_str)
                    if bat_m and int(bat_m.group(1)) >= req_val:
                        found = True
                    if not found:
                        match = False

                # ── Screen size ───────────────────────────────────────────
                elif spec_key == "screen_inch":
                    found = False
                    scr_m = re.search(r'(\d+(?:\.\d+)?)\s*(?:inch|")', spec_str)
                    if scr_m and float(scr_m.group(1)) >= req_val - 0.3:
                        # ±0.3 inch tolerance (6.4 matches "6.5 inch" screen)
                        found = True
                    if not found:
                        match = False

                # ── Refresh rate ──────────────────────────────────────────
                elif spec_key == "refresh_hz":
                    found = False
                    hz_m = re.search(r"(\d+)\s*hz", spec_str)
                    if hz_m and int(hz_m.group(1)) >= req_val:
                        found = True
                    if not found:
                        match = False

                # ── String specs: substring in full text ──────────────────
                elif spec_key in ("connectivity", "processor", "gpu",
                                  "os", "display_type"):
                    if str(req_val).lower() not in full_text:
                        match = False

                # ── Energy star ───────────────────────────────────────────
                elif spec_key == "energy_star":
                    found = False
                    es_m = re.search(r"(\d)\s*star", spec_str)
                    if es_m and int(es_m.group(1)) >= req_val:
                        found = True
                    if not found:
                        match = False

            if match:
                filtered.append(p)

        return filtered

    def _critic_filter(self, products: List[dict], intent: dict, query: str) -> List[dict]:
        """Enforce hard constraints only — price ceiling/floor and minimum rating.
        No keyword matching, no cosine threshold gates. Those create false negatives.
        The LLM + vector similarity are the intelligence layer; this is only a hard-constraint pass."""
        if not products:
            return []

        filtered = []
        for p in products:
            price  = float(p.get("price") or 0)
            rating = float(p.get("rating") or 0)

            if intent.get("max_budget") and price > intent["max_budget"]:
                continue
            if intent.get("min_budget") and price < intent["min_budget"]:
                continue
            if intent.get("min_rating") and rating < intent["min_rating"]:
                continue

            filtered.append(p)

        return filtered

    def _build_reasoning(self, query: str, intent: dict, result_count: int) -> str:
        parts = [f"Analyzed: '{query}'"]
        if intent.get("category"):
            parts.append(f"Category: {intent['category']}")
        if intent.get("min_budget") and intent.get("max_budget"):
            parts.append(f"Budget range: ₹{intent['min_budget']:,} – ₹{intent['max_budget']:,}")
        elif intent.get("max_budget"):
            parts.append(f"Max budget: ₹{intent['max_budget']:,}")
        elif intent.get("min_budget"):
            parts.append(f"Min budget: ₹{intent['min_budget']:,}")
        if intent.get("min_rating"):
            parts.append(f"Min rating: {intent['min_rating']}★")
        if intent.get("required_specs"):
            spec_parts = []
            specs = intent["required_specs"]
            if "ram_gb" in specs:
                spec_parts.append(f"RAM ≥ {specs['ram_gb']}GB")
            if "storage_gb" in specs:
                spec_parts.append(f"Storage ≥ {specs['storage_gb']}GB")
            if "camera_mp" in specs:
                spec_parts.append(f"Camera ≥ {specs['camera_mp']}MP")
            if "battery_mah" in specs:
                spec_parts.append(f"Battery ≥ {specs['battery_mah']}mAh")
            if "screen_inch" in specs:
                spec_parts.append(f"Screen ≥ {specs['screen_inch']}\"")
            if "refresh_hz" in specs:
                spec_parts.append(f"Refresh ≥ {specs['refresh_hz']}Hz")
            if "connectivity" in specs:
                spec_parts.append(specs["connectivity"])
            if "processor" in specs:
                spec_parts.append(f"Processor: {specs['processor']}")
            if "gpu" in specs:
                spec_parts.append(f"GPU: {specs['gpu']}")
            if "os" in specs:
                spec_parts.append(f"OS: {specs['os']}")
            if "display_type" in specs:
                spec_parts.append(f"Display: {specs['display_type'].upper()}")
            if spec_parts:
                parts.append(f"Spec filters: {', '.join(spec_parts)}")
        if intent.get("features"):
            parts.append(f"Features: {', '.join(intent['features'])}")
        if intent.get("use_case"):
            parts.append(f"Use case: {intent['use_case'].replace('_', ' ')}")
        if intent.get("sort_order") == "price_asc":
            parts.append("Sorted: price ↑ low to high")
        elif intent.get("sort_order") == "price_desc":
            parts.append("Sorted: price ↓ high to low")
        parts.append(f"Returned {result_count} products via semantic vector search + spec filter + critic validation")
        return " → ".join(parts)

    def _calculate_confidence(self, products: List[dict], intent: dict) -> float:
        """
        Fulfillment-based confidence: measures how well the agent satisfied the
        user's intent — not raw cosine similarity, which drifts down as vague
        queries mix into the running average.

        Score components (sum to ~1.0):
          intent_score   (0.40) — how specific the query was
          fulfillment    (0.30) — did we find enough products?
          quality        (0.20) — avg semantic similarity (capped so DB-fallback
                                  products with score=0.6 don't dominate)
          constraint_bonus (0.10) — hard constraints specified AND results passed
        """
        if not products:
            return 0.1

        # 1. Intent specificity (max 0.40)
        intent_score = 0.0
        if intent.get("category"):
            intent_score += 0.20
        if intent.get("max_budget") or intent.get("min_budget"):
            intent_score += 0.12
        if intent.get("min_rating"):
            intent_score += 0.08
        if intent.get("features"):
            intent_score += 0.04
        if intent.get("use_case"):
            intent_score += 0.04
        intent_score = min(intent_score, 0.40)

        # 2. Fulfillment: finding results is the primary success signal (max 0.30)
        n = len(products)
        fulfillment = min(1.0, n / 8) * 0.30   # saturates at 8 results

        # 3. Result quality via similarity (max 0.20)
        # DB-fallback products carry similarity_score=0.6; cap contribution so
        # they can't push the overall score up/down significantly.
        raw_sims = [float(p.get("similarity_score") or 0.6) for p in products]
        avg_sim = sum(raw_sims) / len(raw_sims)
        quality = min(avg_sim, 0.95) * 0.20

        # 4. Constraint bonus — hard constraints were given AND all products
        #    passed the critic filter (proving strict enforcement worked) (max 0.10)
        has_hard_constraint = bool(
            intent.get("max_budget") or intent.get("min_budget") or intent.get("min_rating")
        )
        constraint_bonus = 0.10 if has_hard_constraint and n > 0 else 0.0

        raw = intent_score + fulfillment + quality + constraint_bonus
        return round(min(0.97, max(0.10, raw)), 3)


planner_agent = PlannerAgent()
