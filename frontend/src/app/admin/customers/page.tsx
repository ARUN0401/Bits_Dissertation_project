"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import Image from "next/image";
import {
  Users, Eye, ShoppingCart, ShoppingBag, TrendingUp,
  ChevronRight, X, BarChart2, Award, Clock, Activity,
  Package, Search, Bot, Star, ArrowLeft
} from "lucide-react";
import { adminAPI } from "@/lib/api";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";

// ─── Types ───────────────────────────────────────────────────
interface Customer {
  id: number;
  full_name: string;
  email: string;
  username: string;
  profile_type: string;
  total_interactions: number;
  engagement_score: number;
  purchases: number;
  cart_adds: number;
  views: number;
  order_total: number;
  last_active: string | null;
  joined: string | null;
}

interface Interaction {
  action: string;
  timestamp: string;
  product_name: string;
  product_image?: string;
  category?: string;
  price?: number;
  brand?: string;
}

// ─── Constants ───────────────────────────────────────────────
const PROFILE_META: Record<string, { label: string; color: string; bg: string; desc: string }> = {
  high_value_buyer:    { label: "VIP Buyer",   color: "text-green-700",  bg: "bg-green-100",  desc: "Loyal, high-spend customer" },
  occasional_buyer:    { label: "Buyer",        color: "text-blue-700",   bg: "bg-blue-100",   desc: "Made purchases" },
  consideration_stage: { label: "Considering",  color: "text-orange-700", bg: "bg-orange-100", desc: "Comparing products" },
  browser:             { label: "Browser",      color: "text-gray-600",   bg: "bg-gray-100",   desc: "Exploring the store" },
};

const ACTION_META: Record<string, { label: string; icon: React.ElementType; color: string }> = {
  view:        { label: "Viewed",        icon: Eye,          color: "text-blue-500"   },
  add_to_cart: { label: "Added to Cart", icon: ShoppingCart, color: "text-orange-500" },
  purchase:    { label: "Purchased",     icon: ShoppingBag,  color: "text-green-600"  },
  click:       { label: "Clicked",       icon: TrendingUp,   color: "text-cyan-500"   },
  wishlist:    { label: "Wishlisted",    icon: Star,         color: "text-yellow-500" },
};

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  return d === 1 ? "yesterday" : `${d}d ago`;
}

// ─── Customer Detail Panel ────────────────────────────────────
function CustomerPanel({ userId, onClose }: { userId: number; onClose: () => void }) {
  const { data, isLoading } = useQuery({
    queryKey: ["customer-behavior", userId],
    queryFn: () => adminAPI.customerBehavior(userId).then((r) => r.data),
  });

  const actionBreakdown: Record<string, number> = data?.action_breakdown || {};
  const interactions: Interaction[] = data?.recent_interactions || [];
  const topCategories: string[] = data?.top_categories || [];
  const profileType: string = data?.profile_type || "browser";
  const pm = PROFILE_META[profileType] || PROFILE_META.browser;
  const maxCount = Math.max(...Object.values(actionBreakdown), 1);

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-end">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />

      {/* Slide-over panel */}
      <div className="relative bg-white h-full w-full max-w-xl overflow-y-auto shadow-2xl">
        {/* Header */}
        <div className="sticky top-0 z-10 bg-white border-b border-gray-200 px-5 py-4 flex items-center justify-between">
          <div>
            <h2 className="font-bold text-gray-900 text-lg">
              {data?.full_name || `User #${userId}`}
            </h2>
            <p className="text-xs text-gray-500">{data?.email}</p>
          </div>
          <div className="flex items-center gap-3">
            <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${pm.bg} ${pm.color}`}>
              {pm.label}
            </span>
            <button onClick={onClose} className="p-1.5 rounded hover:bg-gray-100">
              <X className="h-5 w-5 text-gray-500" />
            </button>
          </div>
        </div>

        {isLoading ? (
          <div className="p-5 space-y-3">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-12 bg-gray-100 animate-pulse rounded" />
            ))}
          </div>
        ) : (
          <div className="p-5 space-y-5">

            {/* KPI row */}
            <div className="grid grid-cols-4 gap-3">
              {[
                { label: "Interactions", value: data?.total_interactions || 0, icon: Activity, color: "text-blue-600" },
                { label: "Engagement",   value: data?.engagement_score || 0,   icon: TrendingUp, color: "text-orange-500" },
                { label: "Purchases",    value: actionBreakdown.purchase || 0, icon: ShoppingBag, color: "text-green-600" },
                { label: "Cart Adds",    value: actionBreakdown.add_to_cart || 0, icon: ShoppingCart, color: "text-purple-500" },
              ].map(({ label, value, icon: Icon, color }) => (
                <div key={label} className="bg-gray-50 rounded border border-gray-100 p-3 text-center">
                  <Icon className={`h-4 w-4 ${color} mx-auto mb-1`} />
                  <p className={`text-xl font-extrabold ${color}`}>{value}</p>
                  <p className="text-[10px] text-gray-500">{label}</p>
                </div>
              ))}
            </div>

            {/* AI Profile classification */}
            <div className={`rounded border p-3 ${pm.bg} border-gray-200`}>
              <div className="flex items-center gap-2">
                <Bot className="h-4 w-4 text-gray-600" />
                <span className="text-sm font-bold text-gray-800">AI Classification: </span>
                <span className={`font-semibold text-sm ${pm.color}`}>{pm.label}</span>
              </div>
              <p className="text-xs text-gray-600 mt-1">{pm.desc} · Engagement score: <strong>{data?.engagement_score}</strong></p>
              {topCategories.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {topCategories.map((cat) => (
                    <span key={cat} className="text-[10px] bg-white border border-gray-200 text-gray-700 px-2 py-0.5 rounded-full">
                      {cat}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Interaction breakdown bars */}
            <div>
              <h3 className="text-sm font-bold text-gray-800 mb-2 flex items-center gap-1.5">
                <BarChart2 className="h-4 w-4 text-gray-500" /> Behavior Breakdown
              </h3>
              <div className="space-y-2">
                {Object.entries(ACTION_META).map(([action, meta]) => {
                  const count = actionBreakdown[action] || 0;
                  const pct = Math.round((count / maxCount) * 100);
                  const Icon = meta.icon;
                  return (
                    <div key={action} className="flex items-center gap-2.5">
                      <Icon className={`h-3.5 w-3.5 ${meta.color} flex-shrink-0`} />
                      <span className="text-xs text-gray-600 w-20 flex-shrink-0">{meta.label}</span>
                      <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            action === "purchase" ? "bg-green-500" :
                            action === "add_to_cart" ? "bg-orange-500" :
                            action === "view" ? "bg-blue-400" :
                            "bg-gray-400"
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="text-xs font-bold text-gray-700 w-6 text-right">{count}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Recent interaction timeline */}
            <div>
              <h3 className="text-sm font-bold text-gray-800 mb-2 flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-gray-500" /> Recent Interactions
              </h3>
              {interactions.length === 0 ? (
                <p className="text-xs text-gray-400 text-center py-4">No interactions recorded yet</p>
              ) : (
                <div className="space-y-1.5">
                  {interactions.map((item, i) => {
                    const meta = ACTION_META[item.action] || ACTION_META.view;
                    const Icon = meta.icon;
                    return (
                      <div key={i} className="flex items-center gap-2.5 p-2 rounded border border-gray-100 hover:bg-gray-50">
                        <Icon className={`h-3.5 w-3.5 ${meta.color} flex-shrink-0`} />
                        {item.product_image ? (
                          <div className="h-8 w-8 rounded border border-gray-200 overflow-hidden flex-shrink-0 bg-white">
                            <Image src={item.product_image} alt="" width={32} height={32} className="object-contain w-full h-full p-0.5" />
                          </div>
                        ) : (
                          <div className="h-8 w-8 rounded border border-gray-100 bg-gray-50 flex items-center justify-center flex-shrink-0">
                            <Package className="h-3.5 w-3.5 text-gray-300" />
                          </div>
                        )}
                        <div className="flex-1 min-w-0">
                          <p className="text-xs text-gray-700 truncate">{item.product_name}</p>
                          <p className="text-[10px] text-gray-400">{item.category}</p>
                        </div>
                        <div className="text-right flex-shrink-0">
                          {item.price && <p className="text-xs font-medium text-gray-700">₹{Math.floor(item.price).toLocaleString("en-IN")}</p>}
                          <p className="text-[10px] text-gray-400">{item.timestamp ? timeAgo(item.timestamp) : ""}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────
export default function AdminCustomersPage() {
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null);
  const [searchQ, setSearchQ] = useState("");
  const [filterProfile, setFilterProfile] = useState("all");

  const { data, isLoading } = useQuery({
    queryKey: ["admin-customers"],
    queryFn: () => adminAPI.customers().then((r) => r.data),
    refetchInterval: 30000,
  });

  const customers: Customer[] = data?.customers || [];

  const filtered = customers.filter((c) => {
    const matchSearch =
      !searchQ ||
      c.full_name.toLowerCase().includes(searchQ.toLowerCase()) ||
      c.email.toLowerCase().includes(searchQ.toLowerCase());
    const matchProfile = filterProfile === "all" || c.profile_type === filterProfile;
    return matchSearch && matchProfile;
  });

  // Summary stats
  const totalEngagement = customers.reduce((s, c) => s + c.engagement_score, 0);
  const totalInteractions = customers.reduce((s, c) => s + c.total_interactions, 0);
  const totalPurchases = customers.reduce((s, c) => s + c.purchases, 0);
  const vipCount = customers.filter((c) => c.profile_type === "high_value_buyer").length;

  return (
    <div className="min-h-screen" style={{ backgroundColor: "#F3F3F3" }}>
      <Navbar />

      {/* Breadcrumb */}
      <div className="bg-white border-b border-gray-200 py-2 px-4">
        <div className="container mx-auto text-xs text-gray-500 flex items-center gap-1">
          <Link href="/admin" className="hover:text-orange-500">Admin</Link>
          <ChevronRight className="h-3 w-3" />
          <span className="text-gray-900 font-medium">Customer Behavior Analytics</span>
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
              <Users className="h-5 w-5 text-orange-500" />
              <h1 className="text-xl font-bold text-gray-900">Customer Behavior Analytics</h1>
            </div>
          </div>
          <span className="text-xs bg-orange-100 text-orange-700 px-3 py-1 rounded-full font-semibold">
            {customers.length} customers
          </span>
        </div>

        {/* Summary KPI cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
          {[
            { label: "Total Customers",      value: customers.length, icon: Users,       color: "text-blue-600",   bg: "bg-blue-50"   },
            { label: "Total Interactions",   value: totalInteractions.toLocaleString(), icon: Activity, color: "text-purple-600", bg: "bg-purple-50" },
            { label: "Total Purchases",      value: totalPurchases,    icon: ShoppingBag, color: "text-green-600",  bg: "bg-green-50"  },
            { label: "VIP Buyers",           value: vipCount,          icon: Award,       color: "text-orange-600", bg: "bg-orange-50" },
          ].map(({ label, value, icon: Icon, color, bg }) => (
            <div key={label} className={`${bg} border border-gray-200 rounded p-4`}>
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs font-medium text-gray-600">{label}</p>
                <Icon className={`h-4 w-4 ${color}`} />
              </div>
              <p className={`text-2xl font-extrabold ${color}`}>{value}</p>
            </div>
          ))}
        </div>

        {/* Filter row */}
        <div className="bg-white border border-gray-200 rounded px-4 py-3 mb-4 flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-2 flex-1 min-w-48">
            <Search className="h-4 w-4 text-gray-400 flex-shrink-0" />
            <input
              type="text"
              placeholder="Search by name or email..."
              value={searchQ}
              onChange={(e) => setSearchQ(e.target.value)}
              className="flex-1 text-sm outline-none text-gray-700 placeholder-gray-400"
            />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-gray-500">Filter:</span>
            {["all", "high_value_buyer", "occasional_buyer", "consideration_stage", "browser"].map((pf) => {
              const label = pf === "all" ? "All" : (PROFILE_META[pf]?.label || pf);
              return (
                <button
                  key={pf}
                  onClick={() => setFilterProfile(pf)}
                  className={`text-xs px-3 py-1 rounded-full border transition-all ${
                    filterProfile === pf
                      ? "border-orange-400 bg-orange-50 text-orange-700 font-semibold"
                      : "border-gray-200 text-gray-600 hover:border-gray-300"
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
          <span className="text-xs text-gray-400 ml-auto">{filtered.length} results</span>
        </div>

        {/* Customer table */}
        <div className="bg-white border border-gray-200 rounded overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600">#</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600">Customer</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600">AI Profile</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600">Interactions</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600">Engagement</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600">Purchases</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600">Revenue</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600">Last Active</th>
                <th className="px-4 py-3 text-center text-xs font-semibold text-gray-600">Analysis</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {isLoading
                ? [...Array(8)].map((_, i) => (
                    <tr key={i}>
                      {[...Array(9)].map((_, j) => (
                        <td key={j} className="px-4 py-3">
                          <div className="h-4 bg-gray-100 animate-pulse rounded" />
                        </td>
                      ))}
                    </tr>
                  ))
                : filtered.map((c, i) => {
                    const pm = PROFILE_META[c.profile_type] || PROFILE_META.browser;
                    return (
                      <tr
                        key={c.id}
                        className="hover:bg-gray-50 transition-colors cursor-pointer"
                        onClick={() => setSelectedUserId(c.id)}
                      >
                        <td className="px-4 py-3 text-xs text-gray-400 font-mono">{String(i + 1).padStart(2, "0")}</td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2.5">
                            <div
                              className="h-8 w-8 rounded-full flex items-center justify-center text-xs font-bold text-white flex-shrink-0"
                              style={{ backgroundColor: "#FF9900" }}
                            >
                              {(c.full_name?.[0] || "U").toUpperCase()}
                            </div>
                            <div>
                              <p className="font-medium text-gray-900 text-sm">{c.full_name}</p>
                              <p className="text-[11px] text-gray-400">{c.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${pm.bg} ${pm.color}`}>
                            {pm.label}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right text-sm font-medium text-gray-700">
                          {c.total_interactions}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <div className="w-16 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-orange-400 rounded-full"
                                style={{ width: `${Math.min(100, (c.engagement_score / 100) * 100)}%` }}
                              />
                            </div>
                            <span className="text-xs font-bold text-orange-600">{c.engagement_score}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <span className={`text-sm font-bold ${c.purchases > 0 ? "text-green-600" : "text-gray-400"}`}>
                            {c.purchases}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right text-sm font-semibold text-gray-800">
                          {c.order_total > 0 ? `₹${Math.floor(c.order_total).toLocaleString("en-IN")}` : "—"}
                        </td>
                        <td className="px-4 py-3 text-right text-xs text-gray-400">
                          {c.last_active ? timeAgo(c.last_active) : "Never"}
                        </td>
                        <td className="px-4 py-3 text-center">
                          <button
                            onClick={(e) => { e.stopPropagation(); setSelectedUserId(c.id); }}
                            className="inline-flex items-center gap-1 text-xs text-blue-600 hover:text-orange-600 font-medium transition-colors"
                          >
                            <Eye className="h-3.5 w-3.5" /> View
                          </button>
                        </td>
                      </tr>
                    );
                  })}
            </tbody>
          </table>

          {!isLoading && filtered.length === 0 && (
            <div className="text-center py-12 text-gray-400">
              <Users className="h-10 w-10 mx-auto mb-2 opacity-30" />
              <p className="text-sm">No customers match the filter</p>
            </div>
          )}
        </div>

        {/* Profile type legend */}
        <div className="mt-4 bg-white border border-gray-200 rounded p-4">
          <p className="text-xs font-bold text-gray-700 mb-2 flex items-center gap-1.5">
            <Bot className="h-3.5 w-3.5 text-orange-500" /> AI Profile Classification Legend
          </p>
          <div className="flex flex-wrap gap-4">
            {Object.entries(PROFILE_META).map(([key, meta]) => (
              <div key={key} className="flex items-center gap-2">
                <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${meta.bg} ${meta.color}`}>{meta.label}</span>
                <span className="text-xs text-gray-500">— {meta.desc}</span>
              </div>
            ))}
          </div>
          <p className="text-[10px] text-gray-400 mt-2">
            Engagement Score = purchases×10 + cart-adds×5 + views×1 · VIP threshold: score ≥ 50
          </p>
        </div>
      </div>

      {/* Customer detail side panel */}
      {selectedUserId !== null && (
        <CustomerPanel userId={selectedUserId} onClose={() => setSelectedUserId(null)} />
      )}

      <Footer />
    </div>
  );
}
