# AI Shopieee — Multi-Agent AI E-Commerce System

**MTech AIML Dissertation Project**

> Design and Implementation of an End-to-End Multi-Agent AI System for Personalized Recommendation and Revenue Optimization in E-commerce

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                     MULTI-AGENT AI PIPELINE                     │
│                                                                 │
│  PlannerAgent → SemanticSearchAgent → RecommendationAgent       │
│       ↓                                                         │
│  BehaviorAnalysisAgent → DynamicPricingAgent → CriticAgent      │
└─────────────────────────────────────────────────────────────────┘
         ↓                    ↓                    ↓
┌──────────────┐   ┌──────────────────┐   ┌─────────────────┐
│   Frontend   │   │  FastAPI Backend  │   │   Vector DB     │
│  Next.js 14  │◄──│  Python 3.11     │──►│   ChromaDB      │
│  TypeScript  │   │  SQLAlchemy      │   │  all-MiniLM-L6  │
│  Tailwind CSS│   │  JWT Auth (HS256) │   │   + SQLite      │
└──────────────┘   └──────────────────┘   └─────────────────┘
```

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 14, TypeScript, Tailwind CSS, Framer Motion |
| Backend | Python 3.11, FastAPI, SQLAlchemy |
| AI / NLP | Sentence Transformers (all-MiniLM-L6-v2), Groq LLM (Llama 3.3 70B) |
| Vector DB | ChromaDB (cosine similarity, 384-dim embeddings) |
| Database | SQLite (development) / PostgreSQL (production) |
| Authentication | JWT HS256 — 3 roles: customer, seller, admin |
| Task Queue | Celery + Redis (background pricing/recommendation updates) |

## Quick Start

### Prerequisites
- Node.js 18+
- Python 3.11+
- Groq API Key (free at console.groq.com — for the AI Chat feature)

### 1. Configure environment
```bash
# Backend
cp backend/.env.example backend/.env
# Set GROQ_API_KEY in backend/.env (optional — template fallback works without it)

# Frontend
cp frontend/.env.example frontend/.env.local
# NEXT_PUBLIC_API_URL=http://localhost:8001
```

### 2. Start the backend
```bash
cd backend
python -m venv venv
venv\Scripts\activate          # Windows
pip install -r requirements.txt
python -m uvicorn main:app --host 0.0.0.0 --port 8001 --reload
```

### 3. Start the frontend
```bash
cd frontend
npm install
npm run dev
```

### 4. Access the application
| Portal | URL |
|--------|-----|
| Customer Store | http://localhost:3000 |
| Seller Dashboard | http://localhost:3000/seller |
| Admin Dashboard | http://localhost:3000/admin |
| API Documentation | http://localhost:8001/docs |

## AI Agents

| Agent | Role |
|-------|------|
| **PlannerAgent** | Parses user intent — budget, specs, category, sort order |
| **SemanticSearchAgent** | ChromaDB vector similarity search (all-MiniLM-L6-v2) |
| **RecommendationAgent** | Hybrid collaborative + content-based filtering |
| **BehaviorAnalysisAgent** | Tracks interactions and builds user engagement profiles |
| **DynamicPricingAgent** | Revenue optimization via demand and inventory signals |
| **CriticAgent** | Validates results — enforces budget, rating, and similarity constraints |

## Project Structure

```
├── frontend/              # Next.js 14 application
│   └── src/
│       ├── app/           # Pages (customer, seller, admin portals)
│       ├── components/    # Reusable UI components
│       ├── lib/           # API client
│       ├── store/         # Zustand state (auth, cart)
│       └── types/         # TypeScript definitions
│
├── backend/               # FastAPI backend + AI agents
│   ├── ai_agents/         # 6 AI agent implementations
│   ├── api/routes/        # REST API endpoints
│   ├── core/              # Config, database, security
│   ├── models/            # SQLAlchemy ORM models
│   ├── schemas/           # Pydantic request/response schemas
│   ├── services/          # Business logic (search, pricing, recs)
│   ├── tasks/             # Celery background tasks
│   └── main.py            # Application entry point
│
├── datasets/              # Data generation and seeding scripts
├── docker/                # Docker configurations
└── docker-compose.yml     # Multi-service orchestration
```

## API Endpoints

Full documentation available at `http://localhost:8001/docs`

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/auth/login` | User authentication — returns JWT |
| `POST` | `/api/auth/register` | New customer registration |
| `GET`  | `/api/products` | Product listing with filters and pagination |
| `GET`  | `/api/search/semantic` | AI semantic search (natural language) |
| `GET`  | `/api/recommendations/{user_id}` | Personalized recommendations |
| `POST` | `/api/chat` | AI chat assistant (multi-agent pipeline) |
| `GET`  | `/api/admin/agents-demo` | Live AI pipeline demo endpoint |
| `GET`  | `/api/admin/dashboard` | Admin KPI dashboard data |
| `GET`  | `/api/pricing/optimize/{id}` | Dynamic price optimization |
| `GET`  | `/api/seller/products` | Seller's product management |

## Demo Credentials

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@shopieee.com | Admin@123 |
| Seller | gamezone@shopieee.com | GameZone@123 |
| Customer | customer@shopieee.com | Customer@123 |

## License

Academic use only — MTech Dissertation Project
