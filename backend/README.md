# ShopAI Backend — FastAPI + Multi-Agent AI

## Architecture

```
backend/
├── main.py                 # FastAPI app entry point
├── core/
│   ├── config.py           # Pydantic settings
│   ├── database.py         # SQLAlchemy engine + session
│   ├── security.py         # JWT auth + password hashing
│   └── redis_client.py     # Redis caching layer
├── models/                 # SQLAlchemy ORM models
│   ├── user.py
│   ├── product.py
│   ├── order.py
│   └── analytics.py
├── schemas/                # Pydantic request/response schemas
├── api/routes/             # FastAPI routers
│   ├── auth.py             # Login, register, demo
│   ├── products.py         # Product CRUD + filtering
│   ├── search.py           # Semantic AI search
│   ├── recommendations.py  # AI recommendation pipeline
│   ├── chat.py             # AI chat assistant
│   ├── cart.py             # Shopping cart
│   ├── orders.py           # Order management
│   ├── analytics.py        # Behavior tracking
│   ├── pricing.py          # Dynamic pricing
│   └── admin.py            # Admin analytics
├── ai_agents/
│   ├── base_agent.py       # Abstract base class
│   └── planner_agent.py    # Orchestrator agent
└── services/
    ├── semantic_search.py  # ChromaDB vector search
    ├── recommendation_service.py  # Hybrid filtering
    ├── pricing_service.py  # Dynamic pricing
    ├── chat_service.py     # LangChain chat
    └── behavior_service.py # User analytics
```

## Setup

### 1. Create virtual environment
```bash
python -m venv venv
venv\Scripts\activate      # Windows
source venv/bin/activate   # Linux/Mac
```

### 2. Install dependencies
```bash
pip install -r requirements.txt
```

### 3. Configure environment
```bash
cp ../.env.example ../.env
# Edit .env with your database URL and OpenAI key
```

### 4. Start database services
```bash
# Using Docker
docker-compose up -d postgres redis

# Or install locally and configure DATABASE_URL in .env
```

### 5. Start the server
```bash
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

### 6. Seed data (run after starting server)
```bash
cd ../datasets/scripts
python generate_data.py        # Generate 5200 products
python seed_database.py        # Load into PostgreSQL
python generate_embeddings.py  # Index into ChromaDB
```

## API Documentation
Visit `http://localhost:8000/docs` for interactive Swagger UI.

## Multi-Agent Pipeline

```
User Query
    │
    ▼
PlannerAgent
    ├── parse_intent(query)     → category, budget, features
    ├── SemanticSearchService   → ChromaDB vector search
    ├── RecommendationService   → Hybrid collaborative filtering
    ├── PricingService          → Demand-based price signals
    └── CriticAgent             → Relevance validation
    │
    ▼
Ranked Results with Explanations
```

## Key Endpoints

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/auth/login` | JWT login |
| POST | `/api/auth/demo-login` | Demo login (no password) |
| GET | `/api/products` | List with filters + pagination |
| GET | `/api/search/semantic?q=` | AI semantic search |
| GET | `/api/recommendations/user/{id}` | Personalized recs |
| POST | `/api/recommendations/query` | NL query → recs |
| POST | `/api/chat/message` | AI chat assistant |
| GET | `/api/pricing/optimize/{id}` | Dynamic pricing |
| GET | `/api/admin/dashboard` | Analytics dashboard |

## Environment Variables

| Variable | Description |
|----------|-------------|
| `DATABASE_URL` | PostgreSQL connection string |
| `REDIS_URL` | Redis connection string |
| `SECRET_KEY` | JWT signing key |
| `OPENAI_API_KEY` | OpenAI API key (optional — fallback mode available) |
| `CHROMA_DB_PATH` | ChromaDB storage path |
