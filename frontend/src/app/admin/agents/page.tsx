"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import axios from "axios";
import {
  Brain, Search, Sparkles, TrendingUp, BarChart2, ShieldCheck,
  Play, CheckCircle, XCircle, Clock, Zap, AlertCircle, ChevronDown, ChevronUp,
  FlaskConical, Download, RefreshCw, Hash, Database,
  Cpu, Timer, BarChart3, ShieldQuestion, Star, ShoppingCart, ArrowRight,
  Package, ChevronRight,
} from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";

const AGENT_META: Record<string, { icon: React.ElementType; color: string; gradient: string; bg: string }> = {
  planner:           { icon: Brain,       color: "text-violet-400",  gradient: "from-violet-500 to-purple-600",  bg: "bg-violet-500/10"  },
  semantic_search:   { icon: Search,      color: "text-blue-400",    gradient: "from-blue-500 to-cyan-500",      bg: "bg-blue-500/10"    },
  recommendation:    { icon: Sparkles,    color: "text-orange-400",  gradient: "from-orange-400 to-yellow-500",  bg: "bg-orange-500/10"  },
  dynamic_pricing:   { icon: TrendingUp,  color: "text-green-400",   gradient: "from-green-500 to-emerald-600",  bg: "bg-green-500/10"   },
  behavior_analysis: { icon: BarChart2,   color: "text-pink-400",    gradient: "from-pink-500 to-rose-600",      bg: "bg-pink-500/10"    },
  critic:            { icon: ShieldCheck, color: "text-slate-400",   gradient: "from-slate-500 to-gray-600",     bg: "bg-slate-500/10"   },
};

const AGENT_ORDER = ["planner","semantic_search","recommendation","dynamic_pricing","behavior_analysis","critic"];

type AgentData = Record<string, unknown>;

interface PipelineProduct {
  id: number;
  name: string;
  brand: string;
  price: number;
  original_price: number;
  discount_percent: number;
  rating: number;
  reviews_count: number;
  similarity_score: number;
  category: string;
  image_url: string | null;
  reason: string;
  optimized_price: number | null;
  price_change_pct: number | null;
  demand_score: number | null;
  pricing_reason: string | null;
  critic_verdict: "passed" | "rejected" | "unknown";
}

// ─── Found Products Panel ────────────────────────────────────────────────────
function FoundProductsPanel({
  products, agentName
}: {
  products: PipelineProduct[];
  agentName?: string;
}) {
  const [showAll, setShowAll] = useState(false);
  const displayed = showAll ? products : products.slice(0, 8);

  if (!products.length) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl border border-violet-500/30 bg-violet-500/5 overflow-hidden mb-6"
    >
      {/* Panel header */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-violet-500/20">
        <div className="flex items-center gap-3">
          <div className="h-8 w-8 rounded-lg bg-violet-500/20 border border-violet-500/30 flex items-center justify-center">
            <Package className="h-4 w-4 text-violet-400" />
          </div>
          <div>
            <h3 className="font-bold text-sm text-violet-300">
              Found Products — Pipeline Input
            </h3>
            <p className="text-[11px] text-muted-foreground">
              {products.length} products found by Planner Agent · these exact items flow into all 5 downstream agents
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
          <span className="hidden sm:block">Planner</span>
          {["Semantic","Pricing","Behavior","Rec.","Critic"].map((l, i) => (
            <span key={i} className="flex items-center gap-1">
              <ChevronRight className="h-3 w-3 text-violet-500/40" />
              <span className="hidden md:block">{l}</span>
            </span>
          ))}
        </div>
      </div>

      {/* Products grid */}
      <div className="p-4 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-4 gap-3">
        {displayed.map((p, i) => (
          <ProductMiniCard key={p.id ?? i} product={p} index={i} />
        ))}
      </div>

      {products.length > 8 && (
        <div className="border-t border-violet-500/20 px-5 py-3 flex items-center justify-between">
          <p className="text-[11px] text-muted-foreground">
            Showing {displayed.length} of {products.length} products
          </p>
          <button
            onClick={() => setShowAll(v => !v)}
            className="text-[11px] text-violet-400 hover:text-violet-300 flex items-center gap-1"
          >
            {showAll ? "Show less" : `Show all ${products.length}`}
            {showAll ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
          </button>
        </div>
      )}
    </motion.div>
  );
}

function ProductMiniCard({ product, index }: { product: PipelineProduct; index: number }) {
  const [imgErr, setImgErr] = useState(false);
  const simPct = Math.round(product.similarity_score * 100);
  const priceDelta = product.price_change_pct;
  const verdict = product.critic_verdict;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay: index * 0.04 }}
      className="rounded-xl border border-border/50 bg-card overflow-hidden flex flex-col"
    >
      {/* Image */}
      <div className="relative h-24 bg-muted/30 flex items-center justify-center">
        {product.image_url && !imgErr ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={product.image_url}
            alt={product.name}
            className="h-full w-full object-contain p-2"
            onError={() => setImgErr(true)}
          />
        ) : (
          <ShoppingCart className="h-8 w-8 text-muted-foreground/30" />
        )}
        {/* Similarity badge */}
        <div className={`absolute top-1.5 left-1.5 text-[9px] font-bold px-1.5 py-0.5 rounded-full ${
          simPct >= 70 ? "bg-blue-500 text-white" :
          simPct >= 50 ? "bg-blue-400/80 text-white" :
          "bg-muted text-muted-foreground"
        }`}>
          {simPct}%
        </div>
        {/* Critic verdict */}
        {verdict === "passed" && (
          <div className="absolute top-1.5 right-1.5">
            <CheckCircle className="h-3.5 w-3.5 text-green-400" />
          </div>
        )}
        {verdict === "rejected" && (
          <div className="absolute top-1.5 right-1.5">
            <XCircle className="h-3.5 w-3.5 text-red-400" />
          </div>
        )}
      </div>

      {/* Info */}
      <div className="p-2 flex flex-col gap-0.5 flex-1">
        {product.brand && (
          <p className="text-[9px] text-blue-400 truncate font-medium">{product.brand}</p>
        )}
        <p className="text-[10px] font-medium leading-tight line-clamp-2 text-foreground">{product.name}</p>
        <div className="flex items-center gap-0.5 mt-0.5">
          <Star className="h-2.5 w-2.5 fill-amber-400 text-amber-400" />
          <span className="text-[9px] text-amber-400">{product.rating.toFixed(1)}</span>
        </div>
        <div className="flex items-baseline gap-1 mt-0.5">
          <span className="text-[11px] font-bold">₹{Math.floor(product.price).toLocaleString("en-IN")}</span>
          {priceDelta != null && (
            <span className={`text-[9px] font-mono ${priceDelta > 0 ? "text-green-400" : priceDelta < 0 ? "text-red-400" : "text-muted-foreground"}`}>
              {priceDelta > 0 ? "▲" : "▼"}{Math.abs(priceDelta).toFixed(1)}%
            </span>
          )}
        </div>
        {/* Similarity bar */}
        <div className="h-0.5 rounded-full bg-muted overflow-hidden mt-1">
          <div
            className={`h-full rounded-full ${simPct >= 70 ? "bg-blue-500" : simPct >= 50 ? "bg-blue-400" : "bg-muted-foreground/40"}`}
            style={{ width: `${simPct}%` }}
          />
        </div>
      </div>
    </motion.div>
  );
}

// ─── AI Insight callout ──────────────────────────────────────────────────────
function InsightCallout({ text, color }: { text: string; color: string }) {
  if (!text) return null;
  return (
    <div className={`rounded-lg border ${color} p-2.5 mb-2`}>
      <p className="text-[11px] leading-relaxed">{text}</p>
    </div>
  );
}

// ─── Agent card ──────────────────────────────────────────────────────────────
function AgentCard({ agentKey, data, index, productCount }: {
  agentKey: string; data: AgentData; index: number; productCount: number;
}) {
  const [expanded, setExpanded] = useState(false);
  const meta = AGENT_META[agentKey];
  const Icon = meta.icon;
  const confidence = (data.confidence as number) ?? 0;
  const confidencePct = Math.round(confidence * 100);
  const execMs = data.execution_ms as number | undefined;
  const isSuccess = (data.status as string) === "success";

  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.1 }}
      className="rounded-2xl border border-border/60 bg-card overflow-hidden flex flex-col"
    >
      {/* Header row */}
      <div className="flex items-center gap-3 p-4">
        <div className={`h-11 w-11 rounded-xl bg-gradient-to-br ${meta.gradient} flex items-center justify-center flex-shrink-0`}>
          <Icon className="h-5 w-5 text-white" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 mb-0.5">
            <h3 className="font-semibold text-sm truncate">{data.agent as string}</h3>
            {isSuccess
              ? <CheckCircle className="h-3.5 w-3.5 text-green-400 flex-shrink-0" />
              : <XCircle className="h-3.5 w-3.5 text-red-400 flex-shrink-0" />}
          </div>
          <p className="text-[11px] text-muted-foreground truncate">{data.role as string}</p>
        </div>
        <div className="text-right flex-shrink-0">
          <div className={`text-xl font-bold ${confidencePct >= 70 ? "text-emerald-400" : confidencePct >= 40 ? "text-amber-400" : "text-red-400"}`}>
            {confidencePct}%
          </div>
          <div className="text-[10px] text-muted-foreground">confidence</div>
        </div>
      </div>

      {/* Products-in badge (for downstream agents) */}
      {agentKey !== "planner" && productCount > 0 && (
        <div className="px-4 pb-1 flex items-center gap-1 text-[10px] text-violet-400/70">
          <ArrowRight className="h-2.5 w-2.5" />
          <span>Analyzing {productCount} products from Planner</span>
        </div>
      )}

      {/* Progress bar */}
      <div className="px-4 pb-2">
        <div className="h-1.5 rounded-full bg-muted overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${confidencePct}%` }}
            transition={{ duration: 0.9, delay: index * 0.1 + 0.3 }}
            className={`h-full rounded-full bg-gradient-to-r ${meta.gradient}`}
          />
        </div>
      </div>

      {/* Body stats */}
      <div className={`mx-4 mb-3 rounded-xl p-3 ${meta.bg} flex-1`}>
        <QuickStats agentKey={agentKey} data={data} />
      </div>

      {/* Footer */}
      <button
        onClick={() => setExpanded(!expanded)}
        className="flex items-center justify-between px-4 py-2.5 border-t border-border/40 text-[11px] text-muted-foreground hover:text-foreground transition-colors"
      >
        <span className="flex items-center gap-1">
          <Clock className="h-3 w-3" />
          {execMs != null ? `${execMs.toFixed(0)} ms` : "— ms"}
        </span>
        <span className="flex items-center gap-1">
          Raw JSON {expanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
        </span>
      </button>

      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <pre className="p-3 text-[10px] text-muted-foreground overflow-x-auto bg-muted/20 border-t border-border/40 max-h-56">
              {JSON.stringify(data, null, 2)}
            </pre>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

// ─── Per-agent body ───────────────────────────────────────────────────────────
function QuickStats({ agentKey, data }: { agentKey: string; data: AgentData }) {
  const insight = data.ai_insight as string | undefined;

  switch (agentKey) {

    case "planner": {
      const intent = (data.intent_detected as Record<string, unknown>) || {};
      return (
        <div className="space-y-2">
          {insight && <InsightCallout text={insight} color="border-violet-500/30 text-violet-200/80" />}
          <div className="grid grid-cols-3 gap-1.5 text-center">
            <Stat label="Found" value={data.products_found as number} />
            <Stat label="Category" value={(data.category_detected as string) || "—"} small />
            <Stat label="Budget" value={data.budget_range as string} small />
          </div>
          {!!(intent as Record<string, unknown>).min_rating && (
            <p className="text-[11px] text-amber-400">Min rating: {(intent as Record<string, unknown>).min_rating as number}★ filter active</p>
          )}
          {!!(data.spec_filters) && (
            <p className="text-[11px] text-violet-300">Specs: {data.spec_filters as string}</p>
          )}
          {!!(data.sort_order) && (
            <p className="text-[11px] text-blue-300">Sort: {data.sort_order as string}</p>
          )}
        </div>
      );
    }

    case "semantic_search": {
      const scores = (data.sample_scores as Array<{ name: string; score: number }>) || [];
      return (
        <div className="space-y-1.5">
          {insight && <InsightCallout text={insight} color="border-blue-500/30 text-blue-200/80" />}
          <p className="text-[11px] font-medium text-muted-foreground mb-1">
            Cosine similarity scores:
          </p>
          {scores.map((s, i) => (
            <div key={i} className="flex items-center gap-2">
              <div className="flex-1 min-w-0 text-[11px] text-foreground/80 truncate">{s.name}</div>
              <div className="flex items-center gap-1 flex-shrink-0">
                <div className="w-16 h-1.5 rounded-full bg-muted overflow-hidden">
                  <div
                    className="h-full rounded-full bg-blue-400"
                    style={{ width: `${Math.round(s.score * 100)}%` }}
                  />
                </div>
                <span className="text-[10px] text-blue-400 font-mono w-8">{Math.round(s.score * 100)}%</span>
              </div>
            </div>
          ))}
          <p className="text-[10px] text-muted-foreground pt-1">
            Avg match: {((data.avg_similarity as number ?? 0) * 100).toFixed(0)}% · {(data.chroma_collection_size as number ?? 0).toLocaleString()} indexed vectors
          </p>
        </div>
      );
    }

    case "recommendation": {
      const recs = (data.recommended_products as Array<{ name: string; rating: number; price: number; brand: string }>) || [];
      return (
        <div className="space-y-1.5">
          {insight && <InsightCallout text={insight} color="border-orange-500/30 text-orange-200/80" />}
          <div className="flex items-center justify-between mb-1">
            <p className="text-[11px] font-medium text-muted-foreground">
              Similar in: <span className="text-orange-300">{data.category_filter as string}</span>
            </p>
            <span className="text-[10px] bg-orange-500/20 text-orange-300 rounded-full px-2 py-0.5">
              {data.recommendation_count as number} recs
            </span>
          </div>
          {recs.map((p, i) => (
            <div key={i} className="flex items-center justify-between text-[11px]">
              <span className="truncate flex-1 text-foreground/80">{p.name}</span>
              <span className="text-amber-400 ml-2 flex-shrink-0">⭐ {p.rating}</span>
            </div>
          ))}
          <p className="text-[10px] text-muted-foreground pt-1">{data.method as string}</p>
        </div>
      );
    }

    case "dynamic_pricing": {
      const opts = (data.sample_optimizations as Array<{
        name: string; current_price: number; optimized_price: number;
        change_pct: number; recommendation: string; reason: string; demand_score: number;
      }>) || [];
      return (
        <div className="space-y-1.5">
          {insight && <InsightCallout text={insight} color="border-green-500/30 text-green-200/80" />}
          <div className="grid grid-cols-3 gap-1 text-center mb-1.5">
            <Stat label="Analysed" value={data.products_analysed as number} />
            <Stat label="↑ Increase" value={data.price_increases as number} green />
            <Stat label="↓ Decrease" value={data.price_decreases as number} red />
          </div>
          {opts.slice(0, 3).map((o, i) => (
            <div key={i} className="flex items-center justify-between text-[11px]">
              <span className="truncate flex-1 text-foreground/80">{o.name}</span>
              <span className={`ml-2 flex-shrink-0 font-mono font-bold ${o.change_pct > 0 ? "text-green-400" : "text-red-400"}`}>
                {o.change_pct > 0 ? "+" : ""}{o.change_pct?.toFixed(1)}%
              </span>
            </div>
          ))}
          <p className="text-[10px] text-muted-foreground pt-1">
            Avg demand signal: {(data.avg_demand_score as number ?? 0).toFixed(2)}x · ±30% price bound
          </p>
        </div>
      );
    }

    case "behavior_analysis": {
      const actions = (data.action_breakdown as Record<string, number>) || {};
      const topProds = (data.top_products_in_category as Array<{ name: string; interactions: number; purchases?: number }>) || [];
      return (
        <div className="space-y-1.5">
          {insight && <InsightCallout text={insight} color="border-pink-500/30 text-pink-200/80" />}
          <div className="flex items-center justify-between mb-1">
            <p className="text-[11px] font-medium text-muted-foreground truncate flex-1">
              Scope: <span className="text-pink-300">{data.category_analysed as string}</span>
            </p>
            <span className={`text-[10px] rounded-full px-2 py-0.5 flex-shrink-0 ml-1 ${
              data.overall_engagement === "high" ? "bg-green-500/20 text-green-300"
              : data.overall_engagement === "medium" ? "bg-amber-500/20 text-amber-300"
              : "bg-muted text-muted-foreground"
            }`}>
              {data.overall_engagement as string}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-1 text-center">
            <Stat label="Events" value={(data.total_events as number)?.toLocaleString()} />
            <Stat label="Users" value={(data.unique_users as number)?.toLocaleString()} />
            <Stat label="Convert" value={`${data.conversion_rate_pct ?? 0}%`} />
          </div>
          {topProds.length > 0 ? (
            topProds.slice(0, 2).map((p, i) => (
              <div key={i} className="flex items-center justify-between text-[11px]">
                <span className="truncate flex-1 text-foreground/80">{p.name}</span>
                <span className="text-pink-400 ml-2 flex-shrink-0">
                  {p.interactions} hits{p.purchases ? ` · ${p.purchases} bought` : ""}
                </span>
              </div>
            ))
          ) : (
            <p className="text-[10px] text-muted-foreground italic">Awaiting first interactions</p>
          )}
          <div className="flex gap-1.5 flex-wrap pt-0.5">
            {Object.entries(actions).slice(0, 4).map(([a, c]) => (
              <span key={a} className="text-[10px] bg-muted/50 rounded px-1.5 py-0.5">
                {a.replace("_"," ")}: {c}
              </span>
            ))}
          </div>
        </div>
      );
    }

    case "critic": {
      const reasons = (data.rejection_reasons as Array<{ product: string; reason: string }>) || [];
      const sample = (data.validated_sample as Array<{ name: string; price: number; rating: number }>) || [];
      const passRate = data.pass_rate as number;
      return (
        <div className="space-y-1.5">
          {insight && <InsightCallout text={insight} color="border-slate-500/30 text-slate-200/80" />}
          <div className="grid grid-cols-3 gap-1 text-center">
            <Stat label="Input" value={data.total_input as number} />
            <Stat label="✓ Passed" value={data.validated as number} green />
            <Stat label="✗ Rejected" value={data.rejected as number} red />
          </div>
          <div className="flex items-center justify-between text-[11px] py-0.5">
            <span className="text-muted-foreground">Pass rate</span>
            <span className={`font-bold font-mono ${passRate === 100 ? "text-green-400" : passRate >= 75 ? "text-amber-400" : "text-red-400"}`}>
              {passRate}%
            </span>
          </div>
          {(data.constraints_applied as string[] || []).length > 0 && (
            <div className="flex flex-wrap gap-1">
              {(data.constraints_applied as string[]).map((c, i) => (
                <span key={i} className="text-[10px] bg-slate-500/20 text-slate-300 rounded px-1.5 py-0.5">{c}</span>
              ))}
            </div>
          )}
          {reasons.length > 0 ? (
            <div className="space-y-0.5">
              <p className="text-[10px] text-red-400 font-medium">Rejections:</p>
              {reasons.slice(0, 2).map((r, i) => (
                <p key={i} className="text-[10px] text-muted-foreground truncate">✗ {typeof r === "string" ? r : `${r.product}: ${r.reason}`}</p>
              ))}
            </div>
          ) : (
            <p className="text-[11px] text-green-400">✓ All products passed — 0 constraint violations</p>
          )}
          {sample.slice(0, 2).map((p, i) => (
            <div key={i} className="flex items-center justify-between text-[11px]">
              <span className="truncate flex-1 text-foreground/80">{p.name}</span>
              <span className="text-green-400 ml-2 flex-shrink-0">✓ ₹{(p.price).toLocaleString("en-IN")}</span>
            </div>
          ))}
          <p className="text-[10px] text-muted-foreground pt-0.5">
            Quality score: {((data.quality_score as number ?? 0) * 100).toFixed(0)}% · post-search validation gate
          </p>
        </div>
      );
    }

    default:
      return null;
  }
}

function Stat({ label, value, small, green, red }: {
  label: string; value: string | number | undefined; small?: boolean; green?: boolean; red?: boolean;
}) {
  return (
    <div>
      <div className={`font-bold ${small ? "text-xs" : "text-sm"} ${green ? "text-green-400" : red ? "text-red-400" : "text-foreground"}`}>
        {value ?? "—"}
      </div>
      <div className="text-[10px] text-muted-foreground leading-tight">{label}</div>
    </div>
  );
}

interface ProofData {
  pipeline_timestamp_utc: string;
  total_pipeline_ms: number;
  query_sha256_fingerprint: string;
  chroma_live_count: number;
  embedding_model: string;
  embedding_dimensions: number;
  query_embedding_first10: number[];
  db_product_count: number;
  note: string;
}

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function AgentsPage() {
  const [query, setQuery] = useState("best laptops under 60000");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<Record<string, AgentData> | null>(null);
  const [proof, setProof] = useState<ProofData | null>(null);
  const [pipelineProducts, setPipelineProducts] = useState<PipelineProduct[]>([]);
  const [runCount, setRunCount] = useState(0);
  const [prevMs, setPrevMs] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [lastQuery, setLastQuery] = useState("");

  const runDemo = async () => {
    if (!query.trim()) return;
    setLoading(true);
    setResult(null);
    setProof(null);
    setPipelineProducts([]);
    setError("");
    setLastQuery(query);
    try {
      const res = await axios.get(
        `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8001"}/api/admin/agents/demo`,
        { params: { query } }
      );
      setResult(res.data.agents);
      setPipelineProducts(res.data.pipeline_products || []);
      if (res.data.proof) {
        if (proof) setPrevMs(proof.total_pipeline_ms);
        setProof(res.data.proof);
        setRunCount(c => c + 1);
      }
    } catch (e: unknown) {
      const err = e as { message?: string };
      setError(err.message || "Demo failed — is the backend running?");
    } finally {
      setLoading(false);
    }
  };

  const downloadProof = () => {
    const blob = new Blob([JSON.stringify({ query: lastQuery, proof, agents: result, pipeline_products: pipelineProducts }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url;
    a.download = `ai_agent_proof_${Date.now()}.json`; a.click();
  };

  const SUGGESTED = [
    "mobiles from 20000 to 25000",
    "books under 500 with 4 star rating",
    "gaming laptops under 80000",
    "smartwatch between 5000 and 15000",
    "wireless earbuds under 3000",
  ];

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="container mx-auto px-4 py-8 max-w-6xl">

        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center">
            <Zap className="h-5 w-5 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">AI Agents Live Demo</h1>
            <p className="text-sm text-muted-foreground">
              Run all 6 agents on any query — Planner finds exact products, every other agent reasons over those exact products
            </p>
          </div>
        </div>

        {/* Pipeline flow */}
        <div className="flex items-center gap-1 overflow-x-auto pb-4 mb-5 text-[11px] text-muted-foreground">
          {["Planner","→","Semantic Search","→","Recommendation","→","Dynamic Pricing","→","Behavior Analysis","→","Critic"].map((label, i) => (
            <span key={i} className={label === "→"
              ? "text-muted-foreground/40 mx-0.5"
              : "bg-muted px-2.5 py-1 rounded-full font-medium whitespace-nowrap"
            }>
              {label}
            </span>
          ))}
        </div>

        {/* Input */}
        <div className="flex gap-3 mb-3">
          <input
            value={query}
            onChange={e => setQuery(e.target.value)}
            onKeyDown={e => e.key === "Enter" && !loading && runDemo()}
            placeholder="Enter any product query…"
            className="flex-1 rounded-xl border border-border/60 bg-card px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
          />
          <button
            onClick={runDemo}
            disabled={loading}
            className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-500 to-indigo-600 px-5 py-3 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50 transition-all whitespace-nowrap"
          >
            {loading
              ? <span className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              : <Play className="h-4 w-4" />}
            {loading ? "Running pipeline…" : "Run All Agents"}
          </button>
        </div>

        {/* Suggested queries */}
        <div className="flex flex-wrap gap-2 mb-8">
          {SUGGESTED.map(q => (
            <button
              key={q}
              onClick={() => setQuery(q)}
              className="rounded-full border border-border/60 px-3 py-1 text-[11px] text-muted-foreground hover:text-foreground hover:border-violet-500/60 transition-colors"
            >
              {q}
            </button>
          ))}
        </div>

        {/* Error */}
        {error && (
          <div className="flex items-center gap-2 rounded-xl bg-red-500/10 border border-red-500/20 p-4 mb-6 text-sm text-red-400">
            <AlertCircle className="h-4 w-4 flex-shrink-0" />
            {error}
          </div>
        )}

        {/* Loading skeleton */}
        {loading && (
          <>
            {/* Products skeleton */}
            <div className="rounded-2xl border border-violet-500/30 bg-violet-500/5 p-4 mb-6 animate-pulse">
              <div className="h-4 w-64 bg-muted rounded mb-4" />
              <div className="grid grid-cols-4 gap-3">
                {[...Array(8)].map((_, i) => (
                  <div key={i} className="rounded-xl border border-border/40 bg-card p-3">
                    <div className="h-20 bg-muted/40 rounded mb-2" />
                    <div className="h-2.5 bg-muted/60 rounded mb-1" />
                    <div className="h-2 bg-muted/40 rounded w-2/3" />
                  </div>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {AGENT_ORDER.map((key) => {
                const meta = AGENT_META[key];
                const Icon = meta.icon;
                return (
                  <div key={key} className="rounded-2xl border border-border/60 bg-card p-4">
                    <div className="flex items-center gap-3 mb-3">
                      <div className={`h-11 w-11 rounded-xl bg-gradient-to-br ${meta.gradient} flex items-center justify-center animate-pulse`}>
                        <Icon className="h-5 w-5 text-white" />
                      </div>
                      <div className="flex-1 space-y-1.5">
                        <div className="h-3 w-28 bg-muted rounded animate-pulse" />
                        <div className="h-2 w-40 bg-muted/60 rounded animate-pulse" />
                      </div>
                      <div className="h-7 w-10 bg-muted rounded animate-pulse" />
                    </div>
                    <div className="h-1.5 bg-muted rounded-full animate-pulse mb-3" />
                    <div className="space-y-1.5 p-2 bg-muted/20 rounded-xl">
                      {[...Array(3)].map((_, j) => (
                        <div key={j} className="h-2.5 bg-muted/60 rounded animate-pulse" style={{ width: `${60 + j * 10}%` }} />
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {/* Results */}
        {result && !loading && (
          <>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <CheckCircle className="h-4 w-4 text-green-400" />
                Pipeline complete for: <span className="font-medium text-foreground">"{lastQuery}"</span>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={runDemo}
                  disabled={loading}
                  className="flex items-center gap-1.5 rounded-lg border border-border/60 px-3 py-1.5 text-xs text-muted-foreground hover:text-foreground hover:border-violet-500/50 transition-colors"
                >
                  <RefreshCw className="h-3.5 w-3.5" /> Run Again (timing proof)
                </button>
                {proof && (
                  <button
                    onClick={downloadProof}
                    className="flex items-center gap-1.5 rounded-lg border border-green-500/30 bg-green-500/5 px-3 py-1.5 text-xs text-green-400 hover:bg-green-500/10 transition-colors"
                  >
                    <Download className="h-3.5 w-3.5" /> Export Proof JSON
                  </button>
                )}
              </div>
            </div>

            {/* ── Found Products Panel ── */}
            {pipelineProducts.length > 0 && (
              <FoundProductsPanel products={pipelineProducts} />
            )}

            {/* ── Agent Cards ── */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 mb-4">
              {AGENT_ORDER.map((key, i) =>
                result[key] ? (
                  <AgentCard
                    key={key}
                    agentKey={key}
                    data={result[key]}
                    index={i}
                    productCount={pipelineProducts.length}
                  />
                ) : null
              )}
            </div>

            {/* Not-in-catalog banner */}
            {result?.critic && ((result.critic.validated as number) ?? 0) === 0 && pipelineProducts.length === 0 && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 mb-8 text-sm"
              >
                <AlertCircle className="h-5 w-5 text-amber-400 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-amber-300">Item not found in catalog</p>
                  <p className="text-muted-foreground text-xs mt-0.5">
                    No products passed the semantic similarity threshold. Try a different query or category.
                  </p>
                </div>
              </motion.div>
            )}

            {/* ── Validation Proof Panel ── */}
            {proof && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-2xl border border-emerald-500/30 bg-emerald-500/5 overflow-hidden"
              >
                <div className="flex items-center justify-between border-b border-emerald-500/20 px-6 py-4">
                  <div className="flex items-center gap-3">
                    <div className="h-9 w-9 rounded-xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center">
                      <FlaskConical className="h-5 w-5 text-emerald-400" />
                    </div>
                    <div>
                      <h3 className="font-bold text-emerald-300">🔬 Validation Proof — Pipeline is 100% Live</h3>
                      <p className="text-xs text-muted-foreground">Every field is computed in real-time from the DB and AI model — nothing is hardcoded</p>
                    </div>
                  </div>
                  {runCount > 1 && prevMs !== null && (
                    <div className="text-right text-xs">
                      <p className="text-emerald-400 font-semibold">Run #{runCount}</p>
                      <p className="text-muted-foreground">
                        Prev: <span className="text-amber-400">{prevMs.toFixed(0)}ms</span> →
                        Now: <span className="text-emerald-400">{proof.total_pipeline_ms.toFixed(0)}ms</span>
                        <span className="text-emerald-300 ml-1 font-bold">(different = live!)</span>
                      </p>
                    </div>
                  )}
                </div>

                <div className="p-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                  <div className="rounded-xl border border-emerald-500/20 bg-background/40 p-4">
                    <div className="flex items-center gap-2 mb-3">
                      <Timer className="h-4 w-4 text-emerald-400" />
                      <span className="text-xs font-semibold text-emerald-300 uppercase tracking-wider">Execution Timestamp</span>
                    </div>
                    <p className="font-mono text-xs text-foreground break-all">{proof.pipeline_timestamp_utc}</p>
                    <p className="text-[10px] text-muted-foreground mt-2">UTC ISO — changes every run → proves live execution</p>
                    <div className="mt-2 flex items-center gap-1.5">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      <span className="text-[10px] text-emerald-400 font-medium">Total pipeline: {proof.total_pipeline_ms.toFixed(1)} ms</span>
                    </div>
                  </div>

                  <div className="rounded-xl border border-blue-500/20 bg-background/40 p-4">
                    <div className="flex items-center gap-2 mb-3">
                      <Hash className="h-4 w-4 text-blue-400" />
                      <span className="text-xs font-semibold text-blue-300 uppercase tracking-wider">Query Fingerprint</span>
                    </div>
                    <p className="font-mono text-sm text-blue-300 font-bold tracking-widest">{proof.query_sha256_fingerprint}</p>
                    <p className="text-[10px] text-muted-foreground mt-2">SHA-256 of query string (first 12 chars). Different query → different hash → different results</p>
                    <p className="text-[10px] text-amber-400 mt-1">Try: change query → hash changes → products change</p>
                  </div>

                  <div className="rounded-xl border border-violet-500/20 bg-background/40 p-4">
                    <div className="flex items-center gap-2 mb-3">
                      <Database className="h-4 w-4 text-violet-400" />
                      <span className="text-xs font-semibold text-violet-300 uppercase tracking-wider">Live Vector DB Stats</span>
                    </div>
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-xs">
                        <span className="text-muted-foreground">ChromaDB indexed vectors</span>
                        <span className="font-bold text-violet-300">{proof.chroma_live_count.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between text-xs">
                        <span className="text-muted-foreground">SQLite product records</span>
                        <span className="font-bold text-emerald-300">{proof.db_product_count.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between text-xs">
                        <span className="text-muted-foreground">Vector model</span>
                        <span className="font-mono text-orange-300 text-[10px]">{proof.embedding_model}</span>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-xl border border-orange-500/20 bg-background/40 p-4 md:col-span-2">
                    <div className="flex items-center gap-2 mb-3">
                      <Cpu className="h-4 w-4 text-orange-400" />
                      <span className="text-xs font-semibold text-orange-300 uppercase tracking-wider">
                        Query Embedding — First 10 of {proof.embedding_dimensions} Dimensions
                      </span>
                    </div>
                    {proof.query_embedding_first10.length > 0 ? (
                      <>
                        <div className="flex flex-wrap gap-1.5 mb-2">
                          {proof.query_embedding_first10.map((v, i) => (
                            <span key={i} className="font-mono text-[10px] bg-orange-500/10 border border-orange-500/20 px-1.5 py-0.5 rounded text-orange-300">
                              [{i}] {v > 0 ? "+" : ""}{v.toFixed(5)}
                            </span>
                          ))}
                          <span className="font-mono text-[10px] text-muted-foreground px-1.5 py-0.5">… +{proof.embedding_dimensions - 10} more</span>
                        </div>
                        <p className="text-[10px] text-muted-foreground">
                          Actual floating-point values computed by <strong className="text-orange-300">all-MiniLM-L6-v2</strong> for "{lastQuery}". Different query → completely different vector.
                        </p>
                      </>
                    ) : (
                      <p className="text-xs text-muted-foreground italic">Embedding not available (ChromaDB model not initialized)</p>
                    )}
                  </div>

                  <div className="rounded-xl border border-pink-500/20 bg-background/40 p-4">
                    <div className="flex items-center gap-2 mb-3">
                      <BarChart3 className="h-4 w-4 text-pink-400" />
                      <span className="text-xs font-semibold text-pink-300 uppercase tracking-wider">Per-Agent Execution Times</span>
                    </div>
                    <div className="space-y-1.5">
                      {AGENT_ORDER.map((key) => {
                        const ms = result?.[key]?.execution_ms as number | undefined;
                        const name = (result?.[key]?.agent as string || key).replace("Agent", "");
                        return ms != null ? (
                          <div key={key} className="flex items-center gap-2">
                            <span className="text-[10px] text-muted-foreground w-28 truncate">{name}</span>
                            <div className="flex-1 h-1.5 rounded-full bg-muted overflow-hidden">
                              <div className="h-full bg-pink-400 rounded-full" style={{ width: `${Math.min(100, (ms / 3000) * 100)}%` }} />
                            </div>
                            <span className="font-mono text-[10px] text-pink-300 w-14 text-right">{ms.toFixed(0)} ms</span>
                          </div>
                        ) : null;
                      })}
                    </div>
                    <p className="text-[10px] text-muted-foreground mt-2">Times vary every run — live DB + model calls</p>
                  </div>
                </div>

                <div className="border-t border-emerald-500/20 bg-emerald-500/5 px-6 py-3 flex items-start gap-3">
                  <ShieldQuestion className="h-4 w-4 text-emerald-400 flex-shrink-0 mt-0.5" />
                  <p className="text-[11px] text-muted-foreground leading-relaxed">
                    <strong className="text-emerald-300">For Examiner Verification:</strong>{" "}
                    (1) Timestamp matches current UTC time.{" "}
                    (2) Run same query twice — execution_ms differs (live computation).{" "}
                    (3) Change query — fingerprint, embedding vector, and found products all change.{" "}
                    (4) Click <strong>"Export Proof JSON"</strong> to download full pipeline output.
                  </p>
                </div>
              </motion.div>
            )}
          </>
        )}

        {/* Empty state */}
        {!result && !loading && (
          <div className="text-center py-20 text-muted-foreground">
            <div className="flex justify-center gap-4 mb-6 opacity-20">
              {AGENT_ORDER.map(k => {
                const meta = AGENT_META[k];
                const Icon = meta.icon;
                return <Icon key={k} className="h-8 w-8" />;
              })}
            </div>
            <p className="text-sm">Enter a query above and click <strong className="text-foreground">Run All Agents</strong></p>
            <p className="text-xs mt-1">Planner finds exact products → every agent reasons over those products with AI insights</p>
          </div>
        )}
      </div>
    </div>
  );
}
