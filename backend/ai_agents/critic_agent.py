"""
Critic Agent — Validates that search results actually match what the user asked for.

Logic:
  1. Hard constraint check  — price and rating filters from intent.
  2. LLM relevance gate     — ONE Groq call to ask:
       "User searched X. These are the returned products. Which ones actually
        match what the user wants? Return only the IDs that genuinely match,
        or an empty list if nothing matches."
     This single intelligent gate handles all cases:
       - Product exists     → returns matching products
       - Product not found  → returns [] → frontend shows "not found"
       - Mixed results      → filters to only genuine matches
"""

import json
from typing import Any, Dict, List, Optional
from sqlalchemy.orm import Session

from ai_agents.base_agent import BaseAgent
from loguru import logger


class CriticAgent(BaseAgent):
    def __init__(self):
        super().__init__(
            name="CriticAgent",
            description="Validates that search results match the user's query intent",
        )

    async def _llm_validate(self, query: str, products: List[dict]) -> Dict[str, Any]:
        """
        Ask the LLM: do any of these products match what the user searched for?
        Returns {"keep_ids": [...], "not_found": bool, "suggestion": str|None}
        """
        try:
            from groq import Groq
            from core.config import settings

            client = Groq(api_key=settings.GROQ_API_KEY)

            # Build compact product list: id | brand | name
            rows = [
                f'{p.get("id")} | {(p.get("brand") or "")[:25]} | {(p.get("name") or "")[:55]}'
                for p in products[:60]
            ]
            product_table = "\n".join(rows)

            prompt = (
                f'User searched for: "{query}"\n\n'
                f"Products returned (id | brand | name):\n{product_table}\n\n"
                f"Your job:\n"
                f"1. Decide which products genuinely match what the user asked for.\n"
                f"2. If NONE match (the product doesn't exist in this catalog), return keep_ids as empty [].\n"
                f"3. If SOME match (right product but wrong brand mixed in), return only the matching IDs.\n"
                f"4. If ALL match (good results), return all IDs.\n"
                f"5. Provide a short suggestion (under 15 words) only when keep_ids is empty.\n\n"
                f"Examples:\n"
                f'- User: "egg", products: [tea, rice, broccoli] → keep_ids: [], suggestion: "Try searching grocery items like vegetables or dairy"\n'
                f'- User: "playstation", products: [Sony PS5, Corsair gaming mouse] → keep_ids: [sony_ps5_id only]\n'
                f'- User: "laptop", products: [Dell laptop, HP laptop] → keep_ids: [all ids]\n\n'
                f"Respond ONLY with valid JSON, no markdown:\n"
                f'{{"keep_ids": [list of integer IDs], "suggestion": "short text or null"}}'
            )

            completion = client.chat.completions.create(
                model=settings.GROQ_MODEL,
                messages=[
                    {
                        "role": "system",
                        "content": "You are a search result validator. Return ONLY valid JSON, no markdown, no explanation.",
                    },
                    {"role": "user", "content": prompt},
                ],
                max_tokens=300,
                temperature=0.0,
            )

            raw = completion.choices[0].message.content.strip()
            # Strip markdown fences if model adds them
            if "```" in raw:
                raw = raw.split("```")[1]
                if raw.startswith("json"):
                    raw = raw[4:]
            raw = raw.strip()

            data = json.loads(raw)
            keep_ids = [int(i) for i in (data.get("keep_ids") or [])]
            suggestion = data.get("suggestion") or None
            if suggestion and str(suggestion).lower() in ("null", "none", ""):
                suggestion = None

            logger.info(
                f"[CriticAgent] LLM validated '{query}': "
                f"keep {len(keep_ids)}/{len(products)} products. "
                f"suggestion={suggestion}"
            )
            return {"keep_ids": keep_ids, "suggestion": suggestion}

        except Exception as e:
            logger.warning(f"[CriticAgent] LLM validation failed: {e} — keeping all products")
            # Fallback: keep all (don't break search on LLM failure)
            return {"keep_ids": [p.get("id") for p in products], "suggestion": None}

    async def _run(
        self,
        products: List[dict] = None,
        intent: dict = None,
        query: str = "",
        db: Optional[Session] = None,
        **kwargs,
    ) -> Dict[str, Any]:
        products = products or []
        intent = intent or {}

        if not products:
            return {
                "validated_products": [],
                "rejected_count": 0,
                "rejection_reasons": [],
                "quality_score": 0.0,
                "confidence_score": 0.1,
                "not_in_catalog": False,
                "catalog_suggestion": None,
                "summary": "No products to validate.",
            }

        # ── Pass 1: hard constraint check (price / rating) ────────────────────
        validated = []
        rejected = []
        rejection_reasons = []

        max_budget = intent.get("max_budget")
        min_budget = intent.get("min_budget")
        min_rating = intent.get("min_rating")

        for p in products:
            price  = float(p.get("price") or 0)
            rating = float(p.get("rating") or 0)
            reason = None

            if max_budget and price > max_budget:
                reason = f"Price ₹{price:,.0f} exceeds budget ₹{max_budget:,.0f}"
            elif min_budget and price < min_budget:
                reason = f"Price ₹{price:,.0f} below floor ₹{min_budget:,.0f}"
            elif min_rating and rating < min_rating:
                reason = f"Rating {rating:.1f} below required {min_rating:.1f}★"

            if reason:
                rejected.append(p)
                rejection_reasons.append({"product": p.get("name", ""), "reason": reason})
            else:
                validated.append(p)

        # ── Pass 2: LLM relevance gate ────────────────────────────────────────
        not_in_catalog = False
        catalog_suggestion = None

        # When does the LLM gate run?
        # YES — short specific product/brand search with no constraints:
        #        "kerchief", "playstation", "egg", "nike shoes"
        # NO  — query already has a price/budget/rating constraint:
        #        "mobile under 10000", "laptops under 90000", "4 star phones"
        #        The hard constraint filter already did the relevant work here.
        # NO  — broad category query (many words):
        #        "gaming laptops under 60000 with 16GB RAM"
        #
        # Use the LLM-extracted product_noun (e.g. "playstation console") instead
        # of the raw query so words like "under 10000" don't confuse the validator.
        has_budget = bool(intent.get("max_budget") or intent.get("min_budget"))
        has_rating = bool(intent.get("min_rating"))
        check_term = (intent.get("product_noun") or query).strip()

        should_llm_check = (
            validated
            and not has_budget       # price already handled by hard constraint filter
            and not has_rating       # rating already handled by hard constraint filter
            and len(check_term.split()) <= 3   # specific search, not a broad description
        )

        if should_llm_check:
            logger.info(
                f"[CriticAgent] Running LLM relevance gate for '{check_term}' "
                f"(raw query: '{query}', {len(validated)} products)"
            )
            llm = await self._llm_validate(check_term, validated)
            keep_set = set(llm["keep_ids"])

            if not keep_set:
                # LLM says nothing matches → not in catalog
                rejected.extend(validated)
                for p in validated:
                    rejection_reasons.append({
                        "product": p.get("name", ""),
                        "reason": "LLM: product not found in catalog",
                    })
                validated = []
                not_in_catalog = True
                catalog_suggestion = llm.get("suggestion")
            else:
                # Keep only LLM-approved products
                filtered_out = []
                kept = []
                for p in validated:
                    if p.get("id") in keep_set:
                        kept.append(p)
                    else:
                        filtered_out.append(p)
                        rejection_reasons.append({
                            "product": p.get("name", ""),
                            "reason": "LLM: not a genuine match for query",
                        })
                rejected.extend(filtered_out)
                validated = kept

        # ── Scoring ───────────────────────────────────────────────────────────
        total = len(products)
        passed = len(validated)
        pass_rate = passed / total if total else 0

        if validated:
            avg_rating = sum(float(p.get("rating") or 0) for p in validated) / len(validated)
            avg_sim    = sum(float(p.get("similarity_score") or 0.6) for p in validated) / len(validated)
            quality_score = round((avg_rating / 5) * 0.6 + avg_sim * 0.4, 3)
        else:
            quality_score = 0.0

        confidence = round(min(0.97, 0.40 + pass_rate * 0.35 + quality_score * 0.25), 3)

        constraints_applied = []
        if max_budget:
            constraints_applied.append(f"max ₹{max_budget:,}")
        if min_budget:
            constraints_applied.append(f"min ₹{min_budget:,}")
        if min_rating:
            constraints_applied.append(f"min {min_rating}★")
        if should_llm_check:
            constraints_applied.append("LLM relevance gate")

        return {
            "query": query,
            "total_input": total,
            "validated_count": passed,
            "rejected_count": len(rejected),
            "pass_rate_percent": round(pass_rate * 100, 1),
            "constraints_applied": constraints_applied,
            "rejection_reasons": rejection_reasons[:5],
            "validated_products": validated,
            "quality_score": quality_score,
            "confidence_score": confidence,
            "not_in_catalog": not_in_catalog,
            "catalog_suggestion": catalog_suggestion,
            "summary": (
                f"Validated {passed}/{total} products"
                + (f" ({len(rejected)} rejected)" if rejected else " — all passed")
                + (f". Constraints: {', '.join(constraints_applied)}" if constraints_applied else "")
                + f". Quality: {quality_score:.2f}."
            ),
        }


critic_agent = CriticAgent()
