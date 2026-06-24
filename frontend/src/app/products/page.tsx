"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Sparkles, Search } from "lucide-react";
import Link from "next/link";
import { productsAPI } from "@/lib/api";
import { ProductCard } from "@/components/products/ProductCard";
import { SkeletonGrid } from "@/components/ui/SkeletonCard";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Product } from "@/types";

const SORT_OPTIONS = [
  { value: "popularity_score", label: "Featured" },
  { value: "price_asc", label: "Price: Low to High" },
  { value: "price_desc", label: "Price: High to Low" },
  { value: "rating", label: "Avg. Customer Review" },
  { value: "discount_percent", label: "Biggest Discount" },
  { value: "created_at", label: "Newest Arrivals" },
];

const CATEGORIES = [
  "Electronics", "Mobiles", "Laptops", "Fashion", "Home Appliances",
  "Books", "Gaming", "Sports", "Smart Devices", "Beauty Products", "Grocery", "Furniture"
];

export default function ProductsPage() {
  const searchParams = useSearchParams();
  const [page, setPage] = useState(1);
  const [sortKey, setSortKey] = useState("popularity_score");

  const category = searchParams.get("category") || undefined;
  const brand = searchParams.get("brand") || undefined;
  const isFeatured = searchParams.get("is_featured") === "true" ? true : undefined;
  const isTrending = searchParams.get("is_trending") === "true" ? true : undefined;

  const getSortParams = () => {
    if (sortKey === "price_asc") return { sort_by: "price", sort_order: "asc" };
    if (sortKey === "price_desc") return { sort_by: "price", sort_order: "desc" };
    return { sort_by: sortKey, sort_order: "desc" };
  };

  const { data, isLoading } = useQuery({
    queryKey: ["products", { category, brand, isFeatured, isTrending, sortKey, page }],
    queryFn: () =>
      productsAPI
        .list({
          category, brand,
          is_featured: isFeatured,
          is_trending: isTrending,
          ...getSortParams(),
          page,
          page_size: 24,
        })
        .then((r) => r.data),
  });

  const pageTitle = category
    ? category
    : isFeatured
    ? "Featured Products"
    : isTrending
    ? "Trending Products"
    : "All Products";

  return (
    <div className="min-h-screen" style={{ backgroundColor: "#F3F3F3" }}>
      <Navbar />

      {/* Breadcrumb */}
      <div className="bg-white border-b border-gray-200 py-2 px-4">
        <div className="container mx-auto text-xs text-gray-500">
          <Link href="/" className="hover:text-orange-500">Home</Link>
          {" › "}
          {category ? (
            <><Link href="/products" className="hover:text-orange-500">Products</Link> {" › "} <span className="text-gray-900">{category}</span></>
          ) : (
            <span className="text-gray-900">{pageTitle}</span>
          )}
        </div>
      </div>

      <div className="container mx-auto px-4 py-4">
        {/* AI Search prompt banner */}
        <div className="bg-white border border-orange-200 rounded p-3 mb-4 flex items-start gap-3">
          <Sparkles className="h-5 w-5 text-orange-500 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-gray-900">
              No filters needed — our AI understands your requirements!
            </p>
            <p className="text-xs text-gray-500 mt-0.5">
              Try searching: <span className="text-orange-600 font-medium cursor-pointer hover:underline">"5G phone under 20000 with 12GB RAM"</span>
              {" · "}<span className="text-orange-600 font-medium cursor-pointer hover:underline">"laptop for ML with RTX GPU under 80000"</span>
              {" · "}<span className="text-orange-600 font-medium cursor-pointer hover:underline">"4K TV under 50000 rated above 4 stars"</span>
            </p>
          </div>
        </div>

        <div className="flex gap-4">
          {/* Left: Category sidebar (Amazon-style) */}
          <div className="hidden lg:block w-56 flex-shrink-0">
            <div className="bg-white border border-gray-200 rounded p-3">
              <h3 className="font-bold text-sm text-gray-900 mb-3">Department</h3>
              <ul className="space-y-1">
                <li>
                  <Link
                    href="/products"
                    className={`block text-sm px-2 py-1 rounded transition-colors ${!category ? "font-bold text-orange-600" : "text-gray-700 hover:text-orange-500"}`}
                  >
                    All Products
                  </Link>
                </li>
                {CATEGORIES.map((cat) => (
                  <li key={cat}>
                    <Link
                      href={`/products?category=${cat}`}
                      className={`block text-sm px-2 py-1 rounded transition-colors ${category === cat ? "font-bold text-orange-600" : "text-gray-700 hover:text-orange-500"}`}
                    >
                      {cat}
                    </Link>
                  </li>
                ))}
              </ul>

              <hr className="my-3 border-gray-200" />

              <h3 className="font-bold text-sm text-gray-900 mb-2">AI Search Tips</h3>
              <div className="space-y-2">
                {[
                  "under ₹20,000",
                  "with 5G",
                  "rated 4 stars+",
                  "sort by price",
                  "with 12GB RAM",
                ].map((tip) => (
                  <Link
                    key={tip}
                    href={`/search?q=${category ? category + " " : ""}${tip}`}
                    className="flex items-center gap-1.5 text-xs text-orange-600 hover:underline"
                  >
                    <Search className="h-3 w-3" /> {category} {tip}
                  </Link>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Products */}
          <div className="flex-1 min-w-0">
            {/* Results header */}
            <div className="bg-white border border-gray-200 rounded px-4 py-2 mb-4 flex items-center justify-between">
              <div>
                <span className="text-lg font-normal text-gray-900">{pageTitle}</span>
                {data && (
                  <span className="text-sm text-gray-500 ml-2">
                    {((page - 1) * 24 + 1).toLocaleString()}-{Math.min(page * 24, data.total).toLocaleString()} of{" "}
                    <span className="font-medium text-gray-900">{data.total.toLocaleString()}</span> results
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm text-gray-600">Sort by:</span>
                <select
                  value={sortKey}
                  onChange={(e) => { setSortKey(e.target.value); setPage(1); }}
                  className="border border-gray-300 rounded px-3 py-1.5 text-sm outline-none focus:border-orange-400"
                >
                  {SORT_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Product grid */}
            {isLoading ? (
              <SkeletonGrid count={24} />
            ) : (
              <>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
                  {((data?.products as Product[]) || []).map((product, i) => (
                    <motion.div
                      key={product.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: i * 0.015 }}
                    >
                      <ProductCard product={product} />
                    </motion.div>
                  ))}
                </div>

                {/* No results */}
                {data?.products?.length === 0 && (
                  <div className="bg-white border border-gray-200 rounded p-12 text-center">
                    <Search className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                    <p className="text-lg font-medium text-gray-800 mb-1">No results found</p>
                    <p className="text-sm text-gray-500 mb-4">Try using our AI search to describe what you need</p>
                    <Link href="/search?q=" className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium text-white" style={{ backgroundColor: "#FF9900" }}>
                      <Sparkles className="h-4 w-4" /> Try AI Search
                    </Link>
                  </div>
                )}

                {/* Pagination */}
                {data && data.total_pages > 1 && (
                  <div className="mt-8 flex items-center justify-center gap-1">
                    <button
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      disabled={page === 1}
                      className="px-3 py-1.5 border border-gray-300 rounded text-sm text-gray-700 disabled:opacity-40 hover:border-orange-400 transition-colors"
                    >
                      ← Previous
                    </button>
                    {Array.from({ length: Math.min(data.total_pages, 7) }, (_, i) => {
                      const p = i + 1;
                      return (
                        <button
                          key={p}
                          onClick={() => setPage(p)}
                          className="h-8 w-8 text-sm font-medium rounded border transition-colors"
                          style={p === page ? { backgroundColor: "#FF9900", borderColor: "#FF9900", color: "black" } : { borderColor: "#D0D0D0", color: "#333" }}
                        >
                          {p}
                        </button>
                      );
                    })}
                    <button
                      onClick={() => setPage((p) => Math.min(data.total_pages, p + 1))}
                      disabled={page === data.total_pages}
                      className="px-3 py-1.5 border border-gray-300 rounded text-sm text-gray-700 disabled:opacity-40 hover:border-orange-400 transition-colors"
                    >
                      Next →
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}
