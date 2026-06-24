"""
Database connection and session management.

Supports both SQLite (development/embedded) and PostgreSQL (production).
SQLite is used by default via the DATABASE_URL in .env — no external DB needed.
Switch to PostgreSQL in production by setting:
  DATABASE_URL=postgresql://user:pass@host:5432/dbname
"""

from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker

from core.config import settings

# Detect backend type from the connection string
_is_sqlite = settings.DATABASE_URL.startswith("sqlite")

engine = create_engine(
    settings.DATABASE_URL,
    # SQLite requires check_same_thread=False for FastAPI's async context
    connect_args={"check_same_thread": False} if _is_sqlite else {},
    # Connection pool pre-ping keeps connections healthy in production
    pool_pre_ping=not _is_sqlite,
    # Pool sizing only applies to PostgreSQL (SQLite is single-file)
    **({} if _is_sqlite else {"pool_size": 10, "max_overflow": 20}),
)

# Session factory — autocommit/autoflush off for explicit transaction control
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Base class that all ORM models inherit from
Base = declarative_base()


def get_db():
    """
    FastAPI dependency that provides a database session per request.
    Ensures the session is always closed after the request completes,
    even if an exception is raised.

    Usage:
        @router.get("/items")
        async def get_items(db: Session = Depends(get_db)):
            return db.query(Item).all()
    """
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
