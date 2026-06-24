"use client";

import { useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Sparkles, Search, Bot, Clock, ChevronDown, ChevronUp,
  Brain, Zap, Users, TrendingUp, ShieldCheck, Network,
} from "lucide-react";
import { searchAPI } from "@/lib/api";
import { ProductCard } from "@/components/products/ProductCard";
import { SkeletonGrid } from "@/components/ui/SkeletonCard";
import { Navbar } from "@/components/layout/Navbar";
import { SearchResult } from "@/types";

interface AgentSummary {
  name: string;
  role: string;
  insight: string;
  confidence: number;
  execution_ms: number;
  status: "success" | "error" | "no_data";
  validated?: number;
  rejected?: number;
  pass_rate?: number;
}

interface PipelineAgents {
  planner?: AgentSummary;
  semantic_search?: AgentSummary;
  recommendation?: AgentSummary;
  behavior_analysis?: AgentSummary;
  dynamic_pricing?: AgentSummary;
  critic?: AgentSummary;
}

const AGENT_ORDER: Array<{ key: keyof PipelineAgents; label: string; icon: React.FC<{ className?: string }> }> = [
  { key: "planner", label: "Planner", icon: Brain },
  { key: "semantic_search", label: "Semantic Search", icon: Network },
  { key: "recommendation", label: "Recommendation", icon: Sparkles },
  { key: "behavior_analysis", label: "Behavior", icon: Users },
  { key: "dynamic_pricing", label: "Pricing", icon: TrendingUp },
  { key: "critic", label: "Critic", icon: ShieldCheck },
];

function confidenceColor(c: number) {
  if (c >= 0.7) return "text-green-600 dark:text-green-400";
  if (c >= 0.4) return "text-amber-600 dark:text-amber-400";
  return "text-red-500";
}

function confidenceBg(c: number) {
  if (c >= 0.7) return "bg-green-500";
  if (c >= 0.4) return "bg-amber-500";
  return "bg-red-500";
}

export default function SearchPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const query = searchParams.get("q") || "";

  const [results, setResults] = useState<SearchResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searchMeta, setSearchMeta] = useState<{
    total: number;
    processing_time_ms: number;
    search_type: string;
    not_in_catalog?: boolean;
    catalog_suggestion?: string | null;
  } | null>(null);
  const [pipelineAgents, setPipelineAgents] = useState<PipelineAgents | null>(null);
  const [pipelineOpen, setPipelineOpen] = useState(false);
  const [localQuery, setLocalQuery] = useState(query);

  useEffect(() => {
    if (!query) return;
    setLocalQuery(query);
    performSearch(query);
  }, [query]);

  const performSearch = async (q: string) => {
    setIsLoading(true);
    setPipelineAgents(null);
    setPipelineOpen(false);

    try {
      const res = await searchAPI.semantic(q, { limit: 100 });
      const data = res.data;
      setResults(data.products || []);
      setSearchMeta({
        total: data.total,
        processing_time_ms: data.processing_time_ms,
        search_type: data.search_type,
        not_in_catalog: data.not_in_catalog,
        catalog_suggestion: data.catalog_suggestion,
      });
      if (data.pipeline_agents && Object.keys(data.pipeline_agents).length > 0) {
        setPipelineAgents(data.pipeline_agents);
      }
    } catch {
      setResults([]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleNewSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (localQuery.trim()) router.push(`/search?q=${encodeURIComponent(localQuery)}`);
  };

  const agentsDone = !isLoading && pipelineAgents !== null;
  const agentsAvailable = AGENT_ORDER.filter(({ key }) => pipelineAgents?.[key]);

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <div className="container mx-auto px-4 py-8">
        {/* Search bar */}
        <form onSubmit={handleNewSearch} className="mb-8">
          <div className="flex gap-3 max-w-2xl">
            <div className="flex-1 flex items-center rounded-xl border border-border bg-muted/50 px-4 gap-3 focus-within:border-violet-500 focus-within:ring-2 focus-within:ring-violet-500/20">
              <Search className="h-4 w-4 text-muted-foreground flex-shrink-0" />
              <input
                type="text"
                value={localQuery}
                onChange={(e) => setLocalQuery(e.target.value)}
                className="flex-1 bg-transparent py-3 text-sm outline-none"
                placeholder="Search with AI..."
              />
            </div>
            <button
              type="submit"
              className="rounded-xl bg-violet-600 px-6 py-3 text-sm font-medium text-white hover:bg-violet-700 flex items-center gap-2"
            >
              <Sparkles className="h-4 w-4" />
              Search
            </button>
          </div>
        </form>

        {/* Agent pipeline panel */}
        {(isLoading || pipelineAgents) && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6 rounded-2xl border border-violet-200 dark:border-violet-800/50 bg-violet-50 dark:bg-violet-950/20 overflow-hidden"
          >
            {/* Header row */}
            <div className="flex items-center justify-between px-4 py-3">
              <div className="flex items-center gap-2">
                <Bot className="h-4 w-4 text-violet-600" />
                <span className="text-sm font-semibold text-violet-700 dark:text-violet-300">
                  {isLoading ? "AI Pipeline Running..." : "AI Pipeline Complete"}
                </span>
                {agentsDone && (
                  <span className="text-xs text-muted-foreground ml-1">
                    · {agentsAvailable.length} agents · {searchMeta?.processing_time_ms.toFixed(0)}ms
                  </span>
                )}
              </div>
              {agentsDone && agentsAvailable.length > 0 && (
                <button
                  onClick={() => setPipelineOpen((o) => !o)}
                  className="flex items-center gap-1 text-xs text-violet-600 hover:text-violet-800 font-medium"
                >
                  How AI found these
                  {pipelineOpen ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                </button>
              )}
            </div>

            {/* Agent chips */}
            <div className="flex flex-wrap gap-2 px-4 pb-3">
              {AGENT_ORDER.map(({ key, label, icon: Icon }) => {
                const agent = pipelineAgents?.[key];
                const done = !isLoading && !!agent;
                const conf = agent?.confidence ?? 0;
                return (
                  <div
                    key={key}
                    className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-all duration-500 ${
                      done
                        ? "bg-violet-600 text-white"
                        : isLoading
                        ? "bg-muted text-muted-foreground animate-pulse"
                        : "bg-muted text-muted-foreground"
                    }`}
                  >
                    <Icon className="h-3 w-3" />
                    {label}
                    {done && (
                      <span className={`text-[10px] font-bold ${conf >= 0.7 ? "text-green-300" : "text-amber-300"}`}>
                        {(conf * 100).toFixed(0)}%
                      </span>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Collapsible agent details */}
            <AnimatePresence>
              {pipelineOpen && agentsDone && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.25 }}
                  className="overflow-hidden border-t border-violet-200 dark:border-violet-800/50"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 p-4">
                    {agentsAvailable.map(({ key, icon: Icon }) => {
                      const agent = pipelineAgents![key]!;
                      const conf = agent.confidence;
                      return (
                        <div
                          key={key}
                          className="rounded-xl bg-white dark:bg-violet-950/30 border border-violet-100 dark:border-violet-800/40 p-3 flex flex-col gap-2"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-1.5">
                              <div className="rounded-lg bg-violet-100 dark:bg-violet-900/50 p-1.5">
                                <Icon className="h-3.5 w-3.5 text-violet-600 dark:text-violet-400" />
                              </div>
                              <div>
                                <p className="text-xs font-semibold text-foreground leading-tight">
                                  {agent.name}
                                </p>
                                <p className="text-[10px] text-muted-foreground leading-tight">
                                  {agent.role}
                                </p>
                              </div>
                            </div>
                            <span className={`text-xs font-bold ${confidenceColor(conf)}`}>
                              {(conf * 100).toFixed(0)}%
                            </span>
                          </div>

                          {/* Confidence bar */}
                          <div className="h-1 w-full rounded-full bg-muted overflow-hidden">
                            <motion.div
                              initial={{ width: 0 }}
                              animate={{ width: `${conf * 100}%` }}
                              transition={{ duration: 0.6, ease: "easeOut" }}
                              className={`h-full rounded-full ${confidenceBg(conf)}`}
                            />
                          </div>

                          <p className="text-[11px] text-muted-foreground leading-relaxed">
                            {agent.insight}
                          </p>

                          <div className="flex items-center justify-between mt-auto pt-1">
                            <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                              <Clock className="h-2.5 w-2.5" />
                              {agent.execution_ms > 0 ? `${agent.execution_ms.toFixed(0)}ms` : "—"}
                            </span>
                            {key === "critic" && agent.pass_rate !== undefined && (
                              <span className="text-[10px] font-medium text-green-600 dark:text-green-400">
                                {agent.validated} passed · {agent.rejected} rejected
                              </span>
                            )}
                            {agent.status === "error" && (
                              <span className="text-[10px] text-red-500">unavailable</span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}

        {/* Results header */}
        {searchMeta && !isLoading && (
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-xl font-bold">
                Results for <span className="text-violet-600">"{query}"</span>
              </h1>
              <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                <span>{searchMeta.total} products found</span>
                <span>·</span>
                <span className="flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {searchMeta.processing_time_ms.toFixed(0)}ms
                </span>
                <span>·</span>
                <span className="flex items-center gap-1 text-violet-600">
                  <Zap className="h-3 w-3" />
                  6-agent pipeline
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Empty query state */}
        {!query && (
          <div className="text-center py-20">
            <Search className="h-16 w-16 text-muted-foreground/30 mx-auto mb-4" />
            <h2 className="text-xl font-semibold mb-2">Search with AI</h2>
            <p className="text-muted-foreground">
              Try natural language: "laptop for video editing" or "wireless earbuds under 3000"
            </p>
          </div>
        )}

        {/* Loading skeleton */}
        {isLoading && <SkeletonGrid count={12} />}

        {/* Results grid */}
        {!isLoading && results.length > 0 && (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {results.map((product, i) => (
              <motion.div
                key={product.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.03 }}
              >
                <ProductCard product={product} showReason />
              </motion.div>
            ))}
          </div>
        )}

        {/* No results */}
        {!isLoading && query && results.length === 0 && searchMeta !== null && (
          <div className="text-center py-20">
            <Search className="h-16 w-16 text-muted-foreground/30 mx-auto mb-4" />
            <h2 className="text-xl font-semibold mb-2">
              &ldquo;{query}&rdquo; not found in our catalog
            </h2>
            <p className="text-muted-foreground mb-4">
              Our AI agents searched all 6,700+ products but couldn&apos;t find a match for your query.
              This item may not be available in our store.
            </p>
            {searchMeta.catalog_suggestion && (
              <p className="text-sm text-violet-700 bg-violet-50 border border-violet-200 rounded-lg px-4 py-3 inline-block mb-4">
                💡 <strong>AI Suggestion:</strong> {searchMeta.catalog_suggestion}
              </p>
            )}
            <p className="text-sm text-muted-foreground">
              Try searching for something like{" "}
              <button
                onClick={() => router.push("/search?q=laptops+under+50000")}
                className="text-violet-600 underline underline-offset-2"
              >
                laptops under 50000
              </button>
              {" "}or{" "}
              <button
                onClick={() => router.push("/search?q=wireless+earbuds")}
                className="text-violet-600 underline underline-offset-2"
              >
                wireless earbuds
              </button>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
