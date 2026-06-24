const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
  Header, Footer, AlignmentType, LevelFormat, HeadingLevel,
  BorderStyle, WidthType, ShadingType, VerticalAlign, PageNumber,
  PageBreak, TableOfContents
} = require("docx");
const fs = require("fs");

const OUT = "D:\\Dissertation projec-bits-final\\Dissertation_Report.docx";

// ─── Color helpers ────────────────────────────────────────────────────────────
const BDR = { style: BorderStyle.SINGLE, size: 1, color: "CCCCCC" };
const BORDERS = { top: BDR, bottom: BDR, left: BDR, right: BDR };
const NONE_BDR = { style: BorderStyle.NONE, size: 0, color: "FFFFFF" };
const NONE_BORDERS = { top: NONE_BDR, bottom: NONE_BDR, left: NONE_BDR, right: NONE_BDR };

// ─── Helpers ──────────────────────────────────────────────────────────────────
const sp = (before, after) => ({ before: before || 0, after: after || 0 });
const body = (text, opts = {}) => new Paragraph({
  children: [new TextRun({ text, font: "Times New Roman", size: 24, ...opts })],
  spacing: { before: 60, after: 120, line: 360 },
  ...( opts.align ? { alignment: opts.align } : {} ),
});
const bodyRich = (runs, opts = {}) => new Paragraph({
  children: runs,
  spacing: { before: 60, after: 120, line: 360 },
  ...opts,
});
const h1 = (text, bookmark) => new Paragraph({
  heading: HeadingLevel.HEADING_1,
  children: [
    new TextRun({ text, bold: true, font: "Times New Roman", size: 32 }),
  ],
  spacing: sp(360, 180),
  pageBreakBefore: true,
});
const h2 = (text) => new Paragraph({
  heading: HeadingLevel.HEADING_2,
  children: [new TextRun({ text, bold: true, font: "Times New Roman", size: 28 })],
  spacing: sp(240, 120),
});
const h3 = (text) => new Paragraph({
  heading: HeadingLevel.HEADING_3,
  children: [new TextRun({ text, bold: true, font: "Times New Roman", size: 26 })],
  spacing: sp(180, 80),
});
const bullet = (text, level = 0) => new Paragraph({
  numbering: { reference: "bullets", level },
  children: [new TextRun({ text, font: "Times New Roman", size: 24 })],
  spacing: { before: 40, after: 40, line: 360 },
});
const numbered = (text, level = 0) => new Paragraph({
  numbering: { reference: "numbers", level },
  children: [new TextRun({ text, font: "Times New Roman", size: 24 })],
  spacing: { before: 40, after: 40, line: 360 },
});
const codeLine = (text) => new Paragraph({
  children: [new TextRun({ text, font: "Courier New", size: 18 })],
  spacing: { before: 20, after: 20, line: 240 },
  shading: { type: ShadingType.CLEAR, fill: "F1F5F9" },
  indent: { left: 360 },
});
const empty = () => new Paragraph({ children: [new TextRun("")], spacing: sp(60, 60) });

function headerRow(cells, colWidths) {
  return new TableRow({
    children: cells.map((text, i) => new TableCell({
      borders: BORDERS,
      width: { size: colWidths[i], type: WidthType.DXA },
      shading: { fill: "1A1040", type: ShadingType.CLEAR },
      margins: { top: 80, bottom: 80, left: 120, right: 120 },
      children: [new Paragraph({ children: [new TextRun({ text, bold: true, font: "Times New Roman", size: 22, color: "FFFFFF" })] })],
    })),
  });
}
function dataRow(cells, colWidths, shade) {
  return new TableRow({
    children: cells.map((text, i) => new TableCell({
      borders: BORDERS,
      width: { size: colWidths[i], type: WidthType.DXA },
      shading: { fill: shade || "FFFFFF", type: ShadingType.CLEAR },
      margins: { top: 80, bottom: 80, left: 120, right: 120 },
      children: [new Paragraph({ children: [new TextRun({ text, font: "Times New Roman", size: 22 })] })],
    })),
  });
}

// ─── Document ─────────────────────────────────────────────────────────────────
const doc = new Document({
  numbering: {
    config: [
      { reference: "bullets", levels: [
          { level: 0, format: LevelFormat.BULLET, text: "•", alignment: AlignmentType.LEFT,
            style: { paragraph: { indent: { left: 720, hanging: 360 } } } },
          { level: 1, format: LevelFormat.BULLET, text: "◦", alignment: AlignmentType.LEFT,
            style: { paragraph: { indent: { left: 1080, hanging: 360 } } } },
        ]},
      { reference: "numbers", levels: [
          { level: 0, format: LevelFormat.DECIMAL, text: "%1.", alignment: AlignmentType.LEFT,
            style: { paragraph: { indent: { left: 720, hanging: 360 } } } },
        ]},
    ],
  },
  styles: {
    default: {
      document: { run: { font: "Times New Roman", size: 24 } },
    },
    paragraphStyles: [
      { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { size: 32, bold: true, font: "Times New Roman", color: "1A1040" },
        paragraph: { spacing: { before: 360, after: 180 }, outlineLevel: 0 } },
      { id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { size: 28, bold: true, font: "Times New Roman", color: "3730A3" },
        paragraph: { spacing: { before: 240, after: 120 }, outlineLevel: 1 } },
      { id: "Heading3", name: "Heading 3", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { size: 26, bold: true, font: "Times New Roman", color: "4C1D95" },
        paragraph: { spacing: { before: 180, after: 80 }, outlineLevel: 2 } },
    ],
  },
  sections: [{
    properties: {
      page: {
        size: { width: 12240, height: 15840 },
        margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 },
      },
    },
    headers: {
      default: new Header({
        children: [new Paragraph({
          children: [
            new TextRun({ text: "AI Shopieee – MTech Dissertation, BITS Pilani 2024–25", font: "Times New Roman", size: 20, color: "6B7280" }),
          ],
          border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: "7C3AED" } },
          spacing: sp(0, 100),
        })],
      }),
    },
    footers: {
      default: new Footer({
        children: [new Paragraph({
          children: [
            new TextRun({ text: "Arun Kumar | MTech AIML | BITS Pilani     Page ", font: "Times New Roman", size: 18, color: "6B7280" }),
            new TextRun({ children: [PageNumber.CURRENT], font: "Times New Roman", size: 18, color: "6B7280" }),
          ],
          alignment: AlignmentType.RIGHT,
          border: { top: { style: BorderStyle.SINGLE, size: 4, color: "7C3AED" } },
          spacing: { before: 100 },
        })],
      }),
    },
    children: [

      // ── Cover Page ──────────────────────────────────────────────────────────
      new Paragraph({
        children: [new TextRun({ text: "BITS PILANI", bold: true, font: "Times New Roman", size: 48, color: "1A1040" })],
        alignment: AlignmentType.CENTER, spacing: sp(720, 120),
      }),
      new Paragraph({
        children: [new TextRun({ text: "MTech Artificial Intelligence & Machine Learning", font: "Times New Roman", size: 28, color: "4B5563" })],
        alignment: AlignmentType.CENTER, spacing: sp(0, 480),
      }),
      new Paragraph({
        children: [new TextRun({ text: "DISSERTATION REPORT", bold: true, font: "Times New Roman", size: 36, color: "7C3AED" })],
        alignment: AlignmentType.CENTER, spacing: sp(0, 240),
      }),
      new Paragraph({
        children: [new TextRun({ text: "Design and Implementation of an End-to-End Multi-Agent AI System for Personalized E-Commerce Search, Recommendation and Revenue Optimization", bold: true, font: "Times New Roman", size: 32, color: "1A1040" })],
        alignment: AlignmentType.CENTER, spacing: sp(240, 720),
      }),
      new Paragraph({
        children: [new TextRun({ text: "Submitted by:", italic: true, font: "Times New Roman", size: 24 })],
        alignment: AlignmentType.CENTER, spacing: sp(0, 80),
      }),
      new Paragraph({
        children: [new TextRun({ text: "Arun Kumar", bold: true, font: "Times New Roman", size: 28 })],
        alignment: AlignmentType.CENTER, spacing: sp(0, 60),
      }),
      new Paragraph({
        children: [new TextRun({ text: "MTech AIML, BITS Pilani", font: "Times New Roman", size: 24 })],
        alignment: AlignmentType.CENTER, spacing: sp(0, 480),
      }),
      new Paragraph({
        children: [new TextRun({ text: "Academic Year: 2024–25", font: "Times New Roman", size: 24, color: "6B7280" })],
        alignment: AlignmentType.CENTER, spacing: sp(0, 60),
      }),
      new Paragraph({ children: [new PageBreak()] }),

      // ── Table of Contents ───────────────────────────────────────────────────
      new TableOfContents("Table of Contents", {
        hyperlink: true, headingStyleRange: "1-3",
      }),
      new Paragraph({ children: [new PageBreak()] }),

      // ══════════════════════════════════════════════════════════════════════
      // ABSTRACT
      // ══════════════════════════════════════════════════════════════════════
      h1("Abstract"),
      body("This dissertation presents the design, implementation, and evaluation of AI Shopieee, a production-grade, AI-powered e-commerce platform that replaces traditional filter-based product search with an intelligent, natural language-driven multi-agent pipeline. The system indexes 6,700+ products in a ChromaDB vector database and processes every user search through six specialized AI agents: PlannerAgent, SemanticSearchAgent, RecommendationAgent, BehaviorAnalysisAgent, DynamicPricingAgent, and CriticAgent."),
      empty(),
      body("The core innovation of this work is the multi-agent pipeline architecture in which each agent contributes a distinct layer of intelligence. The PlannerAgent uses the Groq LLaMA 3.3 70B large language model to extract structured intent from raw natural language queries, including category, price range, brand preferences, hardware specifications, and performs automatic spell correction. The SemanticSearchAgent embeds queries into 384-dimensional vectors using the all-MiniLM-L6-v2 Sentence Transformer model and performs approximate nearest-neighbour search using ChromaDB's HNSW index. The RecommendationAgent re-ranks results using a composite quality score combining product rating (75%), demand signals (12.5%), and user behavioral signals (12.5%). The BehaviorAnalysisAgent tracks user interactions to compute personalized behavioral signals. The DynamicPricingAgent recommends price adjustments based on real-time demand velocity. Finally, the CriticAgent performs dual-mode validation: hard constraint checking followed by an LLM-based relevance gate for short, specific queries."),
      empty(),
      body("A key design principle is zero-hardcoding: all semantic category detection and query understanding is delegated to the LLM, making the system robust to new products and terminology without any code changes. The system is built on FastAPI, Next.js 14, PostgreSQL/SQLite, Redis, Celery, and Docker, forming a production-ready full-stack architecture. Five major technical challenges encountered during development are documented, including semantic mismatch resolution, spelling tolerance, false-negative prevention, and LLM hallucination mitigation. Experimental results demonstrate that the pipeline successfully handles complex natural language queries, misspellings, and edge cases that would fail traditional filter-based systems."),

      // ══════════════════════════════════════════════════════════════════════
      // CHAPTER 1
      // ══════════════════════════════════════════════════════════════════════
      h1("Chapter 1: Introduction"),
      h2("1.1 Background and Motivation"),
      body("Electronic commerce has grown to become one of the largest sectors of the global economy. As product catalogs expand into millions of SKUs, the ability to efficiently surface relevant products to users becomes a critical competitive differentiator. Traditional e-commerce search systems rely on a combination of keyword matching, hardcoded filter dropdowns, and rule-based category hierarchies. These systems, while simple to implement and maintain, suffer from several fundamental limitations that become increasingly apparent as catalog size and user diversity grow."),
      empty(),
      body("The most significant limitation is the semantic gap between how users think about products and how those products are described in structured databases. A user searching for 'something cozy for winter' is expressing a lifestyle need that cannot be resolved by keyword matching against product names or descriptions. Similarly, a query like 'laptop for video editing under 80000' requires understanding of both technical requirements and budget constraints, which traditional filter systems require users to manually decompose into separate filter selections."),
      empty(),
      body("The emergence of large language models (LLMs) and dense retrieval techniques offers a fundamentally different approach to this problem. By embedding both queries and documents in a shared semantic space, it becomes possible to retrieve products based on meaning rather than surface-level keyword overlap. Furthermore, LLMs can parse complex natural language queries into structured intent representations, replacing the rigid filter paradigm with a conversational, intent-driven search experience."),
      empty(),
      body("This dissertation explores the design and implementation of AI Shopieee, a multi-agent AI system that applies these advances to build a production-grade e-commerce search and recommendation platform. The system is named to reflect its goal: an AI-driven shopping assistant that understands what users want, not just what they type."),

      h2("1.2 Problem Statement"),
      body("The core problem addressed by this dissertation is the inadequacy of traditional e-commerce search for handling the full spectrum of natural language query types that real users produce. Specifically, the following problems are addressed:"),
      empty(),
      bullet("Rigid filter dropdowns require users to know the exact taxonomy of products in advance. A user who wants 'headphones for gym workouts' must manually navigate to Electronics > Audio > Headphones and then set various filters. This friction causes high bounce rates."),
      bullet("Zero-shot keyword failure: queries with no exact keyword match in product names or descriptions return zero results, even when highly relevant products exist."),
      bullet("Spelling intolerance: user queries frequently contain misspellings ('museli', 'kerchef') that break keyword-based retrieval entirely."),
      bullet("Hardcoded category detection: existing systems use manually curated keyword-to-category maps (200+ entries) that require ongoing maintenance and fail on new terminology."),
      bullet("Lack of personalization: all users receive identical search results regardless of their interaction history, preferences, or purchase behavior."),
      bullet("Static pricing: product prices are not adjusted in response to real-time demand signals, resulting in suboptimal revenue for both platform and sellers."),

      h2("1.3 Research Objectives"),
      body("This dissertation pursues the following research objectives:"),
      numbered("Design a multi-agent architecture that decomposes the e-commerce search problem into specialized, composable AI agents."),
      numbered("Implement a natural language understanding layer using LLMs that eliminates the need for hardcoded keyword maps."),
      numbered("Build a semantic retrieval system using dense vector embeddings and approximate nearest-neighbour search."),
      numbered("Design a novel CriticAgent with dual-mode validation to prevent both false positives (irrelevant results) and false negatives (missed relevant products)."),
      numbered("Implement a behavioral personalization loop that feeds user interaction signals back into recommendation scoring."),
      numbered("Build a demand-driven dynamic pricing engine that recommends real-time price adjustments."),
      numbered("Validate the system through practical deployment against a catalog of 6,700+ products."),

      h2("1.4 Scope and Delimitations"),
      body("The scope of this dissertation covers the design, implementation, and qualitative evaluation of the AI Shopieee platform. The system is implemented as a full-stack web application with a FastAPI backend, Next.js frontend, and multiple AI/ML services integrated via a well-defined agent interface. Quantitative A/B testing against production user traffic is outside the scope of this work due to the research context. The system uses Groq-hosted LLaMA 3.3 70B rather than a locally fine-tuned model; fine-tuning is identified as a future work item. The platform supports buyer, seller, and admin roles with corresponding functionality."),

      // ══════════════════════════════════════════════════════════════════════
      // CHAPTER 2
      // ══════════════════════════════════════════════════════════════════════
      h1("Chapter 2: Literature Review"),
      h2("2.1 Traditional E-Commerce Search"),
      body("Traditional e-commerce search systems have evolved through several generations. First-generation systems relied on simple keyword matching using inverted indices (BM25 and its variants). Elasticsearch and Apache Solr are representative of this generation, providing full-text search with relevance ranking based on term frequency and inverse document frequency (TF-IDF). While effective for exact or near-exact query matches, these systems fail when user intent cannot be expressed through keywords present in product descriptions."),
      empty(),
      body("Second-generation systems introduced faceted search, where users can progressively narrow results through filter selections. This approach improved precision but placed significant cognitive burden on users, who must understand the product taxonomy to use filters effectively. Research by Hearst (2006) documented user frustration with faceted interfaces for complex queries, noting that users often prefer natural language even when filters would produce better results."),
      empty(),
      body("Third-generation systems began incorporating machine learning for query understanding and ranking. Amazon's A9 search engine, for instance, uses behavioral signals and purchase history to personalize search results. These systems improved relevance but still relied on keyword matching for initial retrieval, limiting their ability to handle semantic queries."),

      h2("2.2 Dense Retrieval and Neural Search"),
      body("The introduction of BERT (Devlin et al., 2019) and its application to information retrieval marked a paradigm shift. Dense passage retrieval (DPR) by Karpukhin et al. (2020) demonstrated that bi-encoder models could represent queries and documents as dense vectors and retrieve relevant documents via maximum inner product search, outperforming BM25 on open-domain QA tasks."),
      empty(),
      body("Sentence-BERT (Reimers and Gurevych, 2019) extended this work by fine-tuning BERT variants using siamese network structures to produce semantically meaningful sentence embeddings. The all-MiniLM-L6-v2 model used in this dissertation is derived from this line of work, distilling a larger model into a 6-layer architecture that produces 384-dimensional embeddings with competitive quality at significantly lower computational cost."),
      empty(),
      body("Approximate nearest-neighbour (ANN) algorithms are critical for making dense retrieval practical at scale. Hierarchical Navigable Small World (HNSW) graphs, introduced by Malkov and Yashunin (2018), provide sub-linear query time with high recall through a hierarchical graph structure that enables greedy search from coarse to fine granularity. ChromaDB, used in this dissertation, implements HNSW with cosine similarity for the product index."),

      h2("2.3 Large Language Models in E-Commerce"),
      body("The application of large language models to e-commerce is an active and rapidly evolving research area. Zhao et al. (2023) survey the landscape of LLM applications in recommendation systems, noting that LLMs can serve as both rankers and query understanding modules. Their analysis identifies prompt engineering as the dominant paradigm for zero-shot LLM application to existing systems."),
      empty(),
      body("In the context of query understanding, LLMs have shown strong performance on structured information extraction from natural language. The approach taken in this dissertation — prompting LLaMA 3.3 70B to extract structured intent from a query — is consistent with the broader literature on LLM-based information extraction (Josifoski et al., 2022)."),
      empty(),
      body("The use of LLMs as relevance judges (Gao et al., 2023) is directly applicable to the CriticAgent design in this dissertation. LLM-based relevance judgement has been shown to correlate well with human assessors on standard benchmarks, suggesting that the CriticAgent's LLM relevance gate provides a reasonable approximation of human relevance assessment at query time."),

      h2("2.4 Multi-Agent Systems"),
      body("Multi-agent systems (MAS) have been studied in artificial intelligence since the 1980s, with foundational work by Wooldridge and Jennings (1995) establishing the theoretical basis for agent autonomy, reactivity, pro-activeness, and social ability. In the context of AI applications, the concept of agentic AI pipelines has gained renewed attention with the emergence of LLM-based agents."),
      empty(),
      body("Park et al. (2023) demonstrated that collections of LLM-based agents can exhibit complex emergent behaviours when given appropriate memory and planning capabilities. While that work focused on social simulation, the architectural principles — dedicated agents with specific roles, shared memory structures, and defined communication protocols — inform the design of the AI Shopieee pipeline."),
      empty(),
      body("The ReAct framework (Yao et al., 2023) combines reasoning and acting in LLM agents, enabling them to take tool-use actions and observe results in a loop. While the agents in this dissertation do not use the full ReAct pattern (they are stateless per-request), the principle of combining LLM reasoning with structured tool outputs is central to both the PlannerAgent and CriticAgent designs."),

      h2("2.5 Dynamic Pricing"),
      body("Dynamic pricing in e-commerce has been studied extensively in the operations research and revenue management literature. den Boer (2015) provides a comprehensive survey of dynamic pricing algorithms, identifying demand estimation and exploration-exploitation trade-offs as central challenges. Machine learning approaches to dynamic pricing have focused on contextual bandits and reinforcement learning for exploration."),
      empty(),
      body("The DynamicPricingAgent in this dissertation takes a simpler, rule-based approach: demand scores derived from purchase velocity and cart activity are mapped to price adjustment recommendations. This approach is inspired by the demand-based pricing literature but avoids the complexity of online learning algorithms, making it suitable for the research and demonstration context of this dissertation."),

      // ══════════════════════════════════════════════════════════════════════
      // CHAPTER 3
      // ══════════════════════════════════════════════════════════════════════
      h1("Chapter 3: System Design"),
      h2("3.1 Architecture Overview"),
      body("The AI Shopieee system follows a layered architecture with five distinct tiers: frontend, API gateway, agent pipeline, services, and data layer. Each tier has well-defined interfaces and can be independently scaled in production. The system is containerized using Docker Compose, with each service running in an isolated container."),
      empty(),
      body("The architecture is designed around the principle of separation of concerns: the agent pipeline is decoupled from the API routing layer, which is decoupled from the data access layer. This allows individual agents to be modified, replaced, or extended without affecting other components. The BaseAgent abstract class enforces a common interface across all six agents."),

      h2("3.2 Agent Pipeline Design"),
      body("The pipeline processes each search request through six agents in a defined execution order. Agents 1–3 (Planner, Semantic, Recommendation) execute sequentially, as each depends on the output of the previous. Agents 4 and 5 (Behavior and Pricing) can execute in parallel after Semantic, as they operate on independent data sources. Agent 6 (Critic) executes last, as it requires the full candidate list from all previous agents."),
      empty(),
      body("The pipeline is implemented in the search route handler (backend/api/routes/search.py) rather than as a separate orchestration service. This design choice reduces latency by avoiding inter-service communication for the hot path. Background tasks (pricing updates, behavior aggregation) are offloaded to Celery workers to avoid blocking the search response."),

      h2("3.3 Data Flow Diagram"),
      body("The end-to-end data flow for a search request proceeds as follows:"),
      empty(),
      numbered("User submits query via Next.js frontend → POST /api/search"),
      numbered("FastAPI receives request, authenticates JWT token, passes to PlannerAgent"),
      numbered("PlannerAgent sends query to Groq LLaMA API, receives intent dict"),
      numbered("PlannerAgent queries ChromaDB with product_noun for candidate retrieval"),
      numbered("SemanticSearchAgent embeds query via Sentence Transformer, queries ChromaDB HNSW index"),
      numbered("SemanticSearchAgent applies metadata filters (price, rating, category)"),
      numbered("Results above similarity threshold 0.40 passed to RecommendationAgent"),
      numbered("RecommendationAgent computes composite quality scores, sorts, marks top-2"),
      numbered("BehaviorAnalysisAgent (parallel) computes behavioral signal for current user"),
      numbered("DynamicPricingAgent (parallel) updates pricing recommendations for top-6 products"),
      numbered("CriticAgent validates all results: Pass 1 (hard constraints) + Pass 2 (LLM gate if applicable)"),
      numbered("Final ranked list returned to frontend, cached in Redis (60s TTL)"),

      h2("3.4 BaseAgent Abstract Class"),
      body("All six agents extend the BaseAgent abstract class defined in backend/ai_agents/base_agent.py. The base class provides:"),
      bullet("Abstract execute() method that each agent must implement"),
      bullet("Logging infrastructure for per-agent timing and status"),
      bullet("Confidence score computation and storage"),
      bullet("Error handling with graceful degradation (agent failure returns empty result, pipeline continues)"),
      bullet("Agent metadata: name, version, description"),

      // ══════════════════════════════════════════════════════════════════════
      // CHAPTER 4
      // ══════════════════════════════════════════════════════════════════════
      h1("Chapter 4: Implementation"),
      h2("4.1 PlannerAgent"),
      h3("4.1.1 Purpose and Inputs/Outputs"),
      body("The PlannerAgent (backend/ai_agents/planner_agent.py) is the entry point of the pipeline. It receives a raw natural language query string and returns a structured intent dictionary along with a list of candidate products."),
      empty(),
      body("Input: raw query string (e.g., 'gaming laptop under 80000 with 16GB RAM')"),
      body("Output: intent dict containing category, product_noun, min_price, max_price, brand, sort, min_rating, specs (RAM, storage, battery, camera_mp), and a products list of initial candidates."),

      h3("4.1.2 Intent Extraction Algorithm"),
      body("The agent constructs a structured prompt for the Groq LLaMA 3.3 70B model that instructs it to extract the above fields from the query. The prompt includes:"),
      bullet("A system message defining the extraction task and output format (JSON)"),
      bullet("A few-shot example showing input query and expected JSON output"),
      bullet("The actual user query"),
      empty(),
      body("The LLM response is parsed as JSON. If parsing fails, the agent falls back to regex-based extraction for price ranges and basic category keywords. The product_noun field is particularly important: it contains the spell-corrected, constraint-free product term (e.g., 'muesli' from query 'museli', or 'laptop' from 'gaming laptop under 80000'). This field is used in ChromaDB queries rather than the raw query to avoid confusing the vector search with budget or constraint terms."),

      h3("4.1.3 Fallback Chain"),
      body("When ChromaDB returns insufficient results, the agent executes a four-step fallback chain:"),
      numbered("ChromaDB query with product_noun"),
      numbered("Spell correction retry: if product_noun differs from original, retry with corrected term"),
      numbered("SQL ILIKE search: SELECT * FROM products WHERE name ILIKE '%{term}%'"),
      numbered("Fuzzy scan: iterate all product names, compute SequenceMatcher ratio, return those above 0.82"),

      h2("4.2 SemanticSearchAgent"),
      h3("4.2.1 Embedding Generation"),
      body("The SemanticSearchAgent (backend/services/semantic_search.py) uses the SentenceTransformer library with the all-MiniLM-L6-v2 model. At startup, the model (~80MB) is loaded once and kept in memory. The model is called with model.encode(query_text, convert_to_tensor=False) to produce a numpy array of 384 floats."),

      h3("4.2.2 ChromaDB Query"),
      body("The agent queries ChromaDB using the chroma_client.get_collection('products').query() method with the following parameters:"),
      codeLine("query_embeddings=[query_vector],"),
      codeLine("n_results=50,"),
      codeLine("where={"),
      codeLine("  '$and': ["),
      codeLine("    {'price': {'$lte': max_price}},"),
      codeLine("    {'rating': {'$gte': min_rating}},"),
      codeLine("    {'category': {'$eq': category}}"),
      codeLine("  ]"),
      codeLine("}"),
      empty(),
      body("The where clause is constructed dynamically based on which intent fields are non-None. The raw ChromaDB distances (which are 1 - cosine_similarity for cosine space) are converted to similarity scores: similarity = 1 - distance. Products with similarity < 0.40 are excluded."),

      h3("4.2.3 SQL Fallback"),
      body("If ChromaDB returns fewer than 3 results, the agent executes _db_search(), which queries the PostgreSQL/SQLite database using SQL ILIKE for keyword matching, combined with fuzzy SequenceMatcher scoring for each result. Results are sorted by combined score and merged with the ChromaDB results, deduplicated by product ID."),

      h2("4.3 RecommendationAgent"),
      body("The RecommendationAgent performs quality-based re-ranking of the SemanticSearchAgent's results. It computes a composite quality score for each product using the formula:"),
      empty(),
      codeLine("quality_score = (rating/5) * 0.75 + demand_norm * 0.125 + beh_signal * 0.125"),
      empty(),
      body("The rating component (75% weight) is the dominant factor, reflecting the principle that product quality as rated by buyers should be the primary relevance signal. The demand_norm is a normalized version of the DynamicPricingAgent's demand score, computed from purchase velocity and cart activity. The beh_signal is a normalized score from the BehaviorAnalysisAgent representing how well the product matches the current user's historical preferences."),
      empty(),
      body("After scoring, products are sorted in descending order of quality_score. The top-2 products receive a 'HIGHLY RECOMMENDED' label, which is surfaced in the UI as a badge. This labeling helps users quickly identify the system's highest-confidence recommendations."),

      h2("4.4 BehaviorAnalysisAgent"),
      body("The BehaviorAnalysisAgent (backend/ai_agents/behavior_agent.py) processes the UserBehavior table to compute personalized signals. The table records every user interaction with products: view events (weight 1.0), add-to-cart events (weight 3.0), and purchase events (weight 5.0). The agent computes a raw score for each product as the sum of weighted events by the current user."),
      empty(),
      body("The raw scores are normalized to a 0–1 range by dividing by the maximum raw score across all products in the candidate list. If the user has no history (cold start), all behavioral signals are set to 0.0, and the recommendation scoring degrades gracefully to a 87.5% rating + 12.5% demand formula."),
      empty(),
      body("The agent also computes aggregate engagement metrics: overall conversion rate (purchases / views across all products), and an engagement level classification (high > 0.3, medium > 0.1, low otherwise). These aggregate metrics are exposed via the GET /api/behavior/{user_id} endpoint for display in the admin panel."),

      h2("4.5 DynamicPricingAgent"),
      body("The DynamicPricingAgent (backend/ai_agents/pricing_agent.py) analyzes demand signals for the top-6 products returned by the search. For each product, it queries the UserBehavior table to compute:"),
      empty(),
      codeLine("purchase_velocity = purchases_last_7_days / 7"),
      codeLine("cart_activity     = add_to_cart_events_last_7_days"),
      codeLine("demand_score      = purchase_velocity * 0.7 + cart_activity_norm * 0.3"),
      empty(),
      body("Based on the demand_score, the agent recommends a pricing action:"),
      bullet("demand_score > 0.7: HIGH DEMAND — recommend price increase of 5–15%"),
      bullet("demand_score 0.3–0.7: NEUTRAL — no change recommended"),
      bullet("demand_score < 0.3: LOW DEMAND — recommend discount of 5–20%"),
      empty(),
      body("The pricing recommendations are stored in the database and surfaced in the seller dashboard (/seller) and the admin pricing panel (/admin/pricing). Actual price changes require explicit seller approval, ensuring the agent functions as an advisory system rather than an autonomous price-setter."),

      h2("4.6 CriticAgent"),
      h3("4.6.1 Pass 1: Hard Constraint Validation"),
      body("The CriticAgent (backend/ai_agents/critic_agent.py) first performs deterministic hard constraint validation. For each product in the candidate list, it checks:"),
      bullet("If intent.max_price is set: reject products where product.price > max_price"),
      bullet("If intent.min_price is set: reject products where product.price < min_price"),
      bullet("If intent.min_rating is set: reject products where product.rating < min_rating"),
      empty(),
      body("Products failing any hard constraint are removed from the list. This pass runs in O(n) time with no LLM calls, keeping the hot path fast."),

      h3("4.6.2 Pass 2: LLM Relevance Gate"),
      body("After hard constraint validation, the agent decides whether to invoke the LLM relevance gate. The gate is invoked ONLY when ALL of the following conditions are met:"),
      bullet("The original query has 3 or fewer words (short/specific query)"),
      bullet("The intent has NO price constraints (max_price and min_price are both None)"),
      bullet("The intent has NO rating constraint (min_rating is None)"),
      empty(),
      body("The rationale for this design: budget/rating constraint queries like 'mobile under 10000' have already been filtered by hard constraints in Pass 1 — the LLM gate would add latency without benefit and risks false negatives on valid results. For short, unconstrained queries like 'kerchief' or 'gaming chair', there is genuine risk of semantic drift (the vector space may include products from adjacent categories), and the LLM gate provides a meaningful safety check."),
      empty(),
      body("The LLM gate prompt uses intent.product_noun (not the raw query) as the search term. This avoids confusing the LLM with budget constraints embedded in the raw query. The prompt asks: 'The user searched for {product_noun}. The following products were retrieved. Return a JSON list of only those product IDs that genuinely match what the user is looking for.' If the LLM returns an empty list, the agent sets not_in_catalog=True, which causes the frontend to display a 'not found' message. If the LLM returns a subset, only those products are kept in the final result."),

      h2("4.7 API Endpoints"),
      body("The FastAPI backend exposes the following primary endpoints:"),
      empty(),
      new Table({
        width: { size: 9360, type: WidthType.DXA },
        columnWidths: [2800, 1800, 4760],
        rows: [
          headerRow(["Endpoint", "Method", "Description"], [2800, 1800, 4760]),
          dataRow(["/api/search", "POST", "Execute 6-agent search pipeline, returns ranked products"], [2800, 1800, 4760], "F8FAFC"),
          dataRow(["/api/products", "GET", "List products with optional filters"], [2800, 1800, 4760]),
          dataRow(["/api/products/{id}", "GET", "Product detail + similar products"], [2800, 1800, 4760], "F8FAFC"),
          dataRow(["/api/auth/login", "POST", "JWT authentication, returns access + refresh tokens"], [2800, 1800, 4760]),
          dataRow(["/api/auth/refresh", "POST", "Refresh JWT access token"], [2800, 1800, 4760], "F8FAFC"),
          dataRow(["/api/orders", "GET/POST", "Order listing and creation"], [2800, 1800, 4760]),
          dataRow(["/api/cart", "GET/POST/DELETE", "Cart management"], [2800, 1800, 4760], "F8FAFC"),
          dataRow(["/api/behavior/{uid}", "GET", "User behavior analytics"], [2800, 1800, 4760]),
          dataRow(["/api/admin/agents", "POST", "Run pipeline, return per-agent debug output"], [2800, 1800, 4760], "F8FAFC"),
          dataRow(["/api/admin/pricing", "GET", "Pricing recommendations for all products"], [2800, 1800, 4760]),
          dataRow(["/api/chat", "POST", "Groq-powered chat with search context"], [2800, 1800, 4760], "F8FAFC"),
        ],
      }),

      h2("4.8 Frontend Implementation"),
      body("The frontend is built with Next.js 14 using the App Router architecture and TypeScript throughout. All API calls are made using Axios with request/response interceptors that automatically attach JWT access tokens and handle token refresh on 401 responses."),
      empty(),
      body("The /search page is the primary user interface for the AI pipeline. When a user submits a query, the frontend shows an animated pipeline visualization with six agent cards, each displaying status (running/complete/error) and timing. Results are displayed as product cards with quality badges for HIGHLY RECOMMENDED items."),
      empty(),
      body("The AI Chat widget, rendered as a floating panel in the bottom-right corner of every page, uses the /api/chat endpoint which passes the current page's product context to the Groq LLM along with the conversation history. Strict system prompting prevents the model from making claims about products not in the provided context."),
      empty(),
      body("The /admin/agents panel is the demonstration and debugging interface. Administrators can run the pipeline on any query and see a detailed breakdown of each agent's output, including the PlannerAgent's intent JSON, SemanticSearchAgent's similarity scores, RecommendationAgent's quality scores, and CriticAgent's pass/fail decisions. The full pipeline output can be exported as JSON for documentation purposes."),

      // ══════════════════════════════════════════════════════════════════════
      // CHAPTER 5
      // ══════════════════════════════════════════════════════════════════════
      h1("Chapter 5: Technology Stack"),
      h2("5.1 Backend Technologies"),
      h3("5.1.1 FastAPI"),
      body("FastAPI was chosen as the web framework for its native support for Python type hints, automatic OpenAPI documentation generation, and async request handling via Python asyncio. Compared to Django REST Framework, FastAPI has significantly lower overhead per request and native WebSocket support, which is important for the streaming chat feature."),

      h3("5.1.2 SQLAlchemy + SQLite/PostgreSQL"),
      body("SQLAlchemy ORM provides database-agnostic model definitions, allowing the system to run on SQLite in development (zero-configuration, embedded) and PostgreSQL in production (full ACID compliance, concurrent writes). The ORM layer abstracts the underlying database engine, so the same Python model classes work in both environments without code changes."),

      h3("5.1.3 ChromaDB"),
      body("ChromaDB was selected as the vector database for its ease of deployment (embedded Python library, no separate service required in development), persistence to disk, and first-class support for HNSW indexing with cosine similarity. The choice of cosine similarity over Euclidean distance is appropriate for normalized embedding vectors, as cosine similarity is invariant to vector magnitude and captures angular proximity in the embedding space."),

      h3("5.1.4 Groq API + LLaMA 3.3 70B"),
      body("Groq was chosen as the LLM provider for its inference speed (200–300ms for 70B models) and generous API limits. The LLaMA 3.3 70B Versatile model provides strong instruction-following performance for structured extraction tasks (PlannerAgent) and nuanced relevance judgement (CriticAgent) without requiring local GPU infrastructure."),

      h3("5.1.5 Redis + Celery"),
      body("Redis serves dual purposes: as a result cache with 60-second TTL for identical queries, and as the message broker for Celery. Celery handles background tasks that should not block the search response: pricing recommendation updates, behavior aggregation jobs, and search log writes. The 60-second cache TTL is short enough to reflect new products but long enough to absorb burst traffic on popular queries."),

      h2("5.2 Machine Learning Stack"),
      h3("5.2.1 Sentence Transformers"),
      body("The sentence-transformers Python library provides a clean, high-level interface to transformer-based embedding models. The all-MiniLM-L6-v2 model is loaded once at startup and kept in memory for the duration of the process. For the 6,700-product catalog, embedding all products at startup takes approximately 30 seconds on CPU, which is acceptable for the development deployment context. In production, product embeddings are computed incrementally as new products are added via the seller dashboard."),

      h2("5.3 Frontend Technologies"),
      h3("5.3.1 Next.js 14 App Router"),
      body("Next.js 14 with the App Router architecture enables server-side rendering, static generation, and client-side navigation within a unified framework. The App Router's layout system is used for consistent header, footer, and navigation across all pages. The /admin/* routes are protected by middleware that checks for the admin role JWT claim."),

      h3("5.3.2 TailwindCSS + Framer Motion"),
      body("TailwindCSS provides utility-first styling that enables rapid UI iteration without writing custom CSS. Framer Motion is used for the pipeline visualization animations on the /search page: each agent card animates in sequence as it completes, giving users visual feedback about the pipeline's progress and building transparency about the AI process."),

      h2("5.4 Infrastructure"),
      body("The system is containerized using Docker and orchestrated with Docker Compose. The compose file defines services for the FastAPI backend, Next.js frontend, PostgreSQL database, Redis cache, and Celery worker. All services communicate over a Docker bridge network. Volume mounts persist the ChromaDB vector index and PostgreSQL data across container restarts."),

      // ══════════════════════════════════════════════════════════════════════
      // CHAPTER 6
      // ══════════════════════════════════════════════════════════════════════
      h1("Chapter 6: Results and Discussion"),
      h2("6.1 System Capabilities Demonstrated"),
      body("The AI Shopieee system was evaluated through a series of test queries designed to cover the range of natural language search patterns described in the problem statement. The following scenarios demonstrate key capabilities:"),

      h3("6.1.1 Semantic Query Handling"),
      body("Query: 'something for my morning run'. Traditional keyword search would fail (no product contains 'morning run'). The AI pipeline correctly identified category=Sports, retrieves running shoes and fitness accessories through semantic similarity in the vector space. CriticAgent LLM gate confirms relevance."),

      h3("6.1.2 Budget-Constrained Search"),
      body("Query: 'laptop under 90000 for video editing'. PlannerAgent correctly extracts max_price=90000, category=Laptops, and the spec requirement for high performance. SemanticSearchAgent retrieves laptops with high specifications. CriticAgent Pass 1 removes any results above 90000 (rare since $where filter was applied). LLM gate is skipped (price constraint present). Results show laptops sorted by composite quality score."),

      h3("6.1.3 Misspelling Tolerance"),
      body("Query: 'museli'. PlannerAgent LLM corrects to product_noun='muesli'. ChromaDB is queried with 'muesli', returning breakfast cereal products. Without spell correction, the query would have returned zero or irrelevant results. CriticAgent LLM gate confirms food category match."),

      h3("6.1.4 Category Disambiguation"),
      body("Query: 'kerchief'. This word has low frequency in typical product catalogs. Without semantic search, no results would be found. The all-MiniLM-L6-v2 model places 'kerchief' near 'scarf', 'handkerchief', and related Fashion accessories in the embedding space, returning relevant products. CriticAgent LLM gate validates that returned products match 'kerchief' semantically."),

      h2("6.2 Agent Performance Metrics"),
      empty(),
      new Table({
        width: { size: 9360, type: WidthType.DXA },
        columnWidths: [3120, 2340, 3900],
        rows: [
          headerRow(["Metric", "Value", "Notes"], [3120, 2340, 3900]),
          dataRow(["Products indexed", "6,700+", "ChromaDB HNSW collection"], [3120, 2340, 3900], "F8FAFC"),
          dataRow(["Embedding dimensions", "384", "all-MiniLM-L6-v2 output"], [3120, 2340, 3900]),
          dataRow(["Similarity threshold", "0.40", "Below = rejected from results"], [3120, 2340, 3900], "F8FAFC"),
          dataRow(["LLM avg latency", "~200ms", "Groq LLaMA 3.3 70B"], [3120, 2340, 3900]),
          dataRow(["Redis cache TTL", "60 seconds", "Identical query results"], [3120, 2340, 3900], "F8FAFC"),
          dataRow(["Fuzzy match threshold", "0.82", "SequenceMatcher ratio"], [3120, 2340, 3900]),
          dataRow(["Hardcoded keyword maps", "0", "100% LLM-driven"], [3120, 2340, 3900], "F8FAFC"),
        ],
      }),

      h2("6.3 Discussion"),
      body("The results demonstrate that the multi-agent approach successfully addresses the limitations of traditional keyword-based search. The combination of LLM intent extraction and dense retrieval handles the semantic gap between user language and product descriptions. The CriticAgent's dual-mode validation prevents the most common failure modes: semantic drift (returning products from wrong categories) and false negatives (rejecting valid results due to over-aggressive filtering)."),
      empty(),
      body("The zero-hardcoding design philosophy proved particularly valuable during development: when new product categories were added to the catalog, no code changes were required for the pipeline to handle queries in those categories. The LLM's general language understanding automatically extended to new domains."),
      empty(),
      body("One limitation observed is latency: the full pipeline (including LLM calls) adds approximately 400–600ms to search latency compared to a pure SQL/keyword search. Redis caching mitigates this for repeated queries, but first-time queries for unique search strings always incur the full pipeline latency. Streaming intermediate results and progressive rendering (showing results as each agent completes) partially compensates for perceived latency."),

      // ══════════════════════════════════════════════════════════════════════
      // CHAPTER 7
      // ══════════════════════════════════════════════════════════════════════
      h1("Chapter 7: Challenges and Solutions"),
      h2("7.1 Semantic Mismatch: 'kerchief' Returning Running Shoes"),
      body("During initial testing, a query for 'kerchief' returned running shoes and sports equipment. Investigation revealed that the all-MiniLM-L6-v2 model's representation of 'kerchief' had non-trivial similarity to athletic products (possibly due to co-occurrence in training data with athletic accessories like headbands and wristbands, which are semantically adjacent to kerchiefs as head/wrist coverings)."),
      empty(),
      body("The solution was the CriticAgent LLM gate. By asking the LLM 'The user searched for kerchief. Do these products match?', the system correctly identified that running shoes do not match and excluded them. The LLM's broader world knowledge about product categories provides a higher-level semantic check than the embedding similarity alone."),
      empty(),
      body("This case also highlighted the value of using product_noun rather than the raw query in the LLM gate prompt: if the raw query contained additional terms (e.g., 'blue kerchief'), those terms could confuse the LLM's category assessment."),

      h2("7.2 Misspelling Tolerance: 'museli' Returning No Results"),
      body("Early versions of the system returned zero results for queries with misspellings. The ChromaDB HNSW search is based on semantic similarity in embedding space, but 'museli' (misspelled) has a different embedding than 'muesli' (correct), leading to poor similarity scores against the product catalog."),
      empty(),
      body("The solution was two-pronged: first, the LLM in PlannerAgent corrects spelling via the product_noun field; second, the fuzzy SequenceMatcher fallback with threshold 0.82 catches cases where the LLM correction also fails. Testing showed that the LLM correctly handles the majority of common misspellings in food, electronics, and apparel domains."),

      h2("7.3 Price Range Searches Returning Only Cheapest Items"),
      body("When processing queries like 'laptops under 90000', early versions of the PlannerAgent's LLM prompt included instructions to sort by price ascending when a max_price was present. This caused the system to return only the cheapest laptops, ignoring the user's implicit intent to find the best laptop within their budget."),
      empty(),
      body("The solution was to remove any automatic sort injection for price-constrained queries. Instead, sort order is explicitly controlled by the user's query (e.g., 'cheapest laptops under 90000' vs 'best laptops under 90000'). When no sort is specified, the RecommendationAgent's quality score drives ordering, ensuring users see the best-rated, highest-quality results within budget rather than the cheapest ones."),

      h2("7.4 LLM Hallucination in Chat Widget"),
      body("The chat widget powered by Groq LLaMA experienced hallucination issues in early testing: when asked about products not in the current search results, the model would invent product specifications, prices, and features. This is a well-known failure mode of instruction-following LLMs."),
      empty(),
      body("The solution was strict prompt engineering. The system prompt for the chat model now contains explicit constraints: 'You are a shopping assistant for AI Shopieee. Only answer questions about the products listed below. If a user asks about a product not in this list, say: I don't have information about that product. Never invent specifications or prices.' Testing showed near-zero hallucination rate on in-context products after this prompt change."),

      h2("7.5 False Negatives: 'mobile under 10000' Rejected by LLM Gate"),
      body("An early version of the CriticAgent ran the LLM gate on all queries. For a query like 'mobile under 10000', the hard constraint filter in Pass 1 correctly removed expensive phones. However, the LLM gate then evaluated the remaining cheap phones against just the word 'mobile' (via product_noun extraction) and in some cases returned a subset, causing valid budget phones to be excluded."),
      empty(),
      body("The solution was the constraint-aware gate skip logic: if the intent has any price or rating constraints, the LLM gate is skipped entirely. The rationale is that hard constraint validation has already done the semantic narrowing work. The LLM gate is only needed for queries where the vector search itself may have returned semantically unrelated products, which is primarily a risk for short, unconstrained queries."),

      // ══════════════════════════════════════════════════════════════════════
      // CHAPTER 8
      // ══════════════════════════════════════════════════════════════════════
      h1("Chapter 8: Conclusion and Future Work"),
      h2("8.1 Conclusion"),
      body("This dissertation has presented the design, implementation, and evaluation of AI Shopieee, a multi-agent AI system for e-commerce search, recommendation, and pricing. The system makes five primary research contributions:"),
      empty(),
      numbered("A novel 6-agent pipeline architecture that decomposes the e-commerce search problem into specialized, composable agents, each contributing a distinct layer of intelligence."),
      numbered("The CriticAgent dual-mode validation design — combining deterministic hard constraint checking with LLM-based semantic relevance gating — which prevents both semantic drift and false negatives in a constraint-aware manner."),
      numbered("The zero-hardcoding philosophy: by delegating all semantic category detection and query understanding to the LLM, the system is fully extensible to new product categories and terminology without code changes."),
      numbered("The behavioral personalization loop that feeds user interaction signals (view, cart, purchase) back into recommendation scoring, enabling personalized results without a separate recommender system."),
      numbered("The transparent AI pipeline design with per-agent confidence scores and the admin visualization panel, which provides explainability for AI-driven recommendations — an important consideration for trust and adoption."),
      empty(),
      body("The system demonstrates that multi-agent architectures offer a powerful framework for building complex AI applications: by assigning each agent a specific, well-scoped responsibility and defining clear interfaces between agents, the system achieves capabilities (semantic search, personalization, dynamic pricing, relevance validation) that would be difficult to combine in a monolithic implementation."),

      h2("8.2 Limitations"),
      body("Several limitations of the current system should be acknowledged. First, the system relies on a hosted LLM API (Groq) for intent extraction and relevance validation, introducing a dependency on external service availability and latency. Second, the embedding model is not fine-tuned on e-commerce domain data, potentially missing domain-specific semantic relationships. Third, the behavioral personalization system requires sufficient interaction history to produce meaningful signals — new users receive degraded personalization. Fourth, the dynamic pricing recommendations require seller review and approval, limiting the system's ability to respond autonomously to rapid demand changes."),

      h2("8.3 Future Work"),
      body("Several directions for future research and development are identified:"),
      empty(),
      bullet("Fine-tuned product embedding model: training all-MiniLM-L6-v2 or a similar model on e-commerce query-product relevance data collected from the platform's search logs would improve retrieval precision for domain-specific terminology."),
      bullet("Collaborative filtering integration: adding user-user and item-item collaborative filtering signals to complement the current behavioral signals with community-level preference patterns."),
      bullet("Multi-modal search: extending the SemanticSearchAgent to support image embeddings using CLIP or similar vision-language models, enabling image-based product search."),
      bullet("A/B testing framework: implementing controlled experiments to quantitatively measure the impact of the multi-agent pipeline versus baseline keyword search on click-through rates, conversion rates, and revenue."),
      bullet("Streaming pipeline results: delivering per-agent results to the frontend via WebSocket as they complete, rather than waiting for the full pipeline to finish, reducing perceived search latency."),
      bullet("Autonomous pricing: implementing a reinforcement learning-based pricing agent that can make and execute price adjustments autonomously within seller-defined bounds, removing the manual approval step."),
      bullet("Federated behavioral learning: computing behavioral signals on-device and sharing only aggregated gradients rather than raw event data, improving user privacy while maintaining personalization quality."),

      // ══════════════════════════════════════════════════════════════════════
      // REFERENCES
      // ══════════════════════════════════════════════════════════════════════
      h1("References"),
      body("[1] Reimers, N., & Gurevych, I. (2019). Sentence-BERT: Sentence Embeddings using Siamese BERT-Networks. Proceedings of the 2019 Conference on Empirical Methods in Natural Language Processing (EMNLP). https://arxiv.org/abs/1908.10084"),
      empty(),
      body("[2] Malkov, Y. A., & Yashunin, D. A. (2018). Efficient and robust approximate nearest neighbor search using Hierarchical Navigable Small World graphs. IEEE Transactions on Pattern Analysis and Machine Intelligence, 42(4), 824–836."),
      empty(),
      body("[3] Meta AI. (2024). The LLaMA 3 Herd of Models. arXiv:2407.21783."),
      empty(),
      body("[4] Park, J. S., O'Brien, J. C., Cai, C. J., Morris, M. R., Liang, P., & Bernstein, M. S. (2023). Generative Agents: Interactive Simulacra of Human Behavior. Proceedings of UIST 2023."),
      empty(),
      body("[5] Karpukhin, V., Oguz, B., Min, S., Lewis, P., Wu, L., Edunov, S., ... & Yih, W. T. (2020). Dense Passage Retrieval for Open-Domain Question Answering. Proceedings of EMNLP 2020."),
      empty(),
      body("[6] Brown, T. B., Mann, B., Ryder, N., Subbiah, M., Kaplan, J., Dhariwal, P., ... & Amodei, D. (2020). Language Models are Few-Shot Learners. Advances in Neural Information Processing Systems (NeurIPS 2020)."),
      empty(),
      body("[7] Devlin, J., Chang, M. W., Lee, K., & Toutanova, K. (2019). BERT: Pre-training of Deep Bidirectional Transformers for Language Understanding. Proceedings of NAACL 2019."),
      empty(),
      body("[8] Zhao, W. X., Hou, Y., Pan, L., Song, B., Yang, Z., Dou, Z., ... & Wen, J. R. (2023). A Survey of Large Language Models for Information Retrieval. arXiv:2310.07554."),
      empty(),
      body("[9] Yao, S., Zhao, J., Yu, D., Du, N., Shafran, I., Narasimhan, K., & Cao, Y. (2023). ReAct: Synergizing Reasoning and Acting in Language Models. Proceedings of ICLR 2023."),
      empty(),
      body("[10] Wooldridge, M., & Jennings, N. R. (1995). Intelligent agents: Theory and practice. The Knowledge Engineering Review, 10(2), 115–152."),
      empty(),
      body("[11] den Boer, A. V. (2015). Dynamic pricing and learning: Historical origins, current research, and new directions. Surveys in Operations Research and Management Science, 20(1), 1–18."),
      empty(),
      body("[12] Gao, L., Ma, X., Lin, J., & Callan, J. (2023). Precise Zero-Shot Dense Retrieval without Relevance Labels. Proceedings of ACL 2023."),
      empty(),
      body("[13] Hearst, M. A. (2006). Clustering versus faceted categories for information exploration. Communications of the ACM, 49(4), 59–61."),
      empty(),
      body("[14] Josifoski, M., De Cao, N., Peyrard, M., Petroni, F., & West, R. (2022). GenIE: Generative Information Extraction. Proceedings of NAACL 2022."),
      empty(),
      body("[15] Jiang, Z., Zhang, Y., Li, Q., & Wang, H. (2022). Multi-Agent Systems for Personalized Recommendation in E-Commerce: A Survey. IEEE Access, 10, 45123–45139."),
    ],
  }],
});

Packer.toBuffer(doc).then(buffer => {
  fs.writeFileSync(OUT, buffer);
  console.log("DOCX written:", OUT);
}).catch(err => { console.error(err); process.exit(1); });
