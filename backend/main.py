"""
AI Shopieee — FastAPI Application Entry Point.

Registers all routers, configures middleware, and handles application lifecycle.
Run with: uvicorn main:app --host 0.0.0.0 --port 8001 --reload

API Documentation:
  Swagger UI — http://localhost:8001/docs
  ReDoc      — http://localhost:8001/redoc
"""

import time
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.trustedhost import TrustedHostMiddleware
from fastapi.responses import JSONResponse
from loguru import logger

from core.config import settings
from core.database import engine, Base
from api.routes import (
    auth_router,
    products_router,
    search_router,
    recommendations_router,
    chat_router,
    cart_router,
    orders_router,
    analytics_router,
    admin_router,
    pricing_router,
    seller_router,
)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Application lifespan manager.
    Runs once on startup (before yield) and once on shutdown (after yield).
    Creates all database tables if they don't exist — safe to run on every start.
    """
    logger.info("Starting AI Shopieee Multi-Agent E-Commerce System...")
    Base.metadata.create_all(bind=engine)
    logger.info("Database tables created/verified.")
    yield
    logger.info("Shutting down application...")


app = FastAPI(
    title="AI Shopieee — Multi-Agent E-Commerce API",
    description="""
    ## AI Shopieee — Multi-Agent AI E-Commerce System

    An e-commerce platform powered by a 6-agent AI pipeline for intelligent
    product discovery, personalised recommendations, and dynamic pricing.

    ### AI Agent Pipeline
    1. **Planner Agent**        — Parses user intent (budget, specs, category, sort order)
    2. **Semantic Search Agent** — ChromaDB vector similarity with all-MiniLM-L6-v2
    3. **Recommendation Agent**  — Hybrid collaborative + content-based filtering
    4. **Behavior Analysis Agent** — User interaction tracking and profile classification
    5. **Dynamic Pricing Agent** — Revenue optimization via demand and inventory signals
    6. **Critic Agent**         — Validates results against all hard constraints

    ### Portals
    - Customer Store:    http://localhost:3000
    - Seller Dashboard:  http://localhost:3000/seller
    - Admin Dashboard:   http://localhost:3000/admin
    """,
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
)

# ── Middleware ─────────────────────────────────────────────────────────────────

# CORS — allow the Next.js frontend to call the API
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def add_process_time_header(request: Request, call_next):
    """Add X-Process-Time response header for performance monitoring."""
    start_time = time.time()
    response = await call_next(request)
    process_time = time.time() - start_time
    response.headers["X-Process-Time"] = str(process_time)
    return response


# ── Route Registration ────────────────────────────────────────────────────────

app.include_router(auth_router,            prefix="/api/auth",            tags=["Authentication"])
app.include_router(products_router,        prefix="/api/products",        tags=["Products"])
app.include_router(search_router,          prefix="/api/search",          tags=["Semantic Search"])
app.include_router(recommendations_router, prefix="/api/recommendations",  tags=["Recommendations"])
app.include_router(chat_router,            prefix="/api/chat",            tags=["AI Chat"])
app.include_router(cart_router,            prefix="/api/cart",            tags=["Cart"])
app.include_router(orders_router,          prefix="/api/orders",          tags=["Orders"])
app.include_router(analytics_router,       prefix="/api/analytics",       tags=["Analytics"])
app.include_router(admin_router,           prefix="/api/admin",           tags=["Admin"])
app.include_router(pricing_router,         prefix="/api/pricing",         tags=["Dynamic Pricing"])
app.include_router(seller_router,          prefix="/api/seller",          tags=["Seller Dashboard"])


# ── Health Endpoints ──────────────────────────────────────────────────────────

@app.get("/", tags=["Health"])
async def root():
    """Root endpoint — confirms the API is running."""
    return {
        "message": "AI Shopieee Multi-Agent E-Commerce System",
        "status":  "operational",
        "version": "1.0.0",
        "docs":    "/docs",
    }


@app.get("/health", tags=["Health"])
async def health_check():
    """Lightweight health check endpoint for load balancers and uptime monitors."""
    return {"status": "healthy", "timestamp": time.time()}


# ── Global Error Handler ──────────────────────────────────────────────────────

@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    """Catch-all exception handler — logs the error and returns a safe 500 response."""
    logger.error(f"Unhandled exception: {exc}")
    return JSONResponse(
        status_code=500,
        content={"detail": "Internal server error", "message": str(exc)},
    )
