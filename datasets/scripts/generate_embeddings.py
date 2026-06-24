"""
Generate vector embeddings for all products and load into ChromaDB.
Run after seed_database.py.
"""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent.parent / "backend"))

from core.database import SessionLocal
from models.product import Product
from services.semantic_search import semantic_search_service
from loguru import logger


if __name__ == "__main__":
    logger.info("Starting embedding generation for all products...")
    db = SessionLocal()
    try:
        total = db.query(Product).filter(Product.is_active == True).count()
        logger.info(f"Found {total} active products to embed")

        semantic_search_service.index_all_products(db, batch_size=100)

        collection_size = semantic_search_service._collection.count() if semantic_search_service._collection else 0
        logger.info(f"ChromaDB collection size: {collection_size}")
        logger.info("Embedding generation complete!")
    except Exception as e:
        logger.error(f"Embedding generation failed: {e}")
        raise
    finally:
        db.close()
