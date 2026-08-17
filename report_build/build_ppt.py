# -*- coding: utf-8 -*-
"""Build the AI Shopieee dissertation defence presentation (.pptx) with python-pptx."""
import os
from pptx import Presentation
from pptx.util import Inches, Pt, Emu
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE

HERE = os.path.dirname(__file__)
FIG = os.path.join(HERE, "figures")
OUT = os.path.join(os.path.dirname(HERE), "AI_Shopieee_Dissertation_Presentation.pptx")

BG_DARK = RGBColor(0x0F, 0x0A, 0x2E)
BG_MID = RGBColor(0x1A, 0x10, 0x40)
CARD = RGBColor(0x23, 0x18, 0x55)
VIOLET = RGBColor(0x7C, 0x3A, 0xED)
VIOLET_LT = RGBColor(0xA7, 0x8B, 0xFA)
TEAL = RGBColor(0x0E, 0xA5, 0xE9)
AMBER = RGBColor(0xF5, 0x9E, 0x0B)
GREEN = RGBColor(0x10, 0xB9, 0x81)
PINK = RGBColor(0xEC, 0x48, 0x99)
ORANGE = RGBColor(0xF9, 0x73, 0x16)
WHITE = RGBColor(0xFF, 0xFF, 0xFF)
LGRAY = RGBColor(0xCB, 0xD5, 0xE1)
DGRAY = RGBColor(0x94, 0xA3, 0xB8)
PHDGRAY = RGBColor(0xFB, 0xBF, 0x24)

prs = Presentation()
prs.slide_width = Inches(13.333)
prs.slide_height = Inches(7.5)
BLANK = prs.slide_layouts[6]
SW, SH = prs.slide_width, prs.slide_height


def slide(bg=BG_MID):
    s = prs.slides.add_slide(BLANK)
    r = s.shapes.add_shape(MSO_SHAPE.RECTANGLE, 0, 0, SW, SH)
    r.fill.solid(); r.fill.fore_color.rgb = bg; r.line.fill.background()
    r.shadow.inherit = False
    s.shapes._spTree.remove(r._element); s.shapes._spTree.insert(2, r._element)
    return s


def box(s, x, y, w, h, fill=CARD, line=None, radius=True):
    shp = s.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE if radius else MSO_SHAPE.RECTANGLE,
                             Inches(x), Inches(y), Inches(w), Inches(h))
    shp.fill.solid(); shp.fill.fore_color.rgb = fill
    if line is None:
        shp.line.fill.background()
    else:
        shp.line.color.rgb = line; shp.line.width = Pt(1)
    shp.shadow.inherit = False
    return shp


def text(s, x, y, w, h, runs, align=PP_ALIGN.LEFT, anchor=MSO_ANCHOR.TOP, space=4):
    tb = s.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = tb.text_frame; tf.word_wrap = True; tf.vertical_anchor = anchor
    tf.margin_left = tf.margin_right = Inches(0.05); tf.margin_top = tf.margin_bottom = Inches(0.02)
    if isinstance(runs, str):
        runs = [(runs, 18, WHITE, False, False)]
    first = True
    for item in runs:
        txt, sz, col, bold = item[0], item[1], item[2], item[3]
        italic = item[4] if len(item) > 4 else False
        bullet = item[5] if len(item) > 5 else False
        p = tf.paragraphs[0] if first else tf.add_paragraph()
        first = False
        p.alignment = align; p.space_after = Pt(space)
        r = p.add_run(); r.text = ("•  " + txt) if bullet else txt
        r.font.size = Pt(sz); r.font.bold = bold; r.font.italic = italic
        r.font.color.rgb = col; r.font.name = "Calibri"
    return tb


def header(s, title, sub=None):
    bar = s.shapes.add_shape(MSO_SHAPE.RECTANGLE, 0, 0, SW, Inches(1.15))
    bar.fill.solid(); bar.fill.fore_color.rgb = BG_DARK; bar.line.fill.background()
    bar.shadow.inherit = False
    text(s, 0.5, 0.12, 12.3, 0.6, [(title, 30, WHITE, True)])
    if sub:
        text(s, 0.5, 0.74, 12.3, 0.35, [(sub, 14, VIOLET_LT, False, True)])


def pic(s, fname, x, y, w=None, h=None):
    kw = {}
    if w: kw["width"] = Inches(w)
    if h: kw["height"] = Inches(h)
    s.shapes.add_picture(os.path.join(FIG, fname), Inches(x), Inches(y), **kw)


def chips(s, y, items):
    n = len(items); cw = 1.9; gap = 0.12
    total = n * cw + (n - 1) * gap
    x = (13.333 - total) / 2
    for lbl, col in items:
        b = box(s, x, y, cw, 0.5, CARD)
        text(s, x, y, cw, 0.5, [(lbl, 12, col, True)], align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE)
        x += cw + gap


# ── Slide 1 — Title ──────────────────────────────────────────────────────────
s = slide(BG_DARK)
c = s.shapes.add_shape(MSO_SHAPE.OVAL, Inches(10.3), Inches(-0.8), Inches(3.6), Inches(3.6))
c.fill.solid(); c.fill.fore_color.rgb = VIOLET; c.line.fill.background(); c.shadow.inherit = False
c.fill.fore_color.rgb = RGBColor(0x2A, 0x1A, 0x6A)
text(s, 0.5, 0.7, 12.3, 0.5, [("AI SHOPIEEE", 22, VIOLET_LT, True)], align=PP_ALIGN.CENTER)
text(s, 0.8, 1.5, 11.7, 2.0,
     [("Design and Implementation of an End-to-End Multi-Agent AI System for Personalized "
       "E-Commerce Search, Recommendation and Revenue Optimization", 30, WHITE, True)],
     align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE)
ln = s.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(5.4), Inches(3.7), Inches(2.5), Inches(0.05))
ln.fill.solid(); ln.fill.fore_color.rgb = VIOLET; ln.line.fill.background(); ln.shadow.inherit = False
text(s, 0.5, 3.95, 12.3, 1.3, [
    ("Arun Kumar", 18, WHITE, True),
    ("ID No. 2024AA05876   |   M.Tech (Artificial Intelligence and Machine Learning)", 14, LGRAY, False),
    ("BITS Pilani — Work Integrated Learning Programmes (WILP)", 13, DGRAY, False),
], align=PP_ALIGN.CENTER)
chips(s, 5.5, [("Planner", VIOLET), ("Semantic", TEAL), ("Recommend", GREEN),
               ("Behavior", AMBER), ("Pricing", PINK), ("Critic", ORANGE)])
text(s, 0.5, 6.7, 12.3, 0.4,
     [("Supervisor: Sarath Kumar M   •   Faculty Mentor: R. Rajasudha   •   August 2026",
       12, PHDGRAY, False, True)], align=PP_ALIGN.CENTER)

# ── Slide 2 — Agenda ─────────────────────────────────────────────────────────
s = slide()
header(s, "Agenda", "What this presentation covers")
items = ["Problem & Motivation", "Proposed Solution", "System Architecture", "The 6-Agent Pipeline",
         "Agent Deep-Dives", "Technology Stack", "Semantic Search & NLP", "Comparative Analysis",
         "Testing & Validation", "Results & Metrics", "Challenges & Solutions", "Conclusion & Future Work"]
for i, it in enumerate(items):
    col = i % 2; row = i // 2
    x = 0.7 + col * 6.3; y = 1.5 + row * 0.92
    box(s, x, y, 5.9, 0.72, CARD)
    o = s.shapes.add_shape(MSO_SHAPE.OVAL, Inches(x + 0.15), Inches(y + 0.16), Inches(0.4), Inches(0.4))
    o.fill.solid(); o.fill.fore_color.rgb = VIOLET; o.line.fill.background(); o.shadow.inherit = False
    text(s, x + 0.15, y + 0.16, 0.4, 0.4, [(str(i + 1), 12, WHITE, True)], align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE)
    text(s, x + 0.7, y, 5.0, 0.72, [(it, 15, WHITE, False)], anchor=MSO_ANCHOR.MIDDLE)

# ── Slide 3 — Problem Statement ──────────────────────────────────────────────
s = slide()
header(s, "Problem Statement", "What is broken in traditional e-commerce search?")
probs = [
    ("Rigid Filter Dropdowns", "Users must know the exact taxonomy; mismatches return nothing.", VIOLET),
    ("No Semantic Understanding", "'Something cozy for winter' returns nothing — no NLP layer.", TEAL),
    ("Spelling Intolerance", "'museli' or 'kerchief' fails silently with no correction.", AMBER),
    ("Hardcoded Logic", "200+ keyword-to-category maps break on new products.", PINK),
    ("No Personalization", "Every user gets identical results regardless of history.", GREEN),
    ("Static Pricing", "Prices ignore demand signals — missed revenue.", ORANGE),
]
for i, (t, d, c) in enumerate(probs):
    col = i % 2; row = i // 2
    x = 0.6 + col * 6.35; y = 1.45 + row * 1.72
    box(s, x, y, 6.0, 1.55, CARD)
    bar = s.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(x), Inches(y), Inches(0.12), Inches(1.55))
    bar.fill.solid(); bar.fill.fore_color.rgb = c; bar.line.fill.background(); bar.shadow.inherit = False
    text(s, x + 0.3, y + 0.12, 5.5, 0.4, [(f"{i+1}.  {t}", 16, WHITE, True)])
    text(s, x + 0.3, y + 0.62, 5.5, 0.85, [(d, 13, LGRAY, False)])

# ── Slide 4 — Proposed Solution ──────────────────────────────────────────────
s = slide()
header(s, "Proposed Solution — AI Shopieee", "Natural language first; agents do the rest")
box(s, 0.6, 1.45, 6.0, 5.3, CARD)
text(s, 0.85, 1.6, 5.5, 0.4, [("Key Innovations", 18, VIOLET_LT, True)])
text(s, 0.85, 2.15, 5.5, 4.4, [
    ("Plain-English queries — no filter dropdowns", 15, LGRAY, False, False, True),
    ("Six specialized AI agents on every search", 15, LGRAY, False, False, True),
    ("Groq LLaMA 3.3 70B for intent + validation", 15, LGRAY, False, False, True),
    ("ChromaDB vector index over 6,700+ products", 15, LGRAY, False, False, True),
    ("384-dim Sentence-Transformer embeddings", 15, LGRAY, False, False, True),
    ("Dual-mode CriticAgent relevance gate", 15, LGRAY, False, False, True),
    ("Demand-driven dynamic pricing (advisory)", 15, LGRAY, False, False, True),
    ("Behavioural personalization loop", 15, LGRAY, False, False, True),
    ("Zero-hardcoding — fully LLM-driven", 15, GREEN, True, False, True),
])
box(s, 6.9, 1.45, 5.9, 5.3, CARD)
text(s, 7.15, 1.6, 5.4, 0.4, [("User Journey", 18, TEAL, True)])
steps = [("User types a natural-language query", WHITE), ("PlannerAgent extracts structured intent", VIOLET_LT),
         ("SemanticSearch retrieves by meaning", TEAL), ("RecommendationAgent re-ranks by quality", AMBER),
         ("Behaviour + Pricing run in parallel", PINK), ("CriticAgent validates relevance", GREEN),
         ("Personalized, validated results returned", WHITE)]
for i, (t, c) in enumerate(steps):
    y = 2.2 + i * 0.62
    box(s, 7.15, y, 5.4, 0.5, BG_DARK)
    text(s, 7.3, y, 5.1, 0.5, [(f"{i+1}.  {t}", 13, c, False)], anchor=MSO_ANCHOR.MIDDLE)

# ── Slide 5 — Architecture (figure) ──────────────────────────────────────────
s = slide()
header(s, "System Architecture", "Layered, independently scalable, containerized")
pic(s, "fig_architecture.png", 2.4, 1.35, w=8.5)

# ── Slide 6 — Pipeline (figure) ──────────────────────────────────────────────
s = slide(BG_DARK)
header(s, "The 6-Agent AI Pipeline", "Every search triggers all six agents")
pic(s, "fig_pipeline.png", 1.7, 1.7, w=10.0)
text(s, 0.6, 6.7, 12.1, 0.5,
     [("Agents 1-3 sequential  •  Agents 4 & 5 parallel  •  Agent 6 validates last", 14, DGRAY, False, True)],
     align=PP_ALIGN.CENTER)

# ── Slide 7 — Data flow (figure) ─────────────────────────────────────────────
s = slide()
header(s, "End-to-End Data Flow", "A single search request, start to finish")
pic(s, "fig_dataflow.png", 3.6, 1.3, h=6.0)

# ── Slide 8 — Planner + Semantic ─────────────────────────────────────────────
s = slide()
header(s, "Agents 1 & 2 — Planner and Semantic Search")
box(s, 0.6, 1.45, 6.0, 5.3, CARD)
text(s, 0.85, 1.6, 5.5, 0.4, [("PlannerAgent", 18, VIOLET_LT, True)])
text(s, 0.85, 2.15, 5.5, 4.4, [
    ("Raw NL query -> structured intent dict", 14, LGRAY, False, False, True),
    ("Extracts category, price, brand, rating, specs", 14, LGRAY, False, False, True),
    ("Groq LLaMA 3.3 70B; regex fallback", 14, LGRAY, False, False, True),
    ("Spell-corrects via product_noun field", 14, LGRAY, False, False, True),
    ("4-step fallback: vector -> retry -> SQL -> fuzzy", 14, LGRAY, False, False, True),
])
box(s, 6.9, 1.45, 5.9, 5.3, CARD)
text(s, 7.15, 1.6, 5.4, 0.4, [("SemanticSearchAgent", 18, TEAL, True)])
text(s, 7.15, 2.15, 5.4, 2.2, [
    ("all-MiniLM-L6-v2 -> 384-dim vector", 14, LGRAY, False, False, True),
    ("ChromaDB HNSW cosine search", 14, LGRAY, False, False, True),
    ("Metadata filters: price, rating, category", 14, LGRAY, False, False, True),
    ("Similarity threshold 0.40; SQL fallback", 14, LGRAY, False, False, True),
])
pic(s, "fig_semantic.png", 7.0, 4.6, w=5.7)

# ── Slide 9 — Recommendation + Behaviour ─────────────────────────────────────
s = slide()
header(s, "Agents 3 & 4 — Recommendation and Behaviour")
box(s, 0.6, 1.45, 6.0, 5.3, CARD)
text(s, 0.85, 1.6, 5.5, 0.4, [("RecommendationAgent", 18, AMBER, True)])
text(s, 0.85, 2.1, 5.5, 0.9,
     [("quality = rating x 0.75 + demand x 0.125 + behaviour x 0.125", 13, WHITE, True)])
pic(s, "fig_score.png", 1.7, 3.0, h=3.4)
box(s, 6.9, 1.45, 5.9, 5.3, CARD)
text(s, 7.15, 1.6, 5.4, 0.4, [("BehaviorAnalysisAgent", 18, PINK, True)])
text(s, 7.15, 2.1, 5.4, 2.0, [
    ("Tracks views, cart adds, purchases", 14, LGRAY, False, False, True),
    ("Weights: view 1.0 / cart 3.0 / purchase 5.0", 14, LGRAY, False, False, True),
    ("Normalized 0-1 personalization signal", 14, LGRAY, False, False, True),
    ("Cold-start safe: degrades gracefully", 14, LGRAY, False, False, True),
])
pic(s, "fig_behavior.png", 7.6, 4.1, h=2.5)

# ── Slide 10 — Pricing + Critic ──────────────────────────────────────────────
s = slide()
header(s, "Agents 5 & 6 — Pricing and Critic")
text(s, 0.6, 1.3, 12.1, 0.4, [("DynamicPricingAgent — demand-based advisory pricing", 16, GREEN, True)])
pic(s, "fig_pricing.png", 1.6, 1.75, w=10.1)
text(s, 0.6, 3.9, 12.1, 0.4, [("CriticAgent — dual-mode validation gate", 16, ORANGE, True)])
pic(s, "fig_critic.png", 4.4, 4.25, h=3.0)

# ── Slide 11 — Technology Stack ──────────────────────────────────────────────
s = slide()
header(s, "Technology Stack", "Chosen for production-grade scalability")
techs = [("Backend", "FastAPI · SQLAlchemy · Pydantic · JWT · bcrypt", VIOLET),
         ("AI / ML", "Groq LLaMA 3.3 70B · Sentence-Transformers · scikit-learn", TEAL),
         ("Vector DB", "ChromaDB · HNSW · cosine · 384-dim · 6,700+ items", GREEN),
         ("Frontend", "Next.js 14 · TypeScript · TailwindCSS · Framer Motion", AMBER),
         ("Async / Cache", "Redis (60s TTL + broker) · Celery workers", PINK),
         ("Infrastructure", "Docker · Docker Compose · SQLite / PostgreSQL", ORANGE)]
for i, (cat, it, c) in enumerate(techs):
    col = i % 2; row = i // 2
    x = 0.6 + col * 6.35; y = 1.45 + row * 1.72
    box(s, x, y, 6.0, 1.55, CARD)
    bar = s.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(x), Inches(y), Inches(6.0), Inches(0.42))
    bar.fill.solid(); bar.fill.fore_color.rgb = c; bar.line.fill.background(); bar.shadow.inherit = False
    text(s, x, y, 6.0, 0.42, [(cat, 15, WHITE, True)], align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE)
    text(s, x + 0.25, y + 0.55, 5.5, 0.9, [(it, 13, LGRAY, False)])

# ── Slide 12 — Database (figure) ─────────────────────────────────────────────
s = slide()
header(s, "Database Design", "SQLAlchemy ORM models + ChromaDB vector store")
pic(s, "fig_er.png", 2.9, 1.35, w=7.5)

# ── Slide 13 — Comparative Analysis (figure) ─────────────────────────────────
s = slide(BG_DARK)
header(s, "Comparative Analysis", "Traditional filter search vs AI Shopieee")
pic(s, "fig_compare.png", 3.1, 1.5, w=7.1)

# ── Slide 13a — Benchmarking vs Global Platforms (heatmap) ───────────────────
s = slide(BG_DARK)
header(s, "Benchmarking vs Global Platforms",
       "16 AI-capability dimensions x 9 platforms, evidence-based Y / P / - rating")
box(s, 0.3, 1.3, 6.35, 5.9, WHITE)
pic(s, "fig_capability_heatmap.png", 0.45, 1.45, w=6.05)
box(s, 6.85, 1.4, 6.15, 5.7, CARD)
text(s, 7.0, 1.6, 5.8, 5.4, [
    ("Method", 18, VIOLET_LT, True),
    ("Amazon, Alibaba, Shopify, eBay, Flipkart, Myntra, Google Shopping and "
     "Perplexity — rated only on publicly verifiable evidence.", 14, LGRAY, False, False, True),
    ("What the matrix shows", 18, VIOLET_LT, True),
    ("AI Shopieee is the only platform with full (Y) implementation on all 16 "
     "dimensions; the strongest incumbent, Amazon, reaches 5.", 14, LGRAY, False, False, True),
    ("Six dimensions are an empty column across every commercial platform:", 14, WHITE, True, False, False),
    ("6-agent pipeline  •  Critic/validation agent  •  live validation proof  •  "
     "zero-hardcoding category detection  •  explicit not-found honesty  •  "
     "end-to-end auditable AI", 13, AMBER, False, False, True),
    ("These six are the concrete research contributions of this dissertation.", 13, DGRAY, False, True, False),
], space=7)

# ── Slide 13b — Weighted Composite Score ─────────────────────────────────────
s = slide(BG_DARK)
header(s, "Weighted Composite AI-Capability Score",
       "Completeness 40% + Architecture 25% + Transparency 20% + Novelty 15%")
box(s, 0.35, 1.4, 7.7, 5.7, WHITE)
pic(s, "fig_platform_scores.png", 0.55, 1.75, w=7.3)
box(s, 8.35, 1.4, 4.65, 5.7, CARD)
text(s, 8.6, 1.65, 4.2, 5.3, [
    ("AI Shopieee", 20, WHITE, True),
    ("91 / 100 — highest of all 9 platforms", 15, GREEN, True, False, False),
    ("Amazon 78   •   Alibaba 74", 14, LGRAY, False, False, True),
    ("Google 65   •   Perplexity 60", 14, LGRAY, False, False, True),
    ("Where the margin comes from", 17, VIOLET_LT, True),
    ("Transparency & novelty: commercial platforms score 40-58 (opaque black-box AI); "
     "AI Shopieee exposes per-agent timing, confidence and a validation proof.", 13, LGRAY, False, False, True),
    ("The honest part", 17, VIOLET_LT, True),
    ("On feature completeness alone Amazon ties at 95 — billion-user marketplaces "
     "are not feature-poor. The contribution is transparent, auditable integration.", 13, LGRAY, False, False, True),
], space=7)

# ── Slide 13c — Capability Scorecard & Honest Positioning (radar) ────────────
s = slide(BG_DARK)
header(s, "Capability Scorecard & Honest Positioning",
       "Six dimensions, 0-10 scale — AI Shopieee vs Amazon vs Perplexity")
box(s, 0.4, 1.4, 6.5, 5.75, WHITE)
pic(s, "fig_dimension_radar.png", 0.7, 1.68, w=5.7)
box(s, 7.15, 1.4, 5.85, 5.75, CARD)
text(s, 7.3, 1.65, 5.5, 5.4, [
    ("Totals (/ 60)", 18, VIOLET_LT, True),
    ("AI Shopieee 55    •    Amazon 35    •    Perplexity 30", 15, WHITE, True, False, False),
    ("Leads on five dimensions", 17, GREEN, True),
    ("Architecture depth, AI transparency, research novelty and multi-role support — "
     "the dimensions a dissertation is expected to advance — and matches the field on "
     "feature completeness.", 13.5, LGRAY, False, False, True),
    ("Trails on exactly one", 17, AMBER, True),
    ("Scale & operational maturity (5 vs Amazon's 10): a deliberate, defensible "
     "boundary — an academic prototype does not out-scale billion-user infrastructure.", 13.5, LGRAY, False, False, True),
    ("55/60 reflects academic capability breadth, not commercial readiness.", 13, DGRAY, False, True, False),
], space=7)

# ── Slide 14 — Testing & Validation ──────────────────────────────────────────
s = slide()
header(s, "Testing & Validation", "Scenario-based validation across query classes")
tests = [("'something for my morning run'", "Semantic match -> running/fitness; Critic confirms", GREEN),
         ("'laptop under 90000 for editing'", "Extract max_price; gate skipped; ranked by quality", TEAL),
         ("'museli' (misspelled)", "Spell-corrected -> muesli -> cereals retrieved", AMBER),
         ("'kerchief' (rare term)", "Semantic match -> Fashion; LLM gate validates", VIOLET_LT),
         ("'asdfghjk' (nonsense)", "No match -> explicit not-in-catalogue message", PINK),
         ("'mobile under 10000'", "Hard filter removes costly phones; gate skipped", ORANGE)]
for i, (q, a, c) in enumerate(tests):
    y = 1.4 + i * 0.9
    box(s, 0.6, y, 12.1, 0.78, CARD)
    o = s.shapes.add_shape(MSO_SHAPE.OVAL, Inches(0.75), Inches(y + 0.24), Inches(0.3), Inches(0.3))
    o.fill.solid(); o.fill.fore_color.rgb = c; o.line.fill.background(); o.shadow.inherit = False
    text(s, 1.2, y + 0.06, 4.7, 0.66, [(q, 14, c, True)], anchor=MSO_ANCHOR.MIDDLE)
    text(s, 6.0, y + 0.06, 6.5, 0.66, [(a, 13, LGRAY, False)], anchor=MSO_ANCHOR.MIDDLE)

# ── Slide 15 — Results & Metrics ─────────────────────────────────────────────
s = slide(BG_DARK)
header(s, "Results & Metrics", "System capability and performance")
stats = [("6,700+", "Products indexed", VIOLET), ("6", "AI agents", TEAL), ("384", "Embedding dims", AMBER),
         ("0.40", "Similarity cutoff", GREEN), ("~200 ms", "LLM latency", PINK), ("0", "Hardcoded maps", ORANGE)]
for i, (n, l, c) in enumerate(stats):
    col = i % 3; row = i // 3
    x = 0.9 + col * 4.05; y = 1.55 + row * 2.35
    box(s, x, y, 3.7, 2.05, CARD)
    text(s, x, y + 0.3, 3.7, 1.0, [(n, 40, c, True)], align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE)
    text(s, x, y + 1.35, 3.7, 0.6, [(l, 15, LGRAY, False)], align=PP_ALIGN.CENTER)
text(s, 0.6, 6.9, 12.1, 0.4,
     [("Zero cold-start failure  •  Transparent agent confidence  •  Explicit not-found responses",
       13, DGRAY, False, True)], align=PP_ALIGN.CENTER)

# ── Slide 16 — Latency (figure) ──────────────────────────────────────────────
s = slide()
header(s, "Performance Profile", "Per-agent latency contribution (cold query)")
pic(s, "fig_latency.png", 3.2, 1.6, w=6.9)

# ── Slide 17 — Challenges & Solutions ────────────────────────────────────────
s = slide()
header(s, "Challenges & Solutions", "Real problems encountered and resolved")
ch = [("'kerchief' returned running shoes", "CriticAgent LLM relevance gate post-retrieval", PINK),
      ("'museli' returned no results", "LLM spell-correction + fuzzy fallback (0.82)", AMBER),
      ("Price queries showed only cheapest", "Removed auto price-sort; quality-driven ranking", TEAL),
      ("Chat widget hallucinated products", "Strict context-bounded prompt engineering", VIOLET_LT),
      ("'mobile under 10000' false negatives", "Constraint-aware gate skip logic", GREEN)]
for i, (p, sol, c) in enumerate(ch):
    y = 1.5 + i * 1.02
    box(s, 0.6, y, 12.1, 0.88, CARD)
    text(s, 0.9, y + 0.08, 5.6, 0.72, [("Problem: " + p, 14, c, True)], anchor=MSO_ANCHOR.MIDDLE)
    text(s, 6.7, y + 0.08, 5.8, 0.72, [("Solution: " + sol, 13, LGRAY, False)], anchor=MSO_ANCHOR.MIDDLE)

# ── Slide 18 — Responsible AI ────────────────────────────────────────────────
s = slide()
header(s, "Ethical Considerations & Responsible AI")
eth = [("Fairness & Bias", "Objective rating-driven ranking; auditable formula", VIOLET),
       ("Transparency", "Per-agent output, timing and confidence exposed", TEAL),
       ("Privacy", "Minimal data; bcrypt; role-based access; synthetic data", GREEN),
       ("Human Oversight", "Pricing is advisory — seller approves every change", AMBER)]
for i, (t, d, c) in enumerate(eth):
    col = i % 2; row = i // 2
    x = 0.6 + col * 6.35; y = 1.5 + row * 2.55
    box(s, x, y, 6.0, 2.3, CARD)
    bar = s.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(x), Inches(y), Inches(6.0), Inches(0.5))
    bar.fill.solid(); bar.fill.fore_color.rgb = c; bar.line.fill.background(); bar.shadow.inherit = False
    text(s, x, y, 6.0, 0.5, [(t, 16, WHITE, True)], align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE)
    text(s, x + 0.3, y + 0.7, 5.5, 1.5, [(d, 14, LGRAY, False)], anchor=MSO_ANCHOR.MIDDLE)

# ── Slide 19 — Conclusion ────────────────────────────────────────────────────
s = slide(BG_DARK)
header(s, "Conclusion", "Contributions and impact")
box(s, 0.6, 1.4, 12.1, 2.7, CARD)
text(s, 0.85, 1.55, 11.6, 0.4, [("Key Contributions", 18, VIOLET_LT, True)])
text(s, 0.85, 2.05, 11.6, 2.0, [
    ("Novel 6-agent pipeline replacing filter-based search with natural-language understanding", 14, LGRAY, False, False, True),
    ("Constraint-aware dual-mode Critic suppresses both semantic drift and false negatives", 14, LGRAY, False, False, True),
    ("Zero-hardcoding — fully extensible to new categories without code changes", 14, LGRAY, False, False, True),
    ("Behavioural personalization loop and demand-based advisory pricing", 14, LGRAY, False, False, True),
    ("Transparent, explainable pipeline with an admin visualization panel", 14, LGRAY, False, False, True),
])
imp = [("Search Quality", VIOLET), ("Revenue", GREEN), ("Extensibility", TEAL), ("Transparency", AMBER)]
for i, (l, c) in enumerate(imp):
    x = 0.6 + i * 3.08
    box(s, x, 4.35, 2.9, 1.9, CARD)
    o = s.shapes.add_shape(MSO_SHAPE.OVAL, Inches(x + 1.25), Inches(4.55), Inches(0.4), Inches(0.4))
    o.fill.solid(); o.fill.fore_color.rgb = c; o.line.fill.background(); o.shadow.inherit = False
    text(s, x, 5.1, 2.9, 0.9, [(l, 15, c, True)], align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE)

# ── Slide 20 — Future Work ───────────────────────────────────────────────────
s = slide()
header(s, "Future Work")
fw = [("Fine-tuned embeddings", "Domain-specific model trained on search logs", VIOLET),
      ("Collaborative filtering", "Community-level preference patterns", TEAL),
      ("Multi-modal search", "Image-based product retrieval (vision-language)", AMBER),
      ("A/B testing framework", "Quantify revenue and conversion impact", GREEN),
      ("Streaming results", "Per-agent WebSocket updates, lower perceived latency", PINK),
      ("Bounded RL pricing", "Autonomous pricing within seller-set limits", ORANGE)]
for i, (t, d, c) in enumerate(fw):
    col = i % 2; row = i // 2
    x = 0.6 + col * 6.35; y = 1.45 + row * 1.72
    box(s, x, y, 6.0, 1.55, CARD)
    o = s.shapes.add_shape(MSO_SHAPE.OVAL, Inches(x + 0.2), Inches(y + 0.2), Inches(0.32), Inches(0.32))
    o.fill.solid(); o.fill.fore_color.rgb = c; o.line.fill.background(); o.shadow.inherit = False
    text(s, x + 0.7, y + 0.12, 5.1, 0.4, [(t, 15, c, True)])
    text(s, x + 0.3, y + 0.62, 5.5, 0.85, [(d, 13, LGRAY, False)])

# ── Slide 21 — References ────────────────────────────────────────────────────
s = slide()
header(s, "Selected References")
refs = [
    "[1] Reimers & Gurevych (2019). Sentence-BERT. EMNLP.",
    "[2] Malkov & Yashunin (2018). HNSW. IEEE TPAMI.",
    "[3] Meta AI (2024). The LLaMA 3 Herd of Models. arXiv:2407.21783.",
    "[4] Park et al. (2023). Generative Agents. UIST.",
    "[5] Karpukhin et al. (2020). Dense Passage Retrieval. EMNLP.",
    "[6] Devlin et al. (2019). BERT. NAACL.",
    "[7] Zhao et al. (2023). LLMs for Information Retrieval. arXiv:2310.07554.",
    "[8] Yao et al. (2023). ReAct. ICLR.",
    "[9] Wooldridge & Jennings (1995). Intelligent Agents. KER.",
    "[10] den Boer (2015). Dynamic Pricing and Learning. Surveys in OR & MS.",
]
box(s, 0.6, 1.4, 12.1, 5.4, CARD)
text(s, 0.9, 1.6, 11.5, 5.0, [(r, 14, LGRAY, False) for r in refs], space=8)

# ── Slide 22 — Thank You / Q&A ───────────────────────────────────────────────
s = slide(BG_DARK)
o = s.shapes.add_shape(MSO_SHAPE.OVAL, Inches(4.9), Inches(2.1), Inches(3.5), Inches(3.5))
o.fill.solid(); o.fill.fore_color.rgb = VIOLET; o.line.fill.background(); o.shadow.inherit = False
text(s, 4.9, 2.1, 3.5, 3.5, [("Thank You", 30, WHITE, True), ("Questions?", 22, WHITE, False)],
     align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE)
text(s, 0.5, 6.1, 12.3, 0.5,
     [("Arun Kumar  |  ID 2024AA05876  |  M.Tech (AIML)  |  BITS Pilani WILP", 14, LGRAY, False)],
     align=PP_ALIGN.CENTER)

prs.save(OUT)
print("SAVED:", OUT, "| slides:", len(prs.slides._sldIdLst))
