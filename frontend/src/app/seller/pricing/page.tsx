"use client";

import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell
} from "recharts";
import {
  Tag, TrendingUp, TrendingDown, Minus, Activity, ArrowLeft,
  AlertTriangle, CheckCircle, Info
} from "lucide-react";
import Link from "next/link";
import { sellerAPI } from "@/lib/api";
import { Navbar } from "@/components/layout/Navbar";

const PIE_COLORS = ["#22c55e", "#ef4444", "#64748b"];

export default function SellerPricingPage() {
  const { data, isLoading } = useQuery({
    queryKey: ["seller-pricing-analytics"],
    queryFn: () => sellerAPI.pricingAnalytics().then((r) => r.data),
    refetchInterval: 60000,
  });

  const summary = data?.summary || { total_analyzed: 0, price_increases: 0, price_decreases: 0, stable: 0, avg_demand_score: 0 };

  const pieData = [
    { name: "Price Increases", value: summary.price_increases },
    { name: "Price Decreases", value: summary.price_decreases },
    { name: "Stable",          value: summary.stable },
  ].filter((d) => d.value > 0);

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="container mx-auto px-4 py-8">

        {/* Breadcrumb */}
        <div className="flex items-center gap-2 mb-6 text-sm text-muted-foreground">
          <Link href="/seller" className="flex items-center gap-1 hover:text-foreground transition-colors">
            <ArrowLeft className="h-4 w-4" /> Seller Dashboard
          </Link>
          <span>/</span>
          <span className="text-foreground font-medium">Pricing Intelligence</span>
        </div>

        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <div className="h-10 w-10 rounded-xl bg-green-500/20 border border-green-500/30 flex items-center justify-center">
            <Tag className="h-5 w-5 text-green-400" />
          </div>
          <div>
            <h1 className="text-xl font-bold">AI Pricing Intelligence</h1>
            <p className="text-sm text-muted-foreground">DynamicPricingAgent analysis — demand signals for your products</p>
          </div>
          <div className="ml-auto">
            <span className="text-xs bg-green-500/10 border border-green-500/25 text-green-400 px-3 py-1 rounded-full font-medium">
              Live · refreshes every 60s
            </span>
          </div>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-5 mb-8">
            {[...Array(5)].map((_, i) => <div key={i} className="h-24 skeleton rounded-2xl" />)}
          </div>
        ) : (
          <>
            {/* KPI Cards */}
            <div className="grid grid-cols-2 gap-4 md:grid-cols-5 mb-8">
              {[
                { label: "Products Analyzed", value: summary.total_analyzed, icon: Activity, color: "bg-violet-500" },
                { label: "Price Increases", value: summary.price_increases, icon: TrendingUp, color: "bg-green-500" },
                { label: "Price Decreases", value: summary.price_decreases, icon: TrendingDown, color: "bg-red-500" },
                { label: "Stable Prices", value: summary.stable, icon: Minus, color: "bg-slate-500" },
                { label: "Avg Demand Score", value: summary.avg_demand_score?.toFixed(3), icon: Activity, color: "bg-orange-500" },
              ].map((k) => (
                <motion.div key={k.label} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
                  className="rounded-2xl border border-border/60 bg-card p-4">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-xs text-muted-foreground font-medium">{k.label}</p>
                    <div className={`h-7 w-7 rounded-lg ${k.color} flex items-center justify-center`}>
                      <k.icon className="h-3.5 w-3.5 text-white" />
                    </div>
                  </div>
                  <p className="text-xl font-bold">{k.value}</p>
                </motion.div>
              ))}
            </div>

            {/* Charts row */}
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 mb-6">
              {/* Demand bar chart */}
              <div className="rounded-2xl border border-border/60 bg-card p-6">
                <h3 className="font-semibold mb-4 flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-green-500" />
                  Top Products by Demand Score
                </h3>
                {data?.recent_decisions?.length > 0 ? (
                  <ResponsiveContainer width="100%" height={200}>
                    <BarChart data={(data.recent_decisions || []).slice(0, 8).map((d: { product_name: string; demand_score: number }) => ({
                      name: d.product_name.split(" ").slice(0, 3).join(" "),
                      demand: d.demand_score,
                    }))}>
                      <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                      <XAxis dataKey="name" tick={{ fontSize: 9 }} />
                      <YAxis domain={[0, 2]} tick={{ fontSize: 10 }} />
                      <Tooltip formatter={(v: number) => [v.toFixed(3), "Demand Score"]} />
                      <Bar dataKey="demand" fill="#22c55e" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-48 flex items-center justify-center text-muted-foreground text-sm">No data yet</div>
                )}
              </div>

              {/* Pie chart */}
              <div className="rounded-2xl border border-border/60 bg-card p-6">
                <h3 className="font-semibold mb-4 flex items-center gap-2">
                  <Activity className="h-4 w-4 text-violet-500" />
                  Price Decision Distribution
                </h3>
                {pieData.length > 0 ? (
                  <div className="flex items-center gap-4">
                    <ResponsiveContainer width="55%" height={180}>
                      <PieChart>
                        <Pie data={pieData} cx="50%" cy="50%" innerRadius={45} outerRadius={80} dataKey="value">
                          {pieData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="flex-1 space-y-2">
                      {pieData.map((d, i) => (
                        <div key={d.name} className="flex items-center gap-2 text-xs">
                          <span className="h-2.5 w-2.5 rounded-sm" style={{ background: PIE_COLORS[i] }} />
                          <span className="flex-1">{d.name}</span>
                          <span className="font-medium">{d.value}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="h-48 flex items-center justify-center text-muted-foreground text-sm">No data yet</div>
                )}
              </div>
            </div>

            {/* High & Low demand */}
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 mb-6">
              {/* High demand */}
              <div className="rounded-2xl border border-green-500/25 bg-green-500/5 p-5">
                <h3 className="font-semibold mb-3 flex items-center gap-2 text-green-400">
                  <CheckCircle className="h-4 w-4" /> High Demand — Consider Raising Price
                </h3>
                {(data?.high_demand_products || []).length > 0 ? (
                  <div className="space-y-2">
                    {(data.high_demand_products || []).map((p: { product_name: string; demand_score: number; recommended_price: number; original_price: number; price_change_pct: number }) => (
                      <div key={p.product_name} className="flex items-center justify-between rounded-lg bg-green-500/10 border border-green-500/20 px-3 py-2.5">
                        <div>
                          <p className="text-sm font-medium">{p.product_name}</p>
                          <p className="text-xs text-muted-foreground">Demand: {p.demand_score?.toFixed(3)}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-bold text-green-400">₹{p.recommended_price?.toLocaleString("en-IN")}</p>
                          <p className="text-[10px] text-green-400">+{p.price_change_pct}%</p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : <p className="text-sm text-muted-foreground">No high-demand products yet</p>}
              </div>

              {/* Low demand */}
              <div className="rounded-2xl border border-red-500/25 bg-red-500/5 p-5">
                <h3 className="font-semibold mb-3 flex items-center gap-2 text-red-400">
                  <AlertTriangle className="h-4 w-4" /> Low Demand — Consider Promotion
                </h3>
                {(data?.low_demand_products || []).length > 0 ? (
                  <div className="space-y-2">
                    {(data.low_demand_products || []).map((p: { product_name: string; demand_score: number; recommended_price: number; original_price: number; price_change_pct: number }) => (
                      <div key={p.product_name} className="flex items-center justify-between rounded-lg bg-red-500/10 border border-red-500/20 px-3 py-2.5">
                        <div>
                          <p className="text-sm font-medium">{p.product_name}</p>
                          <p className="text-xs text-muted-foreground">Demand: {p.demand_score?.toFixed(3)}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-bold text-red-400">₹{p.recommended_price?.toLocaleString("en-IN")}</p>
                          <p className="text-[10px] text-red-400">{p.price_change_pct}%</p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : <p className="text-sm text-muted-foreground">No low-demand products currently</p>}
              </div>
            </div>

            {/* Recent decisions table */}
            <div className="rounded-2xl border border-border/60 bg-card p-6 mb-6">
              <h3 className="font-semibold mb-4 flex items-center gap-2">
                <Activity className="h-4 w-4 text-orange-400" />
                Recent Pricing Decisions
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border/60 text-muted-foreground text-xs">
                      <th className="pb-3 text-left font-medium">Product</th>
                      <th className="pb-3 text-right font-medium">Original</th>
                      <th className="pb-3 text-right font-medium">AI Price</th>
                      <th className="pb-3 text-right font-medium">Change</th>
                      <th className="pb-3 text-right font-medium">Demand Score</th>
                      <th className="pb-3 text-center font-medium">Decision</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/40">
                    {(data?.recent_decisions || []).map((d: {
                      product_name: string; original_price: number; recommended_price: number;
                      price_change_pct: number; demand_score: number; decision: string;
                    }, i: number) => (
                      <tr key={i} className="hover:bg-muted/20 transition-colors">
                        <td className="py-2.5 max-w-[200px] truncate font-medium">{d.product_name}</td>
                        <td className="py-2.5 text-right text-muted-foreground">₹{d.original_price?.toLocaleString("en-IN")}</td>
                        <td className="py-2.5 text-right font-semibold">₹{d.recommended_price?.toLocaleString("en-IN")}</td>
                        <td className={`py-2.5 text-right font-medium ${d.price_change_pct > 0 ? "text-green-400" : d.price_change_pct < 0 ? "text-red-400" : "text-slate-400"}`}>
                          {d.price_change_pct > 0 ? "+" : ""}{d.price_change_pct}%
                        </td>
                        <td className="py-2.5 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <div className="w-16 h-1.5 bg-muted rounded-full overflow-hidden">
                              <div className="h-full bg-orange-500 rounded-full" style={{ width: `${Math.min(100, d.demand_score * 50)}%` }} />
                            </div>
                            <span className="text-xs font-mono">{d.demand_score?.toFixed(3)}</span>
                          </div>
                        </td>
                        <td className="py-2.5 text-center">
                          <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${
                            d.decision === "increase" ? "bg-green-500/15 text-green-400" :
                            d.decision === "decrease" ? "bg-red-500/15 text-red-400" :
                            "bg-slate-500/15 text-slate-400"
                          }`}>
                            {d.decision === "increase" ? "↑ Raise" : d.decision === "decrease" ? "↓ Lower" : "● Stable"}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* How it works panel */}
            <div className="rounded-2xl border border-orange-500/20 bg-orange-500/5 p-5">
              <h4 className="font-semibold mb-3 flex items-center gap-2 text-orange-300">
                <Info className="h-4 w-4" /> How the DynamicPricingAgent Works
              </h4>
              <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                {[
                  { factor: "Demand Score", weight: "40%", desc: "Views + cart adds + purchases in last 7 days", color: "text-orange-400" },
                  { factor: "Inventory Factor", weight: "30%", desc: "Low stock → price up; High stock → price down", color: "text-blue-400" },
                  { factor: "Seasonality", weight: "20%", desc: "Festival months get a 1.15× boost; off-season 0.92×", color: "text-purple-400" },
                  { factor: "Popularity", weight: "10%", desc: "Derived from rating × reviews count, normalised", color: "text-green-400" },
                ].map((f) => (
                  <div key={f.factor} className="rounded-lg bg-black/20 border border-white/5 p-3">
                    <p className={`text-sm font-bold ${f.color}`}>{f.factor}</p>
                    <p className="text-xs font-semibold text-muted-foreground mb-1">Weight: {f.weight}</p>
                    <p className="text-xs text-muted-foreground">{f.desc}</p>
                  </div>
                ))}
              </div>
              <p className="text-xs text-muted-foreground mt-3 font-mono">
                final_price = MRP × clamp(0.40×demand + 0.30×inventory + 0.20×seasonality + 0.10×popularity, 0.70, 1.30)
              </p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
