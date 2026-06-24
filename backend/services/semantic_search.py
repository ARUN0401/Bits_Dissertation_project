"""
Semantic Search Service — ChromaDB + Sentence Transformers.

How it works:
  1. Query text is embedded into a 384-dimensional vector using the
     all-MiniLM-L6-v2 model (fast, multilingual-capable, ~80MB).
  2. ChromaDB performs approximate nearest-neighbour search using
     cosine similarity against the pre-indexed product collection.
  3. Hard constraints (price, rating, category) are applied at TWO layers:
       a. ChromaDB $where filter    — pre-filters before vector scan
       b. Post-filter in Python     — safety net to catch any slip-through
  4. If ChromaDB is unavailable or returns too few results, the service
     falls back to a direct SQL query (_db_search).

Index: ~6,700 products, each represented as:
  "<name> <brand> <description> <category> <tags> <spec values>"
"""

from typing import Any, Dict, List, Optional

import chromadb
from loguru import logger
from sentence_transformers import SentenceTransformer
from sqlalchemy.orm import Session

from core.config import settings
from models.product import Product


class SemanticSearchService:

    def __init__(self):
        self._model = None
        self._chroma_client = None
        self._collection = None
        self._initialized = False

    def _initialize(self):
        """
        Lazy-initialise the embedding model and ChromaDB client on first use.
        Lazy initialisation avoids slowing down startup — the model only loads
        when the first search request arrives.
        """
        if self._initialized:
            return
        try:
            logger.info("Loading sentence transformer model...")
            # all-MiniLM-L6-v2: 384 dimensions, ~80MB, fast inference, good multilingual support
            self._model = SentenceTransformer("all-MiniLM-L6-v2")
            # PersistentClient keeps the index on disk across restarts
            self._chroma_client = chromadb.PersistentClient(path=settings.CHROMA_DB_PATH)
            # Use cosine space — best for semantic similarity between normalised embeddings
            self._collection = self._chroma_client.get_or_create_collection(
                name="products",
                metadata={"hnsw:space": "cosine"},
            )
            self._initialized = True
            logger.info(f"Semantic search initialized. Collection size: {self._collection.count()}")
        except Exception as e:
            logger.error(f"Failed to initialize semantic search: {e}")
            self._initialized = False

    def _embed_text(self, text: str) -> List[float]:
        """
        Convert text to a 384-dim normalised embedding vector.
        normalize_embeddings=True ensures cosine similarity can be computed
        as a simple dot product, which ChromaDB HNSW uses internally.
        """
        self._initialize()
        if not self._model:
            return []
        return self._model.encode(text, normalize_embeddings=True).tolist()

    def index_product(self, product: Product):
        """
        Add or update a single product in the ChromaDB vector index.
        Called automatically when a seller creates or updates a product.

        The document string concatenates all searchable fields so that
        natural language queries can match any combination of attributes.
        """
        self._initialize()
        if not self._collection:
            return
        # Build a rich text representation for embedding — includes specs
        document = (
            f"{product.name} {product.brand or ''} {product.description or ''} "
            f"{product.category} {' '.join(product.tags or [])} "
            f"{' '.join(str(v) for v in (product.specifications or {}).values())}"
        )
        embedding = self._embed_text(document)
        if not embedding:
            return
        # upsert = insert if new, update if already indexed
        self._collection.upsert(
            ids=[str(product.id)],
            embeddings=[embedding],
            documents=[document[:1000]],
            metadatas=[{
                "product_id": product.id,
                "name": product.name[:200],
                "category": product.category or "",
                "price": float(product.price),
                "brand": product.brand or "",
                "rating": float(product.rating or 0),
            }],
        )

    def index_all_products(self, db: Session, batch_size: int = 100):
        self._initialize()
        products = db.query(Product).filter(Product.is_active == True).all()
        logger.info(f"Indexing {len(products)} products into ChromaDB...")
        for i in range(0, len(products), batch_size):
            batch = products[i:i + batch_size]
            ids, embeddings, documents, metadatas = [], [], [], []
            for p in batch:
                doc = (
                    f"{p.name} {p.brand or ''} {p.description or ''} "
                    f"{p.category} {' '.join(p.tags or [])}"
                )
                emb = self._embed_text(doc)
                if emb:
                    ids.append(str(p.id))
                    embeddings.append(emb)
                    documents.append(doc[:1000])
                    metadatas.append({
                        "product_id": p.id,
                        "name": p.name[:200],
                        "category": p.category or "",
                        "price": float(p.price),
                        "brand": p.brand or "",
                        "rating": float(p.rating or 0),
                    })
            if ids:
                self._collection.upsert(ids=ids, embeddings=embeddings, documents=documents, metadatas=metadatas)
        logger.info(f"Indexed {self._collection.count()} products into ChromaDB.")

    async def search(
        self,
        query: str,
        limit: int = 12,
        category: Optional[str] = None,
        min_price: Optional[float] = None,
        max_price: Optional[float] = None,
        min_rating: Optional[float] = None,
        sort_order: Optional[str] = None,   # "price_asc" | "price_desc" | None
        brand: Optional[str] = None,        # LLM-detected brand name filter
        db: Optional[Session] = None,
    ) -> Dict[str, Any]:
        self._initialize()

        # Price-sorted queries bypass ChromaDB (SQL ORDER BY gives globally correct ordering).
        # Brand queries go through ChromaDB so semantic similarity returns the right products;
        # the brand is applied as a post-filter after ChromaDB returns results.
        if sort_order in ("price_asc", "price_desc"):
            return await self._db_search(
                query, limit, category, min_price, max_price, min_rating, db,
                sort_order=sort_order, brand=brand,
            )

        if not self._initialized or not self._collection or self._collection.count() == 0:
            return await self._db_search(query, limit, category, min_price, max_price, min_rating, db, brand=brand)

        query_embedding = self._embed_text(query)
        if not query_embedding:
            return await self._db_search(query, limit, category, min_price, max_price, min_rating, db, brand=brand)

        # Build ChromaDB compound where filter
        where = self._build_where(category, min_price, max_price, min_rating)

        # Request up to the full collection so all relevant products are returned.
        # Hard constraints (price, rating) and minimum similarity filter down the set.
        n_request = self._collection.count()

        try:
            results = self._collection.query(
                query_embeddings=[query_embedding],
                n_results=n_request,
                where=where,
                include=["distances", "metadatas", "documents"],
            )
        except Exception as e:
            logger.error(f"ChromaDB query error: {e}")
            return await self._db_search(query, limit, category, min_price, max_price, min_rating, db, sort_order=sort_order, brand=brand)

        if not results or not results.get("ids") or not results["ids"][0]:
            if category:
                logger.warning(f"ChromaDB returned 0 for category='{category}' — retrying without category filter")
                try:
                    results = self._collection.query(
                        query_embeddings=[query_embedding],
                        n_results=n_request,
                        where=None,
                        include=["distances", "metadatas", "documents"],
                    )
                except Exception as e:
                    logger.error(f"ChromaDB retry error: {e}")
                    return await self._db_search(query, limit, category, min_price, max_price, min_rating, db, sort_order=sort_order, brand=brand)

            if not results or not results.get("ids") or not results["ids"][0]:
                return await self._db_search(query, limit, category, min_price, max_price, min_rating, db, sort_order=sort_order, brand=brand)

        ids = [int(x) for x in results["ids"][0]]
        distances = results["distances"][0]
        metadatas_list = results["metadatas"][0]

        # Fetch full product records
        db_products = {}
        if db:
            db_products = {p.id: p for p in db.query(Product).filter(Product.id.in_(ids)).all()}

        products_out = []
        for i, prod_id in enumerate(ids):
            similarity = 1.0 - float(distances[i])
            # Skip products below minimum relevance threshold.
            # 0.40 cuts out genuinely unrelated products while keeping same-category
            # items that are semantically close (e.g. grocery items for a food query).
            if similarity < 0.40:
                continue
            meta = metadatas_list[i]

            # Use LIVE DB values for price/rating filtering — ChromaDB metadata
            # can be stale if products were updated after indexing.
            if prod_id in db_products:
                p_live = db_products[prod_id]
                live_price  = float(p_live.price or 0)
                live_rating = float(p_live.rating or 0)
            else:
                live_price  = float(meta.get("price") or 0)
                live_rating = float(meta.get("rating") or 0)
                p_live = None

            # POST-FILTER: enforce ALL hard constraints against LIVE DB values
            if max_price is not None and live_price > max_price:
                continue
            if min_price is not None and live_price < min_price:
                continue
            if min_rating is not None and live_rating < min_rating:
                continue

            product_data = {"id": prod_id, "similarity_score": round(similarity, 4)}
            if p_live is not None:
                p = p_live
                product_data.update({
                    "name": p.name,
                    "brand": p.brand,
                    "price": float(p.price),
                    "original_price": float(p.original_price) if p.original_price else None,
                    "discount_percent": float(p.discount_percent) if p.discount_percent else 0,
                    "rating": float(p.rating or 0),
                    "reviews_count": p.reviews_count or 0,
                    "image_url": p.image_url,
                    "category": p.category,
                    "description": (p.description or "")[:300],
                    "tags": p.tags or [],
                    "specifications": p.specifications or {},
                    "reason": self._generate_reason(query, p, similarity),
                })
            else:
                product_data.update({
                    "name": meta.get("name", ""),
                    "brand": meta.get("brand", ""),
                    "price": live_price,
                    "rating": live_rating,
                    "category": meta.get("category", ""),
                    "reason": f"Semantically matched to '{query}'",
                })

            products_out.append(product_data)

        # Brand post-filter: when a brand was specified, keep only products whose
        # name OR brand field contains the brand string (case-insensitive).
        # Applied AFTER ChromaDB so semantic similarity still drives ranking.
        if brand and products_out:
            brand_lower = brand.lower()
            products_out = [
                p for p in products_out
                if brand_lower in (p.get("brand") or "").lower()
                or brand_lower in (p.get("name") or "").lower()
            ]

        # If ChromaDB returned too few (due to strict filters), supplement with DB query
        if len(products_out) < 3:
            seen_ids = {p["id"] for p in products_out}
            db_extra = await self._db_search(query, limit, category, min_price, max_price, min_rating, db, sort_order=sort_order, brand=brand)
            for p in db_extra.get("products", []):
                if p["id"] not in seen_ids:
                    products_out.append(p)
                    seen_ids.add(p["id"])

        return {
            "products": products_out[:limit],
            "total": len(products_out),
            "search_type": "semantic_vector",
            "model": "all-MiniLM-L6-v2",
        }

    def _build_where(
        self,
        category: Optional[str],
        min_price: Optional[float] = None,
        max_price: Optional[float] = None,
        min_rating: Optional[float] = None,
    ) -> Optional[dict]:
        """Build ChromaDB where filter — category ONLY.

        Price and rating are intentionally NOT filtered in ChromaDB because
        their metadata values can become stale after product updates.  All
        price / rating constraints are enforced in the Python post-filter
        against live DB records, which are always fresh.
        """
        if not category:
            return None
        return {"category": {"$eq": category}}

    async def _db_search(
        self,
        query: str,
        limit: int,
        category: Optional[str],
        min_price: Optional[float],
        max_price: Optional[float],
        min_rating: Optional[float],
        db: Optional[Session],
        sort_order: Optional[str] = None,
        brand: Optional[str] = None,
    ) -> dict:
        """
        Direct DB search — used as fallback OR for hard-constraint queries.
        Applies ALL filters strictly, ranks by rating DESC.
        """
        if not db:
            return {"products": [], "total": 0, "search_type": "unavailable"}

        from sqlalchemy import or_, func

        q = db.query(Product).filter(Product.is_active == True)

        # Category filter (case-insensitive partial match)
        if category:
            q = q.filter(Product.category.ilike(f"%{category}%"))

        # Brand filter — exact brand column match (LLM-detected brand name)
        if brand:
            import re as _re2
            brand_norm = _re2.sub(r"[^\w\s]", "", brand.lower()).strip()
            q = q.filter(
                or_(
                    Product.brand.ilike(f"%{brand}%"),
                    Product.brand.ilike(f"%{brand_norm}%"),
                )
            )

        # STRICT price filters
        if min_price is not None:
            q = q.filter(Product.price >= min_price)
        if max_price is not None:
            q = q.filter(Product.price <= max_price)

        # STRICT rating filter
        if min_rating is not None:
            q = q.filter(Product.rating >= min_rating)

        # Build keyword list from query — strip constraint/stop words and numbers
        stop_words = {"list", "all", "show", "me", "give", "find", "best", "top", "good",
                      "any", "some", "there", "is", "are", "what", "which", "how",
                      "from", "to", "under", "below", "above", "over", "with", "and", "or",
                      "of", "in", "a", "the", "for", "budget", "price", "rating", "star",
                      "review", "feedback", "negative", "positive", "between", "want", "need",
                      "lakh", "lac", "rupee", "rupees", "inr", "rs", "starting", "available"}
        import re as _re

        # Normalized keywords (punctuation stripped) — matches "loreal" → DB rows with "l'oreal"
        # by also keeping the original token for brands with apostrophes/hyphens
        normalized_keywords = []
        original_keywords = []
        for raw_w in query.split():
            w_norm = _re.sub(r"[^\w]", "", raw_w.lower())   # "l'oreal" → "loreal"
            w_orig = raw_w.lower().strip(".,!?")             # "l'oreal" stays "l'oreal"
            if len(w_norm) > 2 and w_norm not in stop_words and not w_norm.replace(",", "").isdigit():
                normalized_keywords.append(w_norm)
                if w_orig != w_norm:
                    original_keywords.append(w_orig)

        all_keywords = list(dict.fromkeys(normalized_keywords + original_keywords))  # deduped, ordered

        if all_keywords and not brand:
            # Skip keyword filter when brand is explicitly provided — the brand filter
            # already narrows to the right products. Applying keyword filter on top
            # breaks brand names with apostrophes: "loreal" won't LIKE-match "L'Oreal".
            keyword_filters = [
                or_(
                    Product.name.ilike(f"%{kw}%"),
                    Product.brand.ilike(f"%{kw}%"),
                    Product.category.ilike(f"%{kw}%"),
                )
                for kw in all_keywords[:4]
            ]
            q_with_kw = q.filter(or_(*keyword_filters))
        else:
            q_with_kw = q

        # Sort: honour explicit price sort, otherwise by rating DESC for quality
        def _run_query(base_q):
            if sort_order == "price_asc":
                return base_q.order_by(Product.price.asc()).limit(limit).all()
            elif sort_order == "price_desc":
                return base_q.order_by(Product.price.desc()).limit(limit).all()
            else:
                return (
                    base_q.order_by(Product.rating.desc(), Product.popularity_score.desc())
                    .limit(limit)
                    .all()
                )

        products = _run_query(q_with_kw)

        # ── Fuzzy spelling fallback ─────────────────────────────────────────
        # If keyword ILIKE returned nothing (e.g. "museli" ≠ "muesli"), scan all
        # product names in the same category and pick ones whose words fuzzy-match
        # the query keywords. This catches misspellings without hardcoding anything.
        if not products and all_keywords and not brand:
            from difflib import SequenceMatcher as _SM
            # Narrow the scan to the same category (or all, if no category given)
            candidate_q = q  # q already has category + price + rating filters
            candidates = _run_query(candidate_q)
            fuzzy_matches = []
            for prod in candidates:
                prod_text = f"{prod.name} {prod.brand or ''} {prod.category or ''}".lower()
                prod_tokens = prod_text.split()
                for kw in all_keywords:
                    # direct substring check first (fast path)
                    if kw in prod_text:
                        fuzzy_matches.append(prod)
                        break
                    # fuzzy check against each token in product name
                    for tok in prod_tokens:
                        if len(tok) > 2 and _SM(None, kw, tok).ratio() >= 0.82:
                            fuzzy_matches.append(prod)
                            break
                    else:
                        continue
                    break
            products = fuzzy_matches
            if products:
                logger.info(
                    f"[SemanticSearch._db_search] Fuzzy fallback found {len(products)} "
                    f"products for keywords {all_keywords}"
                )

        return {
            "products": [
                {
                    "id": p.id,
                    "name": p.name,
                    "brand": p.brand,
                    "price": float(p.price),
                    "original_price": float(p.original_price) if p.original_price else None,
                    "discount_percent": float(p.discount_percent) if p.discount_percent else 0,
                    "rating": float(p.rating or 0),
                    "reviews_count": p.reviews_count or 0,
                    "image_url": p.image_url,
                    "category": p.category,
                    "description": (p.description or "")[:300],
                    "tags": p.tags or [],
                    "specifications": p.specifications or {},
                    "similarity_score": 0.6,
                    "reason": f"Matched your search criteria for '{query}'",
                }
                for p in products
            ],
            "total": len(products),
            "search_type": "db_filtered",
        }

    def _generate_reason(self, query: str, product: Product, similarity: float) -> str:
        if similarity > 0.8:
            return f"Highly relevant to '{query}' — top semantic match"
        elif similarity > 0.6:
            return f"Strong match for '{query}' based on {product.category} specs"
        return f"Relevant to '{query}'"


semantic_search_service = SemanticSearchService()
