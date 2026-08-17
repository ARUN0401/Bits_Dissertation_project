"""
Generate all figures for the AI Shopieee dissertation report.
Outputs PNGs into report_build/figures/ at 200 DPI.
"""
import os
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.patches import FancyBboxPatch, FancyArrowPatch, Rectangle
import numpy as np

FIG_DIR = os.path.join(os.path.dirname(__file__), "figures")
os.makedirs(FIG_DIR, exist_ok=True)

# Palette
INDIGO = "#1A1040"
VIOLET = "#7C3AED"
VIOLET_LT = "#A78BFA"
TEAL = "#0EA5E9"
AMBER = "#F59E0B"
GREEN = "#10B981"
PINK = "#EC4899"
ORANGE = "#F97316"
GREY = "#94A3B8"
CARD = "#EEF2FF"
INK = "#1F2937"

plt.rcParams["font.family"] = "DejaVu Sans"


def save(fig, name):
    path = os.path.join(FIG_DIR, name)
    fig.savefig(path, dpi=200, bbox_inches="tight", facecolor="white")
    plt.close(fig)
    print("wrote", name)


def rbox(ax, x, y, w, h, text, fc, tc="white", fs=11, bold=True, ec="none"):
    box = FancyBboxPatch((x, y), w, h, boxstyle="round,pad=0.02,rounding_size=0.12",
                         linewidth=1.2, edgecolor=ec, facecolor=fc, mutation_aspect=1)
    ax.add_patch(box)
    ax.text(x + w / 2, y + h / 2, text, ha="center", va="center",
            color=tc, fontsize=fs, fontweight="bold" if bold else "normal", wrap=True)


def arrow(ax, x1, y1, x2, y2, color=GREY, lw=1.8, style="-|>"):
    ax.add_patch(FancyArrowPatch((x1, y1), (x2, y2), arrowstyle=style,
                                 mutation_scale=16, lw=lw, color=color))


# ── Fig 1: Layered architecture ────────────────────────────────────────────
def fig_architecture():
    fig, ax = plt.subplots(figsize=(9, 6.2))
    ax.set_xlim(0, 10); ax.set_ylim(0, 11); ax.axis("off")
    layers = [
        ("PRESENTATION LAYER\nNext.js 14  •  TypeScript  •  TailwindCSS  •  Framer Motion", TEAL, 9.3),
        ("API GATEWAY LAYER\nFastAPI  •  REST  •  JWT Auth (HS256)  •  Redis Cache (60s TTL)", VIOLET, 7.7),
        ("MULTI-AGENT AI PIPELINE\nPlanner - Semantic - Recommendation - Behavior - Pricing - Critic", AMBER, 6.1),
        ("SERVICE LAYER\nSemanticSearch  •  ChatService  •  PricingService  •  RecommendationSvc", GREEN, 4.5),
        ("ASYNC / TASK LAYER\nCelery Workers  •  Redis Broker  •  Background pricing / behavior jobs", PINK, 2.9),
        ("DATA LAYER\nSQLite / PostgreSQL (SQLAlchemy ORM)  +  ChromaDB HNSW (384-dim)", "#6366F1", 1.3),
    ]
    for text, color, y in layers:
        rbox(ax, 0.4, y, 9.2, 1.15, text, color, fs=9.2)
    for y in [9.3, 7.7, 6.1, 4.5, 2.9]:
        arrow(ax, 5.0, y, 5.0, y - 0.45, color=INK, lw=1.6)
        arrow(ax, 4.6, y - 0.45, 4.6, y, color=INK, lw=1.6)
    save(fig, "fig_architecture.png")


# ── Fig 2: 6-agent pipeline ────────────────────────────────────────────────
def fig_pipeline():
    fig, ax = plt.subplots(figsize=(9.2, 4.6))
    ax.set_xlim(0, 12); ax.set_ylim(0, 6); ax.axis("off")
    agents = [
        ("1\nPlanner", VIOLET, "Intent +\nspell-correct"),
        ("2\nSemantic", TEAL, "384-dim\nHNSW search"),
        ("3\nRecommend", AMBER, "Composite\nquality score"),
        ("4\nBehavior", PINK, "View/cart/\npurchase"),
        ("5\nPricing", GREEN, "Demand-based\nadjustment"),
        ("6\nCritic", ORANGE, "Hard rules +\nLLM gate"),
    ]
    x = 0.3
    w = 1.7
    ys = 3.3
    ax.text(0.3, 5.5, "User Query", color=VIOLET, fontsize=11, fontweight="bold")
    for i, (name, color, sub) in enumerate(agents):
        rbox(ax, x, ys, w, 1.5, name, color, fs=11)
        ax.text(x + w / 2, ys - 0.5, sub, ha="center", va="center", color=INK, fontsize=8.2)
        if i < 5:
            arrow(ax, x + w, ys + 0.75, x + w + 0.18, ys + 0.75, color=INK)
        x += w + 0.18
    # parallel note
    ax.text(6.0, 1.3, "Agents 1-3 sequential  •  Agents 4 & 5 parallel after Semantic  •  Agent 6 validates last",
            ha="center", fontsize=9, color=GREY, style="italic")
    ax.text(11.7, 5.5, "Ranked &\nValidated", color=GREEN, fontsize=10, fontweight="bold", ha="right")
    save(fig, "fig_pipeline.png")


# ── Fig 3: Data-flow / sequence of a search request ────────────────────────
def fig_dataflow():
    fig, ax = plt.subplots(figsize=(8.6, 7.2))
    ax.set_xlim(0, 10); ax.set_ylim(0, 13); ax.axis("off")
    steps = [
        ("User submits NL query (POST /api/search)", TEAL),
        ("FastAPI authenticates JWT, invokes pipeline", VIOLET),
        ("PlannerAgent -> Groq LLaMA 3.3 70B -> intent dict", VIOLET_LT),
        ("SemanticSearchAgent embeds query (all-MiniLM-L6-v2)", TEAL),
        ("ChromaDB HNSW query + $where metadata filter", AMBER),
        ("Similarity >= 0.40 candidates -> RecommendationAgent", GREEN),
        ("Composite score re-rank; top-2 flagged", AMBER),
        ("BehaviorAgent + PricingAgent run in parallel", PINK),
        ("CriticAgent: hard-constraint pass + LLM gate", ORANGE),
        ("Final ranked list -> cached in Redis (60s) -> UI", "#6366F1"),
    ]
    y = 12
    for i, (text, color) in enumerate(steps):
        rbox(ax, 1.0, y, 8.0, 0.82, text, color, fs=9.6)
        if i < len(steps) - 1:
            arrow(ax, 5.0, y, 5.0, y - 0.38, color=INK, lw=1.5)
        y -= 1.2
    save(fig, "fig_dataflow.png")


# ── Fig 4: ER diagram ──────────────────────────────────────────────────────
def fig_er():
    fig, ax = plt.subplots(figsize=(9.4, 7.0))
    ax.set_xlim(0, 14); ax.set_ylim(0, 11); ax.axis("off")

    def entity(x, y, title, fields, color):
        h = 0.5 + 0.32 * len(fields)
        rbox(ax, x, y, 3.0, 0.45, title, color, fs=10)
        ax.add_patch(Rectangle((x, y - h + 0.45), 3.0, h - 0.45, facecolor="white",
                               edgecolor=color, linewidth=1.3))
        for i, f in enumerate(fields):
            ax.text(x + 0.12, y - 0.05 - 0.30 * (i + 1), f, fontsize=7.2, color=INK, va="center")
        return (x, y, 3.0, h)

    entity(0.4, 10.4, "User", ["PK id", "email, username", "role", "hashed_password", "business_name"], VIOLET)
    entity(5.3, 10.4, "Product", ["PK id", "name, brand", "category, price", "rating, tags(JSON)", "FK seller_id"], TEAL)
    entity(10.4, 10.4, "Review", ["PK id", "FK user_id", "FK product_id", "rating, body", "ai_summary"], PINK)
    entity(0.4, 6.2, "Order", ["PK id", "FK user_id", "order_number", "status, total", "payment_status"], AMBER)
    entity(0.4, 2.6, "CartItem", ["PK id", "FK user_id", "FK product_id", "quantity"], GREEN)
    entity(5.3, 6.0, "OrderItem", ["PK id", "FK order_id", "FK product_id", "quantity, price"], AMBER)
    entity(5.3, 2.7, "UserBehavior", ["PK id", "FK user_id", "FK product_id", "action(enum)", "session_id, ts"], PINK)
    entity(10.4, 6.2, "PricingLog", ["PK id", "FK product_id", "orig/opt price", "demand_score", "confidence"], GREEN)
    entity(10.4, 2.9, "SearchLog", ["PK id", "FK user_id", "query", "results_count"], "#6366F1")
    entity(10.4, 0.2, "AIAgentLog", ["PK id", "agent_name", "exec_time_ms", "confidence"], ORANGE)

    # a few relationship lines
    for (x1, y1, x2, y2) in [(3.4, 10.1, 5.3, 10.1), (3.4, 6.0, 3.4, 3.0),
                             (6.8, 10.1, 6.8, 7.0), (6.8, 6.0, 6.8, 4.4),
                             (8.3, 10.1, 10.4, 10.1), (3.4, 5.9, 5.3, 3.2)]:
        ax.plot([x1, x2], [y1, y2], color=GREY, lw=1.0, linestyle="--")
    save(fig, "fig_er.png")


# ── Fig 5: Semantic search flow ────────────────────────────────────────────
def fig_semantic():
    fig, ax = plt.subplots(figsize=(9, 3.4))
    ax.set_xlim(0, 13); ax.set_ylim(0, 4); ax.axis("off")
    stages = [
        ('"cozy winter jacket"', GREY, INK),
        ("all-MiniLM-L6-v2\nencoder", TEAL, "white"),
        ("384-dim\nquery vector", VIOLET_LT, INK),
        ("ChromaDB\nHNSW search", AMBER, "white"),
        ("cosine sim\n>= 0.40", GREEN, "white"),
        ("filtered\nproducts", VIOLET, "white"),
    ]
    x = 0.2
    w = 1.9
    for i, (t, fc, tc) in enumerate(stages):
        rbox(ax, x, 1.4, w, 1.2, t, fc, tc=tc, fs=9)
        if i < len(stages) - 1:
            arrow(ax, x + w, 2.0, x + w + 0.18, 2.0, color=INK)
        x += w + 0.18
    save(fig, "fig_semantic.png")


# ── Fig 6: CriticAgent two-pass flowchart ──────────────────────────────────
def fig_critic():
    fig, ax = plt.subplots(figsize=(7.6, 6.6))
    ax.set_xlim(0, 10); ax.set_ylim(0, 12); ax.axis("off")
    rbox(ax, 3.0, 11.0, 4.0, 0.9, "Candidate product list", VIOLET, fs=10)
    rbox(ax, 3.0, 9.4, 4.0, 1.0, "PASS 1\nHard-constraint filter\n(price / rating)", AMBER, fs=9.5)
    arrow(ax, 5.0, 11.0, 5.0, 10.4, color=INK)
    # decision
    ax.add_patch(plt.Polygon([(5.0, 8.9), (7.2, 7.9), (5.0, 6.9), (2.8, 7.9)], closed=True,
                             facecolor=TEAL, edgecolor="none"))
    ax.text(5.0, 7.9, "Query <= 3 words\n& NO price/rating\nconstraint?", ha="center", va="center",
            color="white", fontsize=8.5, fontweight="bold")
    arrow(ax, 5.0, 9.4, 5.0, 8.9, color=INK)
    rbox(ax, 0.4, 5.4, 3.4, 1.0, "NO -> skip gate\nreturn Pass-1 list", GREY, fs=9)
    rbox(ax, 5.9, 5.4, 3.6, 1.0, "YES -> PASS 2\nLLM relevance gate\n(product_noun)", GREEN, fs=9)
    arrow(ax, 3.6, 7.6, 2.1, 6.4, color=INK); ax.text(2.4, 7.1, "no", fontsize=8, color=INK)
    arrow(ax, 6.4, 7.6, 7.7, 6.4, color=INK); ax.text(7.3, 7.1, "yes", fontsize=8, color=INK)
    rbox(ax, 5.9, 3.6, 3.6, 1.0, "LLM returns subset\nor [] -> not_in_catalog", ORANGE, fs=9)
    arrow(ax, 7.7, 5.4, 7.7, 4.6, color=INK)
    rbox(ax, 3.0, 1.6, 4.0, 1.0, "Final validated results", VIOLET, fs=10)
    arrow(ax, 2.1, 5.4, 4.2, 2.6, color=INK)
    arrow(ax, 7.7, 3.6, 5.8, 2.6, color=INK)
    save(fig, "fig_critic.png")


# ── Fig 7: Recommendation composite score (donut) ──────────────────────────
def fig_score():
    fig, ax = plt.subplots(figsize=(5.4, 4.4))
    sizes = [75, 12.5, 12.5]
    labels = ["Rating\n75%", "Demand\n12.5%", "Behavior\n12.5%"]
    colors = [VIOLET, AMBER, TEAL]
    ax.pie(sizes, labels=labels, colors=colors, startangle=90,
           wedgeprops=dict(width=0.42, edgecolor="white"),
           textprops=dict(fontsize=11, color=INK, fontweight="bold"))
    ax.text(0, 0, "quality\nscore", ha="center", va="center", fontsize=12, fontweight="bold", color=INDIGO)
    ax.set_aspect("equal")
    save(fig, "fig_score.png")


# ── Fig 8: Pricing demand zones ────────────────────────────────────────────
def fig_pricing():
    fig, ax = plt.subplots(figsize=(8.4, 2.8))
    ax.set_xlim(0, 1); ax.set_ylim(0, 1); ax.axis("off")
    zones = [(0.0, 0.3, GREEN, "LOW DEMAND\nscore < 0.3\nDiscount 5-20%"),
             (0.3, 0.7, AMBER, "NEUTRAL\n0.3 - 0.7\nNo change"),
             (0.7, 1.0, "#EF4444", "HIGH DEMAND\nscore > 0.7\nIncrease 5-15%")]
    for x0, x1, c, t in zones:
        ax.add_patch(Rectangle((x0, 0.35), x1 - x0, 0.4, facecolor=c, edgecolor="white", lw=2))
        ax.text((x0 + x1) / 2, 0.55, t, ha="center", va="center", color="white",
                fontsize=9.5, fontweight="bold")
    ax.annotate("", xy=(1.02, 0.2), xytext=(-0.02, 0.2), arrowprops=dict(arrowstyle="-|>", color=INK))
    ax.text(0.5, 0.05, "demand_score = purchase_velocity x 0.7 + cart_activity_norm x 0.3",
            ha="center", fontsize=9, color=INK, family="DejaVu Sans Mono")
    save(fig, "fig_pricing.png")


# ── Fig 9: Deployment (docker compose) ─────────────────────────────────────
def fig_deploy():
    fig, ax = plt.subplots(figsize=(8.6, 5.0))
    ax.set_xlim(0, 12); ax.set_ylim(0, 8); ax.axis("off")
    ax.add_patch(Rectangle((0.3, 0.3), 11.4, 7.4, facecolor="#F8FAFC", edgecolor=GREY, lw=1.4))
    ax.text(0.55, 7.25, "Docker Compose network (bridge)", fontsize=10, color=GREY, style="italic")
    rbox(ax, 0.8, 5.4, 2.6, 1.2, "frontend\nNext.js :3000", TEAL, fs=9.5)
    rbox(ax, 4.4, 5.4, 2.6, 1.2, "backend\nFastAPI :8000", VIOLET, fs=9.5)
    rbox(ax, 8.0, 5.4, 3.0, 1.2, "celery_worker\nasync tasks", PINK, fs=9.5)
    rbox(ax, 4.4, 2.6, 2.6, 1.2, "postgres :5432", "#6366F1", fs=9.5)
    rbox(ax, 8.0, 2.6, 3.0, 1.2, "redis :6379\nbroker + cache", GREEN, fs=9.5)
    rbox(ax, 0.8, 2.6, 2.6, 1.2, "ChromaDB\n(volume)", AMBER, fs=9.5)
    arrow(ax, 3.4, 6.0, 4.4, 6.0, color=INK)
    arrow(ax, 5.7, 5.4, 5.7, 3.8, color=INK)
    arrow(ax, 7.0, 6.0, 8.0, 6.0, color=INK)
    arrow(ax, 8.0, 5.4, 6.0, 3.8, color=GREY, style="-")
    arrow(ax, 4.4, 3.2, 3.4, 3.2, color=GREY, style="-")
    arrow(ax, 9.5, 5.4, 9.5, 3.8, color=INK)
    save(fig, "fig_deploy.png")


# ── Fig 10: Use-case (actors) ──────────────────────────────────────────────
def fig_usecase():
    fig, ax = plt.subplots(figsize=(8.6, 5.4))
    ax.set_xlim(0, 12); ax.set_ylim(0, 9); ax.axis("off")
    ax.add_patch(plt.Circle((10.6, 7.2), 0.32, color=VIOLET)); ax.text(10.6, 6.4, "Customer", ha="center", fontsize=9, fontweight="bold")
    ax.add_patch(plt.Circle((10.6, 4.4), 0.32, color=TEAL)); ax.text(10.6, 3.6, "Seller", ha="center", fontsize=9, fontweight="bold")
    ax.add_patch(plt.Circle((1.2, 5.6), 0.32, color=AMBER)); ax.text(1.2, 4.8, "Admin", ha="center", fontsize=9, fontweight="bold")
    ax.add_patch(Rectangle((3.0, 0.6), 6.0, 8.0, facecolor="none", edgecolor=GREY, lw=1.4))
    ax.text(6.0, 8.2, "AI Shopieee System", ha="center", fontsize=10, color=GREY, style="italic")
    uc = [("NL Search", 7.6, VIOLET), ("View / Cart / Order", 6.6, VIOLET),
          ("AI Chat Assistant", 5.6, VIOLET), ("Manage Products", 4.6, TEAL),
          ("Pricing Recommendations", 3.6, TEAL), ("Agent Demo Panel", 2.4, AMBER),
          ("Analytics Dashboard", 1.4, AMBER)]
    for t, y, c in uc:
        ax.add_patch(FancyBboxPatch((4.0, y - 0.28), 4.0, 0.56, boxstyle="round,pad=0.02,rounding_size=0.28",
                                    facecolor=c, edgecolor="none"))
        ax.text(6.0, y, t, ha="center", va="center", color="white", fontsize=9, fontweight="bold")
    for y in [7.6, 6.6, 5.6]:
        ax.plot([8.0, 10.3], [y, 7.2], color=GREY, lw=0.8)
    for y in [4.6, 3.6]:
        ax.plot([8.0, 10.3], [y, 4.4], color=GREY, lw=0.8)
    for y in [2.4, 1.4]:
        ax.plot([4.0, 1.5], [y, 5.6], color=GREY, lw=0.8)
    save(fig, "fig_usecase.png")


# ── Fig 11: Behavior event weights (bar) ───────────────────────────────────
def fig_behavior():
    fig, ax = plt.subplots(figsize=(6.0, 3.4))
    acts = ["view", "add_to_cart", "purchase"]
    w = [1.0, 3.0, 5.0]
    ax.bar(acts, w, color=[TEAL, AMBER, GREEN], width=0.55)
    for i, v in enumerate(w):
        ax.text(i, v + 0.12, f"{v:.1f}", ha="center", fontsize=11, fontweight="bold", color=INK)
    ax.set_ylabel("event weight", fontsize=10)
    ax.set_ylim(0, 5.8)
    ax.spines[["top", "right"]].set_visible(False)
    save(fig, "fig_behavior.png")


# ── Fig 12: Latency breakdown (bar) ────────────────────────────────────────
def fig_latency():
    fig, ax = plt.subplots(figsize=(7.4, 3.6))
    agents = ["Planner\n(LLM)", "Semantic", "Recommend", "Behavior", "Pricing", "Critic\n(LLM opt.)"]
    ms = [210, 55, 12, 18, 20, 120]
    ax.barh(agents[::-1], ms[::-1], color=[ORANGE, GREEN, PINK, AMBER, TEAL, VIOLET][::-1])
    for i, v in enumerate(ms[::-1]):
        ax.text(v + 4, i, f"{v} ms", va="center", fontsize=9, color=INK)
    ax.set_xlabel("approx. latency (ms)", fontsize=10)
    ax.set_xlim(0, 260)
    ax.spines[["top", "right"]].set_visible(False)
    save(fig, "fig_latency.png")


# ── Fig 13: Comparative bar (traditional vs AI Shopieee) ───────────────────
def fig_compare():
    fig, ax = plt.subplots(figsize=(8.0, 4.2))
    dims = ["Semantic\nunderstanding", "Typo\ntolerance", "Personal-\nization",
            "Zero-shot\nrecall", "Extensi-\nbility", "Explain-\nability"]
    trad = [1, 1, 1, 1, 2, 2]
    ai = [5, 5, 4, 5, 5, 5]
    x = np.arange(len(dims))
    ax.bar(x - 0.2, trad, 0.38, label="Traditional filter search", color=GREY)
    ax.bar(x + 0.2, ai, 0.38, label="AI Shopieee", color=VIOLET)
    ax.set_xticks(x); ax.set_xticklabels(dims, fontsize=8.5)
    ax.set_ylabel("capability (1-5)", fontsize=10)
    ax.set_ylim(0, 6)
    ax.legend(fontsize=9, loc="upper left")
    ax.spines[["top", "right"]].set_visible(False)
    save(fig, "fig_compare.png")


# ── Fig 14: Methodology (iterative) ────────────────────────────────────────
def fig_method():
    fig, ax = plt.subplots(figsize=(8.4, 3.0))
    ax.set_xlim(0, 12); ax.set_ylim(0, 3); ax.axis("off")
    phases = [("Problem\nAnalysis", VIOLET), ("Data\nGeneration", TEAL), ("Agent\nDesign", AMBER),
              ("Implemen-\ntation", GREEN), ("Testing &\nValidation", PINK), ("Refinement", ORANGE)]
    x = 0.3
    w = 1.7
    for i, (t, c) in enumerate(phases):
        rbox(ax, x, 1.1, w, 1.0, t, c, fs=9)
        if i < len(phases) - 1:
            arrow(ax, x + w, 1.6, x + w + 0.18, 1.6, color=INK)
        x += w + 0.18
    ax.annotate("", xy=(0.9, 1.05), xytext=(11.2, 0.5),
                arrowprops=dict(arrowstyle="-|>", color=GREY, connectionstyle="arc3,rad=0.25", ls="--"))
    ax.text(6.0, 0.25, "iterative feedback loop", ha="center", fontsize=8.5, color=GREY, style="italic")
    save(fig, "fig_method.png")


# ── Fig 15: Overall AI-capability score across 9 platforms (bar) ───────────
def fig_platform_scores():
    fig, ax = plt.subplots(figsize=(8.2, 4.8))
    platforms = ["AI Shopieee", "Amazon", "Alibaba", "Google Shopping",
                 "Perplexity", "Flipkart", "Shopify", "Myntra", "eBay"]
    scores = [91, 78, 74, 65, 60, 55, 52, 50, 48]
    colors = [VIOLET] + [GREY] * (len(platforms) - 1)
    y = np.arange(len(platforms))[::-1]
    ax.barh(y, scores, color=colors, height=0.62)
    for yi, s in zip(y, scores):
        ax.text(s + 1.2, yi, str(s), va="center", fontsize=10,
                fontweight="bold", color=INK)
    ax.set_yticks(y)
    ax.set_yticklabels(platforms, fontsize=10)
    ax.set_xlabel("Overall AI capability score (weighted composite, / 100)", fontsize=10)
    ax.set_xlim(0, 100)
    ax.axvline(91, color=VIOLET, lw=1.0, ls="--", alpha=0.5)
    ax.spines[["top", "right"]].set_visible(False)
    save(fig, "fig_platform_scores.png")


# ── Fig 16: 16-dimension capability heatmap (Y / P / 0) ────────────────────
def fig_capability_heatmap():
    dims = [
        "Semantic Vector Search", "Multi-Agent Pipeline (6)", "NLP Intent Parsing",
        "Dynamic Pricing Intelligence", "Seller-Side AI Tools", "Recommendation Engine",
        "Critic / Validation Agent", "Real-Time AI Explainability",
        "3-Role Auth Portals", "Live Validation Proof", "Misspelling / Typo Tolerance",
        "Zero-Hardcoding Category Detect", "NL Chat Assistant",
        "Behavioural Signal Ranking", "Explicit Not-Found Honesty",
        "Auditable / Reproducible AI",
    ]
    platforms = ["AMZ", "ALI", "SHO", "eBAY", "FLK", "MYN", "GGL", "PPL", "SHOP"]
    # 0=none, 1=partial, 2=full ; columns follow `platforms` order
    M = [
        [1,1,0,0,0,0,1,2,2],  # semantic vector search
        [0,0,0,0,0,0,0,0,2],  # multi-agent pipeline
        [2,2,1,1,2,1,2,2,2],  # nlp intent parsing
        [2,1,0,1,0,0,0,0,2],  # dynamic pricing
        [1,1,2,2,0,0,0,0,2],  # seller-side ai
        [2,2,1,1,1,2,1,1,2],  # recommendation engine
        [0,0,0,0,0,0,0,0,2],  # critic / validation
        [0,0,1,1,0,0,1,1,2],  # explainability
        [1,1,1,1,0,0,0,0,2],  # 3-role auth
        [0,0,0,0,0,0,0,0,2],  # validation proof
        [2,2,1,1,2,1,2,2,2],  # typo tolerance
        [0,0,0,0,0,0,0,0,2],  # zero-hardcoding category
        [1,1,1,0,0,0,1,2,2],  # nl chat assistant
        [2,2,1,1,1,1,1,0,2],  # behavioural ranking
        [0,0,0,0,0,0,0,0,2],  # not-found honesty
        [0,0,0,0,0,0,0,1,2],  # auditable ai
    ]
    M = np.array(M)
    fig, ax = plt.subplots(figsize=(8.6, 8.6))
    cmap = matplotlib.colors.ListedColormap(["#F1F5F9", VIOLET_LT, VIOLET])
    ax.imshow(M, cmap=cmap, aspect="auto", vmin=0, vmax=2)
    ax.set_xticks(np.arange(len(platforms)))
    ax.set_xticklabels(platforms, fontsize=9.5, fontweight="bold")
    ax.set_yticks(np.arange(len(dims)))
    ax.set_yticklabels(dims, fontsize=9)
    ax.set_xticks(np.arange(-.5, len(platforms), 1), minor=True)
    ax.set_yticks(np.arange(-.5, len(dims), 1), minor=True)
    ax.grid(which="minor", color="white", linewidth=2)
    sym = {0: "-", 1: "P", 2: "Y"}
    for i in range(len(dims)):
        for j in range(len(platforms)):
            v = M[i, j]
            ax.text(j, i, sym[v], ha="center", va="center", fontsize=8.5,
                    fontweight="bold", color="white" if v else GREY)
    ax.tick_params(which="minor", length=0)
    ax.set_title("Y = full    P = partial    - = absent        (SHOP = AI Shopieee)",
                 fontsize=9.5, color=INK, pad=10)
    save(fig, "fig_capability_heatmap.png")


# ── Fig 17: Weighted dimension radar (AI Shopieee vs Amazon vs Perplexity) ──
def fig_dimension_radar():
    axes_labels = ["Feature\nCompleteness", "Architecture\nDepth", "AI\nTransparency",
                   "Research\nNovelty", "Multi-Role\nSupport", "Scale /\nMaturity"]
    # Values reconcile with the six-dimension scorecard (Table): sums 55 / 35 / 30.
    shop = [10, 10, 10, 10, 10, 5]   # total 55 / 60
    amz = [7, 5, 3, 3, 7, 10]        # total 35 / 60
    ppl = [6, 4, 6, 5, 3, 6]         # total 30 / 60
    N = len(axes_labels)
    angles = np.linspace(0, 2 * np.pi, N, endpoint=False).tolist()
    angles += angles[:1]

    def close(v):
        return v + v[:1]

    fig, ax = plt.subplots(figsize=(6.8, 6.4), subplot_kw=dict(polar=True))
    for vals, color, name in [(shop, VIOLET, "AI Shopieee"),
                              (amz, AMBER, "Amazon"),
                              (ppl, TEAL, "Perplexity")]:
        v = close(vals)
        ax.plot(angles, v, color=color, linewidth=2, label=name)
        ax.fill(angles, v, color=color, alpha=0.12)
    ax.set_xticks(angles[:-1])
    ax.set_xticklabels(axes_labels, fontsize=9.5)
    ax.set_ylim(0, 10)
    ax.set_yticks([2, 4, 6, 8, 10])
    ax.set_yticklabels(["2", "4", "6", "8", "10"], fontsize=8, color=GREY)
    ax.legend(loc="upper right", bbox_to_anchor=(1.28, 1.12), fontsize=9.5)
    save(fig, "fig_dimension_radar.png")


if __name__ == "__main__":
    fig_architecture()
    fig_pipeline()
    fig_dataflow()
    fig_er()
    fig_semantic()
    fig_critic()
    fig_score()
    fig_pricing()
    fig_deploy()
    fig_usecase()
    fig_behavior()
    fig_latency()
    fig_compare()
    fig_method()
    fig_platform_scores()
    fig_capability_heatmap()
    fig_dimension_radar()
    print("ALL FIGURES DONE")
