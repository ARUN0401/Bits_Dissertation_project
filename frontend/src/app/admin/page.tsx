"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  LineChart, Line, PieChart, Pie, Cell, AreaChart, Area
} from "recharts";
import {
  TrendingUp, Users, Package, Search, Bot, DollarSign,
  Activity, Zap, BarChart3, ShoppingBag, Target, Brain,
  UserCheck, Tag, ChevronRight, Store, ExternalLink,
  MessageSquare, Send, Sparkles, X, Minimize2, Maximize2
} from "lucide-react";
import { adminAPI, chatAPI } from "@/lib/api";
import { useAuthStore } from "@/store/authStore";
import { Navbar } from "@/components/layout/Navbar";
import { AdminDashboard } from "@/types";

const COLORS = ["#8b5cf6", "#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#ec4899", "#06b6d4", "#84cc16"];

// ── Admin AI Chat Widget ──────────────────────────────────────────────────────

interface ChatMsg { role: "user" | "assistant"; content: string; products?: unknown[] }

const QUICK_PROMPTS = [
  "Show top 5 most expensive Electronics",
  "Which products have low inventory?",
  "Laptops under ₹50,000 with good reviews",
  "Best rated Gaming products",
  "All sellers and their product counts",
  "What are trending products today?",
];

function AdminAIChat() {
  const { user } = useAuthStore();
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      role: "assistant",
      content: "Hello Admin! I'm your AI assistant. I can query any product in the database, show analytics, find trends, or answer questions about sellers and customers. What would you like to know?",
    },
  ]);
  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isOpen]);

  const send = async (text?: string) => {
    const msg = (text || input).trim();
    if (!msg || isSending) return;
    setInput("");
    setMessages((m) => [...m, { role: "user", content: msg }]);
    setIsSending(true);
    try {
      const history = messages.slice(-8).map((m) => ({ role: m.role, content: m.content }));
      const res = await chatAPI.send(msg, user?.id, history);
      const d = res.data;
      setMessages((m) => [...m, {
        role: "assistant",
        content: d.message || d.response || "Done!",
        products: d.products || d.recommendations || [],
      }]);
    } catch {
      setMessages((m) => [...m, { role: "assistant", content: "Sorry, I couldn't reach the AI backend. Please check the server." }]);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <>
      {/* Floating button */}
      {!isOpen && (
        <motion.button
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          whileHover={{ scale: 1.08 }}
          onClick={() => setIsOpen(true)}
          className="fixed bottom-6 right-6 z-50 h-14 w-14 rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-700 shadow-2xl shadow-violet-500/40 flex items-center justify-center text-white"
        >
          <Bot className="h-7 w-7" />
          <span className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-green-500 border-2 border-background animate-pulse" />
        </motion.button>
      )}

      {/* Chat panel */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="fixed bottom-6 right-6 z-50 w-[420px] flex flex-col rounded-2xl border border-violet-500/30 bg-slate-900 shadow-2xl shadow-violet-500/20 overflow-hidden"
            style={{ height: isMinimized ? "auto" : "600px" }}
          >
            {/* Header */}
            <div className="flex items-center gap-3 border-b border-violet-500/20 bg-gradient-to-r from-violet-900/60 to-indigo-900/60 px-4 py-3 flex-shrink-0">
              <div className="h-8 w-8 rounded-xl bg-violet-500/30 border border-violet-500/40 flex items-center justify-center">
                <Sparkles className="h-4 w-4 text-violet-400" />
              </div>
              <div className="flex-1">
                <p className="font-semibold text-sm text-white">Admin AI Assistant</p>
                <p className="text-[10px] text-violet-400">6-Agent Pipeline · Full DB Access</p>
              </div>
              <button onClick={() => setIsMinimized(!isMinimized)} className="rounded-lg p-1 text-violet-400 hover:text-white hover:bg-violet-500/20 transition-colors">
                {isMinimized ? <Maximize2 className="h-4 w-4" /> : <Minimize2 className="h-4 w-4" />}
              </button>
              <button onClick={() => setIsOpen(false)} className="rounded-lg p-1 text-violet-400 hover:text-white hover:bg-red-500/20 transition-colors">
                <X className="h-4 w-4" />
              </button>
            </div>

            {!isMinimized && (
              <>
                {/* Messages */}
                <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin scrollbar-thumb-violet-500/20">
                  {messages.map((msg, i) => (
                    <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                      {msg.role === "assistant" && (
                        <div className="h-7 w-7 rounded-lg bg-violet-500/20 border border-violet-500/30 flex items-center justify-center flex-shrink-0 mr-2 mt-0.5">
                          <Bot className="h-3.5 w-3.5 text-violet-400" />
                        </div>
                      )}
                      <div className={`rounded-2xl px-3.5 py-2.5 text-sm max-w-[80%] ${
                        msg.role === "user"
                          ? "bg-violet-600 text-white rounded-tr-sm"
                          : "bg-slate-800 border border-slate-700/60 text-slate-200 rounded-tl-sm"
                      }`}>
                        <p className="whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                        {/* Inline product cards */}
                        {msg.products && msg.products.length > 0 && (
                          <div className="mt-2.5 space-y-2">
                            {(msg.products as Array<{id: number; name: string; price: number; category: string; rating?: number; image_url?: string}>).slice(0, 4).map((p) => (
                              <div key={p.id} className="flex items-center gap-2 rounded-xl bg-slate-900/80 border border-slate-700/60 p-2">
                                {p.image_url && (
                                  <img src={p.image_url} alt={p.name} className="h-10 w-10 rounded-lg object-cover bg-slate-800 flex-shrink-0" />
                                )}
                                <div className="flex-1 min-w-0">
                                  <p className="text-xs font-medium text-white truncate">{p.name}</p>
                                  <div className="flex items-center gap-2 mt-0.5">
                                    <span className="text-orange-400 text-xs font-semibold">₹{p.price?.toLocaleString("en-IN")}</span>
                                    <span className="text-[10px] text-slate-500 bg-slate-800 px-1.5 py-0.5 rounded">{p.category}</span>
                                  </div>
                                </div>
                              </div>
                            ))}
                            {msg.products.length > 4 && (
                              <p className="text-[11px] text-violet-400 text-center">+{msg.products.length - 4} more results</p>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                  {isSending && (
                    <div className="flex justify-start">
                      <div className="h-7 w-7 rounded-lg bg-violet-500/20 border border-violet-500/30 flex items-center justify-center flex-shrink-0 mr-2">
                        <Bot className="h-3.5 w-3.5 text-violet-400" />
                      </div>
                      <div className="rounded-2xl rounded-tl-sm bg-slate-800 border border-slate-700/60 px-4 py-3">
                        <div className="flex gap-1.5">
                          {[0, 1, 2].map((i) => (
                            <div key={i} className="h-1.5 w-1.5 rounded-full bg-violet-400 animate-bounce" style={{ animationDelay: `${i * 150}ms` }} />
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                  <div ref={bottomRef} />
                </div>

                {/* Quick prompts */}
                {messages.length <= 1 && (
                  <div className="px-4 pb-2 flex flex-wrap gap-1.5">
                    {QUICK_PROMPTS.map((q) => (
                      <button
                        key={q}
                        onClick={() => send(q)}
                        className="rounded-lg bg-violet-500/10 border border-violet-500/25 px-2.5 py-1 text-[11px] text-violet-400 hover:bg-violet-500/20 hover:text-violet-300 transition-colors text-left"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                )}

                {/* Input */}
                <div className="border-t border-slate-700/60 p-3 flex gap-2">
                  <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && (e.preventDefault(), send())}
                    placeholder="Ask anything about products, sales, customers…"
                    className="flex-1 rounded-xl bg-slate-800 border border-slate-700 px-3 py-2 text-sm text-white placeholder:text-slate-500 outline-none focus:border-violet-500 transition-colors"
                  />
                  <button
                    onClick={() => send()}
                    disabled={!input.trim() || isSending}
                    className="rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-40 px-3 py-2 text-white transition-colors"
                  >
                    <Send className="h-4 w-4" />
                  </button>
                </div>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

function KPICard({ title, value, icon: Icon, color, sub }: {
  title: string; value: string | number; icon: React.ElementType; color: string; sub?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl border border-border/60 bg-card p-5"
    >
      <div className="flex items-center justify-between mb-3">
        <p className="text-sm text-muted-foreground font-medium">{title}</p>
        <div className={`h-9 w-9 rounded-xl ${color} flex items-center justify-center`}>
          <Icon className="h-4.5 w-4.5 text-white" />
        </div>
      </div>
      <p className="text-2xl font-bold">{value}</p>
      {sub && <p className="text-xs text-muted-foreground mt-1">{sub}</p>}
    </motion.div>
  );
}

export default function AdminPage() {
  const { data, isLoading } = useQuery<AdminDashboard>({
    queryKey: ["admin-dashboard"],
    queryFn: () => adminAPI.dashboard().then((r) => r.data),
    refetchInterval: 30000,
  });

  const { data: aiPerf } = useQuery({
    queryKey: ["ai-performance"],
    queryFn: () => adminAPI.aiPerformance().then((r) => r.data),
  });

  const { data: sellersData } = useQuery({
    queryKey: ["admin-sellers"],
    queryFn: () => adminAPI.sellers().then((r) => r.data),
    refetchInterval: 60000,
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="container mx-auto px-4 py-8">
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4 mb-8">
            {[...Array(8)].map((_, i) => <div key={i} className="h-28 skeleton rounded-2xl" />)}
          </div>
        </div>
      </div>
    );
  }

  const kpis = data?.kpis;

  return (
    <>
    <div className="min-h-screen bg-background">
      <Navbar />

      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex items-center gap-3 mb-8">
          <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center">
            <BarChart3 className="h-5 w-5 text-white" />
          </div>
          <div className="flex-1">
            <h1 className="text-2xl font-bold">Admin Analytics Dashboard</h1>
            <p className="text-sm text-muted-foreground">Real-time insights powered by Multi-Agent AI</p>
          </div>
        </div>

        {/* Quick Navigation Cards */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3 mb-8">
          {/* Customer Behavior Analytics */}
          <Link href="/admin/customers">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.05 }}
              className="group relative overflow-hidden rounded-2xl border border-blue-500/30 bg-gradient-to-br from-blue-500/10 via-blue-500/5 to-transparent p-5 hover:border-blue-500/60 hover:shadow-lg hover:shadow-blue-500/10 transition-all cursor-pointer"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="h-12 w-12 rounded-2xl bg-blue-500/20 border border-blue-500/30 flex items-center justify-center">
                  <UserCheck className="h-6 w-6 text-blue-400" />
                </div>
                <ChevronRight className="h-5 w-5 text-blue-400 group-hover:translate-x-1 transition-transform" />
              </div>
              <h3 className="font-bold text-base mb-1">Customer Behavior Analytics</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                View AI-powered behavior profiles, engagement scores, and interaction timelines for every customer.
              </p>
              <div className="mt-3 flex gap-2 flex-wrap">
                <span className="rounded-full bg-blue-500/15 border border-blue-500/25 px-2 py-0.5 text-[10px] text-blue-400 font-medium">Behavior Agent</span>
                <span className="rounded-full bg-blue-500/15 border border-blue-500/25 px-2 py-0.5 text-[10px] text-blue-400 font-medium">Profile Types</span>
                <span className="rounded-full bg-blue-500/15 border border-blue-500/25 px-2 py-0.5 text-[10px] text-blue-400 font-medium">Engagement</span>
              </div>
            </motion.div>
          </Link>

          {/* Dynamic Pricing Analytics */}
          <Link href="/admin/pricing">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="group relative overflow-hidden rounded-2xl border border-orange-500/30 bg-gradient-to-br from-orange-500/10 via-orange-500/5 to-transparent p-5 hover:border-orange-500/60 hover:shadow-lg hover:shadow-orange-500/10 transition-all cursor-pointer"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="h-12 w-12 rounded-2xl bg-orange-500/20 border border-orange-500/30 flex items-center justify-center">
                  <Tag className="h-6 w-6 text-orange-400" />
                </div>
                <ChevronRight className="h-5 w-5 text-orange-400 group-hover:translate-x-1 transition-transform" />
              </div>
              <h3 className="font-bold text-base mb-1">Dynamic Pricing Analytics</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Monitor AI-driven price decisions across all products — demand scores, inventory signals, and pricing logs.
              </p>
              <div className="mt-3 flex gap-2 flex-wrap">
                <span className="rounded-full bg-orange-500/15 border border-orange-500/25 px-2 py-0.5 text-[10px] text-orange-400 font-medium">Pricing Agent</span>
                <span className="rounded-full bg-orange-500/15 border border-orange-500/25 px-2 py-0.5 text-[10px] text-orange-400 font-medium">Demand Score</span>
                <span className="rounded-full bg-orange-500/15 border border-orange-500/25 px-2 py-0.5 text-[10px] text-orange-400 font-medium">4 Factors</span>
              </div>
            </motion.div>
          </Link>

          {/* AI Agents Live Demo */}
          <Link href="/admin/agents">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 }}
              className="group relative overflow-hidden rounded-2xl border border-violet-500/30 bg-gradient-to-br from-violet-500/10 via-violet-500/5 to-transparent p-5 hover:border-violet-500/60 hover:shadow-lg hover:shadow-violet-500/10 transition-all cursor-pointer"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="h-12 w-12 rounded-2xl bg-violet-500/20 border border-violet-500/30 flex items-center justify-center">
                  <Bot className="h-6 w-6 text-violet-400" />
                </div>
                <ChevronRight className="h-5 w-5 text-violet-400 group-hover:translate-x-1 transition-transform" />
              </div>
              <h3 className="font-bold text-base mb-1">AI Agents Live Demo</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Run the full 6-agent pipeline live — PlannerAgent, SearchAgent, RecommendationAgent, PricingAgent, BehaviorAgent, CriticAgent.
              </p>
              <div className="mt-3 flex gap-2 flex-wrap">
                <span className="rounded-full bg-violet-500/15 border border-violet-500/25 px-2 py-0.5 text-[10px] text-violet-400 font-medium">6 Agents</span>
                <span className="rounded-full bg-violet-500/15 border border-violet-500/25 px-2 py-0.5 text-[10px] text-violet-400 font-medium">Live Pipeline</span>
                <span className="rounded-full bg-violet-500/15 border border-violet-500/25 px-2 py-0.5 text-[10px] text-violet-400 font-medium">Explainable AI</span>
              </div>
            </motion.div>
          </Link>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4 mb-8">
          <KPICard title="Total Revenue" value={`₹${((kpis?.total_revenue || 0) / 100000).toFixed(1)}L`} icon={DollarSign} color="bg-violet-500" sub="All time" />
          <KPICard title="Total Users" value={(kpis?.total_users || 0).toLocaleString()} icon={Users} color="bg-blue-500" sub={`${kpis?.active_users || 0} active`} />
          <KPICard title="Products" value={(kpis?.total_products || 0).toLocaleString()} icon={Package} color="bg-green-500" sub="Active listings" />
          <KPICard title="AI Searches" value={(kpis?.total_searches || 0).toLocaleString()} icon={Search} color="bg-cyan-500" sub="Total queries" />
          <KPICard title="Orders Today" value={kpis?.orders_today || 0} icon={ShoppingBag} color="bg-orange-500" />
          <KPICard title="AI Agents Run" value={(kpis?.ai_agent_executions || 0).toLocaleString()} icon={Bot} color="bg-purple-500" />
          <KPICard title="AI Confidence" value={`${kpis?.avg_ai_confidence || 0}%`} icon={Target} color="bg-emerald-500" sub="Avg recommendation score" />
          <KPICard title="Uptime" value="99.9%" icon={Activity} color="bg-pink-500" sub="System health" />
        </div>

        {/* Charts row 1 */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 mb-6">
          {/* Revenue trend */}
          <div className="rounded-2xl border border-border/60 bg-card p-6">
            <h3 className="font-semibold mb-4 flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-violet-500" />
              Revenue Trend (7 Days)
            </h3>
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={data?.revenue_trend || []}>
                <defs>
                  <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} tickFormatter={(v) => v.slice(5)} />
                <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `₹${(v/1000).toFixed(0)}k`} />
                <Tooltip formatter={(v: number) => [`₹${v.toLocaleString("en-IN")}`, "Revenue"]} />
                <Area type="monotone" dataKey="revenue" stroke="#8b5cf6" strokeWidth={2} fill="url(#colorRevenue)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {/* Top categories pie */}
          <div className="rounded-2xl border border-border/60 bg-card p-6">
            <h3 className="font-semibold mb-4 flex items-center gap-2">
              <Package className="h-4 w-4 text-blue-500" />
              Products by Category
            </h3>
            <div className="flex items-center gap-4">
              <ResponsiveContainer width="60%" height={220}>
                <PieChart>
                  <Pie data={data?.top_categories || []} cx="50%" cy="50%" innerRadius={50} outerRadius={90} dataKey="count" nameKey="name">
                    {(data?.top_categories || []).map((_, i) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v: number, n: string) => [v, n]} />
                </PieChart>
              </ResponsiveContainer>
              <div className="flex-1 space-y-2">
                {(data?.top_categories || []).slice(0, 6).map((cat, i) => (
                  <div key={cat.name} className="flex items-center gap-2 text-xs">
                    <span className="h-2.5 w-2.5 rounded-sm flex-shrink-0" style={{ background: COLORS[i % COLORS.length] }} />
                    <span className="flex-1 truncate">{cat.name}</span>
                    <span className="font-medium">{cat.count}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* AI Performance */}
        {aiPerf?.agents && aiPerf.agents.length > 0 && (
          <div className="rounded-2xl border border-border/60 bg-card p-6 mb-6">
            <h3 className="font-semibold mb-4 flex items-center gap-2">
              <Brain className="h-4 w-4 text-violet-500" />
              AI Agents Performance
            </h3>
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
              {aiPerf.agents.map((agent: { name: string; executions: number; avg_confidence: number; avg_time_ms: number }) => (
                <div key={agent.name} className="rounded-xl bg-muted/30 p-3 text-center">
                  <div className="text-2xl font-bold text-violet-600">{agent.avg_confidence}%</div>
                  <div className="text-xs font-medium mt-1 mb-1">{agent.name}</div>
                  <div className="text-[10px] text-muted-foreground">{agent.executions} runs</div>
                  <div className="text-[10px] text-muted-foreground">{agent.avg_time_ms.toFixed(0)}ms avg</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Sellers Overview */}
        {sellersData?.sellers?.length > 0 && (
          <div className="rounded-2xl border border-orange-500/25 bg-orange-500/5 p-6 mb-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold flex items-center gap-2">
                <Store className="h-4 w-4 text-orange-500" />
                Registered Sellers
                <span className="ml-1 text-xs bg-orange-500/20 text-orange-400 px-2 py-0.5 rounded-full border border-orange-500/25">
                  {sellersData.total} sellers
                </span>
              </h3>
              <div className="flex gap-4 text-sm">
                <div className="text-center">
                  <p className="text-orange-400 font-bold">{sellersData.summary?.total_seller_products}</p>
                  <p className="text-xs text-muted-foreground">Products</p>
                </div>
                <div className="text-center">
                  <p className="text-green-400 font-bold">₹{((sellersData.summary?.total_seller_revenue || 0) / 1000).toFixed(1)}K</p>
                  <p className="text-xs text-muted-foreground">Revenue</p>
                </div>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-orange-500/20 text-muted-foreground">
                    <th className="pb-2 text-left font-medium">Seller / Store</th>
                    <th className="pb-2 text-right font-medium">Products</th>
                    <th className="pb-2 text-right font-medium">Revenue</th>
                    <th className="pb-2 text-right font-medium">Orders</th>
                    <th className="pb-2 text-right font-medium">Customers</th>
                    <th className="pb-2 text-right font-medium">Interactions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/30">
                  {sellersData.sellers.map((s: {
                    id: number; full_name: string; email: string;
                    business_name: string; total_products: number;
                    total_revenue: number; total_orders: number;
                    total_customers: number; total_interactions: number;
                  }) => (
                    <tr key={s.id} className="hover:bg-orange-500/5 transition-colors">
                      <td className="py-2.5">
                        <div className="flex items-center gap-2">
                          <div className="h-7 w-7 rounded-lg bg-orange-500/20 flex items-center justify-center">
                            <Store className="h-3.5 w-3.5 text-orange-400" />
                          </div>
                          <div>
                            <p className="font-medium">{s.business_name}</p>
                            <p className="text-xs text-muted-foreground">{s.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-2.5 text-right font-medium">{s.total_products}</td>
                      <td className="py-2.5 text-right font-semibold text-green-400">₹{s.total_revenue.toLocaleString("en-IN")}</td>
                      <td className="py-2.5 text-right">{s.total_orders}</td>
                      <td className="py-2.5 text-right">{s.total_customers}</td>
                      <td className="py-2.5 text-right text-blue-400">{s.total_interactions}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Top Products table */}
        <div className="rounded-2xl border border-border/60 bg-card p-6">
          <h3 className="font-semibold mb-4 flex items-center gap-2">
            <Zap className="h-4 w-4 text-orange-500" />
            Top Products by Popularity
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border/60 text-muted-foreground">
                  <th className="pb-3 text-left font-medium">#</th>
                  <th className="pb-3 text-left font-medium">Product</th>
                  <th className="pb-3 text-left font-medium">Category</th>
                  <th className="pb-3 text-right font-medium">Price</th>
                  <th className="pb-3 text-right font-medium">Rating</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40">
                {(data?.top_products || []).map((p, i) => (
                  <tr key={i} className="hover:bg-muted/30 transition-colors">
                    <td className="py-3 text-muted-foreground font-mono text-xs">{String(i + 1).padStart(2, "0")}</td>
                    <td className="py-3 font-medium max-w-xs truncate">{p.name}</td>
                    <td className="py-3"><span className="rounded-full bg-muted px-2 py-0.5 text-xs">{p.category}</span></td>
                    <td className="py-3 text-right font-semibold">₹{p.price.toLocaleString("en-IN")}</td>
                    <td className="py-3 text-right">
                      <span className="flex items-center justify-end gap-1 text-amber-500">
                        ⭐ {p.rating}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* AI Chat hint banner */}
        <div className="mt-6 rounded-xl border border-violet-500/20 bg-violet-500/5 p-4 flex items-center gap-3">
          <div className="h-8 w-8 rounded-xl bg-violet-500/20 border border-violet-500/30 flex items-center justify-center flex-shrink-0">
            <MessageSquare className="h-4 w-4 text-violet-400" />
          </div>
          <p className="text-sm text-muted-foreground flex-1">
            <strong className="text-violet-400">AI Assistant</strong> is available at the bottom-right corner.
            Ask it to query products, find trends, analyze sales, or investigate any data across all 6,700+ products and 16 sellers.
          </p>
          <span className="text-xs bg-violet-500/15 border border-violet-500/25 text-violet-400 px-2 py-1 rounded-lg font-medium">6 Agents</span>
        </div>
      </div>
    </div>

    {/* Floating AI Chat */}
    <AdminAIChat />
    </>
  );
}
