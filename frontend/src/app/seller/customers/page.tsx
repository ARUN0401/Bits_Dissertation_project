"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import {
  UserCheck, Search, X, ArrowLeft, Users, ShoppingBag,
  Eye, ShoppingCart, TrendingUp, Clock
} from "lucide-react";
import Link from "next/link";
import { sellerAPI } from "@/lib/api";
import { Navbar } from "@/components/layout/Navbar";

const PROFILE_META: Record<string, { label: string; color: string; bg: string; desc: string }> = {
  high_value_buyer:    { label: "High Value", color: "text-green-400",  bg: "bg-green-500/15 border-green-500/30",   desc: "Frequent buyer — VIP customer" },
  occasional_buyer:    { label: "Buyer",      color: "text-blue-400",   bg: "bg-blue-500/15 border-blue-500/30",     desc: "Has purchased from you before" },
  consideration_stage: { label: "Considering",color: "text-amber-400",  bg: "bg-amber-500/15 border-amber-500/30",   desc: "Added to cart but hasn't purchased" },
  browser:             { label: "Browser",    color: "text-slate-400",  bg: "bg-slate-500/15 border-slate-500/30",   desc: "Viewing only, no purchases" },
};

function timeAgo(ts: string | null) {
  if (!ts) return "—";
  const diff = Date.now() - new Date(ts).getTime();
  if (diff < 60000) return "just now";
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
  return `${Math.floor(diff / 86400000)}d ago`;
}

function actionIcon(action: string) {
  if (action === "view") return <Eye className="h-3.5 w-3.5 text-blue-400" />;
  if (action === "add_to_cart") return <ShoppingCart className="h-3.5 w-3.5 text-amber-400" />;
  if (action === "purchase") return <ShoppingBag className="h-3.5 w-3.5 text-green-400" />;
  return <TrendingUp className="h-3.5 w-3.5 text-slate-400" />;
}

function actionColor(action: string) {
  if (action === "purchase") return "bg-green-500/10 border-green-500/20 text-green-400";
  if (action === "add_to_cart") return "bg-amber-500/10 border-amber-500/20 text-amber-400";
  return "bg-blue-500/10 border-blue-500/20 text-blue-400";
}

type Customer = {
  user_id: number; full_name: string; email: string;
  profile_type: string; engagement_score: number;
  views: number; cart_adds: number; purchases: number;
  revenue: number; last_active: string | null;
};

function CustomerPanel({ userId, onClose }: { userId: number; onClose: () => void }) {
  const { data, isLoading } = useQuery({
    queryKey: ["seller-customer-behavior", userId],
    queryFn: () => sellerAPI.customerBehavior(userId).then((r) => r.data),
  });

  return (
    <motion.div
      initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }}
      transition={{ type: "spring", damping: 28, stiffness: 280 }}
      className="fixed right-0 top-0 bottom-0 w-[420px] bg-card border-l border-border/60 z-50 overflow-y-auto shadow-2xl"
    >
      <div className="sticky top-0 bg-card border-b border-border/60 px-5 py-4 flex items-center justify-between z-10">
        <h3 className="font-semibold">Customer Detail</h3>
        <button onClick={onClose} className="h-8 w-8 rounded-lg hover:bg-muted flex items-center justify-center transition-colors">
          <X className="h-4 w-4" />
        </button>
      </div>

      {isLoading ? (
        <div className="p-5 space-y-3">{[...Array(4)].map((_, i) => <div key={i} className="h-16 skeleton rounded-xl" />)}</div>
      ) : data ? (
        <div className="p-5 space-y-5">
          {/* User info */}
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 rounded-full bg-gradient-to-br from-blue-500 to-violet-600 flex items-center justify-center text-white font-bold text-lg">
              {(data.user.full_name || "?")[0].toUpperCase()}
            </div>
            <div>
              <p className="font-semibold">{data.user.full_name}</p>
              <p className="text-xs text-muted-foreground">{data.user.email}</p>
            </div>
          </div>

          {/* KPIs */}
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: "Engagement Score", value: data.profile.engagement_score, color: "text-violet-400" },
              { label: "Conversion Rate", value: `${data.profile.conversion_rate}%`, color: "text-green-400" },
              { label: "Total Views", value: data.profile.views, color: "text-blue-400" },
              { label: "Purchases", value: data.profile.purchases, color: "text-orange-400" },
            ].map((k) => (
              <div key={k.label} className="rounded-xl bg-muted/30 border border-border/40 p-3">
                <p className="text-xs text-muted-foreground mb-1">{k.label}</p>
                <p className={`text-xl font-bold ${k.color}`}>{k.value}</p>
              </div>
            ))}
          </div>

          {/* Action breakdown */}
          <div className="rounded-xl bg-muted/20 border border-border/40 p-4">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Action Breakdown</p>
            {[
              { label: "Views", val: data.profile.views, max: data.profile.views || 1, color: "bg-blue-500" },
              { label: "Cart Adds", val: data.profile.cart_adds, max: data.profile.views || 1, color: "bg-amber-500" },
              { label: "Purchases", val: data.profile.purchases, max: data.profile.views || 1, color: "bg-green-500" },
            ].map((a) => (
              <div key={a.label} className="mb-2">
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-muted-foreground">{a.label}</span>
                  <span className="font-medium">{a.val}</span>
                </div>
                <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                  <div className={`h-full ${a.color} rounded-full`}
                    style={{ width: `${Math.min(100, (a.val / a.max) * 100)}%` }} />
                </div>
              </div>
            ))}
          </div>

          {/* Timeline */}
          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Interaction Timeline (Your Products)</p>
            <div className="space-y-2">
              {data.timeline.slice(0, 15).map((t: {
                action: string; timestamp: string | null;
                product_name: string; product_image: string | null;
                category: string | null; price: number | null;
              }, i: number) => (
                <div key={i} className={`flex items-center gap-3 rounded-lg border p-2.5 ${actionColor(t.action)}`}>
                  <div className="flex-shrink-0">{actionIcon(t.action)}</div>
                  {t.product_image && (
                    <img src={t.product_image} alt={t.product_name} className="h-7 w-7 rounded-md object-cover bg-muted flex-shrink-0" />
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium truncate">{t.product_name}</p>
                    {t.category && <p className="text-[10px] text-muted-foreground">{t.category}{t.price ? ` · ₹${t.price.toLocaleString("en-IN")}` : ""}</p>}
                  </div>
                  <div className="flex items-center gap-1 flex-shrink-0 text-[10px] text-muted-foreground">
                    <Clock className="h-3 w-3" />
                    {timeAgo(t.timestamp)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : null}
    </motion.div>
  );
}

export default function SellerCustomersPage() {
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["seller-customers"],
    queryFn: () => sellerAPI.customers().then((r) => r.data),
    refetchInterval: 30000,
  });

  const customers: Customer[] = data?.customers || [];
  const summary = data?.summary || { total: 0, buyers: 0, browsers: 0 };

  const filtered = customers.filter((c) => {
    const matchSearch = !search ||
      c.full_name.toLowerCase().includes(search.toLowerCase()) ||
      c.email.toLowerCase().includes(search.toLowerCase());
    const matchType = !filterType || c.profile_type === filterType;
    return matchSearch && matchType;
  });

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
          <span className="text-foreground font-medium">Customer Behavior</span>
        </div>

        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-blue-500/20 border border-blue-500/30 flex items-center justify-center">
              <UserCheck className="h-5 w-5 text-blue-400" />
            </div>
            <div>
              <h1 className="text-xl font-bold">Customer Behavior Analytics</h1>
              <p className="text-sm text-muted-foreground">Customers who interacted with your products — powered by BehaviorAgent</p>
            </div>
          </div>
        </div>

        {/* Summary KPIs */}
        <div className="grid grid-cols-3 gap-4 mb-6">
          <div className="rounded-xl border border-border/60 bg-card p-4 text-center">
            <Users className="h-5 w-5 text-blue-400 mx-auto mb-1" />
            <p className="text-2xl font-bold">{summary.total}</p>
            <p className="text-xs text-muted-foreground">Total Customers</p>
          </div>
          <div className="rounded-xl border border-border/60 bg-card p-4 text-center">
            <ShoppingBag className="h-5 w-5 text-green-400 mx-auto mb-1" />
            <p className="text-2xl font-bold text-green-400">{summary.buyers}</p>
            <p className="text-xs text-muted-foreground">Buyers</p>
          </div>
          <div className="rounded-xl border border-border/60 bg-card p-4 text-center">
            <Eye className="h-5 w-5 text-slate-400 mx-auto mb-1" />
            <p className="text-2xl font-bold text-slate-400">{summary.browsers}</p>
            <p className="text-xs text-muted-foreground">Browsers Only</p>
          </div>
        </div>

        {/* Filter bar */}
        <div className="flex items-center gap-3 mb-5">
          <div className="relative flex-1 max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search customers…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 rounded-xl border border-border bg-card text-sm outline-none focus:border-blue-500 transition-colors"
            />
          </div>
          <div className="flex gap-2">
            {[null, "high_value_buyer", "occasional_buyer", "consideration_stage", "browser"].map((t) => (
              <button
                key={t ?? "all"}
                onClick={() => setFilterType(t)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                  filterType === t
                    ? "bg-blue-500 border-blue-500 text-white"
                    : "border-border text-muted-foreground hover:bg-muted"
                }`}
              >
                {t ? (PROFILE_META[t]?.label ?? t) : "All"}
              </button>
            ))}
          </div>
        </div>

        {/* Table */}
        {isLoading ? (
          <div className="space-y-3">{[...Array(6)].map((_, i) => <div key={i} className="h-14 skeleton rounded-xl" />)}</div>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-border/60 bg-card p-16 flex flex-col items-center text-muted-foreground">
            <Users className="h-12 w-12 mb-4 opacity-20" />
            <p className="text-lg font-semibold mb-1">No customers yet</p>
            <p className="text-sm">Once customers view or buy your products, their behavior profiles appear here.</p>
          </div>
        ) : (
          <div className="rounded-2xl border border-border/60 bg-card overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border/60 bg-muted/30">
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground">Customer</th>
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground">AI Profile</th>
                  <th className="px-4 py-3 text-right font-medium text-muted-foreground">Engagement</th>
                  <th className="px-4 py-3 text-right font-medium text-muted-foreground">Views</th>
                  <th className="px-4 py-3 text-right font-medium text-muted-foreground">Cart Adds</th>
                  <th className="px-4 py-3 text-right font-medium text-muted-foreground">Purchases</th>
                  <th className="px-4 py-3 text-right font-medium text-muted-foreground">Revenue</th>
                  <th className="px-4 py-3 text-right font-medium text-muted-foreground">Last Active</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40">
                {filtered.map((c) => {
                  const meta = PROFILE_META[c.profile_type] || PROFILE_META.browser;
                  return (
                    <motion.tr key={c.user_id} initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                      onClick={() => setSelectedId(c.user_id)}
                      className="hover:bg-muted/20 transition-colors cursor-pointer">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="h-8 w-8 rounded-full bg-gradient-to-br from-blue-500 to-violet-600 flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                            {(c.full_name || "?")[0].toUpperCase()}
                          </div>
                          <div>
                            <p className="font-medium">{c.full_name}</p>
                            <p className="text-xs text-muted-foreground">{c.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`text-xs px-2.5 py-1 rounded-full border font-medium ${meta.bg} ${meta.color}`}>
                          {meta.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <div className="w-20 h-1.5 bg-muted rounded-full overflow-hidden">
                            <div className="h-full bg-violet-500 rounded-full" style={{ width: `${Math.min(100, c.engagement_score)}%` }} />
                          </div>
                          <span className="text-sm font-bold text-violet-400 w-8">{c.engagement_score}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right text-muted-foreground">{c.views}</td>
                      <td className="px-4 py-3 text-right text-amber-400">{c.cart_adds}</td>
                      <td className="px-4 py-3 text-right text-green-400 font-medium">{c.purchases}</td>
                      <td className="px-4 py-3 text-right font-semibold">₹{c.revenue.toLocaleString("en-IN")}</td>
                      <td className="px-4 py-3 text-right text-xs text-muted-foreground">{timeAgo(c.last_active)}</td>
                    </motion.tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Side panel */}
      <AnimatePresence>
        {selectedId !== null && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/40 z-40" onClick={() => setSelectedId(null)} />
            <CustomerPanel userId={selectedId} onClose={() => setSelectedId(null)} />
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
