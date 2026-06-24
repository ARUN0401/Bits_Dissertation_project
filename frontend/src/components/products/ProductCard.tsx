"use client";

import Image from "next/image";
import Link from "next/link";
import { Star, ShoppingCart, Sparkles, TrendingUp, Users, Tag, CheckCircle } from "lucide-react";
import { Product, SearchResult } from "@/types";
import { cartAPI, analyticsAPI } from "@/lib/api";
import { useAuthStore } from "@/store/authStore";
import toast from "react-hot-toast";
import { useState } from "react";

type ProductItem = Product | SearchResult;

// Extra agent-annotated fields the backend now sends
interface AgentAnnotations {
  is_recommended?: boolean;
  demand_trend?: "rising" | "stable" | "declining";
  demand_score?: number;
  purchase_count?: number;
  cart_count?: number;
  semantic_keyword_score?: number;
  semantic_keywords_matched?: string[];
}

interface ProductCardProps {
  product: ProductItem & AgentAnnotations;
  showReason?: boolean;
  variant?: "default" | "compact" | "featured";
}

export function ProductCard({ product, showReason = false, variant = "default" }: ProductCardProps) {
  const { user, isAuthenticated } = useAuthStore();
  const [isAddingToCart, setIsAddingToCart] = useState(false);
  const [imgError, setImgError] = useState(false);

  const discountPercent = ("discount_percent" in product && product.discount_percent != null) ? (product.discount_percent as number) : 0;
  const originalPrice = "original_price" in product ? product.original_price : undefined;
  const isTrending = "is_trending" in product ? product.is_trending : false;
  const similarityScore = "similarity_score" in product ? product.similarity_score : undefined;
  const reason = "reason" in product ? product.reason : undefined;

  // Agent annotation fields
  const isRecommended = product.is_recommended ?? false;
  const demandTrend = product.demand_trend;
  const purchaseCount = product.purchase_count ?? 0;
  const cartCount = product.cart_count ?? 0;
  const kwScore = product.semantic_keyword_score ?? 0;
  const kwMatched = product.semantic_keywords_matched ?? [];

  const handleAddToCart = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (!isAuthenticated) {
      toast.error("Please login to add items to cart");
      return;
    }
    setIsAddingToCart(true);
    try {
      await cartAPI.add(product.id, 1);
      toast.success(`Added to cart!`);
      if (user) analyticsAPI.track({ user_id: user.id, product_id: product.id, action: "add_to_cart" });
    } catch {
      toast.error("Failed to add to cart");
    } finally {
      setIsAddingToCart(false);
    }
  };

  const handleTrackView = () => {
    if (user) analyticsAPI.track({ user_id: user.id, product_id: product.id, action: "view" });
  };

  const renderStars = (rating: number) => (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          className={`h-3 w-3 ${star <= Math.round(rating) ? "fill-orange-400 text-orange-400" : star - 0.5 <= rating ? "fill-orange-200 text-orange-400" : "text-gray-300"}`}
        />
      ))}
    </div>
  );

  return (
    <div className={`bg-white border transition-all duration-200 group flex flex-col h-full ${
      isRecommended
        ? "border-amber-400 shadow-sm shadow-amber-100"
        : "border-gray-200 hover:border-orange-400 hover:shadow-md"
    }`}>
      <Link href={`/products/${product.id}`} onClick={handleTrackView} className="flex flex-col flex-1">

        {/* "Highly Recommended" banner — shown above image if agent tagged it */}
        {isRecommended && (
          <div className="flex items-center justify-center gap-1.5 bg-gradient-to-r from-amber-400 to-orange-400 py-1 px-2">
            <Sparkles className="h-3 w-3 text-white" />
            <span className="text-[10px] font-bold text-white tracking-wide uppercase">
              Highly Recommended
            </span>
            <Sparkles className="h-3 w-3 text-white" />
          </div>
        )}

        {/* Image */}
        <div className="relative aspect-square overflow-hidden bg-gray-50 p-4">
          {product.image_url && !imgError ? (
            <Image
              src={product.image_url}
              alt={product.name}
              fill
              className="object-contain group-hover:scale-105 transition-transform duration-300 p-2"
              sizes="(max-width: 768px) 50vw, (max-width: 1200px) 33vw, 25vw"
              onError={() => setImgError(true)}
            />
          ) : (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-gray-50">
              <ShoppingCart className="h-12 w-12 text-gray-300" />
              <span className="text-[10px] text-gray-400 text-center px-2 leading-tight line-clamp-2">{product.name}</span>
            </div>
          )}

          {/* Left badges */}
          <div className="absolute left-2 top-2 flex flex-col gap-1">
            {discountPercent > 0 && (
              <span className="bg-red-600 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-sm">
                -{discountPercent}%
              </span>
            )}
            {isTrending && (
              <span className="bg-orange-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-sm flex items-center gap-0.5">
                <TrendingUp className="h-2.5 w-2.5" /> Hot
              </span>
            )}
            {demandTrend === "rising" && (
              <span className="bg-green-600 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-sm flex items-center gap-0.5">
                <TrendingUp className="h-2.5 w-2.5" /> Trending
              </span>
            )}
          </div>

          {/* Right badges */}
          <div className="absolute right-2 top-2 flex flex-col gap-1 items-end">
            {similarityScore && similarityScore > 0.75 && (
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-sm flex items-center gap-0.5 text-white" style={{ backgroundColor: "#FF9900" }}>
                <Sparkles className="h-2.5 w-2.5" /> AI Pick
              </span>
            )}
            {/* Semantic match badge — only shown if a decent keyword overlap */}
            {kwScore >= 0.5 && kwMatched.length > 0 && (
              <span className="bg-blue-600/90 text-white text-[9px] font-medium px-1.5 py-0.5 rounded-sm flex items-center gap-0.5">
                <CheckCircle className="h-2 w-2" /> {Math.round(kwScore * 100)}% match
              </span>
            )}
          </div>
        </div>

        {/* Product info */}
        <div className="px-3 pt-2 pb-1 flex-1 flex flex-col">
          {/* Brand */}
          {product.brand && (
            <p className="text-xs font-medium mb-0.5" style={{ color: "#007185" }}>
              {product.brand}
            </p>
          )}

          {/* Name */}
          <h3 className="text-sm leading-tight line-clamp-2 text-gray-900 group-hover:text-orange-600 transition-colors mb-1.5">
            {product.name}
          </h3>

          {/* Rating */}
          <div className="flex items-center gap-1.5 mb-1.5">
            {renderStars(product.rating)}
            <span className="text-xs" style={{ color: "#007185" }}>
              {product.rating.toFixed(1)}
            </span>
            {"reviews_count" in product && (product as { reviews_count?: number }).reviews_count != null && (product as { reviews_count?: number }).reviews_count! > 0 && (
              <span className="text-xs" style={{ color: "#007185" }}>
                ({((product as { reviews_count?: number }).reviews_count!).toLocaleString()})
              </span>
            )}
          </div>

          {/* Price */}
          <div className="flex items-baseline gap-2 mb-1">
            <span className="text-lg font-bold text-gray-900">
              <span className="text-sm">₹</span>
              {Math.floor(product.price).toLocaleString("en-IN")}
            </span>
            {originalPrice && originalPrice > product.price && (
              <span className="text-xs text-gray-500 line-through">
                ₹{Math.floor(originalPrice).toLocaleString("en-IN")}
              </span>
            )}
            {discountPercent > 0 && (
              <span className="text-xs text-green-700 font-medium">Save {discountPercent}%</span>
            )}
          </div>

          {/* Free delivery */}
          <p className="text-xs text-green-700 font-medium mb-1">FREE delivery</p>

          {/* Behavior agent: purchase + cart signals */}
          {(purchaseCount > 0 || cartCount > 0) && (
            <div className="flex items-center gap-2 mb-1">
              {purchaseCount > 0 && (
                <span className="flex items-center gap-0.5 text-[10px] text-gray-500">
                  <Users className="h-2.5 w-2.5 text-blue-500" />
                  {purchaseCount} bought
                </span>
              )}
              {cartCount > 0 && (
                <span className="flex items-center gap-0.5 text-[10px] text-gray-500">
                  <Tag className="h-2.5 w-2.5 text-orange-400" />
                  {cartCount} in carts
                </span>
              )}
            </div>
          )}

          {/* Semantic keyword confirmation */}
          {kwMatched.length > 0 && (
            <div className="flex flex-wrap gap-1 mb-1">
              {kwMatched.slice(0, 3).map(kw => (
                <span key={kw} className="text-[9px] bg-blue-50 text-blue-600 border border-blue-100 rounded-sm px-1 py-0.5">
                  ✓ {kw}
                </span>
              ))}
            </div>
          )}

          {/* AI Reason */}
          {showReason && reason && (
            <div className="flex items-start gap-1 mt-1 p-1.5 bg-orange-50 rounded border-l-2 border-orange-400">
              <Sparkles className="h-3 w-3 text-orange-500 flex-shrink-0 mt-0.5" />
              <p className="text-[10px] text-orange-700 leading-tight">{reason}</p>
            </div>
          )}
        </div>
      </Link>

      {/* Add to Cart + Buy Now buttons */}
      <div className="px-3 pb-3 flex flex-col gap-1.5 mt-auto">
        <button
          onClick={handleAddToCart}
          disabled={isAddingToCart}
          className="w-full py-2 text-sm font-medium text-black rounded-full border border-gray-300 transition-all disabled:opacity-60 hover:bg-yellow-100"
          style={{ backgroundColor: isAddingToCart ? "#e6c000" : "#FFD814" }}
        >
          {isAddingToCart ? "Adding..." : "Add to Cart"}
        </button>
        <Link
          href={`/products/${product.id}`}
          className="w-full py-2 text-sm font-medium text-black rounded-full text-center transition-all hover:bg-orange-500"
          style={{ backgroundColor: "#FFA41C" }}
        >
          Buy Now
        </Link>
      </div>
    </div>
  );
}
