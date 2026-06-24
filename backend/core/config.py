"""
Application configuration — loaded from environment variables via .env file.

All settings have sensible defaults for local development.
For production, override them via environment variables or a .env file.

Required for full functionality:
  GROQ_API_KEY  — enables the AI Chat assistant's natural language responses
                  (free at console.groq.com, uses Llama 3.3 70B)

Optional overrides for production:
  DATABASE_URL  — switch to PostgreSQL for scalability
  SECRET_KEY    — change to a random 64-char string in production
  ALLOWED_ORIGINS — add your production frontend domain
"""

from functools import lru_cache
from typing import List

from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    # ── Application ────────────────────────────────────────────────────────
    APP_NAME: str = "ShopAI"
    ENVIRONMENT: str = "development"
    DEBUG: bool = True

    # ── Database ───────────────────────────────────────────────────────────
    # Default: SQLite for zero-setup local development
    # Production: set to postgresql://user:pass@host:5432/dbname
    DATABASE_URL: str = "postgresql://ecommerce_user:ecommerce_pass@localhost:5432/ecommerce_db"

    # ── Redis (Celery broker) ──────────────────────────────────────────────
    REDIS_URL: str = "redis://localhost:6379"

    # ── Security ───────────────────────────────────────────────────────────
    # IMPORTANT: Change SECRET_KEY to a secure random string in production
    SECRET_KEY: str = "your-super-secret-key-minimum-32-characters"
    ALGORITHM: str = "HS256"                    # JWT signing algorithm
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30       # JWT token TTL

    # ── AI / LLM ───────────────────────────────────────────────────────────
    # OpenAI — not used in current implementation (kept for future use)
    OPENAI_API_KEY: str = ""

    # Groq LLM — powers the AI Chat assistant
    # Get a free key at: https://console.groq.com
    GROQ_API_KEY: str = ""
    GROQ_MODEL: str = "llama-3.3-70b-versatile"  # Fast, high-quality model

    # ── ChromaDB Vector Store ──────────────────────────────────────────────
    # Path to the persisted ChromaDB directory
    # Contains ~6,700 product embeddings (all-MiniLM-L6-v2, 384 dimensions)
    CHROMA_DB_PATH: str = "./vector_db/chroma_data"

    # ── CORS ───────────────────────────────────────────────────────────────
    # Add production domain here when deploying (e.g. "https://shopieee.com")
    ALLOWED_ORIGINS: List[str] = [
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "https://shopai.vercel.app",
    ]

    # ── Pagination ─────────────────────────────────────────────────────────
    DEFAULT_PAGE_SIZE: int = 20
    MAX_PAGE_SIZE: int = 100

    # ── Recommendation Engine ──────────────────────────────────────────────
    RECOMMENDATION_LIMIT: int = 10
    SIMILARITY_THRESHOLD: float = 0.7   # Minimum cosine similarity to include in results

    class Config:
        env_file = ".env"
        case_sensitive = True
        extra = "ignore"     # Ignore unknown env vars — safe for deployment


@lru_cache()
def get_settings() -> Settings:
    """Cached settings loader — reads .env once and caches for the process lifetime."""
    return Settings()


settings = get_settings()
