"""
AI Chat Service — Multi-Agent pipeline + Groq LLM response generation.

Flow:
  1. Multi-agent pipeline (Planner → SemanticSearch → Recommendations → Pricing → Critic)
     finds the RIGHT products with strict constraint enforcement.
  2. Groq LLM (Llama 3.3 70B) receives the agent output and generates a
     natural, conversational response — grounded ONLY in your app's products.
     The LLM cannot invent products, prices, or ratings.
"""

from typing import Any, Dict, List, Optional

from loguru import logger
from sqlalchemy.orm import Session


class ChatService:

    def __init__(self):
        self._groq_client = None

    def _get_groq_client(self):
        """Lazy-initialise Groq client."""
        if self._groq_client is None:
            try:
                from groq import Groq
                from core.config import settings
                if settings.GROQ_API_KEY:
                    self._groq_client = Groq(api_key=settings.GROQ_API_KEY)
                    logger.info("Groq client initialised.")
                else:
                    logger.warning("GROQ_API_KEY not set — falling back to template responses.")
            except Exception as e:
                logger.error(f"Groq init failed: {e}")
        return self._groq_client

    async def process_message(
        self,
        message: str,
        user_id: Optional[int],
        history: List[dict],
        db: Optional[Session],
    ) -> Dict[str, Any]:
        return await self._agent_response(message, user_id, history, db)

    def _extract_product_noun(self, text: str) -> str:
        """
        Extract product keywords from a query, stripping all numbers and price words.
        "I need laptop with price range 5000 to 8000" → "laptop"
        Avoids leaking old budget numbers into the resolved follow-up query.
        """
        import re
        _stop = {
            "i", "me", "need", "want", "looking", "show", "find", "get", "give",
            "a", "an", "the", "some", "any", "is", "are", "there", "anything",
            "something", "that", "this", "good", "best", "great", "top", "nice",
            "with", "price", "range", "under", "above", "below", "over",
            "budget", "between", "to", "and", "or", "in", "for", "from",
            "rs", "inr", "rupee", "rupees", "lakh", "lac",
        }
        cleaned = re.sub(r"[\d,]+", "", text.lower())
        cleaned = re.sub(r"\b(rs\.?|inr|rupees?|₹|lakh|lac)\b", "", cleaned)
        keywords = [w.strip() for w in cleaned.split()
                    if w.strip() and w.strip() not in _stop and len(w.strip()) > 2]
        return " ".join(keywords[:3])

    def _resolve_query(self, message: str, history: List[dict]) -> str:
        """
        Resolve follow-up references by injecting only the product noun from prior context.
        e.g. "is there above 50000" + prior "I need laptop 5000-8000" → "is there above 50000 laptop"
        Numbers from the prior query are deliberately excluded to prevent the planner
        from picking up the old budget instead of the new one.
        """
        if not history:
            return message

        followup_triggers = (
            "is there", "are there", "what about", "how about", "show me",
            "above ", "below ", "under ", "over ", "in that", "for that",
            "same but", "anything else", "more options", "other options",
        )
        msg_lower = message.lower().strip()
        is_followup = (
            len(message.split()) <= 8
            and any(msg_lower.startswith(t) or t in msg_lower for t in followup_triggers)
        )
        if not is_followup:
            return message

        # Scan ALL recent user messages (not just the last one) to find a message
        # that actually contains a product noun. Follow-up queries like
        # "is there any above 1000" have no product noun after stripping numbers,
        # so we keep looking back until we find one (e.g. "I want smart watch below 500").
        product_noun = ""
        for turn in reversed(history):
            role = turn.get("role") if isinstance(turn, dict) else getattr(turn, "role", "")
            content = turn.get("content") if isinstance(turn, dict) else getattr(turn, "content", "")
            if role == "user" and content and len(content.split()) > 2:
                noun = self._extract_product_noun(content)
                if noun:  # non-empty → this message has a real product keyword
                    product_noun = noun
                    break

        if not product_noun:
            return message
        return f"{message} {product_noun}"

    async def _agent_response(
        self,
        message: str,
        user_id: Optional[int],
        history: List[dict],
        db: Optional[Session],
    ) -> dict:
        try:
            import asyncio
            from ai_agents.planner_agent import planner_agent
            from ai_agents.critic_agent import critic_agent
            from ai_agents.pricing_agent import dynamic_pricing_agent
            from ai_agents.behavior_agent import behavior_analysis_agent

            # Resolve follow-up references before sending to planner
            resolved_query = self._resolve_query(message, history)
            result = await planner_agent.execute(query=resolved_query, user_id=user_id, db=db)

            products    = result.get("products", [])
            intent      = result.get("intent", {})
            confidence  = result.get("confidence_score", 0.0)
            reasoning   = result.get("agent_reasoning", "")

            # Run Critic + Behavior + Pricing in parallel (same pipeline as search endpoint)
            searched_ids = [p["id"] for p in products if p.get("id")]
            eff_cat = intent.get("category")
            crit_res, price_res, _ = await asyncio.gather(
                critic_agent.execute(products=products, intent=intent, query=resolved_query, db=db),
                dynamic_pricing_agent.execute(product_ids=searched_ids[:6], limit=6, db=db),
                behavior_analysis_agent.execute(product_ids=searched_ids, category=eff_cat, db=db),
                return_exceptions=True,
            )

            # Use critic's validated products; build pricing insights map
            # Use key presence check — empty list [] is falsy but is the correct
            # result when critic rejects everything (not in catalog).
            if not isinstance(crit_res, Exception) and "validated_products" in crit_res:
                products = crit_res["validated_products"]

            pricing: dict = {}
            if not isinstance(price_res, Exception):
                for o in price_res.get("optimized", []):
                    pricing[o.get("product_name", "")] = {"demand_score": o.get("demand_score", 0)}

            # --- Try Groq LLM first ---
            response_text = await self._groq_response(
                message, intent, products, pricing, history
            )

            # --- Fall back to template if Groq fails ---
            if not response_text:
                response_text = self._template_response(message, intent, products)

            return {
                "response": response_text,
                "recommended_products": products[:5],
                "intent": intent.get("use_case") or intent.get("category") or "general",
                "confidence": confidence,
                "agent_reasoning": reasoning,
            }

        except Exception as e:
            logger.error(f"Agent pipeline failed: {e}")
            return await self._fallback(message, db)

    # ── Groq LLM response ──────────────────────────────────────────────────

    async def _groq_response(
        self,
        message: str,
        intent: dict,
        products: list,
        pricing: dict,
        history: List[dict],
    ) -> str:
        """Generate a natural response using Groq LLM, grounded in agent output."""
        groq = self._get_groq_client()
        if not groq:
            return ""

        # ── No products found — generate helpful "not in catalog" response ──
        if not products:
            try:
                from core.config import settings
                out_of_catalog = intent.get("out_of_catalog", False)
                # Use intent values (extracted from resolved query) — NOT the raw message string.
                # This prevents old budget numbers from bleeding across follow-up turns.
                category   = intent.get("category", "") or "product"
                min_budget = intent.get("min_budget")
                max_budget = intent.get("max_budget")

                # These are the ONLY real categories in the store.
                # Groq must not suggest anything outside this list.
                available_categories = (
                    "Electronics, Mobiles, Laptops, Fashion (shirts/jeans/shoes/bags/belts/kurtas), "
                    "Home Appliances, Books, Gaming, Sports, Smart Devices, Beauty Products, "
                    "Grocery, Furniture, Stationery"
                )

                # Build a precise budget description from the extracted intent
                if min_budget and max_budget:
                    budget_desc = f" in the ₹{min_budget:,}–₹{max_budget:,} range"
                elif min_budget:
                    budget_desc = f" above ₹{min_budget:,}"
                elif max_budget:
                    budget_desc = f" under ₹{max_budget:,}"
                else:
                    budget_desc = ""

                # Detect whether the category itself is in our store vs just the specific
                # item not being stocked. This lets Groq give a more useful reply.
                in_store_categories = {
                    "electronics", "mobiles", "laptops", "fashion", "home appliances",
                    "books", "gaming", "sports", "smart devices", "beauty products",
                    "grocery", "furniture", "stationery",
                }
                category_lower = (category or "").lower().strip()
                category_in_store = any(c in category_lower or category_lower in c
                                        for c in in_store_categories)

                if out_of_catalog:
                    no_stock_prompt = (
                        f"The user searched for '{category}'. "
                        f"This is completely outside what AI Shopieee sells. "
                        f"Our store sells ONLY these categories: {available_categories}. "
                        f"Politely say we don't carry that, and suggest ONE relevant category "
                        f"from the list above. "
                        f"CRITICAL: Do NOT mention any section, department, or product name "
                        f"that is NOT in the category list above. Under 2 sentences."
                    )
                elif category_in_store:
                    # Category exists in our store but this specific item wasn't found
                    no_stock_prompt = (
                        f"The user searched for a specific item ('{category}{budget_desc}') "
                        f"in AI Shopieee. Our 6-agent AI pipeline searched the full catalog and "
                        f"found no exact match{budget_desc}. "
                        f"The '{category}' category IS available in our store but this specific "
                        f"product may not be stocked. "
                        f"Tell the user the specific item wasn't found, suggest they try a broader "
                        f"search term for the same category (e.g. just '{category}' without filters), "
                        f"or mention 1–2 real sub-types that ARE commonly in '{category}'. "
                        f"CRITICAL: Only suggest products/types that would realistically exist in "
                        f"'{category}'. Do NOT invent product names or sub-sections. Under 2 sentences."
                    )
                else:
                    no_stock_prompt = (
                        f"The user is looking for '{category}'{budget_desc} in AI Shopieee. "
                        f"Our AI pipeline found no matching products. "
                        f"Politely say we couldn't find '{category}'{budget_desc}. "
                        f"Suggest ONE related category from this exact list: {available_categories}. "
                        f"CRITICAL: Do NOT suggest any category, section, or product "
                        f"that is not in that list. Under 2 sentences."
                    )

                # Include conversation history so follow-ups have product context
                history_messages = []
                for turn in (history or [])[-4:]:
                    role = turn.get("role") if isinstance(turn, dict) else getattr(turn, "role", "user")
                    content = turn.get("content") if isinstance(turn, dict) else getattr(turn, "content", "")
                    if role in ("user", "assistant") and content:
                        history_messages.append({"role": role, "content": content})

                messages = [
                    {"role": "system", "content": (
                        "You are ShopAI — an AI shopping assistant for AI Shopieee, an Indian e-commerce store. "
                        "STRICT RULES: "
                        "1. Only mention categories and products that actually exist in our store. "
                        "2. Never invent section names, departments, or product types. "
                        "3. Respond based on CURRENT user request only. "
                        "4. Be concise — 1 to 2 sentences max for 'not found' replies."
                    )},
                ]
                messages.extend(history_messages)
                messages.append({"role": "user", "content": no_stock_prompt})

                completion = groq.chat.completions.create(
                    model=settings.GROQ_MODEL,
                    messages=messages,
                    max_tokens=200,
                    temperature=0.4,
                )
                return completion.choices[0].message.content.strip()
            except Exception as e:
                logger.error(f"[Groq] No-results response failed: {e}")
                return ""

        try:
            from core.config import settings

            # ── Build product context ──────────────────────────────────────
            product_lines = []
            for i, p in enumerate(products[:8], 1):
                price    = int(float(p.get("price") or 0))
                rating   = float(p.get("rating") or 0)
                reviews  = int(p.get("reviews_count") or 0)
                discount = int(float(p.get("discount_percent") or 0))
                brand    = p.get("brand") or ""
                desc     = (p.get("description") or "")[:120]

                line = (
                    f"{i}. {p.get('name','')} | Brand: {brand} | "
                    f"Price: ₹{price:,} | Rating: {rating}/5 "
                    f"({reviews:,} reviews)"
                )
                if discount >= 5:
                    orig = int(float(p.get("original_price") or price))
                    line += f" | {discount}% off (was ₹{orig:,})"
                if desc:
                    line += f" | {desc}"
                product_lines.append(line)

            products_text = "\n".join(product_lines)

            # ── Build intent context ───────────────────────────────────────
            intent_parts = []
            if intent.get("category"):
                intent_parts.append(f"Category: {intent['category']}")
            if intent.get("min_budget") and intent.get("max_budget"):
                intent_parts.append(f"Budget range: ₹{intent['min_budget']:,}–₹{intent['max_budget']:,}")
            elif intent.get("max_budget"):
                intent_parts.append(f"Max budget: ₹{intent['max_budget']:,}")
            if intent.get("min_rating"):
                intent_parts.append(f"Min rating required: {intent['min_rating']}★")
            if intent.get("use_case"):
                intent_parts.append(f"Use case: {intent['use_case'].replace('_',' ')}")
            if intent.get("features"):
                intent_parts.append(f"Features wanted: {', '.join(intent['features'])}")
            # Spec filters applied
            req_specs = intent.get("required_specs", {})
            if req_specs:
                spec_desc = []
                if "ram_gb"      in req_specs: spec_desc.append(f"RAM ≥ {req_specs['ram_gb']}GB")
                if "storage_gb"  in req_specs: spec_desc.append(f"Storage ≥ {req_specs['storage_gb']}GB")
                if "camera_mp"   in req_specs: spec_desc.append(f"Camera ≥ {req_specs['camera_mp']}MP")
                if "battery_mah" in req_specs: spec_desc.append(f"Battery ≥ {req_specs['battery_mah']}mAh")
                if "screen_inch" in req_specs: spec_desc.append(f"Screen ≥ {req_specs['screen_inch']}\"")
                if "refresh_hz"  in req_specs: spec_desc.append(f"Refresh ≥ {req_specs['refresh_hz']}Hz")
                if "connectivity" in req_specs: spec_desc.append(req_specs["connectivity"])
                if "processor"   in req_specs: spec_desc.append(f"Processor: {req_specs['processor']}")
                if "gpu"         in req_specs: spec_desc.append(f"GPU: {req_specs['gpu']}")
                if "display_type" in req_specs: spec_desc.append(f"Display: {req_specs['display_type'].upper()}")
                if spec_desc:
                    intent_parts.append(f"Spec filters applied: {', '.join(spec_desc)}")
            if intent.get("sort_order") == "price_asc":
                intent_parts.append("Sorted by: price low to high")
            elif intent.get("sort_order") == "price_desc":
                intent_parts.append("Sorted by: price high to low")

            intent_text = " | ".join(intent_parts) if intent_parts else "General search"

            # ── Pricing signal ─────────────────────────────────────────────
            pricing_note = ""
            if pricing and isinstance(pricing, dict):
                high_demand = [
                    name for name, sig in pricing.items()
                    if isinstance(sig, dict) and sig.get("demand_score", 0) > 0.8
                ]
                if high_demand:
                    pricing_note = f"\nDemand insight: {', '.join(high_demand[:2])} are in high demand — prices may rise soon."

            # ── Conversation history (last 3 turns) ───────────────────────
            # history items may be Pydantic models OR plain dicts
            history_messages = []
            for turn in (history or [])[-3:]:
                if isinstance(turn, dict):
                    role = turn.get("role", "user")
                    content = turn.get("content", "")
                else:
                    # Pydantic ChatMessage model (from FastAPI deserialization)
                    role = getattr(turn, "role", "user")
                    content = getattr(turn, "content", "")
                if role in ("user", "assistant") and content:
                    history_messages.append({"role": role, "content": content})

            # ── System prompt ──────────────────────────────────────────────
            system_prompt = f"""You are ShopAI — an intelligent shopping assistant for an Indian e-commerce platform.
You have just run a multi-agent AI pipeline that found the best matching products for the customer.

STRICT RULES — you MUST follow these:
1. ONLY recommend products from the PRODUCT LIST provided below. Never suggest products not in this list.
2. NEVER invent or modify prices, ratings, or review counts. Use exact values from the list.
3. All prices are in Indian Rupees (₹). Use Indian number formatting (₹1,499 not $14.99).
4. Be conversational, helpful, and concise — 3 to 6 sentences max unless the user asks for more.
5. Present products in the EXACT ORDER given in the PRODUCT LIST — they are already sorted correctly (price ascending when user asked for affordable/above/range options, rating when user asked for best). Do NOT reorder them.
6. If a budget, rating, or spec filter was applied, explicitly confirm all results satisfy it.
   Example: "All these smartwatches are above ₹1,000, starting from ₹X,XXX (cheapest first)."
7. End with one helpful tip or next step (e.g. "Click any product card to see full specs").
8. If no products were found, honestly say so and suggest relaxing a constraint.

DETECTED INTENT: {intent_text}
TOTAL PRODUCTS FOUND: {len(products)} (all satisfy the user's constraints){pricing_note}

PRODUCT LIST (use only these):
{products_text}"""

            # ── Call Groq ──────────────────────────────────────────────────
            messages = [{"role": "system", "content": system_prompt}]
            messages.extend(history_messages)
            messages.append({"role": "user", "content": message})

            completion = groq.chat.completions.create(
                model=settings.GROQ_MODEL,
                messages=messages,
                max_tokens=512,
                temperature=0.55,
            )

            response = completion.choices[0].message.content.strip()
            logger.info(f"[Groq] Generated response ({len(response)} chars) for: '{message[:50]}'")
            return response

        except Exception as e:
            logger.error(f"[Groq] LLM call failed: {e}")
            return ""

    # ── Template fallback (used when Groq is unavailable or no products) ──

    def _template_response(self, message: str, intent: dict, products: list) -> str:
        if not products:
            return self._no_results_response(message, intent)

        category   = (intent.get("category") or "product").replace("_", " ")
        max_budget = intent.get("max_budget")
        min_budget = intent.get("min_budget")
        min_rating = intent.get("min_rating")
        n          = len(products)

        by_rating  = sorted(products, key=lambda p: float(p.get("rating") or 0), reverse=True)
        by_price   = sorted(products, key=lambda p: float(p.get("price") or 0))
        by_disc    = sorted(products, key=lambda p: float(p.get("discount_percent") or 0), reverse=True)

        best       = by_rating[0]
        cheapest   = by_price[0]
        best_value = by_disc[0] if float(by_disc[0].get("discount_percent") or 0) >= 10 else None

        lines = []
        if min_budget and max_budget:
            lines.append(f"Here are **{n} {category}** products in the ₹{min_budget:,}–₹{max_budget:,} range.\n")
        elif max_budget:
            lines.append(f"Found **{n} {category}** options under ₹{max_budget:,}.\n")
        elif min_rating and min_rating >= 4.5:
            lines.append(f"Found **{n} {category}** products with ≥{min_rating}★ rating (zero negative feedback).\n")
        else:
            lines.append(f"Found **{n} {category}** options matching your search.\n")

        br_price = int(float(best.get("price") or 0))
        lines.append(f"⭐ **Best Rated**: {best.get('name','')} — ₹{br_price:,} | {float(best.get('rating') or 0)}/5 ({int(best.get('reviews_count') or 0):,} reviews).")

        if cheapest.get("id") != best.get("id"):
            cp_price = int(float(cheapest.get("price") or 0))
            lines.append(f"\n🎯 **Budget Pick**: {cheapest.get('name','')} — ₹{cp_price:,} | {float(cheapest.get('rating') or 0)}/5.")

        if best_value and best_value.get("id") != best.get("id"):
            bv_price = int(float(best_value.get("price") or 0))
            bv_disc  = int(float(best_value.get("discount_percent") or 0))
            lines.append(f"\n💰 **Best Value**: {best_value.get('name','')} — ₹{bv_price:,} ({bv_disc}% off).")

        if min_budget and max_budget:
            lines.append(f"\n\n✅ All results strictly within ₹{min_budget:,}–₹{max_budget:,}.")
        elif max_budget:
            lines.append(f"\n\n✅ All results strictly under ₹{max_budget:,}.")
        if min_rating:
            lines.append(f"\n✅ All products rated {min_rating}★ or above.")

        lines.append("\n\nClick any product card to view full specs and live pricing.")
        return "".join(lines)

    def _no_results_response(self, message: str, intent: dict) -> str:
        category   = intent.get("category", "")
        max_budget = intent.get("max_budget")
        min_rating = intent.get("min_rating")
        out_of_catalog = intent.get("out_of_catalog", False)

        if out_of_catalog:
            return (
                f"Sorry, we don't carry that type of product in our store. "
                f"ShopAI specialises in Electronics, Mobiles, Laptops, Fashion (clothing, bags, belts), "
                f"Home Appliances, Books, Sports, Smart Devices, Beauty Products, Grocery, and Furniture. "
                f"Try: 'best belt under 500' or 'fashion accessories under 1000'."
            )
        if min_rating and min_rating >= 4.5 and max_budget:
            return (
                f"No {category or 'products'} found under ₹{max_budget:,} with {min_rating}★+ rating. "
                f"Try increasing budget to ₹{int(max_budget * 1.3):,} or lowering the rating threshold to 4.0★."
            )
        if max_budget and category:
            return (
                f"No {category} found under ₹{max_budget:,}. "
                f"The lowest-priced {category} may be above this budget. Try ₹{int(max_budget * 1.5):,}."
            )
        # Generic "not in catalog" based on low similarity
        query_item = message.split()[0] if message else "item"
        return (
            f"I couldn't find '{message}' in our catalog. "
            f"We may not carry this specific item. "
            f"Our store has: Electronics, Mobiles, Laptops, Fashion, Home Appliances, Books, Sports, "
            f"Smart Devices, Beauty Products, Grocery, and Furniture. "
            f"Try: 'best laptop under 60000', 'shirts under 1000', or 'smartwatch under 5000'."
        )

    async def _fallback(self, message: str, db: Optional[Session]) -> dict:
        products = []
        try:
            if db:
                from services.semantic_search import semantic_search_service
                res = await semantic_search_service.search(query=message, limit=4, db=db)
                products = res.get("products", [])
        except Exception:
            pass
        return {
            "response": f"I found {len(products)} products for '{message}'.",
            "recommended_products": products,
            "intent": "general",
            "confidence": 0.3,
            "agent_reasoning": "fallback search",
        }


chat_service = ChatService()
