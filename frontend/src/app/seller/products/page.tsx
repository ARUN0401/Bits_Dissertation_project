"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import {
  Package, Search, Star, Activity, TrendingUp, ArrowLeft,
  ChevronLeft, ChevronRight as ChevronRightIcon, Plus, X,
  Upload, Tag, DollarSign, Layers, CheckCircle2, AlertCircle
} from "lucide-react";
import Link from "next/link";
import { sellerAPI } from "@/lib/api";
import { Navbar } from "@/components/layout/Navbar";
import toast from "react-hot-toast";

const CATEGORIES = [
  "Electronics", "Mobiles", "Laptops", "Fashion", "Home Appliances",
  "Books", "Gaming", "Sports", "Smart Devices", "Beauty Products",
  "Grocery", "Furniture", "Tablets", "Audio", "Cameras", "Health",
  "Kitchen", "Toys", "Office", "Outdoor",
];

interface ProductForm {
  name: string;
  brand: string;
  category: string;
  description: string;
  price: string;
  original_price: string;
  inventory_count: string;
  image_url: string;
  tags: string;
  spec_key: string;
  spec_val: string;
  specifications: Record<string, string>;
}

const EMPTY_FORM: ProductForm = {
  name: "", brand: "", category: "Electronics", description: "",
  price: "", original_price: "", inventory_count: "50",
  image_url: "", tags: "", spec_key: "", spec_val: "", specifications: {},
};

export default function SellerProductsPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<ProductForm>(EMPTY_FORM);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["seller-products", page],
    queryFn: () => sellerAPI.products({ page, page_size: 20 }).then((r) => r.data),
    refetchInterval: 30000,
  });

  const products = data?.products || [];
  const filtered = search
    ? products.filter((p: { name: string; category: string; brand: string }) =>
        p.name.toLowerCase().includes(search.toLowerCase()) ||
        p.category.toLowerCase().includes(search.toLowerCase()) ||
        (p.brand || "").toLowerCase().includes(search.toLowerCase())
      )
    : products;

  const set = (key: keyof ProductForm, val: string) =>
    setForm((f) => ({ ...f, [key]: val }));

  const addSpec = () => {
    if (!form.spec_key.trim() || !form.spec_val.trim()) return;
    setForm((f) => ({
      ...f,
      specifications: { ...f.specifications, [f.spec_key.trim()]: f.spec_val.trim() },
      spec_key: "",
      spec_val: "",
    }));
  };

  const removeSpec = (key: string) =>
    setForm((f) => {
      const specs = { ...f.specifications };
      delete specs[key];
      return { ...f, specifications: specs };
    });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name || !form.price || !form.category) {
      toast.error("Name, price and category are required");
      return;
    }
    const priceNum = parseFloat(form.price);
    if (isNaN(priceNum) || priceNum <= 0) {
      toast.error("Enter a valid price");
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        name: form.name.trim(),
        brand: form.brand.trim() || undefined,
        category: form.category,
        description: form.description.trim() || undefined,
        price: priceNum,
        original_price: form.original_price ? parseFloat(form.original_price) : undefined,
        inventory_count: parseInt(form.inventory_count) || 50,
        image_url: form.image_url.trim() || undefined,
        tags: form.tags ? form.tags.split(",").map((t) => t.trim()).filter(Boolean) : [],
        specifications: form.specifications,
      };
      const res = await sellerAPI.addProduct(payload);
      toast.success(res.data.message || "Product added successfully!");
      setShowModal(false);
      setForm(EMPTY_FORM);
      queryClient.invalidateQueries({ queryKey: ["seller-products"] });
      queryClient.invalidateQueries({ queryKey: ["seller-dashboard"] });
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail || "Failed to add product";
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="container mx-auto px-4 py-8">

        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <Link href="/seller" className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors">
            <ArrowLeft className="h-4 w-4" /> Seller Dashboard
          </Link>
          <span className="text-muted-foreground">/</span>
          <span className="text-sm font-medium">My Products</span>
        </div>

        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-orange-500/20 border border-orange-500/30 flex items-center justify-center">
              <Package className="h-5 w-5 text-orange-400" />
            </div>
            <div>
              <h1 className="text-xl font-bold">My Products</h1>
              <p className="text-sm text-muted-foreground">{data?.total ?? 0} listings in your store</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {/* Search */}
            <div className="relative w-56">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search products…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-2 rounded-xl border border-border bg-card text-sm outline-none focus:border-orange-500 transition-colors"
              />
            </div>
            {/* Add Product Button */}
            <button
              onClick={() => setShowModal(true)}
              className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 to-amber-600 px-4 py-2 text-sm font-semibold text-white hover:from-orange-600 hover:to-amber-700 transition-all shadow-lg shadow-orange-500/20"
            >
              <Plus className="h-4 w-4" /> Add Product
            </button>
          </div>
        </div>

        {isLoading ? (
          <div className="space-y-3">
            {[...Array(8)].map((_, i) => <div key={i} className="h-16 skeleton rounded-xl" />)}
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-orange-500/30 bg-orange-500/5 p-16 flex flex-col items-center">
            <Package className="h-14 w-14 mb-4 text-orange-500/30" />
            <p className="text-lg font-semibold mb-2">No products yet</p>
            <p className="text-sm text-muted-foreground text-center max-w-sm mb-6">
              Your store is empty! Click "Add Product" to list your first item.
            </p>
            <button
              onClick={() => setShowModal(true)}
              className="flex items-center gap-2 rounded-xl bg-orange-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-orange-600 transition-colors"
            >
              <Plus className="h-4 w-4" /> Add Your First Product
            </button>
          </div>
        ) : (
          <>
            <div className="rounded-2xl border border-border/60 bg-card overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border/60 bg-muted/30">
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Product</th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Category</th>
                    <th className="px-4 py-3 text-right font-medium text-muted-foreground">Price</th>
                    <th className="px-4 py-3 text-right font-medium text-muted-foreground">Stock</th>
                    <th className="px-4 py-3 text-right font-medium text-muted-foreground">Rating</th>
                    <th className="px-4 py-3 text-right font-medium text-muted-foreground">Interactions</th>
                    <th className="px-4 py-3 text-center font-medium text-muted-foreground">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/40">
                  {filtered.map((p: {
                    id: number; name: string; brand: string; category: string;
                    price: number; original_price: number | null; inventory_count: number;
                    rating: number; reviews_count: number; interactions: number;
                    is_active: boolean; is_featured: boolean; image_url: string;
                  }) => (
                    <motion.tr
                      key={p.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="hover:bg-muted/20 transition-colors"
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          {p.image_url ? (
                            <img src={p.image_url} alt={p.name} className="h-9 w-9 rounded-lg object-cover bg-muted flex-shrink-0" />
                          ) : (
                            <div className="h-9 w-9 rounded-lg bg-muted flex items-center justify-center flex-shrink-0">
                              <Package className="h-4 w-4 text-muted-foreground" />
                            </div>
                          )}
                          <div>
                            <p className="font-medium truncate max-w-[220px]">{p.name}</p>
                            <p className="text-xs text-muted-foreground">{p.brand || "—"}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className="rounded-full bg-muted px-2 py-0.5 text-xs">{p.category}</span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <p className="font-semibold">₹{p.price.toLocaleString("en-IN")}</p>
                        {p.original_price && p.original_price > p.price && (
                          <p className="text-[10px] text-muted-foreground line-through">₹{p.original_price.toLocaleString("en-IN")}</p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <span className={`text-sm font-medium ${p.inventory_count < 10 ? "text-red-400" : p.inventory_count < 30 ? "text-amber-400" : "text-green-400"}`}>
                          {p.inventory_count}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <span className="flex items-center justify-end gap-1 text-amber-400">
                          <Star className="h-3 w-3 fill-amber-400" />
                          <span className="text-xs">{(p.rating || 0).toFixed(1)} ({p.reviews_count})</span>
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Activity className="h-3 w-3 text-blue-400" />
                          <span className="font-medium text-blue-400">{p.interactions}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <div className="flex justify-center gap-1 flex-wrap">
                          <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${p.is_active ? "bg-green-500/15 text-green-400" : "bg-red-500/15 text-red-400"}`}>
                            {p.is_active ? "Active" : "Inactive"}
                          </span>
                          {p.is_featured && (
                            <span className="text-[10px] px-2 py-0.5 rounded-full font-medium bg-amber-500/15 text-amber-400">Featured</span>
                          )}
                        </div>
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {(data?.pages ?? 1) > 1 && (
              <div className="flex items-center justify-between mt-4">
                <p className="text-sm text-muted-foreground">
                  Page {data?.page} of {data?.pages} · {data?.total} products
                </p>
                <div className="flex gap-2">
                  <button
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page <= 1}
                    className="flex items-center gap-1 rounded-lg border border-border px-3 py-1.5 text-sm hover:bg-muted transition-colors disabled:opacity-40"
                  >
                    <ChevronLeft className="h-4 w-4" /> Prev
                  </button>
                  <button
                    onClick={() => setPage((p) => p + 1)}
                    disabled={page >= (data?.pages ?? 1)}
                    className="flex items-center gap-1 rounded-lg border border-border px-3 py-1.5 text-sm hover:bg-muted transition-colors disabled:opacity-40"
                  >
                    Next <ChevronRightIcon className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}

        {/* Demand hint */}
        <div className="mt-6 rounded-xl border border-blue-500/20 bg-blue-500/5 p-4 flex gap-3">
          <TrendingUp className="h-5 w-5 text-blue-400 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-muted-foreground">
            <strong className="text-blue-400">Interactions</strong> count includes all views, cart adds, and purchases by customers on your products.
            High interaction products get elevated demand scores in the <strong className="text-orange-400">DynamicPricingAgent</strong>.
            Visit <Link href="/seller/pricing" className="text-orange-400 underline">Pricing Intelligence</Link> to see AI price recommendations.
          </p>
        </div>
      </div>

      {/* ── Add Product Modal ── */}
      <AnimatePresence>
        {showModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
            onClick={(e) => { if (e.target === e.currentTarget) setShowModal(false); }}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-700/60 bg-slate-900 shadow-2xl"
            >
              {/* Modal header */}
              <div className="flex items-center justify-between border-b border-slate-700/60 px-6 py-4">
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 rounded-xl bg-orange-500/20 border border-orange-500/30 flex items-center justify-center">
                    <Plus className="h-5 w-5 text-orange-400" />
                  </div>
                  <div>
                    <h2 className="font-bold text-white">Add New Product</h2>
                    <p className="text-xs text-slate-400">Goes live immediately + indexed by AI search</p>
                  </div>
                </div>
                <button onClick={() => setShowModal(false)} className="rounded-lg p-1.5 hover:bg-slate-800 text-slate-400 hover:text-white transition-colors">
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="p-6 space-y-5">

                {/* Name + Brand */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-medium text-slate-300 mb-1.5 block">
                      Product Name <span className="text-orange-400">*</span>
                    </label>
                    <input
                      type="text" value={form.name} onChange={(e) => set("name", e.target.value)}
                      placeholder="e.g. Sony WH-1000XM5 Headphones"
                      className="w-full rounded-xl border border-slate-700 bg-slate-800/60 px-4 py-2.5 text-sm text-white placeholder:text-slate-500 outline-none focus:border-orange-500 transition-colors"
                      required
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-300 mb-1.5 block">Brand</label>
                    <input
                      type="text" value={form.brand} onChange={(e) => set("brand", e.target.value)}
                      placeholder="e.g. Sony"
                      className="w-full rounded-xl border border-slate-700 bg-slate-800/60 px-4 py-2.5 text-sm text-white placeholder:text-slate-500 outline-none focus:border-orange-500 transition-colors"
                    />
                  </div>
                </div>

                {/* Category */}
                <div>
                  <label className="text-xs font-medium text-slate-300 mb-1.5 flex items-center gap-1.5 block">
                    <Layers className="h-3.5 w-3.5" /> Category <span className="text-orange-400">*</span>
                  </label>
                  <select
                    value={form.category} onChange={(e) => set("category", e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-slate-800/60 px-4 py-2.5 text-sm text-white outline-none focus:border-orange-500 transition-colors"
                  >
                    {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>

                {/* Description */}
                <div>
                  <label className="text-xs font-medium text-slate-300 mb-1.5 block">Description</label>
                  <textarea
                    value={form.description} onChange={(e) => set("description", e.target.value)}
                    placeholder="Describe your product — features, use cases, warranty..."
                    rows={3}
                    className="w-full rounded-xl border border-slate-700 bg-slate-800/60 px-4 py-2.5 text-sm text-white placeholder:text-slate-500 outline-none focus:border-orange-500 transition-colors resize-none"
                  />
                </div>

                {/* Price + Original Price + Stock */}
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <label className="text-xs font-medium text-slate-300 mb-1.5 flex items-center gap-1.5 block">
                      <DollarSign className="h-3.5 w-3.5" /> Selling Price (₹) <span className="text-orange-400">*</span>
                    </label>
                    <input
                      type="number" min="1" step="0.01" value={form.price}
                      onChange={(e) => set("price", e.target.value)}
                      placeholder="e.g. 29999"
                      className="w-full rounded-xl border border-slate-700 bg-slate-800/60 px-4 py-2.5 text-sm text-white placeholder:text-slate-500 outline-none focus:border-orange-500 transition-colors"
                      required
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-300 mb-1.5 block">MRP / Original (₹)</label>
                    <input
                      type="number" min="1" step="0.01" value={form.original_price}
                      onChange={(e) => set("original_price", e.target.value)}
                      placeholder="e.g. 34999"
                      className="w-full rounded-xl border border-slate-700 bg-slate-800/60 px-4 py-2.5 text-sm text-white placeholder:text-slate-500 outline-none focus:border-orange-500 transition-colors"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-300 mb-1.5 block">Stock Count</label>
                    <input
                      type="number" min="0" value={form.inventory_count}
                      onChange={(e) => set("inventory_count", e.target.value)}
                      className="w-full rounded-xl border border-slate-700 bg-slate-800/60 px-4 py-2.5 text-sm text-white placeholder:text-slate-500 outline-none focus:border-orange-500 transition-colors"
                    />
                  </div>
                </div>

                {/* Image URL */}
                <div>
                  <label className="text-xs font-medium text-slate-300 mb-1.5 flex items-center gap-1.5 block">
                    <Upload className="h-3.5 w-3.5" /> Image URL
                    <span className="text-slate-500 font-normal">(leave blank for auto-generated)</span>
                  </label>
                  <input
                    type="url" value={form.image_url} onChange={(e) => set("image_url", e.target.value)}
                    placeholder="https://example.com/product-image.jpg"
                    className="w-full rounded-xl border border-slate-700 bg-slate-800/60 px-4 py-2.5 text-sm text-white placeholder:text-slate-500 outline-none focus:border-orange-500 transition-colors"
                  />
                </div>

                {/* Tags */}
                <div>
                  <label className="text-xs font-medium text-slate-300 mb-1.5 flex items-center gap-1.5 block">
                    <Tag className="h-3.5 w-3.5" /> Tags
                    <span className="text-slate-500 font-normal">(comma-separated, improves AI search)</span>
                  </label>
                  <input
                    type="text" value={form.tags} onChange={(e) => set("tags", e.target.value)}
                    placeholder="e.g. wireless, noise-cancelling, premium audio"
                    className="w-full rounded-xl border border-slate-700 bg-slate-800/60 px-4 py-2.5 text-sm text-white placeholder:text-slate-500 outline-none focus:border-orange-500 transition-colors"
                  />
                </div>

                {/* Specifications */}
                <div>
                  <label className="text-xs font-medium text-slate-300 mb-1.5 block">
                    Specifications <span className="text-slate-500 font-normal">(key-value pairs)</span>
                  </label>
                  <div className="flex gap-2 mb-2">
                    <input
                      type="text" value={form.spec_key} onChange={(e) => set("spec_key", e.target.value)}
                      placeholder="e.g. Battery Life"
                      className="flex-1 rounded-xl border border-slate-700 bg-slate-800/60 px-3 py-2 text-sm text-white placeholder:text-slate-500 outline-none focus:border-orange-500 transition-colors"
                      onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addSpec())}
                    />
                    <input
                      type="text" value={form.spec_val} onChange={(e) => set("spec_val", e.target.value)}
                      placeholder="e.g. 30 hours"
                      className="flex-1 rounded-xl border border-slate-700 bg-slate-800/60 px-3 py-2 text-sm text-white placeholder:text-slate-500 outline-none focus:border-orange-500 transition-colors"
                      onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addSpec())}
                    />
                    <button
                      type="button" onClick={addSpec}
                      className="rounded-xl bg-slate-700 hover:bg-slate-600 px-3 py-2 text-sm text-white transition-colors"
                    >
                      Add
                    </button>
                  </div>
                  {Object.keys(form.specifications).length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {Object.entries(form.specifications).map(([k, v]) => (
                        <span key={k} className="flex items-center gap-1.5 rounded-lg bg-slate-800 border border-slate-700 px-2 py-1 text-xs text-slate-300">
                          <span className="text-orange-400 font-medium">{k}:</span> {v}
                          <button type="button" onClick={() => removeSpec(k)} className="text-slate-500 hover:text-red-400 transition-colors">
                            <X className="h-3 w-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* AI indexing notice */}
                <div className="rounded-xl border border-violet-500/25 bg-violet-500/5 p-3 flex gap-3">
                  <CheckCircle2 className="h-4 w-4 text-violet-400 flex-shrink-0 mt-0.5" />
                  <p className="text-xs text-slate-400">
                    Your product will be <strong className="text-violet-400">instantly indexed</strong> in ChromaDB — customers can find it via AI semantic search immediately after adding.
                    It also appears in your <strong className="text-orange-400">Pricing Intelligence</strong> and <strong className="text-blue-400">Customer Analytics</strong>.
                  </p>
                </div>

                {/* Buttons */}
                <div className="flex gap-3 pt-1">
                  <button
                    type="button" onClick={() => setShowModal(false)}
                    className="flex-1 rounded-xl border border-slate-700 bg-slate-800 py-3 text-sm font-semibold text-slate-300 hover:bg-slate-700 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit" disabled={isSubmitting}
                    className="flex-2 flex-1 rounded-xl bg-gradient-to-r from-orange-500 to-amber-600 py-3 text-sm font-semibold text-white hover:from-orange-600 hover:to-amber-700 disabled:opacity-50 transition-all shadow-lg shadow-orange-500/20 flex items-center justify-center gap-2"
                  >
                    {isSubmitting ? (
                      <>
                        <div className="h-4 w-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                        Adding Product…
                      </>
                    ) : (
                      <>
                        <AlertCircle className="h-4 w-4" /> Publish to Store
                      </>
                    )}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
