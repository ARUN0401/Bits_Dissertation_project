"use client";

import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import {
  User, Mail, ShoppingBag, Eye, ShoppingCart, Star,
  Bot, TrendingUp, Package, ChevronRight, Clock, Zap,
  BarChart2, Activity, Award, Target
} from "lucide-react";
import { analyticsAPI } from "@/lib/api";
import { useAuthStore } from "@/store/authStore";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";

const ACTION_META: Record<string, { label: string; icon: React.ElementType; color: string; bg: string; points: number }> = {
  view:        { label: "Viewed",       icon: Eye,          color: "text-blue-600",   bg: "bg-blue-50 border-blue-200",   points: 1  },
  click:       { label: "Clicked",      icon: TrendingUp,   color: "text-cyan-600",   bg: "bg-cyan-50 border-cyan-200",   points: 2  },
  add_to_cart: { label: "Added to Cart",icon: ShoppingCart, color: "text-orange-600", bg: "bg-orange-50 border-orange-200", points: 5 },
  purchase:    { label: "Purchased",    icon: ShoppingBag,  color: "text-green-600",  bg: "bg-green-50 border-green-200", points: 10 },
  wishlist:    { label: "Wishlisted",   icon: Star,         color: "text-yellow-600", bg: "bg-yellow-50 border-yellow-200", points: 3 },
};

const PROFILE_STAGES = [
  { type: "browser",           label: "Browser",        minScore: 0,  color: "bg-gray-400",   desc: "Just exploring" },
  { type: "consideration_stage", label: "Considering",  minScore: 10, color: "bg-blue-500",   desc: "Comparing products" },
  { type: "occasional_buyer", label: "Buyer",           minScore: 30, color: "bg-orange-500", desc: "Made purchases" },
  { type: "high_value_buyer", label: "VIP Buyer",       minScore: 50, color: "bg-green-600",  desc: "Loyal customer" },
];

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

export default function ProfilePage() {
  const router = useRouter();
  const { user, isAuthenticated } = useAuthStore();

  useEffect(() => {
    if (!isAuthenticated) router.push("/auth/login");
  }, [isAuthenticated, router]);

  const { data: profile, isLoading: profileLoading } = useQuery({
    queryKey: ["user-profile", user?.id],
    queryFn: () => analyticsAPI.userProfile(user!.id).then((r) => r.data),
    enabled: !!user?.id,
    refetchInterval: 10000,
  });

  const { data: recentData, isLoading: recentLoading } = useQuery({
    queryKey: ["recent-interactions", user?.id],
    queryFn: () => analyticsAPI.recentInteractions(user!.id, 15).then((r) => r.data),
    enabled: !!user?.id,
    refetchInterval: 10000,
  });

  if (!isAuthenticated || !user) return null;

  const interactions: Array<{
    action: string; timestamp: string; product_name: string;
    product_image?: string; category?: string; price?: number; brand?: string;
  }> = recentData?.interactions || [];

  const actionBreakdown: Record<string, number> = profile?.action_breakdown || {};
  const totalInteractions: number = profile?.total_interactions || 0;
  const engagementScore: number = profile?.engagement_score || 0;
  const profileType: string = profile?.profile_type || "browser";
  const topCategories: string[] = profile?.top_categories || [];
  const preferredBrands: string[] = profile?.preferred_brands || [];

  const currentStageIdx = PROFILE_STAGES.reduce((acc, stage, i) => {
    return engagementScore >= stage.minScore ? i : acc;
  }, 0);
  const currentStage = PROFILE_STAGES[currentStageIdx];
  const nextStage = PROFILE_STAGES[currentStageIdx + 1];
  const progressToNext = nextStage
    ? Math.min(100, ((engagementScore - currentStage.minScore) / (nextStage.minScore - currentStage.minScore)) * 100)
    : 100;

  const maxAction = Math.max(...Object.values(actionBreakdown), 1);

  return (
    <div className="min-h-screen" style={{ backgroundColor: "#F3F3F3" }}>
      <Navbar />

      {/* Breadcrumb */}
      <div className="bg-white border-b border-gray-200 py-2 px-4">
        <div className="container mx-auto text-xs text-gray-500 flex items-center gap-1">
          <Link href="/" className="hover:text-orange-500">Home</Link>
          <ChevronRight className="h-3 w-3" />
          <span className="text-gray-900 font-medium">My AI Profile</span>
        </div>
      </div>

      <div className="container mx-auto px-4 py-5 max-w-6xl">
        <div className="flex flex-col lg:flex-row gap-4 items-start">

          {/* ── Left column ── */}
          <div className="flex-1 space-y-4">

            {/* User Identity Card */}
            <div className="bg-white border border-gray-200 rounded p-5">
              <div className="flex items-center gap-4">
                <div
                  className="h-16 w-16 rounded-full flex items-center justify-center text-2xl font-extrabold text-white flex-shrink-0"
                  style={{ backgroundColor: "#FF9900" }}
                >
                  {(user.full_name?.[0] || user.username[0] || "U").toUpperCase()}
                </div>
                <div className="flex-1">
                  <h1 className="text-xl font-bold text-gray-900">{user.full_name || user.username}</h1>
                  <p className="text-sm text-gray-500 flex items-center gap-1.5 mt-0.5">
                    <Mail className="h-3.5 w-3.5" /> {user.email}
                  </p>
                  <div className="flex items-center gap-2 mt-2">
                    <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                      user.role === "admin"
                        ? "bg-purple-100 text-purple-700"
                        : "bg-green-100 text-green-700"
                    }`}>
                      {user.role === "admin" ? "Admin" : "Customer"}
                    </span>
                    <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${currentStage.color} text-white`}>
                      {currentStage.label} — {currentStage.desc}
                    </span>
                  </div>
                </div>
                <div className="text-right hidden sm:block">
                  <p className="text-3xl font-extrabold" style={{ color: "#FF9900" }}>{engagementScore}</p>
                  <p className="text-xs text-gray-500">Engagement Score</p>
                </div>
              </div>
            </div>

            {/* AI Behavior Profile Banner */}
            <div className="bg-white border border-orange-200 rounded p-4">
              <div className="flex items-center gap-2 mb-4">
                <Bot className="h-5 w-5 text-orange-500" />
                <h2 className="font-bold text-gray-900">AI Behavior Analysis</h2>
                <span className="text-[10px] bg-orange-100 text-orange-700 px-2 py-0.5 rounded-full font-semibold ml-1">LIVE</span>
              </div>

              {/* Profile Journey Progress */}
              <div className="mb-4">
                <div className="flex justify-between items-center mb-1">
                  <span className="text-xs font-semibold text-gray-700">Profile Journey</span>
                  {nextStage && (
                    <span className="text-xs text-gray-500">
                      {Math.round(progressToNext)}% to <strong>{nextStage.label}</strong>
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1 mb-2">
                  {PROFILE_STAGES.map((stage, i) => (
                    <div key={stage.type} className="flex items-center gap-1 flex-1">
                      <div className={`flex-1 h-2 rounded-full ${i <= currentStageIdx ? stage.color : "bg-gray-200"} transition-all`} />
                      {i < PROFILE_STAGES.length - 1 && <div className="w-1" />}
                    </div>
                  ))}
                </div>
                <div className="flex justify-between">
                  {PROFILE_STAGES.map((stage, i) => (
                    <span key={stage.type} className={`text-[10px] font-medium ${i <= currentStageIdx ? "text-gray-800" : "text-gray-400"}`}>
                      {stage.label}
                    </span>
                  ))}
                </div>
              </div>

              {/* KPI cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { icon: Activity, label: "Total Interactions", value: totalInteractions, color: "text-blue-600" },
                  { icon: Zap,      label: "Engagement Score",   value: engagementScore,   color: "text-orange-600" },
                  { icon: ShoppingBag, label: "Purchases",       value: actionBreakdown.purchase || 0, color: "text-green-600" },
                  { icon: Target,   label: "Categories Explored",value: topCategories.length, color: "text-purple-600" },
                ].map(({ icon: Icon, label, value, color }) => (
                  <div key={label} className="bg-gray-50 border border-gray-100 rounded p-3 text-center">
                    <Icon className={`h-5 w-5 ${color} mx-auto mb-1`} />
                    <p className={`text-2xl font-extrabold ${color}`}>{value}</p>
                    <p className="text-[10px] text-gray-500 leading-tight">{label}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Action Breakdown Bars */}
            <div className="bg-white border border-gray-200 rounded p-4">
              <div className="flex items-center gap-2 mb-4">
                <BarChart2 className="h-4 w-4 text-gray-600" />
                <h3 className="font-bold text-gray-900 text-sm">Interaction Breakdown</h3>
                <span className="text-xs text-gray-400 ml-auto">How you interact with products</span>
              </div>
              <div className="space-y-3">
                {Object.entries(ACTION_META).map(([action, meta]) => {
                  const count = actionBreakdown[action] || 0;
                  const pct = Math.round((count / maxAction) * 100);
                  const Icon = meta.icon;
                  return (
                    <div key={action} className="flex items-center gap-3">
                      <div className={`h-7 w-7 rounded flex items-center justify-center flex-shrink-0 border ${meta.bg}`}>
                        <Icon className={`h-3.5 w-3.5 ${meta.color}`} />
                      </div>
                      <div className="flex-1">
                        <div className="flex justify-between mb-0.5">
                          <span className="text-xs font-medium text-gray-700">{meta.label}</span>
                          <span className="text-xs font-bold text-gray-900">{count} <span className="text-gray-400 font-normal">× {meta.points}pts</span></span>
                        </div>
                        <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-700 ${
                              action === "purchase" ? "bg-green-500" :
                              action === "add_to_cart" ? "bg-orange-500" :
                              action === "view" ? "bg-blue-400" :
                              action === "wishlist" ? "bg-yellow-400" : "bg-cyan-400"
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
              <p className="text-[10px] text-gray-400 mt-3 text-right">
                Engagement Score = purchases×10 + cart-adds×5 + views×1
              </p>
            </div>

            {/* Recent Interaction Timeline */}
            <div className="bg-white border border-gray-200 rounded p-4">
              <div className="flex items-center gap-2 mb-4">
                <Clock className="h-4 w-4 text-gray-600" />
                <h3 className="font-bold text-gray-900 text-sm">Recent Interaction Timeline</h3>
                <span className="text-[10px] bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-medium ml-auto">
                  Live — updates every 10s
                </span>
              </div>

              {recentLoading ? (
                <div className="space-y-3">
                  {[...Array(5)].map((_, i) => <div key={i} className="h-12 bg-gray-100 animate-pulse rounded" />)}
                </div>
              ) : interactions.length === 0 ? (
                <div className="text-center py-8 text-gray-400">
                  <Activity className="h-10 w-10 mx-auto mb-2 opacity-30" />
                  <p className="text-sm">No interactions yet. Browse some products!</p>
                  <Link href="/products" className="mt-3 inline-block text-sm text-orange-600 hover:underline">
                    Start Shopping →
                  </Link>
                </div>
              ) : (
                <div className="space-y-2">
                  {interactions.map((item, i) => {
                    const meta = ACTION_META[item.action] || ACTION_META.view;
                    const Icon = meta.icon;
                    return (
                      <div key={i} className={`flex items-center gap-3 p-2.5 rounded border ${meta.bg} transition-all`}>
                        <div className={`h-8 w-8 rounded-full flex items-center justify-center flex-shrink-0 bg-white border ${meta.bg.split(" ")[1]}`}>
                          <Icon className={`h-3.5 w-3.5 ${meta.color}`} />
                        </div>
                        {item.product_image ? (
                          <div className="h-10 w-10 rounded border border-gray-200 bg-white overflow-hidden flex-shrink-0">
                            <Image src={item.product_image} alt="" width={40} height={40} className="object-contain w-full h-full p-0.5" />
                          </div>
                        ) : (
                          <div className="h-10 w-10 rounded border border-gray-200 bg-gray-50 flex items-center justify-center flex-shrink-0">
                            <Package className="h-4 w-4 text-gray-300" />
                          </div>
                        )}
                        <div className="flex-1 min-w-0">
                          <p className={`text-xs font-semibold ${meta.color}`}>{meta.label}</p>
                          <p className="text-xs text-gray-700 truncate">{item.product_name}</p>
                          {item.category && (
                            <p className="text-[10px] text-gray-400">{item.brand ? `${item.brand} · ` : ""}{item.category}</p>
                          )}
                        </div>
                        <div className="text-right flex-shrink-0">
                          {item.price && (
                            <p className="text-xs font-bold text-gray-900">₹{Math.floor(item.price).toLocaleString("en-IN")}</p>
                          )}
                          <p className="text-[10px] text-gray-400">{item.timestamp ? timeAgo(item.timestamp) : ""}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* ── Right sidebar ── */}
          <div className="w-full lg:w-64 flex-shrink-0 space-y-3">

            {/* Top Categories */}
            <div className="bg-white border border-gray-200 rounded p-4">
              <h3 className="font-bold text-sm text-gray-900 mb-3 flex items-center gap-2">
                <Award className="h-4 w-4 text-orange-500" />
                Top Categories
              </h3>
              {topCategories.length === 0 ? (
                <p className="text-xs text-gray-400">Browse products to build your profile</p>
              ) : (
                <div className="space-y-1.5">
                  {topCategories.map((cat, i) => (
                    <Link
                      key={cat}
                      href={`/products?category=${cat}`}
                      className="flex items-center justify-between py-1.5 px-2 rounded hover:bg-orange-50 transition-colors group"
                    >
                      <span className="text-sm text-gray-700 group-hover:text-orange-600">{cat}</span>
                      <span className="text-[10px] font-bold text-orange-500 bg-orange-50 px-1.5 py-0.5 rounded">
                        #{i + 1}
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {/* Preferred Brands */}
            {preferredBrands.length > 0 && (
              <div className="bg-white border border-gray-200 rounded p-4">
                <h3 className="font-bold text-sm text-gray-900 mb-3">Preferred Brands</h3>
                <div className="flex flex-wrap gap-1.5">
                  {preferredBrands.map((brand) => (
                    <span key={brand} className="text-xs bg-gray-100 text-gray-700 px-2.5 py-1 rounded-full">
                      {brand}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Profile Type Explanation */}
            <div className="bg-white border border-orange-200 rounded p-4">
              <h3 className="font-bold text-sm text-gray-900 mb-2 flex items-center gap-1.5">
                <Bot className="h-4 w-4 text-orange-500" />
                AI Classification
              </h3>
              <div className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full ${currentStage.color} text-white text-xs font-bold mb-2`}>
                {currentStage.label}
              </div>
              <p className="text-xs text-gray-600 mb-3">
                {profileType === "high_value_buyer" && "You are a loyal, high-value customer. The AI prioritizes premium recommendations for you."}
                {profileType === "occasional_buyer" && "You've made purchases! AI learns your taste with each order to refine recommendations."}
                {profileType === "consideration_stage" && "You're actively comparing products. AI notices your cart adds to predict your preference."}
                {profileType === "browser" && "You're exploring the store. The AI is building your profile based on what you view."}
              </p>
              {nextStage && (
                <div className="bg-gray-50 rounded p-2 border border-gray-100">
                  <p className="text-[10px] text-gray-500 font-medium">Next level: <strong>{nextStage.label}</strong></p>
                  <p className="text-[10px] text-gray-400 mt-0.5">
                    Need {nextStage.minScore - engagementScore} more points
                    ({Math.ceil((nextStage.minScore - engagementScore) / 10)} purchase{Math.ceil((nextStage.minScore - engagementScore) / 10) !== 1 ? "s" : ""} or {Math.ceil((nextStage.minScore - engagementScore) / 5)} cart adds)
                  </p>
                </div>
              )}
            </div>

            {/* Quick Links */}
            <div className="bg-white border border-gray-200 rounded p-4 space-y-2">
              <h3 className="font-bold text-sm text-gray-900 mb-2">Quick Links</h3>
              {[
                { href: "/orders", icon: ShoppingBag, label: "My Orders" },
                { href: "/cart", icon: ShoppingCart, label: "My Cart" },
                { href: "/products", icon: Package, label: "Browse Products" },
              ].map(({ href, icon: Icon, label }) => (
                <Link
                  key={href}
                  href={href}
                  className="flex items-center justify-between py-2 px-3 rounded border border-gray-100 hover:border-orange-300 hover:bg-orange-50 transition-all group"
                >
                  <div className="flex items-center gap-2">
                    <Icon className="h-4 w-4 text-gray-500 group-hover:text-orange-500" />
                    <span className="text-sm text-gray-700 group-hover:text-orange-600">{label}</span>
                  </div>
                  <ChevronRight className="h-3.5 w-3.5 text-gray-400" />
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}
