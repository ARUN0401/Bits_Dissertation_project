const pptxgen = require("pptxgenjs");
const path = require("path");

const OUT = "D:\\Dissertation projec-bits-final\\Dissertation_Presentation.pptx";

// ─── Palette ───────────────────────────────────────────────────────────────
const BG_DARK   = "0F0A2E";   // deep indigo – title / section slides
const BG_MID    = "1A1040";   // mid-indigo – most content slides
const BG_CARD   = "231855";   // card background
const VIOLET    = "7C3AED";   // primary accent
const VIOLET_LT = "A78BFA";   // light violet
const TEAL      = "0EA5E9";   // secondary accent
const WHITE     = "FFFFFF";
const LGRAY     = "CBD5E1";   // light-gray body text
const DGRAY     = "94A3B8";   // dim-gray captions / labels
const AMBER     = "F59E0B";   // highlight / warning
const GREEN     = "10B981";   // success

// ─── Helpers ────────────────────────────────────────────────────────────────
const pres = new pptxgen();
pres.layout = "LAYOUT_16x9";
pres.author  = "Arun Kumar";
pres.title   = "Multi-Agent AI E-Commerce System";

function makeShadow() {
  return { type: "outer", color: "000000", blur: 8, offset: 3, angle: 45, opacity: 0.25 };
}

/** Slide header (title + thin purple rule replaced by bg contrast) */
function addSlideHeader(slide, title, sub) {
  slide.addShape(pres.shapes.RECTANGLE, {
    x: 0, y: 0, w: 10, h: 1.0,
    fill: { color: BG_DARK },
  });
  slide.addText(title, {
    x: 0.4, y: 0.1, w: 9.2, h: 0.75,
    fontSize: 26, bold: true, color: WHITE, fontFace: "Calibri", margin: 0,
  });
  if (sub) {
    slide.addText(sub, {
      x: 0.4, y: 0.82, w: 9.2, h: 0.25,
      fontSize: 11, color: VIOLET_LT, fontFace: "Calibri", italic: true, margin: 0,
    });
  }
}

/** Solid-fill card */
function card(slide, x, y, w, h, fillColor, radius) {
  slide.addShape(radius ? pres.shapes.ROUNDED_RECTANGLE : pres.shapes.RECTANGLE, {
    x, y, w, h,
    fill: { color: fillColor || BG_CARD },
    shadow: makeShadow(),
    rectRadius: radius || 0,
  });
}

/** Bullet list helper */
function bullets(items) {
  return items.map((t, i) => ({
    text: t,
    options: { bullet: true, fontSize: 13, color: LGRAY, fontFace: "Calibri",
               paraSpaceAfter: 5, breakLine: i < items.length - 1 },
  }));
}

// ══════════════════════════════════════════════════════════════════════════════
// SLIDE 1 – Title
// ══════════════════════════════════════════════════════════════════════════════
{
  const s = pres.addSlide();
  s.background = { color: BG_DARK };

  // Glowing circle decoration top-right
  s.addShape(pres.shapes.OVAL, { x: 7.8, y: -0.6, w: 3.2, h: 3.2,
    fill: { color: VIOLET, transparency: 75 } });
  s.addShape(pres.shapes.OVAL, { x: 8.3, y: -0.2, w: 2.2, h: 2.2,
    fill: { color: VIOLET_LT, transparency: 85 } });

  s.addText("AI Shopieee", {
    x: 0.5, y: 0.5, w: 9, h: 0.6,
    fontSize: 18, color: VIOLET_LT, bold: true, fontFace: "Calibri",
    charSpacing: 8, align: "center",
  });
  s.addText("Design and Implementation of an\nEnd-to-End Multi-Agent AI System for\nPersonalized E-Commerce Search,\nRecommendation and Revenue Optimization", {
    x: 0.5, y: 1.15, w: 9, h: 2.2,
    fontSize: 28, bold: true, color: WHITE, fontFace: "Calibri", align: "center",
  });
  s.addShape(pres.shapes.RECTANGLE, { x: 3.5, y: 3.45, w: 3.0, h: 0.04,
    fill: { color: VIOLET } });
  s.addText([
    { text: "Arun Kumar", options: { bold: true, fontSize: 16, color: WHITE, breakLine: true } },
    { text: "MTech Artificial Intelligence & Machine Learning", options: { fontSize: 13, color: LGRAY, breakLine: true } },
    { text: "BITS Pilani  |  2024–25", options: { fontSize: 13, color: DGRAY } },
  ], { x: 0.5, y: 3.55, w: 9, h: 1.2, align: "center", fontFace: "Calibri" });

  // Agent chips row
  const labels = ["Planner","Semantic","Recommend","Behavior","Pricing","Critic"];
  const colors  = [VIOLET,"0891B2","0D9488",AMBER,"EC4899",GREEN];
  labels.forEach((lbl, i) => {
    card(s, 0.3 + i * 1.58, 4.85, 1.45, 0.42, BG_CARD, 0.08);
    s.addText(lbl, { x: 0.3 + i * 1.58, y: 4.85, w: 1.45, h: 0.42,
      fontSize: 10, color: colors[i], bold: true, fontFace: "Calibri",
      align: "center", valign: "middle", margin: 0 });
  });

  s.addNotes("Title slide. Introduce the project – AI Shopieee is a production-grade e-commerce platform that replaces traditional filter-based search with a 6-agent AI pipeline powered by LLM + vector search.");
}

// ══════════════════════════════════════════════════════════════════════════════
// SLIDE 2 – Problem Statement
// ══════════════════════════════════════════════════════════════════════════════
{
  const s = pres.addSlide();
  s.background = { color: BG_MID };
  addSlideHeader(s, "Problem Statement", "What is broken in traditional e-commerce search?");

  const problems = [
    ["Rigid Filter Dropdowns", "Users must know exact category/brand/spec. Mismatches = zero results."],
    ["No Semantic Understanding", "\"Something cozy for winter\" returns nothing; no NLP layer exists."],
    ["Spelling Intolerance", "\"museli\" or \"kerchief\" fails silently — no fallback or correction."],
    ["Hardcoded Logic", "200+ keyword→category maps break when new products arrive."],
    ["No Behavioral Personalization", "Every user gets identical results regardless of history."],
    ["Static Pricing", "Prices unchanged by demand signals — missed revenue opportunity."],
  ];

  problems.forEach(([title, desc], i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const cx = 0.25 + col * 4.9;
    const cy = 1.15 + row * 1.38;
    card(s, cx, cy, 4.6, 1.25, BG_CARD, 0.08);
    s.addShape(pres.shapes.OVAL, { x: cx + 0.12, y: cy + 0.12, w: 0.36, h: 0.36,
      fill: { color: VIOLET } });
    s.addText(`${i+1}`, { x: cx + 0.12, y: cy + 0.12, w: 0.36, h: 0.36,
      fontSize: 11, bold: true, color: WHITE, fontFace: "Calibri",
      align: "center", valign: "middle", margin: 0 });
    s.addText(title, { x: cx + 0.55, y: cy + 0.1, w: 3.95, h: 0.3,
      fontSize: 13, bold: true, color: WHITE, fontFace: "Calibri", margin: 0 });
    s.addText(desc, { x: cx + 0.55, y: cy + 0.42, w: 3.95, h: 0.7,
      fontSize: 11, color: LGRAY, fontFace: "Calibri", margin: 0 });
  });

  s.addNotes("Walk through each pain point. Emphasize that existing platforms use brittle hardcoded keyword maps and cannot handle natural language or typos.");
}

// ══════════════════════════════════════════════════════════════════════════════
// SLIDE 3 – Proposed Solution
// ══════════════════════════════════════════════════════════════════════════════
{
  const s = pres.addSlide();
  s.background = { color: BG_MID };
  addSlideHeader(s, "Proposed Solution – AI Shopieee", "Natural language first, agents do the rest");

  // Left column – description
  card(s, 0.25, 1.1, 4.5, 3.9, BG_CARD, 0.08);
  s.addText("Key Innovations", { x: 0.4, y: 1.2, w: 4.2, h: 0.4,
    fontSize: 16, bold: true, color: VIOLET_LT, fontFace: "Calibri", margin: 0 });
  s.addText([
    ...bullets([
      "No filter dropdowns — plain English queries",
      "6-agent pipeline runs on every search",
      "LLM (Groq LLaMA 3.3 70B) for intent + validation",
      "ChromaDB vector index across 6,700+ products",
      "Sentence-Transformer embeddings (384-dim)",
      "CriticAgent dual-mode validation gate",
      "DynamicPricingAgent driven by real demand signals",
      "BehaviorAgent feeds personalization loop",
    ])
  ], { x: 0.4, y: 1.65, w: 4.2, h: 3.2, fontFace: "Calibri" });

  // Right column – flow
  card(s, 5.0, 1.1, 4.75, 3.9, BG_CARD, 0.08);
  s.addText("User Journey", { x: 5.15, y: 1.2, w: 4.4, h: 0.4,
    fontSize: 16, bold: true, color: TEAL, fontFace: "Calibri", margin: 0 });
  const steps = [
    ["User types query", WHITE],
    ["PlannerAgent extracts intent", VIOLET_LT],
    ["SemanticSearch retrieves products", TEAL],
    ["Recommendation re-ranks", AMBER],
    ["CriticAgent validates relevance", GREEN],
    ["Personalized results returned", WHITE],
  ];
  steps.forEach(([txt, clr], i) => {
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 5.15, y: 1.65 + i * 0.55, w: 4.4, h: 0.42,
      fill: { color: BG_DARK }, rectRadius: 0.06 });
    s.addText(`${i+1}  ${txt}`, { x: 5.15, y: 1.65 + i * 0.55, w: 4.4, h: 0.42,
      fontSize: 12, color: clr, fontFace: "Calibri",
      align: "left", valign: "middle", margin: [0, 0, 0, 10] });
    if (i < steps.length - 1) {
      s.addShape(pres.shapes.LINE, { x: 7.2, y: 2.07 + i * 0.55, w: 0, h: 0.13,
        line: { color: DGRAY, width: 1 } });
    }
  });
}

// ══════════════════════════════════════════════════════════════════════════════
// SLIDE 4 – System Architecture Overview
// ══════════════════════════════════════════════════════════════════════════════
{
  const s = pres.addSlide();
  s.background = { color: BG_MID };
  addSlideHeader(s, "System Architecture Overview", "Full-stack AI-powered e-commerce platform");

  // Layers
  const layers = [
    { label: "Frontend (Next.js 14 + TypeScript + TailwindCSS)", color: "0891B2", y: 1.1 },
    { label: "FastAPI Backend  –  REST API  /  JWT Auth  /  Redis Cache", color: VIOLET, y: 1.85 },
    { label: "6-Agent AI Pipeline  (Planner → Semantic → Recommend → Behavior → Pricing → Critic)", color: AMBER, y: 2.6 },
    { label: "Services  –  SemanticSearch  |  ChatService  |  PricingService  |  RecommendationService", color: GREEN, y: 3.35 },
    { label: "Data Layer  –  SQLite/PostgreSQL  +  ChromaDB (vector)  +  Celery workers", color: "EC4899", y: 4.1 },
  ];

  layers.forEach(({ label, color, y }) => {
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 0.25, y, w: 9.5, h: 0.62,
      fill: { color: BG_CARD }, rectRadius: 0.07, shadow: makeShadow() });
    s.addShape(pres.shapes.RECTANGLE, { x: 0.25, y, w: 0.18, h: 0.62,
      fill: { color: color } });
    s.addText(label, { x: 0.52, y, w: 9.1, h: 0.62,
      fontSize: 12, color: LGRAY, fontFace: "Calibri", valign: "middle", margin: 0 });
  });

  // Arrows between layers
  for (let i = 0; i < 4; i++) {
    s.addShape(pres.shapes.LINE, { x: 4.9, y: 1.72 + i * 0.75, w: 0, h: 0.13,
      line: { color: DGRAY, width: 1.5 } });
  }
  s.addNotes("Explain the layered architecture. Each layer is independently scalable. Docker Compose orchestrates all services.");
}

// ══════════════════════════════════════════════════════════════════════════════
// SLIDE 5 – The 6-Agent Pipeline
// ══════════════════════════════════════════════════════════════════════════════
{
  const s = pres.addSlide();
  s.background = { color: BG_DARK };
  addSlideHeader(s, "The 6-Agent AI Pipeline", "Every search triggers all six agents in sequence");

  const agents = [
    { name: "1 Planner", sub: "Intent extraction\nLLM spell-correct", color: VIOLET },
    { name: "2 Semantic", sub: "384-dim embeddings\nChromaDB HNSW", color: TEAL },
    { name: "3 Recommend", sub: "Quality re-ranking\n75% rating score", color: AMBER },
    { name: "4 Behavior", sub: "View/cart/purchase\nsignals", color: "EC4899" },
    { name: "5 Pricing", sub: "Demand-based\nprice adjustments", color: GREEN },
    { name: "6 Critic", sub: "Hard constraints\n+ LLM gate", color: "F97316" },
  ];

  agents.forEach((a, i) => {
    const x = 0.2 + i * 1.62;
    card(s, x, 1.2, 1.5, 2.2, BG_CARD, 0.1);
    s.addShape(pres.shapes.OVAL, { x: x + 0.57, y: 1.3, w: 0.36, h: 0.36,
      fill: { color: a.color } });
    s.addText(`${i+1}`, { x: x + 0.57, y: 1.3, w: 0.36, h: 0.36,
      fontSize: 11, bold: true, color: WHITE, fontFace: "Calibri",
      align: "center", valign: "middle", margin: 0 });
    s.addText(a.name.slice(2), { x, y: 1.72, w: 1.5, h: 0.36,
      fontSize: 13, bold: true, color: a.color, fontFace: "Calibri",
      align: "center", margin: 0 });
    s.addText(a.sub, { x: x + 0.05, y: 2.1, w: 1.4, h: 1.2,
      fontSize: 10, color: LGRAY, fontFace: "Calibri",
      align: "center", margin: 0 });
    if (i < 5) {
      s.addShape(pres.shapes.LINE, { x: x + 1.5, y: 2.28, w: 0.12, h: 0,
        line: { color: a.color, width: 2 } });
    }
  });

  // Two parallel rows label
  card(s, 0.2, 3.55, 9.6, 0.6, "1A0E3A", 0.08);
  s.addText("Agents 1–3 run sequentially. Agents 4 & 5 run in parallel after Semantic. Agent 6 (Critic) runs last as a validation gate.", {
    x: 0.4, y: 3.6, w: 9.2, h: 0.5,
    fontSize: 12, color: LGRAY, fontFace: "Calibri", align: "center",
  });

  // Input/Output labels
  s.addText("User Query ──►", { x: 0.1, y: 4.4, w: 2, h: 0.35,
    fontSize: 12, color: VIOLET_LT, fontFace: "Calibri", italic: true });
  s.addText("◄── Ranked & Validated Results", { x: 6.5, y: 4.4, w: 3.4, h: 0.35,
    fontSize: 12, color: GREEN, fontFace: "Calibri", italic: true, align: "right" });

  s.addNotes("This is the core innovation. Describe how each agent adds a layer of intelligence on top of the previous one.");
}

// ══════════════════════════════════════════════════════════════════════════════
// SLIDE 6 – Agent 1: PlannerAgent
// ══════════════════════════════════════════════════════════════════════════════
{
  const s = pres.addSlide();
  s.background = { color: BG_MID };
  addSlideHeader(s, "Agent 1 – PlannerAgent", "Natural language → structured intent dict");

  // Left panel
  card(s, 0.25, 1.1, 4.5, 3.9, BG_CARD, 0.08);
  s.addText("Purpose & Algorithm", { x: 0.4, y: 1.2, w: 4.2, h: 0.35,
    fontSize: 14, bold: true, color: VIOLET_LT, fontFace: "Calibri", margin: 0 });
  s.addText([
    ...bullets([
      "Parses raw NL query: regex + Groq LLaMA 3.3 70B",
      "Extracts: category, price range, brand, sort, rating",
      "Hardware specs: RAM, storage, battery, camera MP",
      "Spell-corrects via product_noun LLM field",
      "Fallback chain: ChromaDB → retry → SQL ILIKE → fuzzy scan",
      "Input: raw query string",
      "Output: intent dict + candidate products list",
    ])
  ], { x: 0.4, y: 1.6, w: 4.2, h: 3.3, fontFace: "Calibri" });

  // Right panel – code snippet
  card(s, 5.0, 1.1, 4.75, 3.9, BG_DARK, 0.08);
  s.addText("Intent Output Example", { x: 5.15, y: 1.2, w: 4.4, h: 0.35,
    fontSize: 14, bold: true, color: TEAL, fontFace: "Calibri", margin: 0 });
  const codeLines = [
    '# Query: "gaming laptop under 80000"',
    "",
    "intent = {",
    '  "category":    "Laptops",',
    '  "product_noun":"laptop",',
    '  "max_price":   80000,',
    '  "sort":        None,',
    '  "min_rating":  None,',
    '  "brand":       None,',
    '  "specs": {',
    '    "ram": None,',
    '    "storage": None',
    "  }",
    "}",
  ];
  s.addText(codeLines.join("\n"), {
    x: 5.15, y: 1.6, w: 4.5, h: 3.3,
    fontSize: 10, color: GREEN, fontFace: "Courier New",
    valign: "top", margin: [5, 8, 5, 8],
  });
  s.addNotes("PlannerAgent is the entry point. The LLM removes the need for any hardcoded category→keyword maps. Discuss the fallback chain for robustness.");
}

// ══════════════════════════════════════════════════════════════════════════════
// SLIDE 7 – Agent 2: SemanticSearchAgent
// ══════════════════════════════════════════════════════════════════════════════
{
  const s = pres.addSlide();
  s.background = { color: BG_MID };
  addSlideHeader(s, "Agent 2 – SemanticSearchAgent", "384-dimensional embeddings + HNSW cosine search");

  card(s, 0.25, 1.1, 4.5, 3.9, BG_CARD, 0.08);
  s.addText("How It Works", { x: 0.4, y: 1.2, w: 4.2, h: 0.35,
    fontSize: 14, bold: true, color: TEAL, fontFace: "Calibri", margin: 0 });
  s.addText([
    ...bullets([
      "Model: all-MiniLM-L6-v2 (Sentence Transformers)",
      "Embeds query → 384-dimensional vector",
      "ChromaDB HNSW approximate nearest-neighbour",
      "Applies $where metadata filters (price, rating, category)",
      "Similarity threshold: 0.40 — below = rejected",
      "SQL ILIKE fallback + fuzzy SequenceMatcher (0.82 threshold)",
      "Returns all products above similarity cutoff",
    ])
  ], { x: 0.4, y: 1.6, w: 4.2, h: 3.3 });

  // Diagram right
  card(s, 5.0, 1.1, 4.75, 3.9, BG_CARD, 0.08);
  s.addText("Retrieval Pipeline", { x: 5.15, y: 1.2, w: 4.4, h: 0.35,
    fontSize: 14, bold: true, color: TEAL, fontFace: "Calibri", margin: 0 });
  const steps2 = [
    ["Query text", LGRAY],
    ["all-MiniLM-L6-v2 encoder", TEAL],
    ["384-dim query vector", VIOLET_LT],
    ["ChromaDB HNSW search", AMBER],
    ["Cosine similarity ≥ 0.40", GREEN],
    ["Filtered product list", WHITE],
  ];
  steps2.forEach(([txt, clr], i) => {
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 5.3, y: 1.6 + i * 0.54, w: 4.2, h: 0.4,
      fill: { color: BG_DARK }, rectRadius: 0.06 });
    s.addText(txt, { x: 5.3, y: 1.6 + i * 0.54, w: 4.2, h: 0.4,
      fontSize: 11, color: clr, fontFace: "Calibri",
      align: "center", valign: "middle", margin: 0 });
    if (i < 5) {
      s.addShape(pres.shapes.LINE, { x: 7.3, y: 2.0 + i * 0.54, w: 0, h: 0.14,
        line: { color: DGRAY, width: 1 } });
    }
  });
}

// ══════════════════════════════════════════════════════════════════════════════
// SLIDE 8 – Agent 3: RecommendationAgent
// ══════════════════════════════════════════════════════════════════════════════
{
  const s = pres.addSlide();
  s.background = { color: BG_MID };
  addSlideHeader(s, "Agent 3 – RecommendationAgent", "Quality-driven re-ranking with composite score");

  card(s, 0.25, 1.1, 9.5, 1.1, BG_DARK, 0.08);
  s.addText("Score Formula", { x: 0.45, y: 1.15, w: 9.1, h: 0.3,
    fontSize: 13, bold: true, color: AMBER, fontFace: "Calibri", margin: 0 });
  s.addText("quality_score  =  (rating / 5) × 0.75  +  demand_norm × 0.125  +  beh_signal × 0.125", {
    x: 0.45, y: 1.45, w: 9.1, h: 0.55,
    fontSize: 14, color: WHITE, fontFace: "Courier New", bold: true, margin: 0,
  });

  card(s, 0.25, 2.35, 4.5, 2.65, BG_CARD, 0.08);
  s.addText("Scoring Components", { x: 0.4, y: 2.45, w: 4.2, h: 0.35,
    fontSize: 14, bold: true, color: AMBER, fontFace: "Calibri", margin: 0 });
  s.addText([
    ...bullets([
      "75%  — Product rating (normalized to 0–1)",
      "12.5% — Demand signal (purchases + cart velocity)",
      "12.5% — Behavioral signal (user history match)",
      "Top-2 products marked HIGHLY RECOMMENDED",
      "Input: SemanticSearch result list",
      "Output: sorted list with recommendation labels",
    ])
  ], { x: 0.4, y: 2.85, w: 4.2, h: 2.0 });

  card(s, 5.0, 2.35, 4.75, 2.65, BG_CARD, 0.08);
  s.addText("Why This Formula?", { x: 5.15, y: 2.45, w: 4.4, h: 0.35,
    fontSize: 14, bold: true, color: GREEN, fontFace: "Calibri", margin: 0 });
  s.addText([
    ...bullets([
      "Rating dominates — quality matters most",
      "Demand signal prevents stale inventory bias",
      "Behavior signal personalizes per user",
      "Lightweight — no ML training needed",
      "Scores are transparent & explainable",
    ])
  ], { x: 5.15, y: 2.85, w: 4.4, h: 2.0 });
}

// ══════════════════════════════════════════════════════════════════════════════
// SLIDE 9 – Agent 4: BehaviorAnalysisAgent
// ══════════════════════════════════════════════════════════════════════════════
{
  const s = pres.addSlide();
  s.background = { color: BG_MID };
  addSlideHeader(s, "Agent 4 – BehaviorAnalysisAgent", "User interaction history drives personalization");

  card(s, 0.25, 1.1, 4.5, 3.9, BG_CARD, 0.08);
  s.addText("Behavioral Signals", { x: 0.4, y: 1.2, w: 4.2, h: 0.35,
    fontSize: 14, bold: true, color: "EC4899", fontFace: "Calibri", margin: 0 });
  s.addText([
    ...bullets([
      "Tracks: product views, cart additions, purchases",
      "Stores in UserBehavior table (user_id, product_id, action)",
      "Computes: conversion rate = purchases / views",
      "Engagement level: high / medium / low",
      "Behavioral signal = weighted event score",
      "Signal fed back into RecommendationAgent scoring",
      "No cold-start: new users get demand-only ranking",
    ])
  ], { x: 0.4, y: 1.6, w: 4.2, h: 3.3 });

  card(s, 5.0, 1.1, 4.75, 3.9, BG_CARD, 0.08);
  s.addText("Event Weighting", { x: 5.15, y: 1.2, w: 4.4, h: 0.35,
    fontSize: 14, bold: true, color: "EC4899", fontFace: "Calibri", margin: 0 });
  s.addTable([
    [{ text: "Action", options: { bold: true, color: WHITE, fill: { color: VIOLET } } },
     { text: "Weight", options: { bold: true, color: WHITE, fill: { color: VIOLET } } }],
    ["view", "1.0"],
    ["add_to_cart", "3.0"],
    ["purchase", "5.0"],
  ], { x: 5.15, y: 1.6, w: 4.4, h: 1.5,
    border: { pt: 1, color: "334155" }, fontFace: "Calibri", fontSize: 12, color: LGRAY });

  s.addText([
    ...bullets([
      "Scores normalized to 0–1 range",
      "Recent events weighted higher",
      "Session-aware computation",
      "API: GET /api/behavior/{user_id}",
    ])
  ], { x: 5.0, y: 3.2, w: 4.75, h: 1.8, fontFace: "Calibri" });
}

// ══════════════════════════════════════════════════════════════════════════════
// SLIDE 10 – Agent 5: DynamicPricingAgent
// ══════════════════════════════════════════════════════════════════════════════
{
  const s = pres.addSlide();
  s.background = { color: BG_MID };
  addSlideHeader(s, "Agent 5 – DynamicPricingAgent", "Real-time demand-based price optimization");

  card(s, 0.25, 1.1, 4.5, 3.9, BG_CARD, 0.08);
  s.addText("Algorithm", { x: 0.4, y: 1.2, w: 4.2, h: 0.35,
    fontSize: 14, bold: true, color: GREEN, fontFace: "Calibri", margin: 0 });
  s.addText([
    ...bullets([
      "Analyzes top-6 products from each search",
      "Demand score = purchase_velocity × 0.7 + cart_activity × 0.3",
      "High demand (score > 0.7): recommend price increase",
      "Low demand (score < 0.3): recommend discount",
      "Neutral zone (0.3–0.7): no change",
      "Runs asynchronously (Celery background task)",
      "Seller dashboard shows pricing recommendations",
    ])
  ], { x: 0.4, y: 1.6, w: 4.2, h: 3.3 });

  card(s, 5.0, 1.1, 4.75, 3.9, BG_CARD, 0.08);
  s.addText("Demand → Price Action", { x: 5.15, y: 1.2, w: 4.4, h: 0.35,
    fontSize: 14, bold: true, color: GREEN, fontFace: "Calibri", margin: 0 });

  const zones = [
    { label: "High Demand", score: "Score > 0.7", action: "Increase price 5–15%", color: "EF4444" },
    { label: "Neutral", score: "0.3 – 0.7", action: "No change recommended", color: AMBER },
    { label: "Low Demand", score: "Score < 0.3", action: "Apply discount 5–20%", color: GREEN },
  ];
  zones.forEach((z, i) => {
    card(s, 5.15, 1.65 + i * 1.1, 4.4, 0.95, BG_DARK, 0.07);
    s.addShape(pres.shapes.OVAL, { x: 5.25, y: 1.72 + i * 1.1, w: 0.3, h: 0.3,
      fill: { color: z.color } });
    s.addText(z.label, { x: 5.65, y: 1.7 + i * 1.1, w: 3.8, h: 0.28,
      fontSize: 13, bold: true, color: z.color, fontFace: "Calibri", margin: 0 });
    s.addText(`${z.score}  →  ${z.action}`, { x: 5.65, y: 2.0 + i * 1.1, w: 3.8, h: 0.5,
      fontSize: 11, color: LGRAY, fontFace: "Calibri", margin: 0 });
  });
  s.addText("Revenue Impact: Prevents underselling high-demand items\nand clears slow-moving inventory automatically.", {
    x: 5.15, y: 4.45, w: 4.4, h: 0.5,
    fontSize: 10, color: DGRAY, fontFace: "Calibri", italic: true,
  });
}

// ══════════════════════════════════════════════════════════════════════════════
// SLIDE 11 – Agent 6: CriticAgent
// ══════════════════════════════════════════════════════════════════════════════
{
  const s = pres.addSlide();
  s.background = { color: BG_DARK };
  addSlideHeader(s, "Agent 6 – CriticAgent", "Dual-mode validation: hard constraints + LLM relevance gate");

  // Pass 1 box
  card(s, 0.25, 1.1, 4.5, 2.1, BG_CARD, 0.08);
  s.addText("Pass 1 – Hard Constraint Validation", { x: 0.4, y: 1.2, w: 4.2, h: 0.4,
    fontSize: 13, bold: true, color: AMBER, fontFace: "Calibri", margin: 0 });
  s.addText([
    ...bullets([
      "Checks price ceiling / floor from intent",
      "Checks minimum rating threshold",
      "Removes products failing hard constraints",
      "Deterministic — no LLM involved",
    ])
  ], { x: 0.4, y: 1.65, w: 4.2, h: 1.45 });

  // Pass 2 box
  card(s, 0.25, 3.3, 4.5, 2.1, BG_CARD, 0.08);
  s.addText("Pass 2 – LLM Relevance Gate", { x: 0.4, y: 3.4, w: 4.2, h: 0.4,
    fontSize: 13, bold: true, color: GREEN, fontFace: "Calibri", margin: 0 });
  s.addText([
    ...bullets([
      "Only for short queries (≤ 3 words) with NO price/rating constraint",
      "Uses product_noun, not raw query",
      "Prompt: 'User searched X — do these products match?'",
      "LLM returns empty → not_in_catalog = True",
      "LLM returns subset → only genuine matches kept",
    ])
  ], { x: 0.4, y: 3.85, w: 4.2, h: 1.45 });

  // Decision logic right
  card(s, 5.0, 1.1, 4.75, 4.3, BG_CARD, 0.08);
  s.addText("LLM Gate Decision Logic", { x: 5.15, y: 1.2, w: 4.4, h: 0.35,
    fontSize: 14, bold: true, color: "F97316", fontFace: "Calibri", margin: 0 });
  const logic = [
    ["Query: 'mobile under 10000'", "Skip LLM gate (has budget constraint)", AMBER],
    ["Query: 'kerchief'", "Run LLM gate — validates fashion match", GREEN],
    ["Query: 'museli'", "Spell-correct first → 'muesli' → LLM validates", TEAL],
    ["LLM returns []", "not_in_catalog=True → 'Not found' shown", "EF4444"],
  ];
  logic.forEach(([q, a, c], i) => {
    card(s, 5.15, 1.65 + i * 0.95, 4.4, 0.82, BG_DARK, 0.06);
    s.addText(`Q: ${q}`, { x: 5.25, y: 1.68 + i * 0.95, w: 4.2, h: 0.3,
      fontSize: 10, color: c, fontFace: "Calibri", bold: true, margin: 0 });
    s.addText(`→ ${a}`, { x: 5.25, y: 2.0 + i * 0.95, w: 4.2, h: 0.4,
      fontSize: 10, color: LGRAY, fontFace: "Calibri", margin: 0 });
  });
  s.addNotes("CriticAgent is the safety net. Emphasize why the LLM gate is skipped for constraint queries — the hard filter already did the semantic work.");
}

// ══════════════════════════════════════════════════════════════════════════════
// SLIDE 12 – Technology Stack
// ══════════════════════════════════════════════════════════════════════════════
{
  const s = pres.addSlide();
  s.background = { color: BG_MID };
  addSlideHeader(s, "Technology Stack", "Chosen for production-grade scalability and AI-first design");

  const techs = [
    { cat: "Backend", items: "FastAPI · SQLAlchemy · SQLite/PostgreSQL · JWT Auth · Bcrypt", color: VIOLET },
    { cat: "AI / ML", items: "Groq LLaMA 3.3 70B · Sentence Transformers (all-MiniLM-L6-v2) · ChromaDB HNSW", color: TEAL },
    { cat: "Infrastructure", items: "Docker · Docker Compose · Redis (TTL 60s) · Celery (async tasks)", color: GREEN },
    { cat: "Frontend", items: "Next.js 14 · TypeScript · TailwindCSS · Framer Motion · Axios", color: AMBER },
    { cat: "Vector DB", items: "ChromaDB — persistent HNSW index · 384-dim cosine similarity · 6,700+ products", color: "EC4899" },
    { cat: "Search Fallback", items: "SQL ILIKE keyword search · fuzzy SequenceMatcher (threshold 0.82)", color: "F97316" },
  ];

  techs.forEach(({ cat, items, color }, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const cx = 0.25 + col * 4.9;
    const cy = 1.1 + row * 1.45;
    card(s, cx, cy, 4.6, 1.3, BG_CARD, 0.08);
    s.addShape(pres.shapes.RECTANGLE, { x: cx, y: cy, w: 4.6, h: 0.35,
      fill: { color: color } });
    s.addText(cat, { x: cx, y: cy, w: 4.6, h: 0.35,
      fontSize: 12, bold: true, color: WHITE, fontFace: "Calibri",
      align: "center", valign: "middle", margin: 0 });
    s.addText(items, { x: cx + 0.1, y: cy + 0.38, w: 4.4, h: 0.85,
      fontSize: 11, color: LGRAY, fontFace: "Calibri", margin: 0 });
  });
}

// ══════════════════════════════════════════════════════════════════════════════
// SLIDE 13 – Database Design
// ══════════════════════════════════════════════════════════════════════════════
{
  const s = pres.addSlide();
  s.background = { color: BG_MID };
  addSlideHeader(s, "Database Design", "SQLAlchemy ORM models + ChromaDB vector collections");

  const models = [
    { name: "Product", fields: "id, name, brand, category, price, original_price,\ndiscount_percent, rating, reviews_count, image_url,\ndescription, tags (JSON), specifications (JSON),\nis_trending, popularity_score, is_active", color: VIOLET },
    { name: "User", fields: "id, email, name, role (buyer/seller/admin),\nhashed_password (bcrypt)", color: TEAL },
    { name: "UserBehavior", fields: "user_id, product_id,\naction (view/add_to_cart/purchase), timestamp", color: AMBER },
    { name: "SearchLog", fields: "user_id, query, search_type,\nresults_count, timestamp", color: GREEN },
    { name: "Order / OrderItem", fields: "id, user_id, total_amount, status,\nitems with product_id, quantity, price", color: "EC4899" },
  ];

  models.forEach(({ name, fields, color }, i) => {
    const col = i % 2 === 0 ? 0 : 1;
    const cx = i < 4 ? 0.25 + col * 4.9 : 2.75;
    const cy = i < 2 ? 1.1 : i < 4 ? 2.75 : 4.15;
    const cw = i === 4 ? 4.5 : 4.6;
    card(s, cx, cy, cw, 1.5, BG_CARD, 0.08);
    s.addShape(pres.shapes.RECTANGLE, { x: cx, y: cy, w: cw, h: 0.32,
      fill: { color: color } });
    s.addText(name, { x: cx, y: cy, w: cw, h: 0.32,
      fontSize: 12, bold: true, color: WHITE, fontFace: "Calibri",
      align: "center", valign: "middle", margin: 0 });
    s.addText(fields, { x: cx + 0.1, y: cy + 0.35, w: cw - 0.2, h: 1.1,
      fontSize: 10, color: LGRAY, fontFace: "Courier New", margin: 0 });
  });
}

// ══════════════════════════════════════════════════════════════════════════════
// SLIDE 14 – Frontend Architecture
// ══════════════════════════════════════════════════════════════════════════════
{
  const s = pres.addSlide();
  s.background = { color: BG_MID };
  addSlideHeader(s, "Frontend Architecture", "Next.js 14 App Router — AI-first UI design");

  card(s, 0.25, 1.1, 4.5, 3.9, BG_CARD, 0.08);
  s.addText("Pages & Routes", { x: 0.4, y: 1.2, w: 4.2, h: 0.35,
    fontSize: 14, bold: true, color: VIOLET_LT, fontFace: "Calibri", margin: 0 });
  s.addText([
    ...bullets([
      "/ — Home: trending, featured, categories",
      "/search — AI search with 6-agent pipeline chips",
      "/products/[id] — Detail + similar products",
      "/cart — Shopping cart management",
      "/orders — Order history tracking",
      "/admin/agents — AI Agent demo panel",
      "/admin/pricing — Dynamic pricing dashboard",
      "/seller — Seller product management",
    ])
  ], { x: 0.4, y: 1.6, w: 4.2, h: 3.3 });

  card(s, 5.0, 1.1, 4.75, 3.9, BG_CARD, 0.08);
  s.addText("Key UI Features", { x: 5.15, y: 1.2, w: 4.4, h: 0.35,
    fontSize: 14, bold: true, color: TEAL, fontFace: "Calibri", margin: 0 });
  s.addText([
    ...bullets([
      "Framer Motion animations for pipeline visualization",
      "6 agent cards on /search — show per-agent status",
      "AI Chat widget (bottom-right) — Groq-powered",
      "Chat uses search results as context",
      "Real-time typing indicators and streaming",
      "Tailwind dark-mode theme matches backend palette",
      "TypeScript throughout — full type safety",
      "Axios interceptors for JWT token refresh",
    ])
  ], { x: 5.15, y: 1.6, w: 4.4, h: 3.3 });
}

// ══════════════════════════════════════════════════════════════════════════════
// SLIDE 15 – NLP & Vector Search Deep Dive
// ══════════════════════════════════════════════════════════════════════════════
{
  const s = pres.addSlide();
  s.background = { color: BG_DARK };
  addSlideHeader(s, "NLP & Vector Search Deep Dive", "Semantic similarity via dense embeddings");

  card(s, 0.25, 1.1, 9.5, 0.95, BG_CARD, 0.08);
  s.addText("Query: \"cozy winter jacket\" → embed → [0.23, -0.41, 0.87, ... ] (384 dims) → HNSW search → Top-K similar products", {
    x: 0.4, y: 1.2, w: 9.2, h: 0.75,
    fontSize: 12, color: GREEN, fontFace: "Courier New",
    valign: "middle", margin: [0, 8],
  });

  card(s, 0.25, 2.2, 4.5, 2.8, BG_CARD, 0.08);
  s.addText("Why all-MiniLM-L6-v2?", { x: 0.4, y: 2.3, w: 4.2, h: 0.35,
    fontSize: 14, bold: true, color: VIOLET_LT, fontFace: "Calibri", margin: 0 });
  s.addText([
    ...bullets([
      "~80MB — fast load, CPU-friendly",
      "384-dim — good quality/speed trade-off",
      "Pre-trained on MS-MARCO (passage retrieval)",
      "Captures semantic meaning: kerchief → Fashion",
      "Products embedded at index time (not at search time)",
    ])
  ], { x: 0.4, y: 2.7, w: 4.2, h: 2.2 });

  card(s, 5.0, 2.2, 4.75, 2.8, BG_CARD, 0.08);
  s.addText("ChromaDB Configuration", { x: 5.15, y: 2.3, w: 4.4, h: 0.35,
    fontSize: 14, bold: true, color: TEAL, fontFace: "Calibri", margin: 0 });
  s.addText([
    ...bullets([
      "Space: cosine (normalized dot product)",
      "Index: HNSW (hierarchical navigable small world)",
      "Persisted to disk: vector_db/ directory",
      "Metadata: price, rating, category for $where filters",
      "6,700+ products indexed at startup",
      "Approximate NN: sub-linear query time",
    ])
  ], { x: 5.15, y: 2.7, w: 4.4, h: 2.2 });
}

// ══════════════════════════════════════════════════════════════════════════════
// SLIDE 16 – Groq LLM Integration
// ══════════════════════════════════════════════════════════════════════════════
{
  const s = pres.addSlide();
  s.background = { color: BG_MID };
  addSlideHeader(s, "Groq LLM Integration", "LLaMA 3.3 70B Versatile via Groq API");

  const usecases = [
    { title: "PlannerAgent – Intent Extraction", desc: "Parses query into structured dict: category, price, brand, specs, sort, rating, product_noun", color: VIOLET },
    { title: "PlannerAgent – Spell Correction", desc: "product_noun field corrects: 'museli' → 'muesli', 'kerchef' → 'kerchief' before vector search", color: TEAL },
    { title: "CriticAgent – Relevance Gate", desc: "Asks LLM: 'User searched X, do these products match?' Returns matching subset or empty list", color: GREEN },
    { title: "Chat Widget", desc: "Groq-powered conversational search assistant, strict prompting to prevent hallucination", color: AMBER },
  ];

  usecases.forEach(({ title, desc, color }, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    card(s, 0.25 + col * 4.9, 1.1 + row * 2.05, 4.6, 1.9, BG_CARD, 0.08);
    s.addShape(pres.shapes.RECTANGLE, { x: 0.25 + col * 4.9, y: 1.1 + row * 2.05, w: 4.6, h: 0.35,
      fill: { color: color } });
    s.addText(title, { x: 0.25 + col * 4.9, y: 1.1 + row * 2.05, w: 4.6, h: 0.35,
      fontSize: 11, bold: true, color: WHITE, fontFace: "Calibri",
      align: "center", valign: "middle", margin: 0 });
    s.addText(desc, { x: 0.35 + col * 4.9, y: 1.5 + row * 2.05, w: 4.4, h: 1.4,
      fontSize: 12, color: LGRAY, fontFace: "Calibri", margin: 0 });
  });

  s.addText("Model: llama-3.3-70b-versatile  |  Provider: Groq  |  Latency: ~200ms avg  |  Fallback: regex-only mode", {
    x: 0.25, y: 5.1, w: 9.5, h: 0.35,
    fontSize: 11, color: DGRAY, fontFace: "Calibri", italic: true, align: "center",
  });
}

// ══════════════════════════════════════════════════════════════════════════════
// SLIDE 17 – Key Challenges & Solutions
// ══════════════════════════════════════════════════════════════════════════════
{
  const s = pres.addSlide();
  s.background = { color: BG_DARK };
  addSlideHeader(s, "Key Challenges & Solutions", "Real problems encountered during development");

  const challenges = [
    { prob: "Semantic mismatch: 'kerchief' returned running shoes", sol: "Added CriticAgent LLM gate that validates product category relevance post-retrieval", color: "EF4444" },
    { prob: "Spelling tolerance: 'museli' returned no results", sol: "LLM spell-correction via product_noun + fuzzy SequenceMatcher fallback (threshold 0.82)", color: AMBER },
    { prob: "Price range searches: 'laptops under 90000' only showed cheapest", sol: "Removed automatic price_asc sort injection — let RecommendationAgent handle ordering", color: TEAL },
    { prob: "LLM hallucination in chat widget", sol: "Strict prompt engineering: 'only answer from provided products, say I don't know if unsure'", color: VIOLET_LT },
    { prob: "False negatives: 'mobile under 10000' rejected by LLM gate", sol: "Constraint-aware gate skip: if intent has price/rating constraints, skip LLM gate entirely", color: GREEN },
  ];

  challenges.forEach(({ prob, sol, color }, i) => {
    card(s, 0.25, 1.1 + i * 0.9, 9.5, 0.78, BG_CARD, 0.06);
    s.addShape(pres.shapes.OVAL, { x: 0.35, y: 1.2 + i * 0.9, w: 0.3, h: 0.3,
      fill: { color: color } });
    s.addText(`Problem: ${prob}`, { x: 0.75, y: 1.15 + i * 0.9, w: 5.4, h: 0.32,
      fontSize: 11, bold: true, color: color, fontFace: "Calibri", margin: 0 });
    s.addText(`Solution: ${sol}`, { x: 0.75, y: 1.49 + i * 0.9, w: 8.8, h: 0.32,
      fontSize: 11, color: LGRAY, fontFace: "Calibri", margin: 0 });
  });
}

// ══════════════════════════════════════════════════════════════════════════════
// SLIDE 18 – Admin AI Agent Demo Panel
// ══════════════════════════════════════════════════════════════════════════════
{
  const s = pres.addSlide();
  s.background = { color: BG_MID };
  addSlideHeader(s, "Admin AI Agent Demo Panel", "/admin/agents — transparency and explainability");

  card(s, 0.25, 1.1, 9.5, 1.15, BG_DARK, 0.08);
  s.addText("The admin panel allows running the full 6-agent pipeline on any query and visualizing each agent's output, timing, confidence score and intermediate data in real time.", {
    x: 0.45, y: 1.2, w: 9.1, h: 0.95,
    fontSize: 12, color: LGRAY, fontFace: "Calibri",
  });

  const features = [
    "Enter any search query and run the pipeline manually",
    "See each agent's execution time (ms) and status",
    "View PlannerAgent's extracted intent JSON",
    "See SemanticSearch similarity scores per product",
    "View RecommendationAgent quality scores",
    "View CriticAgent pass/fail decisions per product",
    "Export full pipeline result as JSON proof",
    "Used for dissertation demonstration and validation",
  ];
  card(s, 0.25, 2.35, 9.5, 2.9, BG_CARD, 0.08);
  s.addText("Features", { x: 0.4, y: 2.45, w: 9.1, h: 0.35,
    fontSize: 14, bold: true, color: VIOLET_LT, fontFace: "Calibri", margin: 0 });

  const half = Math.ceil(features.length / 2);
  s.addText(features.slice(0, half).map(f => ({ text: f,
    options: { bullet: true, fontSize: 12, color: LGRAY, fontFace: "Calibri",
               paraSpaceAfter: 4, breakLine: true } })),
    { x: 0.4, y: 2.85, w: 4.4, h: 2.2 });
  s.addText(features.slice(half).map((f, i) => ({ text: f,
    options: { bullet: true, fontSize: 12, color: LGRAY, fontFace: "Calibri",
               paraSpaceAfter: 4, breakLine: i < features.slice(half).length - 1 } })),
    { x: 5.1, y: 2.85, w: 4.5, h: 2.2 });
}

// ══════════════════════════════════════════════════════════════════════════════
// SLIDE 19 – Results & Metrics
// ══════════════════════════════════════════════════════════════════════════════
{
  const s = pres.addSlide();
  s.background = { color: BG_DARK };
  addSlideHeader(s, "Results & Metrics", "System performance and capabilities");

  const stats = [
    { num: "6,700+", label: "Products Indexed\nin ChromaDB", color: VIOLET },
    { num: "6", label: "AI Agents in\nPipeline", color: TEAL },
    { num: "384", label: "Embedding\nDimensions", color: AMBER },
    { num: "0.40", label: "Similarity\nThreshold", color: GREEN },
    { num: "~200ms", label: "Avg LLM\nLatency (Groq)", color: "EC4899" },
    { num: "0.82", label: "Fuzzy Match\nThreshold", color: "F97316" },
  ];

  stats.forEach(({ num, label, color }, i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const cx = 0.3 + col * 3.2;
    const cy = 1.1 + row * 2.1;
    card(s, cx, cy, 3.0, 1.85, BG_CARD, 0.1);
    s.addText(num, { x: cx, y: cy + 0.25, w: 3.0, h: 0.85,
      fontSize: 34, bold: true, color: color, fontFace: "Calibri",
      align: "center", valign: "middle", margin: 0 });
    s.addText(label, { x: cx, y: cy + 1.1, w: 3.0, h: 0.65,
      fontSize: 12, color: LGRAY, fontFace: "Calibri",
      align: "center", margin: 0 });
  });

  s.addText("Zero hardcoded keyword→category maps  |  Zero cold-start failure (fallback chain)  |  Transparent agent confidence scores", {
    x: 0.25, y: 5.15, w: 9.5, h: 0.35,
    fontSize: 11, color: DGRAY, fontFace: "Calibri", italic: true, align: "center",
  });
}

// ══════════════════════════════════════════════════════════════════════════════
// SLIDE 20 – Future Work
// ══════════════════════════════════════════════════════════════════════════════
{
  const s = pres.addSlide();
  s.background = { color: BG_MID };
  addSlideHeader(s, "Future Work", "Planned enhancements for production scale");

  const items = [
    { title: "Fine-Tuned Product Embedding Model", desc: "Train domain-specific model on e-commerce query logs for higher similarity precision", color: VIOLET },
    { title: "Collaborative Filtering", desc: "Add user-user and item-item CF to complement behavior signals with community patterns", color: TEAL },
    { title: "Multi-Modal Search", desc: "Support image-based search: upload photo → retrieve visually similar products", color: AMBER },
    { title: "A/B Testing Framework", desc: "Test pricing and ranking strategies against control group for revenue impact measurement", color: GREEN },
    { title: "Streaming Pipeline Results", desc: "Stream per-agent results via WebSocket for real-time UI updates and faster perceived latency", color: "EC4899" },
    { title: "Federated Learning for Privacy", desc: "Behavioral signals computed on-device — send only gradients, not raw event data", color: "F97316" },
  ];

  items.forEach(({ title, desc, color }, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    card(s, 0.25 + col * 4.9, 1.1 + row * 1.45, 4.6, 1.3, BG_CARD, 0.08);
    s.addShape(pres.shapes.OVAL, { x: 0.35 + col * 4.9, y: 1.18 + row * 1.45, w: 0.28, h: 0.28,
      fill: { color: color } });
    s.addText(title, { x: 0.72 + col * 4.9, y: 1.15 + row * 1.45, w: 4.0, h: 0.32,
      fontSize: 12, bold: true, color: color, fontFace: "Calibri", margin: 0 });
    s.addText(desc, { x: 0.35 + col * 4.9, y: 1.5 + row * 1.45, w: 4.4, h: 0.78,
      fontSize: 11, color: LGRAY, fontFace: "Calibri", margin: 0 });
  });
}

// ══════════════════════════════════════════════════════════════════════════════
// SLIDE 21 – Conclusion
// ══════════════════════════════════════════════════════════════════════════════
{
  const s = pres.addSlide();
  s.background = { color: BG_DARK };
  addSlideHeader(s, "Conclusion", "Research contributions and system impact");

  card(s, 0.25, 1.1, 9.5, 2.2, BG_CARD, 0.08);
  s.addText("Summary of Contributions", { x: 0.4, y: 1.2, w: 9.1, h: 0.38,
    fontSize: 16, bold: true, color: VIOLET_LT, fontFace: "Calibri", margin: 0 });
  s.addText([
    ...bullets([
      "Novel 6-agent pipeline replacing traditional filter-based e-commerce search with natural language understanding",
      "CriticAgent dual-mode validation — first system combining hard constraint checking with LLM semantic relevance gating",
      "Zero-hardcoding philosophy — all semantic understanding delegated to LLM, making the system fully extensible",
      "Dynamic pricing agent driven by real behavioral signals, enabling autonomous revenue optimization",
      "Transparent AI pipeline with per-agent confidence scores visible to end users and administrators",
    ])
  ], { x: 0.4, y: 1.62, w: 9.1, h: 1.55 });

  // Impact boxes
  const impacts = [
    { label: "Search Quality", val: "Semantic NL search\nreplaces brittle filters", color: VIOLET },
    { label: "Revenue Impact", val: "Dynamic pricing\nmaximizes margin", color: GREEN },
    { label: "Extensibility", val: "Zero hardcoded maps\nLLM handles new terms", color: TEAL },
    { label: "Transparency", val: "Admin panel shows\nper-agent decisions", color: AMBER },
  ];
  impacts.forEach(({ label, val, color }, i) => {
    card(s, 0.25 + i * 2.4, 3.45, 2.25, 1.75, BG_CARD, 0.08);
    s.addShape(pres.shapes.OVAL, { x: 0.25 + i * 2.4 + 0.95, y: 3.55, w: 0.35, h: 0.35,
      fill: { color: color } });
    s.addText(label, { x: 0.25 + i * 2.4, y: 3.95, w: 2.25, h: 0.32,
      fontSize: 12, bold: true, color: color, fontFace: "Calibri",
      align: "center", margin: 0 });
    s.addText(val, { x: 0.25 + i * 2.4, y: 4.3, w: 2.25, h: 0.78,
      fontSize: 11, color: LGRAY, fontFace: "Calibri",
      align: "center", margin: 0 });
  });
}

// ══════════════════════════════════════════════════════════════════════════════
// SLIDE 22 – References & Q&A
// ══════════════════════════════════════════════════════════════════════════════
{
  const s = pres.addSlide();
  s.background = { color: BG_DARK };

  s.addText("References & Questions", {
    x: 0.5, y: 0.15, w: 9, h: 0.65,
    fontSize: 28, bold: true, color: WHITE, fontFace: "Calibri", align: "center",
  });

  const refs = [
    "[1] Reimers & Gurevych (2019). Sentence-BERT: Sentence Embeddings using Siamese BERT-Networks. EMNLP 2019.",
    "[2] Malkov & Yashunin (2018). Efficient and robust approximate nearest neighbor search using HNSW. IEEE TPAMI.",
    "[3] Meta AI (2024). LLaMA 3 Technical Report. arXiv:2407.21783.",
    "[4] Park et al. (2023). Generative Agents: Interactive Simulacra of Human Behavior. UIST 2023.",
    "[5] Ren et al. (2021). Learning Dense Representations of Phrases at Scale. ACL 2021.",
    "[6] Brown et al. (2020). Language Models are Few-Shot Learners. NeurIPS 2020.",
    "[7] Jiang et al. (2022). Multi-Agent Systems for E-Commerce Recommendation. IEEE Access.",
  ];

  card(s, 0.25, 0.9, 9.5, 3.2, BG_CARD, 0.08);
  s.addText(refs.map((r, i) => ({ text: r,
    options: { fontSize: 10, color: LGRAY, fontFace: "Calibri",
               paraSpaceAfter: 5, breakLine: i < refs.length - 1 } })),
    { x: 0.4, y: 1.0, w: 9.2, h: 3.0 });

  // Q&A block
  s.addShape(pres.shapes.OVAL, { x: 3.5, y: 4.25, w: 3.0, h: 1.15,
    fill: { color: VIOLET } });
  s.addText("Thank You!\nQuestions?", {
    x: 3.5, y: 4.25, w: 3.0, h: 1.15,
    fontSize: 20, bold: true, color: WHITE, fontFace: "Calibri",
    align: "center", valign: "middle", margin: 0,
  });
  s.addText("Arun Kumar  |  MTech AIML  |  BITS Pilani  |  2024–25", {
    x: 0.5, y: 5.35, w: 9, h: 0.25,
    fontSize: 11, color: DGRAY, fontFace: "Calibri", align: "center",
  });
}

// ─── Write file ───────────────────────────────────────────────────────────────
pres.writeFile({ fileName: OUT })
  .then(() => console.log("PPT written:", OUT))
  .catch(err => { console.error(err); process.exit(1); });
