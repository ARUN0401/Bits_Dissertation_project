"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import {
  TrendingUp, TrendingDown, Minus, ArrowLeft, ChevronRight,
  DollarSign, BarChart2, Zap, Activity, AlertCircle, CheckCircle, Bot
} from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Cell, PieChart, Pie, Legend
} from "recharts";
import { adminAPI } from "@/lib/api";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";

// ─── Types ───────────────────────────────────────────────────
interface PricingRow {
  product_id: number;
  product_name: string;
  category: string;
  brand: string;
  original_price: number;
  optimized_price: number;
  change_pct: number;
  demand_score: number;
  confidence: number;
  reason: string;
  action: "increase" | "decrease" | "stable";
  timestamp: string | null;
}

interface CategoryBreakdown {
  category: string;
  avg_demand_score: number;
  products_analyzed: number;
  price_increases: number;
  price_decreases: number;
}

const ACTION_STYLE = {
  increase: { icon: TrendingUp,   color: "text-red-600",   bg: "bg-red-50 border-red-200",   label: "Price ↑" },
  decrease: { icon: TrendingDown, color: "text-green-600", bg: "bg-green-50 border-green-200", label: "Price ↓" },
  stable:   { icon: Minus,        color: "text-gray-500",  bg: "bg-gray-50 border-gray-200",  label: "Stable" },
};

const CATEGORY_COLORS = [
  "#FF9900","#3b82f6","#10b981","#8b5cf6","#ef4444",
  "#f59e0b","#06b6d4","#ec4899","#84cc16","#6366f1"
];

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

function DemandBar({ score }: { score: number }) {
  const pct = Math.min(100, (score / 1.3) * 100);
  const color = score > 1.05 ? "bg-red-500" : score > 0.9 ? "bg-orange-400" : "bg-blue-400";
  return (
    <div className="flex items-center gap-1.5">
      <div className="w-16 h-2 bg-gray-100 rounded-full overflow-hidden flex-shrink-0">
        <div className={`h-full ${color} rounded-full`} style={{ width: `${pct}%` }} />
      </div>
      <span className={`text-xs font-bold ${score > 1.05 ? "text-red-600" : score > 0.9 ? "text-orange-500" : "text-blue-500"}`}>
        {score.toFixed(3)}
      </span>
    </div>
  );
}

export default function AdminPricingPage() {
  const { data, isLoading } = useQuery({
    queryKey: ["admin-pricing"],
    queryFn: () => adminAPI.pricingAnalytics().then((r) => r.data),
    refetchInterval: 60000,
  });

  const summary = data?.summary || {};
  const categoryBreakdown: CategoryBreakdown[] = data?.category_breakdown || [];
  const highDemand: PricingRow[] = data?.high_demand_products || [];
  const lowDemand: PricingRow[] = data?.low_demand_products || [];
  const recentDecisions: PricingRow[] = data?.recent_decisions || [];

  const pieData = [
    { name: "Price Increase", value: summary.price_increases_recommended || 0, color: "#ef4444" },
    { name: "Price Decrease", value: summary.price_decreases_recommended || 0, color: "#10b981" },
    { name: "Stable",         value: summary.stable_prices || 0,               color: "#94a3b8" },
  ].filter((d) => d.value > 0);

  return (
    <div className="min-h-screen" style={{ backgroundColor: "#F3F3F3" }}>
      <Navbar />

      {/* Breadcrumb */}
      <div className="bg-white border-b border-gray-200 py-2 px-4">
        <div className="container mx-auto text-xs text-gray-500 flex items-center gap-1">
          <Link href="/admin" className="hover:text-orange-500">Admin</Link>
          <ChevronRight className="h-3 w-3" />
          <span className="text-gray-900 font-medium">Dynamic Pricing Analytics</span>
        </div>
      </div>

      <div className="container mx-auto px-4 py-5">

        {/* Page header */}
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-3">
            <Link href="/admin" className="flex items-center gap-1 text-sm text-gray-500 hover:text-orange-500">
              <ArrowLeft className="h-4 w-4" /> Dashboard
            </Link>
            <div className="h-8 w-px bg-gray-200" />
            <div className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-green-600" />
              <h1 className="text-xl font-bold text-gray-900">Dynamic Pricing Analytics</h1>
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs bg-green-100 text-green-700 px-3 py-1.5 rounded-full font-semibold">
            <Activity className="h-3.5 w-3.5" />
            Live — refreshes every 60s
          </div>
        </div>

        {/* Summary KPIs */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-5">
          {[
            { label: "Products Analyzed", value: summary.total_products_analyzed || 0, icon: BarChart2, color: "text-blue-600", bg: "bg-blue-50" },
            { label: "↑ Price Increases",  value: summary.price_increases_recommended || 0, icon: TrendingUp, color: "text-red-600", bg: "bg-red-50" },
            { label: "↓ Price Decreases",  value: summary.price_decreases_recommended || 0, icon: TrendingDown, color: "text-green-600", bg: "bg-green-50" },
            { label: "Stable Prices",      value: summary.stable_prices || 0,  icon: Minus,      color: "text-gray-500",   bg: "bg-gray-50"   },
            { label: "Avg Demand Score",   value: summary.avg_demand_score?.toFixed(3) || "0.000", icon: Zap, color: "text-orange-600", bg: "bg-orange-50" },
          ].map(({ label, value, icon: Icon, color, bg }) => (
            <div key={label} className={`${bg} border border-gray-200 rounded p-4`}>
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs font-medium text-gray-600 leading-tight">{label}</p>
                <Icon className={`h-4 w-4 ${color} flex-shrink-0`} />
              </div>
              <p className={`text-2xl font-extrabold ${color}`}>{value}</p>
            </div>
          ))}
        </div>

        {/* Charts row */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-5">

          {/* Category demand bar chart */}
          <div className="bg-white border border-gray-200 rounded p-4">
            <h3 className="font-bold text-sm text-gray-900 mb-3 flex items-center gap-2">
              <BarChart2 className="h-4 w-4 text-blue-500" />
              Avg Demand Score by Category
            </h3>
            {isLoading ? (
              <div className="h-48 bg-gray-100 animate-pulse rounded" />
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={categoryBreakdown.slice(0, 8)} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                  <XAxis dataKey="category" tick={{ fontSize: 10 }} tickLine={false} />
                  <YAxis tick={{ fontSize: 10 }} domain={[0.7, 1.3]} />
                  <Tooltip
                    formatter={(v: number) => [v.toFixed(3), "Demand Score"]}
                    contentStyle={{ fontSize: 11 }}
                  />
                  <Bar dataKey="avg_demand_score" radius={[3, 3, 0, 0]}>
                    {categoryBreakdown.slice(0, 8).map((_, i) => (
                      <Cell key={i} fill={CATEGORY_COLORS[i % CATEGORY_COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
            <p className="text-[10px] text-gray-400 mt-1 text-center">Score {'>'} 1.0 = high demand, {'<'} 0.9 = low demand</p>
          </div>

          {/* Pie: increase vs decrease vs stable */}
          <div className="bg-white border border-gray-200 rounded p-4">
            <h3 className="font-bold text-sm text-gray-900 mb-3 flex items-center gap-2">
              <DollarSign className="h-4 w-4 text-orange-500" />
              Pricing Decision Distribution
            </h3>
            {isLoading ? (
              <div className="h-48 bg-gray-100 animate-pulse rounded" />
            ) : (
              <div className="flex items-center gap-4">
                <ResponsiveContainer width="55%" height={200}>
                  <PieChart>
                    <Pie data={pieData} cx="50%" cy="50%" innerRadius={45} outerRadius={80} dataKey="value" nameKey="name">
                      {pieData.map((entry, i) => (
                        <Cell key={i} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v: number) => [`${v} products`, ""]} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="flex-1 space-y-3">
                  {pieData.map((item) => (
                    <div key={item.name} className="flex items-center gap-2">
                      <span className="h-3 w-3 rounded-sm flex-shrink-0" style={{ backgroundColor: item.color }} />
                      <div className="flex-1">
                        <p className="text-xs font-medium text-gray-700">{item.name}</p>
                        <p className="text-sm font-extrabold text-gray-900">{item.value} <span className="text-xs font-normal text-gray-400">products</span></p>
                      </div>
                    </div>
                  ))}
                  <div className="pt-1 border-t border-gray-100">
                    <p className="text-[10px] text-gray-400">Bounded at ±30% of MRP</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Category breakdown table */}
        <div className="bg-white border border-gray-200 rounded mb-5 overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-200 bg-gray-50 flex items-center gap-2">
            <BarChart2 className="h-4 w-4 text-gray-500" />
            <h3 className="font-bold text-sm text-gray-900">Category-wise Demand Signals</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="px-4 py-2 text-left text-xs font-semibold text-gray-500">Category</th>
                  <th className="px-4 py-2 text-center text-xs font-semibold text-gray-500">Avg Demand Score</th>
                  <th className="px-4 py-2 text-right text-xs font-semibold text-gray-500">Products</th>
                  <th className="px-4 py-2 text-right text-xs font-semibold text-gray-500">↑ Increases</th>
                  <th className="px-4 py-2 text-right text-xs font-semibold text-gray-500">↓ Decreases</th>
                  <th className="px-4 py-2 text-left text-xs font-semibold text-gray-500">Signal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {isLoading
                  ? [...Array(6)].map((_, i) => (
                      <tr key={i}>
                        {[...Array(6)].map((_, j) => (
                          <td key={j} className="px-4 py-2.5"><div className="h-3 bg-gray-100 animate-pulse rounded" /></td>
                        ))}
                      </tr>
                    ))
                  : categoryBreakdown.map((cat) => (
                      <tr key={cat.category} className="hover:bg-gray-50">
                        <td className="px-4 py-2.5 font-medium text-gray-800 text-sm">{cat.category}</td>
                        <td className="px-4 py-2.5">
                          <div className="flex justify-center">
                            <DemandBar score={cat.avg_demand_score} />
                          </div>
                        </td>
                        <td className="px-4 py-2.5 text-right text-sm text-gray-600">{cat.products_analyzed}</td>
                        <td className="px-4 py-2.5 text-right">
                          <span className="text-red-600 font-bold text-sm">{cat.price_increases}</span>
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          <span className="text-green-600 font-bold text-sm">{cat.price_decreases}</span>
                        </td>
                        <td className="px-4 py-2.5">
                          <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                            cat.avg_demand_score > 1.05 ? "bg-red-100 text-red-700" :
                            cat.avg_demand_score > 0.9  ? "bg-orange-100 text-orange-700" :
                            "bg-blue-100 text-blue-700"
                          }`}>
                            {cat.avg_demand_score > 1.05 ? "High Demand" : cat.avg_demand_score > 0.9 ? "Stable" : "Low Demand"}
                          </span>
                        </td>
                      </tr>
                    ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* High demand + Low demand side by side */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-5">
          {/* High demand — price increase candidates */}
          <div className="bg-white border border-red-200 rounded overflow-hidden">
            <div className="px-4 py-3 bg-red-50 border-b border-red-200 flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-red-600" />
              <h3 className="font-bold text-sm text-red-800">High-Demand Products</h3>
              <span className="ml-auto text-xs text-red-600 bg-red-100 px-2 py-0.5 rounded-full">Price ↑ recommended</span>
            </div>
            <div className="divide-y divide-red-50">
              {isLoading ? (
                [...Array(4)].map((_, i) => <div key={i} className="h-12 m-3 bg-gray-100 animate-pulse rounded" />)
              ) : highDemand.length === 0 ? (
                <p className="text-xs text-gray-400 text-center py-6">No high-demand products detected</p>
              ) : (
                highDemand.map((p, i) => (
                  <div key={i} className="px-4 py-2.5 hover:bg-red-50">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium text-gray-800 truncate">{p.product_name}</p>
                        <p className="text-[10px] text-gray-400">{p.category} · {p.reason}</p>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <p className="text-xs font-bold text-red-600">+{p.change_pct}%</p>
                        <DemandBar score={p.demand_score} />
                      </div>
                    </div>
                    <div className="flex items-center gap-2 mt-1 text-[10px] text-gray-500">
                      <span>₹{Math.floor(p.original_price).toLocaleString("en-IN")}</span>
                      <span>→</span>
                      <span className="font-bold text-red-600">₹{Math.floor(p.optimized_price).toLocaleString("en-IN")}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Low demand — price decrease candidates */}
          <div className="bg-white border border-green-200 rounded overflow-hidden">
            <div className="px-4 py-3 bg-green-50 border-b border-green-200 flex items-center gap-2">
              <TrendingDown className="h-4 w-4 text-green-600" />
              <h3 className="font-bold text-sm text-green-800">Low-Demand Products</h3>
              <span className="ml-auto text-xs text-green-600 bg-green-100 px-2 py-0.5 rounded-full">Price ↓ recommended</span>
            </div>
            <div className="divide-y divide-green-50">
              {isLoading ? (
                [...Array(4)].map((_, i) => <div key={i} className="h-12 m-3 bg-gray-100 animate-pulse rounded" />)
              ) : lowDemand.length === 0 ? (
                <p className="text-xs text-gray-400 text-center py-6">No low-demand products detected</p>
              ) : (
                lowDemand.map((p, i) => (
                  <div key={i} className="px-4 py-2.5 hover:bg-green-50">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium text-gray-800 truncate">{p.product_name}</p>
                        <p className="text-[10px] text-gray-400">{p.category} · {p.reason}</p>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <p className="text-xs font-bold text-green-600">{p.change_pct}%</p>
                        <DemandBar score={p.demand_score} />
                      </div>
                    </div>
                    <div className="flex items-center gap-2 mt-1 text-[10px] text-gray-500">
                      <span>₹{Math.floor(p.original_price).toLocaleString("en-IN")}</span>
                      <span>→</span>
                      <span className="font-bold text-green-600">₹{Math.floor(p.optimized_price).toLocaleString("en-IN")}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Recent pricing decisions log */}
        <div className="bg-white border border-gray-200 rounded overflow-hidden">
          <div className="px-4 py-3 bg-gray-50 border-b border-gray-200 flex items-center gap-2">
            <Bot className="h-4 w-4 text-orange-500" />
            <h3 className="font-bold text-sm text-gray-900">Recent Pricing Decisions Log</h3>
            <span className="ml-auto text-xs text-gray-400">Last {recentDecisions.length} decisions</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50">
                  <th className="px-4 py-2 text-left text-xs font-semibold text-gray-500">Product</th>
                  <th className="px-4 py-2 text-left text-xs font-semibold text-gray-500">Category</th>
                  <th className="px-4 py-2 text-right text-xs font-semibold text-gray-500">Original</th>
                  <th className="px-4 py-2 text-right text-xs font-semibold text-gray-500">Optimized</th>
                  <th className="px-4 py-2 text-right text-xs font-semibold text-gray-500">Change</th>
                  <th className="px-4 py-2 text-center text-xs font-semibold text-gray-500">Demand</th>
                  <th className="px-4 py-2 text-center text-xs font-semibold text-gray-500">Decision</th>
                  <th className="px-4 py-2 text-left text-xs font-semibold text-gray-500">Reason</th>
                  <th className="px-4 py-2 text-right text-xs font-semibold text-gray-500">When</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {isLoading
                  ? [...Array(8)].map((_, i) => (
                      <tr key={i}>
                        {[...Array(9)].map((_, j) => (
                          <td key={j} className="px-4 py-2.5"><div className="h-3 bg-gray-100 animate-pulse rounded" /></td>
                        ))}
                      </tr>
                    ))
                  : recentDecisions.map((row, i) => {
                      const as = ACTION_STYLE[row.action] || ACTION_STYLE.stable;
                      const Icon = as.icon;
                      return (
                        <tr key={i} className="hover:bg-gray-50 transition-colors">
                          <td className="px-4 py-2.5 max-w-xs">
                            <p className="text-xs font-medium text-gray-800 truncate">{row.product_name}</p>
                          </td>
                          <td className="px-4 py-2.5">
                            <span className="text-[10px] bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded">{row.category}</span>
                          </td>
                          <td className="px-4 py-2.5 text-right text-xs text-gray-500">
                            ₹{Math.floor(row.original_price).toLocaleString("en-IN")}
                          </td>
                          <td className="px-4 py-2.5 text-right text-xs font-bold text-gray-800">
                            ₹{Math.floor(row.optimized_price).toLocaleString("en-IN")}
                          </td>
                          <td className="px-4 py-2.5 text-right">
                            <span className={`text-xs font-bold ${row.change_pct > 0 ? "text-red-600" : row.change_pct < 0 ? "text-green-600" : "text-gray-400"}`}>
                              {row.change_pct > 0 ? "+" : ""}{row.change_pct}%
                            </span>
                          </td>
                          <td className="px-4 py-2.5">
                            <div className="flex justify-center">
                              <DemandBar score={row.demand_score} />
                            </div>
                          </td>
                          <td className="px-4 py-2.5 text-center">
                            <span className={`inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded-full border ${as.bg} ${as.color}`}>
                              <Icon className="h-2.5 w-2.5" /> {as.label}
                            </span>
                          </td>
                          <td className="px-4 py-2.5 max-w-xs">
                            <p className="text-[10px] text-gray-400 truncate">{row.reason}</p>
                          </td>
                          <td className="px-4 py-2.5 text-right text-[10px] text-gray-400">
                            {row.timestamp ? timeAgo(row.timestamp) : "—"}
                          </td>
                        </tr>
                      );
                    })}
              </tbody>
            </table>
          </div>
        </div>

        {/* How it works note */}
        <div className="mt-4 bg-white border border-orange-200 rounded p-4">
          <p className="text-xs font-bold text-gray-800 mb-2 flex items-center gap-1.5">
            <Bot className="h-3.5 w-3.5 text-orange-500" /> How the Dynamic Pricing Agent Works
          </p>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs text-gray-600">
            {[
              { label: "Demand Score (40%)", desc: "Views + cart-adds + purchases last 7 days" },
              { label: "Inventory Factor (30%)", desc: "Low stock → scarcity pricing (up to +25%)" },
              { label: "Seasonality (20%)", desc: "Category seasonal multiplier by month" },
              { label: "Popularity (10%)", desc: "Product's popularity score across all users" },
            ].map(({ label, desc }) => (
              <div key={label} className="bg-orange-50 rounded p-2 border border-orange-100">
                <p className="font-semibold text-orange-700 mb-0.5">{label}</p>
                <p className="text-gray-500">{desc}</p>
              </div>
            ))}
          </div>
          <p className="text-[10px] text-gray-400 mt-2">Final price is bounded at ±30% of original MRP to prevent extreme fluctuations.</p>
        </div>

      </div>
      <Footer />
    </div>
  );
}
