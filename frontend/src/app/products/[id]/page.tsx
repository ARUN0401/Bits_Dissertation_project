"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import Image from "next/image";
import { motion } from "framer-motion";
import {
  Star, ShoppingCart, Heart, Share2, Sparkles, TrendingUp, Zap,
  ShieldCheck, Package, Truck, RotateCcw, Bot, Tag
} from "lucide-react";
import { productsAPI, recommendationsAPI, cartAPI, pricingAPI, analyticsAPI } from "@/lib/api";
import { ProductCard } from "@/components/products/ProductCard";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { useAuthStore } from "@/store/authStore";
import toast from "react-hot-toast";
import { Product } from "@/types";

export default function ProductDetailPage() {
  const params = useParams();
  const productId = parseInt(params.id as string);
  const { user, isAuthenticated } = useAuthStore();
  const [isAddingToCart, setIsAddingToCart] = useState(false);
  const [pricingData, setPricingData] = useState<{
    optimized_price?: number;
    original_price?: number;
    current_price?: number;
    price_change_percent?: number;
    demand_score?: number;
    inventory_factor?: number;
    seasonality_factor?: number;
    popularity_factor?: number;
    inventory_count?: number;
    reason?: string;
    recommendation?: string;
    confidence_score?: number;
  } | null>(null);

  const { data: product, isLoading } = useQuery<Product>({
    queryKey: ["product", productId],
    queryFn: () => productsAPI.get(productId).then((r) => r.data),
  });

  const { data: similarData } = useQuery({
    queryKey: ["similar", productId],
    queryFn: () => recommendationsAPI.similar(productId, 8).then((r) => r.data),
    enabled: !!productId,
  });

  useEffect(() => {
    if (!product) return;
    // Track view
    if (user) {
      analyticsAPI.track({ user_id: user.id, product_id: product.id, action: "view" });
    }
    // Get dynamic pricing
    pricingAPI.optimize(product.id).then((r) => setPricingData(r.data)).catch(() => {});
  }, [product, user]);

  const handleAddToCart = async () => {
    if (!isAuthenticated) { toast.error("Please login to add items"); return; }
    if (!product) return;
    setIsAddingToCart(true);
    try {
      await cartAPI.add(product.id, 1);
      toast.success("Added to cart!");
    } catch { toast.error("Failed to add to cart"); }
    finally { setIsAddingToCart(false); }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="container mx-auto px-4 py-8">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
            <div className="aspect-square skeleton rounded-2xl" />
            <div className="space-y-4">
              {[...Array(6)].map((_, i) => (
                <div key={i} className={`h-${4 + i * 2} skeleton rounded`} />
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!product) return null;

  const discountPercent = product.discount_percent || 0;
  const savings = product.original_price ? product.original_price - product.price : 0;

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <div className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
          {/* Product Image */}
          <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
            <div className="relative aspect-square rounded-2xl overflow-hidden border border-border/60 bg-muted/20">
              {product.image_url ? (
                <Image
                  src={product.image_url}
                  alt={product.name}
                  fill
                  className="object-cover"
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  priority
                />
              ) : (
                <div className="absolute inset-0 flex items-center justify-center">
                  <ShoppingCart className="h-24 w-24 text-muted-foreground/20" />
                </div>
              )}
              {discountPercent > 0 && (
                <div className="absolute left-4 top-4 rounded-full bg-red-500 px-3 py-1 text-sm font-bold text-white">
                  -{discountPercent}%
                </div>
              )}
              {product.is_trending && (
                <div className="absolute right-4 top-4 rounded-full bg-orange-500 px-3 py-1 text-sm font-bold text-white flex items-center gap-1">
                  <TrendingUp className="h-3.5 w-3.5" /> Trending
                </div>
              )}
            </div>
          </motion.div>

          {/* Product Info */}
          <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-5">
            {/* Brand & Category */}
            <div className="flex items-center gap-2">
              {product.brand && (
                <span className="rounded-full bg-violet-100 dark:bg-violet-900/30 px-3 py-1 text-xs font-medium text-violet-700 dark:text-violet-300">
                  {product.brand}
                </span>
              )}
              <span className="rounded-full bg-muted px-3 py-1 text-xs text-muted-foreground">
                {product.category}
              </span>
            </div>

            <h1 className="text-2xl font-bold leading-snug">{product.name}</h1>

            {/* Rating */}
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1">
                {[1,2,3,4,5].map((s) => (
                  <Star key={s} className={`h-4 w-4 ${s <= Math.floor(product.rating) ? "fill-amber-400 text-amber-400" : "text-muted-foreground/30"}`} />
                ))}
              </div>
              <span className="font-semibold">{product.rating}</span>
              <span className="text-muted-foreground text-sm">({product.reviews_count.toLocaleString()} reviews)</span>
            </div>

            {/* Price */}
            <div className="rounded-2xl bg-muted/30 p-4">
              <div className="flex items-baseline gap-3">
                <span className="text-3xl font-bold">₹{product.price.toLocaleString("en-IN")}</span>
                {product.original_price && product.original_price > product.price && (
                  <>
                    <span className="text-lg text-muted-foreground line-through">
                      ₹{product.original_price.toLocaleString("en-IN")}
                    </span>
                    <span className="rounded-full bg-green-100 dark:bg-green-900/30 px-2 py-0.5 text-sm font-semibold text-green-700 dark:text-green-400">
                      Save ₹{savings.toLocaleString("en-IN")}
                    </span>
                  </>
                )}
              </div>
              <p className="text-xs text-muted-foreground mt-1">Inclusive of all taxes</p>
            </div>

            {/* Dynamic Pricing AI Breakdown */}
            {pricingData && (
              <div className="rounded border border-gray-200 bg-white overflow-hidden">
                {/* Header */}
                <div className="flex items-center justify-between px-4 py-2.5 bg-gray-50 border-b border-gray-200">
                  <div className="flex items-center gap-2">
                    <TrendingUp className="h-4 w-4 text-green-600" />
                    <span className="text-sm font-bold text-gray-800">AI Dynamic Pricing Engine</span>
                    <span className="text-[10px] bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-medium">LIVE</span>
                  </div>
                  <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                    pricingData.recommendation === "increase"
                      ? "bg-red-100 text-red-700"
                      : "bg-green-100 text-green-700"
                  }`}>
                    {pricingData.recommendation === "increase" ? "↑ Demand Rising" : "✓ Competitively Priced"}
                  </span>
                </div>

                <div className="p-4 space-y-4">
                  {/* Price Journey */}
                  <div className="flex items-center justify-between bg-gray-50 rounded border border-gray-100 px-4 py-3">
                    <div className="text-center">
                      <p className="text-[10px] text-gray-500 uppercase font-semibold mb-0.5">MRP</p>
                      <p className="text-sm font-bold text-gray-600">₹{(pricingData.original_price || 0).toLocaleString("en-IN")}</p>
                    </div>
                    <Zap className="h-4 w-4 text-gray-300" />
                    <div className="text-center">
                      <p className="text-[10px] text-gray-500 uppercase font-semibold mb-0.5">Current</p>
                      <p className="text-sm font-bold text-gray-900">₹{(pricingData.current_price || 0).toLocaleString("en-IN")}</p>
                    </div>
                    <Zap className="h-4 w-4 text-gray-300" />
                    <div className="text-center">
                      <p className="text-[10px] text-gray-500 uppercase font-semibold mb-0.5">AI Optimal</p>
                      <p className={`text-sm font-bold ${pricingData.recommendation === "increase" ? "text-red-600" : "text-green-600"}`}>
                        ₹{(pricingData.optimized_price || 0).toLocaleString("en-IN")}
                      </p>
                      {pricingData.price_change_percent !== 0 && (
                        <p className={`text-[10px] font-medium ${pricingData.recommendation === "increase" ? "text-red-500" : "text-green-500"}`}>
                          {(pricingData.price_change_percent || 0) > 0 ? "+" : ""}{pricingData.price_change_percent}%
                        </p>
                      )}
                    </div>
                  </div>

                  {/* 4 Factor Bars */}
                  <div className="space-y-3">
                    <p className="text-xs font-semibold text-gray-700 uppercase tracking-wide">Pricing Factors (weights applied)</p>
                    {[
                      {
                        label: "Demand Score",
                        value: pricingData.demand_score ?? 0.9,
                        weight: "40%",
                        color: "bg-blue-500",
                        trackColor: "bg-blue-100",
                        desc: `Based on views, cart-adds & purchases in last 7 days`,
                        status: (pricingData.demand_score ?? 0) > 1.05 ? "High" : (pricingData.demand_score ?? 0) > 0.85 ? "Stable" : "Low",
                        statusColor: (pricingData.demand_score ?? 0) > 1.05 ? "text-red-600" : "text-green-600",
                      },
                      {
                        label: "Inventory Factor",
                        value: pricingData.inventory_factor ?? 1.0,
                        weight: "30%",
                        color: "bg-orange-500",
                        trackColor: "bg-orange-100",
                        desc: `${pricingData.inventory_count} units in stock — ${(pricingData.inventory_factor ?? 1) > 1.1 ? "scarcity pricing active" : "healthy stock"}`,
                        status: (pricingData.inventory_factor ?? 1) > 1.1 ? "Scarce" : "Normal",
                        statusColor: (pricingData.inventory_factor ?? 1) > 1.1 ? "text-orange-600" : "text-green-600",
                      },
                      {
                        label: "Seasonality Factor",
                        value: pricingData.seasonality_factor ?? 1.0,
                        weight: "20%",
                        color: "bg-purple-500",
                        trackColor: "bg-purple-100",
                        desc: `Category seasonal demand multiplier for ${new Date().toLocaleString("default", { month: "long" })}`,
                        status: (pricingData.seasonality_factor ?? 1) > 1.0 ? "Peak Season" : "Off-Season",
                        statusColor: (pricingData.seasonality_factor ?? 1) > 1.0 ? "text-purple-600" : "text-gray-500",
                      },
                      {
                        label: "Popularity Factor",
                        value: pricingData.popularity_factor ?? 1.0,
                        weight: "10%",
                        color: "bg-green-500",
                        trackColor: "bg-green-100",
                        desc: `Product popularity score across all users`,
                        status: (pricingData.popularity_factor ?? 1) > 1.1 ? "Popular" : "Normal",
                        statusColor: (pricingData.popularity_factor ?? 1) > 1.1 ? "text-green-600" : "text-gray-500",
                      },
                    ].map(({ label, value, weight, color, trackColor, desc, status, statusColor }) => (
                      <div key={label}>
                        <div className="flex items-center justify-between mb-1">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold text-gray-700">{label}</span>
                            <span className="text-[10px] text-gray-400 bg-gray-100 px-1.5 py-0.5 rounded">{weight}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className={`text-[10px] font-bold ${statusColor}`}>{status}</span>
                            <span className="text-xs font-bold text-gray-800">{value.toFixed(3)}×</span>
                          </div>
                        </div>
                        <div className={`h-2 ${trackColor} rounded-full overflow-hidden`}>
                          <div
                            className={`h-full ${color} rounded-full transition-all duration-700`}
                            style={{ width: `${Math.min(100, (value / 1.3) * 100)}%` }}
                          />
                        </div>
                        <p className="text-[10px] text-gray-400 mt-0.5">{desc}</p>
                      </div>
                    ))}
                  </div>

                  {/* Reason + Confidence */}
                  <div className="flex items-start gap-2 pt-2 border-t border-gray-100">
                    <Bot className="h-3.5 w-3.5 text-gray-400 flex-shrink-0 mt-0.5" />
                    <div className="flex-1">
                      <p className="text-xs text-gray-600">{pricingData.reason || "Standard pricing — stable market conditions"}</p>
                      <p className="text-[10px] text-gray-400 mt-0.5">
                        Agent confidence: <span className="font-semibold text-gray-600">{((pricingData.confidence_score || 0) * 100).toFixed(0)}%</span>
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Action buttons */}
            <div className="flex gap-3">
              <button
                onClick={handleAddToCart}
                disabled={isAddingToCart}
                className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 py-3.5 font-semibold text-white hover:from-violet-700 hover:to-indigo-700 disabled:opacity-50 transition-all hover:shadow-lg"
              >
                <ShoppingCart className="h-5 w-5" />
                {isAddingToCart ? "Adding..." : "Add to Cart"}
              </button>
              <button className="rounded-xl border border-border p-3.5 hover:bg-muted transition-colors">
                <Heart className="h-5 w-5" />
              </button>
              <button className="rounded-xl border border-border p-3.5 hover:bg-muted transition-colors">
                <Share2 className="h-5 w-5" />
              </button>
            </div>

            {/* Trust signals */}
            <div className="grid grid-cols-2 gap-3">
              {[
                { icon: ShieldCheck, text: "Secure Payment", sub: "100% safe" },
                { icon: Truck, text: "Free Delivery", sub: "Orders over ₹499" },
                { icon: RotateCcw, text: "Easy Returns", sub: "30-day policy" },
                { icon: Package, text: "In Stock", sub: `${product.inventory_count} units` },
              ].map(({ icon: Icon, text, sub }) => (
                <div key={text} className="flex items-center gap-2 rounded-xl bg-muted/30 px-3 py-2">
                  <Icon className="h-4 w-4 text-violet-600 flex-shrink-0" />
                  <div>
                    <p className="text-xs font-medium">{text}</p>
                    <p className="text-[10px] text-muted-foreground">{sub}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* Tags */}
            {product.tags.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {product.tags.map((tag) => (
                  <span key={tag} className="flex items-center gap-1 rounded-full bg-muted px-2.5 py-1 text-xs text-muted-foreground">
                    <Tag className="h-2.5 w-2.5" />
                    {tag}
                  </span>
                ))}
              </div>
            )}

            {/* Specs */}
            {Object.keys(product.specifications).length > 0 && (
              <div className="rounded-2xl border border-border/60 overflow-hidden">
                <div className="bg-muted/50 px-4 py-2">
                  <h3 className="font-semibold text-sm">Specifications</h3>
                </div>
                <div className="divide-y divide-border/40">
                  {Object.entries(product.specifications).slice(0, 8).map(([key, value]) => (
                    <div key={key} className="flex justify-between px-4 py-2 text-sm">
                      <span className="text-muted-foreground font-medium">{key}</span>
                      <span className="font-medium">{String(value)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </motion.div>
        </div>

        {/* Description */}
        {product.description && (
          <div className="mt-10 rounded-2xl border border-border/60 p-6">
            <h2 className="font-bold text-lg mb-3">Product Description</h2>
            <p className="text-muted-foreground leading-relaxed">{product.description}</p>
          </div>
        )}

        {/* Similar Products */}
        {similarData?.products?.length > 0 && (
          <div className="mt-12">
            <div className="flex items-center gap-2 mb-6">
              <Sparkles className="h-5 w-5 text-violet-500" />
              <h2 className="text-xl font-bold">Similar Products</h2>
              {similarData.based_on && (
                <span className="text-sm text-muted-foreground">— similar to {similarData.based_on}</span>
              )}
            </div>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
              {similarData.products.slice(0, 8).map((p: Product) => (
                <ProductCard key={p.id} product={p} showReason />
              ))}
            </div>
          </div>
        )}
      </div>

      <Footer />
    </div>
  );
}
