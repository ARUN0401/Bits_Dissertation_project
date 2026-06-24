"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts";
import {
  Store, Package, DollarSign, Users, ShoppingBag, TrendingUp,
  BarChart3, UserCheck, Tag, ArrowUpRight, ChevronRight
} from "lucide-react";
import { sellerAPI } from "@/lib/api";
import { Navbar } from "@/components/layout/Navbar";
import { useAuthStore } from "@/store/authStore";

function KPICard({ title, value, icon: Icon, color, sub }: {
  title: string; value: string | number; icon: React.ElementType; color: string; sub?: string;
}) {
  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl border border-border/60 bg-card p-5">
      <div className="flex items-center justify-between mb-3">
        <p className="text-sm text-muted-foreground font-medium">{title}</p>
        <div className={`h-9 w-9 rounded-xl ${color} flex items-center justify-center`}>
          <Icon className="h-4 w-4 text-white" />
        </div>
      </div>
      <p className="text-2xl font-bold">{value}</p>
      {sub && <p className="text-xs text-muted-foreground mt-1">{sub}</p>}
    </motion.div>
  );
}

export default function SellerDashboardPage() {
  const { user } = useAuthStore();

  const { data, isLoading } = useQuery({
    queryKey: ["seller-dashboard"],
    queryFn: () => sellerAPI.dashboard().then((r) => r.data),
    refetchInterval: 30000,
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="container mx-auto px-4 py-8">
          <div className="grid grid-cols-2 gap-4 md:grid-cols-5 mb-8">
            {[...Array(5)].map((_, i) => <div key={i} className="h-28 skeleton rounded-2xl" />)}
          </div>
        </div>
      </div>
    );
  }

  const kpis = data?.kpis;
  const businessName = data?.seller?.business_name || user?.full_name || "My Store";

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex items-center gap-3 mb-8">
          <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-orange-500 to-amber-600 flex items-center justify-center shadow-lg shadow-orange-500/20">
            <Store className="h-6 w-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">{businessName}</h1>
            <p className="text-sm text-muted-foreground">Seller Dashboard — AI-powered analytics for your store</p>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <span className="rounded-full bg-orange-500/15 border border-orange-500/30 px-3 py-1 text-xs font-semibold text-orange-400">
              Seller Portal
            </span>
          </div>
        </div>

        {/* Quick Nav Cards */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3 mb-8">
          <Link href="/seller/products">
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}
              className="group rounded-2xl border border-orange-500/25 bg-gradient-to-br from-orange-500/10 via-orange-500/5 to-transparent p-5 hover:border-orange-500/50 hover:shadow-lg hover:shadow-orange-500/10 transition-all cursor-pointer">
              <div className="flex items-start justify-between mb-3">
                <div className="h-10 w-10 rounded-xl bg-orange-500/20 border border-orange-500/25 flex items-center justify-center">
                  <Package className="h-5 w-5 text-orange-400" />
                </div>
                <ChevronRight className="h-4 w-4 text-orange-400 group-hover:translate-x-1 transition-transform" />
              </div>
              <h3 className="font-bold mb-1">My Products</h3>
              <p className="text-xs text-muted-foreground">View and manage all your product listings</p>
              <div className="mt-2">
                <span className="text-2xl font-bold text-orange-400">{kpis?.total_products ?? "—"}</span>
                <span className="text-xs text-muted-foreground ml-1">active listings</span>
              </div>
            </motion.div>
          </Link>

          <Link href="/seller/customers">
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
              className="group rounded-2xl border border-blue-500/25 bg-gradient-to-br from-blue-500/10 via-blue-500/5 to-transparent p-5 hover:border-blue-500/50 hover:shadow-lg hover:shadow-blue-500/10 transition-all cursor-pointer">
              <div className="flex items-start justify-between mb-3">
                <div className="h-10 w-10 rounded-xl bg-blue-500/20 border border-blue-500/25 flex items-center justify-center">
                  <UserCheck className="h-5 w-5 text-blue-400" />
                </div>
                <ChevronRight className="h-4 w-4 text-blue-400 group-hover:translate-x-1 transition-transform" />
              </div>
              <h3 className="font-bold mb-1">Customer Behavior</h3>
              <p className="text-xs text-muted-foreground">Behavior profiles of customers who interacted with your products</p>
              <div className="mt-2">
                <span className="text-2xl font-bold text-blue-400">{kpis?.total_customers ?? "—"}</span>
                <span className="text-xs text-muted-foreground ml-1">unique customers</span>
              </div>
            </motion.div>
          </Link>

          <Link href="/seller/pricing">
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
              className="group rounded-2xl border border-green-500/25 bg-gradient-to-br from-green-500/10 via-green-500/5 to-transparent p-5 hover:border-green-500/50 hover:shadow-lg hover:shadow-green-500/10 transition-all cursor-pointer">
              <div className="flex items-start justify-between mb-3">
                <div className="h-10 w-10 rounded-xl bg-green-500/20 border border-green-500/25 flex items-center justify-center">
                  <Tag className="h-5 w-5 text-green-400" />
                </div>
                <ChevronRight className="h-4 w-4 text-green-400 group-hover:translate-x-1 transition-transform" />
              </div>
              <h3 className="font-bold mb-1">Pricing Intelligence</h3>
              <p className="text-xs text-muted-foreground">AI-driven price recommendations for your products</p>
              <div className="mt-2">
                <span className="text-sm font-semibold text-green-400">Dynamic Pricing Agent</span>
              </div>
            </motion.div>
          </Link>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 gap-4 md:grid-cols-5 mb-8">
          <KPICard title="Total Products" value={kpis?.total_products ?? 0} icon={Package} color="bg-orange-500" />
          <KPICard title="Total Revenue" value={`₹${((kpis?.total_revenue || 0) / 1000).toFixed(1)}K`} icon={DollarSign} color="bg-green-500" sub="All time" />
          <KPICard title="Total Orders" value={kpis?.total_orders ?? 0} icon={ShoppingBag} color="bg-blue-500" />
          <KPICard title="Unique Customers" value={kpis?.total_customers ?? 0} icon={Users} color="bg-violet-500" />
          <KPICard title="Total Interactions" value={kpis?.total_interactions ?? 0} icon={TrendingUp} color="bg-cyan-500" sub="Views + cart adds + purchases" />
        </div>

        {/* Revenue Chart + Top Products */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {/* Revenue trend */}
          <div className="rounded-2xl border border-border/60 bg-card p-6">
            <h3 className="font-semibold mb-4 flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-orange-500" />
              Revenue Trend (7 Days)
            </h3>
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={data?.revenue_trend || []}>
                <defs>
                  <linearGradient id="sellerRevGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f97316" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#f97316" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} tickFormatter={(v) => v.slice(5)} />
                <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}k`} />
                <Tooltip formatter={(v: number) => [`₹${v.toLocaleString("en-IN")}`, "Revenue"]} />
                <Area type="monotone" dataKey="revenue" stroke="#f97316" strokeWidth={2} fill="url(#sellerRevGradient)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {/* Top Products */}
          <div className="rounded-2xl border border-border/60 bg-card p-6">
            <h3 className="font-semibold mb-4 flex items-center gap-2">
              <ArrowUpRight className="h-4 w-4 text-blue-500" />
              Top Products by Interactions
            </h3>
            {data?.top_products?.length > 0 ? (
              <div className="space-y-3">
                {data.top_products.map((p: { id: number; name: string; category: string; price: number; interactions: number }, i: number) => (
                  <div key={p.id} className="flex items-center gap-3">
                    <span className="text-xs font-mono text-muted-foreground w-5">{String(i + 1).padStart(2, "0")}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{p.name}</p>
                      <p className="text-xs text-muted-foreground">{p.category} · ₹{p.price.toLocaleString("en-IN")}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-orange-400">{p.interactions}</p>
                      <p className="text-[10px] text-muted-foreground">interactions</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-40 text-muted-foreground">
                <Package className="h-10 w-10 mb-3 opacity-30" />
                <p className="text-sm">No products yet</p>
                <p className="text-xs mt-1">Products assigned to your seller account will appear here</p>
              </div>
            )}
          </div>
        </div>

        {/* AI Agents Info banner */}
        <div className="mt-6 rounded-2xl border border-orange-500/20 bg-orange-500/5 p-5">
          <div className="flex items-start gap-4">
            <div className="h-10 w-10 rounded-xl bg-orange-500/20 flex items-center justify-center flex-shrink-0">
              <BarChart3 className="h-5 w-5 text-orange-400" />
            </div>
            <div>
              <h4 className="font-semibold text-orange-300 mb-1">Two AI Agents Working For You</h4>
              <p className="text-sm text-muted-foreground">
                The <strong className="text-orange-400">DynamicPricingAgent</strong> continuously analyses demand signals (views, cart adds, purchases) for your products and recommends optimal prices.
                The <strong className="text-blue-400">BehaviorAnalysisAgent</strong> profiles every customer who interacted with your products — classifying them as browser, consideration stage, occasional buyer, or high-value buyer.
              </p>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
