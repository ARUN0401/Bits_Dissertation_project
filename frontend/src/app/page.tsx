"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { Sparkles, TrendingUp, Zap, ChevronRight, Bot, BarChart3, Search, Brain } from "lucide-react";
import { productsAPI, recommendationsAPI } from "@/lib/api";
import { ProductCard } from "@/components/products/ProductCard";
import { SkeletonGrid } from "@/components/ui/SkeletonCard";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { AIChat } from "@/components/chat/AIChat";
import { Product } from "@/types";

const HERO_SLIDES = [
  {
    title: "Shop Smarter with Multi-Agent AI",
    subtitle: "6 AI agents collaborate to find your perfect product — semantic search, personalized recommendations, and dynamic pricing.",
    gradient: "from-violet-600 via-purple-600 to-indigo-600",
    badge: "Powered by CrewAI + LangChain",
    cta: "Explore AI Recommendations",
    ctaHref: "/search?q=top rated laptops",
    image: "🤖",
  },
  {
    title: "Semantic AI Search",
    subtitle: "Type naturally. 'Best laptop for ML under 80k' — AI understands intent, not just keywords.",
    gradient: "from-cyan-600 via-blue-600 to-indigo-600",
    badge: "Sentence Transformers + ChromaDB",
    cta: "Try AI Search",
    ctaHref: "/search?q=gaming laptop rtx",
    image: "🔍",
  },
  {
    title: "Dynamic Pricing Intelligence",
    subtitle: "Real-time pricing optimization based on demand, inventory, and market trends.",
    gradient: "from-orange-500 via-rose-500 to-pink-600",
    badge: "XGBoost Demand Prediction",
    cta: "See Best Deals",
    ctaHref: "/products?sort_by=discount_percent&sort_order=desc",
    image: "📊",
  },
];

const AGENT_CARDS = [
  { name: "Planner Agent", desc: "Orchestrates all agents based on user intent", icon: Brain, color: "from-violet-500 to-purple-600" },
  { name: "Semantic Search", desc: "Vector similarity search with ChromaDB", icon: Search, color: "from-cyan-500 to-blue-600" },
  { name: "Recommendation", desc: "Hybrid collaborative + content filtering", icon: Sparkles, color: "from-amber-500 to-orange-600" },
  { name: "Dynamic Pricing", desc: "Revenue optimization via demand signals", icon: TrendingUp, color: "from-green-500 to-emerald-600" },
  { name: "Behavior Analysis", desc: "Tracks & predicts user preferences", icon: BarChart3, color: "from-rose-500 to-pink-600" },
  { name: "Critic Agent", desc: "Validates recommendation relevance", icon: Bot, color: "from-slate-500 to-gray-600" },
];

const CATEGORIES_FEATURED = [
  { name: "Laptops", emoji: "💻", href: "/products?category=Laptops" },
  { name: "Mobiles", emoji: "📱", href: "/products?category=Mobiles" },
  { name: "Gaming", emoji: "🎮", href: "/products?category=Gaming" },
  { name: "Smart Devices", emoji: "⌚", href: "/products?category=Smart+Devices" },
  { name: "Fashion", emoji: "👕", href: "/products?category=Fashion" },
  { name: "Home", emoji: "🏠", href: "/products?category=Home+Appliances" },
  { name: "Books", emoji: "📚", href: "/products?category=Books" },
  { name: "Sports", emoji: "⚽", href: "/products?category=Sports" },
];

export default function HomePage() {
  const [currentSlide, setCurrentSlide] = useState(0);

  const { data: featuredData, isLoading: featuredLoading } = useQuery({
    queryKey: ["featured"],
    queryFn: () => productsAPI.featured(12).then((r) => r.data),
  });

  const { data: trendingData, isLoading: trendingLoading } = useQuery({
    queryKey: ["trending"],
    queryFn: () => productsAPI.trending(12).then((r) => r.data),
  });

  useEffect(() => {
    const timer = setInterval(() => setCurrentSlide((s) => (s + 1) % HERO_SLIDES.length), 5000);
    return () => clearInterval(timer);
  }, []);

  const slide = HERO_SLIDES[currentSlide];

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      {/* Hero Section */}
      <section className={`relative overflow-hidden bg-gradient-to-br ${slide.gradient} py-20 transition-all duration-1000`}>
        <div className="absolute inset-0 bg-black/20" />
        <div className="absolute inset-0 bg-[url('/grid.svg')] opacity-10" />

        <div className="container mx-auto px-4 relative z-10">
          <motion.div
            key={currentSlide}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="max-w-3xl"
          >
            <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/20 backdrop-blur px-4 py-1.5 text-sm text-white">
              <Sparkles className="h-4 w-4" />
              {slide.badge}
            </div>
            <h1 className="text-4xl font-bold text-white md:text-5xl lg:text-6xl leading-tight mb-6">
              {slide.title}
            </h1>
            <p className="text-lg text-white/80 mb-8 max-w-xl">
              {slide.subtitle}
            </p>
            <div className="flex flex-wrap gap-4">
              <Link
                href={slide.ctaHref}
                className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3 font-semibold text-violet-700 hover:bg-white/90 transition-all hover:scale-105 shadow-lg"
              >
                <Zap className="h-4 w-4" />
                {slide.cta}
              </Link>
              <Link
                href="/products"
                className="inline-flex items-center gap-2 rounded-xl bg-white/20 backdrop-blur px-6 py-3 font-semibold text-white border border-white/30 hover:bg-white/30 transition-all"
              >
                Browse All Products
                <ChevronRight className="h-4 w-4" />
              </Link>
            </div>
          </motion.div>
        </div>

        {/* Slide indicators */}
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex gap-2">
          {HERO_SLIDES.map((_, i) => (
            <button
              key={i}
              onClick={() => setCurrentSlide(i)}
              className={`h-1.5 rounded-full transition-all ${i === currentSlide ? "w-8 bg-white" : "w-2 bg-white/40"}`}
            />
          ))}
        </div>
      </section>

      {/* Category pills */}
      <section className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-4 gap-3 sm:grid-cols-8">
          {CATEGORIES_FEATURED.map((cat) => (
            <Link
              key={cat.name}
              href={cat.href}
              className="flex flex-col items-center gap-2 rounded-2xl border border-border/60 bg-card p-3 hover:border-violet-300 hover:shadow-md transition-all group"
            >
              <span className="text-2xl group-hover:scale-110 transition-transform">{cat.emoji}</span>
              <span className="text-xs font-medium text-center">{cat.name}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* AI Agents showcase */}
      <section className="bg-gradient-to-br from-slate-900 to-slate-800 py-16">
        <div className="container mx-auto px-4">
          <div className="text-center mb-10">
            <div className="inline-flex items-center gap-2 rounded-full bg-violet-500/20 px-4 py-1.5 text-sm text-violet-300 mb-4">
              <Bot className="h-4 w-4" />
              Multi-Agent AI Architecture
            </div>
            <h2 className="text-3xl font-bold text-white mb-3">6 AI Agents Working Together</h2>
            <p className="text-slate-400 max-w-xl mx-auto">
              CrewAI orchestrates specialized agents for search, recommendations, pricing, and analytics
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
            {AGENT_CARDS.map((agent, i) => (
              <motion.div
                key={agent.name}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
                className="rounded-2xl bg-slate-800/50 border border-slate-700/50 p-4 hover:border-violet-500/50 transition-all group"
              >
                <div className={`h-10 w-10 rounded-xl bg-gradient-to-br ${agent.color} flex items-center justify-center mb-3 group-hover:scale-110 transition-transform`}>
                  <agent.icon className="h-5 w-5 text-white" />
                </div>
                <h3 className="text-sm font-semibold text-white mb-1">{agent.name}</h3>
                <p className="text-xs text-slate-400 leading-relaxed">{agent.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Products */}
      <section className="container mx-auto px-4 py-12">
        <div className="flex items-center justify-between mb-6">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Sparkles className="h-5 w-5 text-violet-500" />
              <h2 className="text-2xl font-bold">AI Featured Products</h2>
            </div>
            <p className="text-sm text-muted-foreground">Curated by our recommendation agents</p>
          </div>
          <Link href="/products?is_featured=true" className="flex items-center gap-1 text-sm text-violet-600 hover:text-violet-700 font-medium">
            View all <ChevronRight className="h-4 w-4" />
          </Link>
        </div>

        {featuredLoading ? (
          <SkeletonGrid count={8} />
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {(featuredData as Product[] || []).slice(0, 10).map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* Trending Products */}
      <section className="bg-muted/30 py-12">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between mb-6">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <TrendingUp className="h-5 w-5 text-orange-500" />
                <h2 className="text-2xl font-bold">Trending Now</h2>
              </div>
              <p className="text-sm text-muted-foreground">What everyone is buying</p>
            </div>
            <Link href="/products?is_trending=true" className="flex items-center gap-1 text-sm text-orange-600 hover:text-orange-700 font-medium">
              See all trending <ChevronRight className="h-4 w-4" />
            </Link>
          </div>

          {trendingLoading ? (
            <SkeletonGrid count={8} />
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
              {(trendingData as Product[] || []).slice(0, 10).map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* AI Stats banner */}
      <section className="bg-gradient-to-r from-violet-600 to-indigo-600 py-12">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-2 gap-8 md:grid-cols-4 text-center text-white">
            {[
              { value: "5,200+", label: "Products" },
              { value: "6", label: "AI Agents" },
              { value: "99%", label: "Search Accuracy" },
              { value: "Real-time", label: "Dynamic Pricing" },
            ].map((stat) => (
              <div key={stat.label}>
                <div className="text-3xl font-bold mb-1">{stat.value}</div>
                <div className="text-white/70 text-sm">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <Footer />
      <AIChat />
    </div>
  );
}
