"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ShoppingCart, Search, User, Menu, X, Sparkles,
  Bot, LayoutDashboard, Package, LogOut, ChevronDown, MapPin, Store,
  BarChart3, Users, Tag, Activity, TrendingUp
} from "lucide-react";
import { useAuthStore } from "@/store/authStore";
import { useCartStore } from "@/store/cartStore";
import { searchAPI } from "@/lib/api";
import toast from "react-hot-toast";

const CATEGORIES = [
  "Electronics", "Mobiles", "Laptops", "Fashion", "Home Appliances",
  "Books", "Gaming", "Sports", "Smart Devices", "Beauty Products", "Grocery", "Furniture"
];

export function Navbar() {
  const router = useRouter();
  const { user, isAuthenticated, logout } = useAuthStore();
  const { itemCount } = useCartStore();
  const [searchQuery, setSearchQuery] = useState("");
  const [suggestions, setSuggestions] = useState<{ text: string; category: string }[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);

  const isAdmin = isAuthenticated && user?.role === "admin";
  const isSeller = isAuthenticated && user?.role === "seller";
  const isCustomer = !isAdmin && !isSeller;

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    router.push(`/search?q=${encodeURIComponent(searchQuery)}`);
    setShowSuggestions(false);
  };

  const fetchSuggestions = async (query: string) => {
    if (query.length < 2) { setSuggestions([]); return; }
    try {
      const res = await searchAPI.suggestions(query);
      setSuggestions(res.data.suggestions || []);
      setShowSuggestions(true);
    } catch { setSuggestions([]); }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchQuery) fetchSuggestions(searchQuery);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // ── ADMIN NAVBAR ──────────────────────────────────────────────────────────
  if (isAdmin) {
    return (
      <header className="sticky top-0 z-50 w-full">
        <div style={{ backgroundColor: "#1a0535" }} className="py-1.5 px-4 border-b border-violet-900/40">
          <div className="container mx-auto flex items-center gap-4">
            {/* Logo */}
            <Link href="/admin" className="flex items-center gap-2 flex-shrink-0">
              <div className="h-7 w-7 rounded-md flex items-center justify-center bg-violet-600">
                <LayoutDashboard className="h-4 w-4 text-white" />
              </div>
              <span className="text-white font-extrabold text-lg tracking-tight leading-none">
                AI <span className="text-violet-400">Admin</span>
              </span>
            </Link>

            {/* Admin nav links */}
            <nav className="hidden md:flex items-center gap-1 ml-4">
              <Link href="/admin" className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-violet-200 hover:bg-violet-800/40 hover:text-white transition-colors">
                <BarChart3 className="h-3.5 w-3.5" /> Dashboard
              </Link>
              <Link href="/admin/customers" className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-violet-200 hover:bg-violet-800/40 hover:text-white transition-colors">
                <Users className="h-3.5 w-3.5" /> Customers
              </Link>
              <Link href="/admin/pricing" className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-violet-200 hover:bg-violet-800/40 hover:text-white transition-colors">
                <Tag className="h-3.5 w-3.5" /> Pricing
              </Link>
              <Link href="/admin/agents" className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-violet-200 hover:bg-violet-800/40 hover:text-white transition-colors">
                <Bot className="h-3.5 w-3.5" /> AI Agents
              </Link>
            </nav>

            <div className="flex-1" />

            {/* Admin info + logout */}
            <div className="flex items-center gap-2 text-white">
              <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-violet-800/30 border border-violet-700/40">
                <div className="h-6 w-6 rounded-full bg-violet-500/40 flex items-center justify-center">
                  <User className="h-3.5 w-3.5 text-violet-300" />
                </div>
                <div className="text-xs">
                  <p className="text-violet-200 font-medium">{user?.full_name?.split(" ")[0] || user?.username}</p>
                  <p className="text-violet-400 text-[10px]">Platform Owner</p>
                </div>
              </div>
              <button
                onClick={() => { logout(); toast.success("Logged out"); router.push("/"); }}
                className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-violet-300 hover:bg-red-900/30 hover:text-red-300 transition-colors"
              >
                <LogOut className="h-3.5 w-3.5" /> Logout
              </button>
            </div>
          </div>
        </div>
        {/* Admin sub-nav */}
        <div style={{ backgroundColor: "#12022a" }} className="hidden md:block border-b border-violet-900/30">
          <div className="container mx-auto flex items-center gap-1 px-4 py-1">
            <span className="text-[11px] text-violet-500 mr-2">Admin Console</span>
            <div className="h-4 w-px bg-violet-800/50 mx-1" />
            <span className="text-[11px] text-violet-400 flex items-center gap-1">
              <Activity className="h-3 w-3" /> All 6 AI agents active
            </span>
            <div className="h-4 w-px bg-violet-800/50 mx-2" />
            <span className="text-[11px] text-violet-400 flex items-center gap-1">
              <Package className="h-3 w-3" /> 6,700+ products indexed
            </span>
            <div className="flex-1" />
            <span className="text-[11px] text-green-500 flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-green-500 animate-pulse inline-block" /> System Operational
            </span>
          </div>
        </div>
      </header>
    );
  }

  // ── SELLER NAVBAR ─────────────────────────────────────────────────────────
  if (isSeller) {
    return (
      <header className="sticky top-0 z-50 w-full">
        <div style={{ backgroundColor: "#1a0f00" }} className="py-1.5 px-4 border-b border-orange-900/40">
          <div className="container mx-auto flex items-center gap-4">
            {/* Logo */}
            <Link href="/seller" className="flex items-center gap-2 flex-shrink-0">
              <div className="h-7 w-7 rounded-md flex items-center justify-center" style={{ backgroundColor: "#FF9900" }}>
                <Store className="h-4 w-4 text-black" />
              </div>
              <span className="text-white font-extrabold text-lg tracking-tight leading-none">
                AI <span style={{ color: "#FF9900" }}>Seller</span>
              </span>
            </Link>

            {/* Seller nav links */}
            <nav className="hidden md:flex items-center gap-1 ml-4">
              <Link href="/seller" className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-orange-200 hover:bg-orange-800/30 hover:text-white transition-colors">
                <BarChart3 className="h-3.5 w-3.5" /> Dashboard
              </Link>
              <Link href="/seller/products" className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-orange-200 hover:bg-orange-800/30 hover:text-white transition-colors">
                <Package className="h-3.5 w-3.5" /> My Products
              </Link>
              <Link href="/seller/customers" className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-orange-200 hover:bg-orange-800/30 hover:text-white transition-colors">
                <Users className="h-3.5 w-3.5" /> Customers
              </Link>
              <Link href="/seller/pricing" className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-orange-200 hover:bg-orange-800/30 hover:text-white transition-colors">
                <TrendingUp className="h-3.5 w-3.5" /> Pricing AI
              </Link>
            </nav>

            <div className="flex-1" />

            {/* Seller info + logout */}
            <div className="flex items-center gap-2 text-white">
              <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-orange-800/20 border border-orange-700/30">
                <div className="h-6 w-6 rounded-full bg-orange-500/30 flex items-center justify-center">
                  <Store className="h-3.5 w-3.5 text-orange-300" />
                </div>
                <div className="text-xs">
                  <p className="text-orange-200 font-medium">{user?.business_name || user?.full_name?.split(" ")[0] || user?.username}</p>
                  <p className="text-orange-400 text-[10px]">Seller Account</p>
                </div>
              </div>
              <button
                onClick={() => { logout(); toast.success("Logged out"); router.push("/"); }}
                className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-orange-300 hover:bg-red-900/30 hover:text-red-300 transition-colors"
              >
                <LogOut className="h-3.5 w-3.5" /> Logout
              </button>
            </div>
          </div>
        </div>
        {/* Seller sub-bar */}
        <div style={{ backgroundColor: "#110900" }} className="hidden md:block border-b border-orange-900/30">
          <div className="container mx-auto flex items-center gap-1 px-4 py-1">
            <span className="text-[11px] text-orange-500 mr-2">Seller Console</span>
            <div className="h-4 w-px bg-orange-900/50 mx-1" />
            <span className="text-[11px] text-orange-400 flex items-center gap-1">
              <Bot className="h-3 w-3" /> BehaviorAgent + PricingAgent active
            </span>
            <div className="h-4 w-px bg-orange-900/50 mx-2" />
            <span className="text-[11px] text-orange-400 flex items-center gap-1">
              <Activity className="h-3 w-3" /> Real-time analytics
            </span>
            <div className="flex-1" />
            <span className="text-[11px] text-green-500 flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-green-500 animate-pulse inline-block" /> Store Live
            </span>
          </div>
        </div>
      </header>
    );
  }

  // ── CUSTOMER / DEFAULT NAVBAR ─────────────────────────────────────────────
  return (
    <header className="sticky top-0 z-50 w-full">
      {/* ── Top bar (dark navy) ── */}
      <div style={{ backgroundColor: "#131921" }} className="py-1 px-4">
        <div className="container mx-auto flex items-center justify-between">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-1.5 mr-4 flex-shrink-0">
            <div className="h-7 w-7 rounded-md flex items-center justify-center" style={{ backgroundColor: "#FF9900" }}>
              <Bot className="h-4 w-4 text-black" />
            </div>
            <span className="text-white font-extrabold text-lg tracking-tight leading-none">
              AI <span style={{ color: "#FF9900" }}>Shopieee</span>
            </span>
          </Link>

          {/* Deliver to */}
          <div className="hidden md:flex items-center gap-1 text-white cursor-pointer hover:outline hover:outline-1 hover:outline-white rounded px-1 py-0.5">
            <MapPin className="h-3.5 w-3.5 mt-1 text-white" />
            <div className="text-xs">
              <div className="text-gray-300">Deliver to</div>
              <div className="font-bold text-sm">India</div>
            </div>
          </div>

          {/* Search bar */}
          <div className="flex-1 mx-4 max-w-3xl" ref={searchRef}>
            <form onSubmit={handleSearch} className="relative flex">
              <div className="flex flex-1 items-center rounded-l-md bg-white overflow-hidden border-2 border-transparent focus-within:border-orange-400">
                <Search className="ml-3 h-4 w-4 text-gray-500 flex-shrink-0" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onFocus={() => searchQuery && setShowSuggestions(true)}
                  onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                  placeholder="Search — try '5G phone under 20000 with 12GB RAM'"
                  className="flex-1 py-2.5 pl-2 pr-2 text-sm outline-none text-gray-800 placeholder:text-gray-400"
                />
              </div>
              <button
                type="submit"
                className="rounded-r-md px-5 py-2.5 text-sm font-bold text-black transition-colors"
                style={{ backgroundColor: "#FF9900" }}
                onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "#FA8900")}
                onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "#FF9900")}
              >
                <Search className="h-5 w-5" />
              </button>

              {/* Suggestions */}
              <AnimatePresence>
                {showSuggestions && suggestions.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    className="absolute top-full left-0 right-12 mt-1 rounded-b-md border border-gray-200 bg-white shadow-2xl z-50"
                  >
                    {suggestions.map((s, i) => (
                      <button
                        key={i}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-gray-50 text-left"
                        onMouseDown={() => {
                          setSearchQuery(s.text);
                          router.push(`/search?q=${encodeURIComponent(s.text)}`);
                          setShowSuggestions(false);
                        }}
                      >
                        <Search className="h-3.5 w-3.5 text-gray-400 flex-shrink-0" />
                        <span className="flex-1 text-gray-800">{s.text}</span>
                        <span className="text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded">{s.category}</span>
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </form>
          </div>

          {/* Right actions */}
          <div className="flex items-center gap-1 text-white">
            {/* Account */}
            {isAuthenticated ? (
              <div className="relative">
                <button
                  onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                  className="hidden md:flex flex-col items-start px-3 py-1 hover:outline hover:outline-1 hover:outline-white rounded text-xs"
                >
                  <span className="text-gray-300">Hello, {user?.full_name?.split(" ")[0] || user?.username}</span>
                  <span className="font-bold text-sm flex items-center gap-0.5">Account <ChevronDown className="h-3 w-3" /></span>
                </button>
                <AnimatePresence>
                  {isUserMenuOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: -8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      className="absolute right-0 top-full mt-1 w-56 rounded-lg border border-gray-200 bg-white shadow-2xl z-50"
                    >
                      <div className="p-2 space-y-0.5">
                        <Link href="/profile" onClick={() => setIsUserMenuOpen(false)} className="flex items-center gap-3 rounded px-3 py-2 text-sm hover:bg-orange-50 text-gray-800">
                          <User className="h-4 w-4 text-gray-500" /> My Profile
                        </Link>
                        <Link href="/orders" onClick={() => setIsUserMenuOpen(false)} className="flex items-center gap-3 rounded px-3 py-2 text-sm hover:bg-orange-50 text-gray-800">
                          <Package className="h-4 w-4 text-gray-500" /> Returns & Orders
                        </Link>
                        <hr className="my-1 border-gray-200" />
                        <button
                          onClick={() => { logout(); setIsUserMenuOpen(false); toast.success("Logged out"); router.push("/"); }}
                          className="w-full flex items-center gap-3 rounded px-3 py-2 text-sm hover:bg-red-50 text-red-600"
                        >
                          <LogOut className="h-4 w-4" /> Logout
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <Link
                href="/auth/login"
                className="hidden md:flex flex-col items-start px-3 py-1 hover:outline hover:outline-1 hover:outline-white rounded text-xs"
              >
                <span className="text-gray-300">Hello, sign in</span>
                <span className="font-bold text-sm flex items-center gap-0.5">Account <ChevronDown className="h-3 w-3" /></span>
              </Link>
            )}

            {/* Returns & Orders */}
            <Link href="/orders" className="hidden md:flex flex-col items-start px-3 py-1 hover:outline hover:outline-1 hover:outline-white rounded text-xs">
              <span className="text-gray-300">Returns</span>
              <span className="font-bold text-sm">& Orders</span>
            </Link>

            {/* Cart */}
            <Link href="/cart" className="flex items-end gap-1 px-3 py-1 hover:outline hover:outline-1 hover:outline-white rounded relative">
              <div className="relative">
                <ShoppingCart className="h-8 w-8 text-white" />
                {itemCount > 0 && (
                  <span className="absolute -top-1 left-4 text-xs font-bold" style={{ color: "#FF9900" }}>
                    {itemCount > 99 ? "99+" : itemCount}
                  </span>
                )}
              </div>
              <span className="font-bold text-sm pb-0.5">Cart</span>
            </Link>

            <button onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)} className="md:hidden p-2">
              {isMobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* ── Category nav bar ── */}
      <div style={{ backgroundColor: "#232F3E" }} className="hidden md:block">
        <div className="container mx-auto flex items-center gap-0 overflow-x-auto px-4 py-1 scrollbar-hide">
          <Link
            href="/products"
            className="whitespace-nowrap flex items-center gap-1 px-3 py-1.5 text-xs font-bold text-white hover:outline hover:outline-1 hover:outline-white rounded transition-all"
          >
            <Menu className="h-3.5 w-3.5" /> All
          </Link>
          {CATEGORIES.map((cat) => (
            <Link
              key={cat}
              href={`/products?category=${cat}`}
              className="whitespace-nowrap px-3 py-1.5 text-xs font-medium text-white hover:outline hover:outline-1 hover:outline-white rounded transition-all"
            >
              {cat}
            </Link>
          ))}
        </div>
      </div>

      {/* ── AI banner ── */}
      <div style={{ backgroundColor: "#37475A" }} className="py-1 text-center hidden md:block">
        <p className="text-xs text-white">
          <Sparkles className="inline h-3 w-3 mr-1 text-orange-400" />
          <strong className="text-orange-400">AI Shopieee</strong> — No filters! Just describe what you want in the search bar. Our 6 AI agents find the perfect product for you.
          <Sparkles className="inline h-3 w-3 ml-1 text-orange-400" />
        </p>
      </div>

      {/* ── Mobile menu ── */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            style={{ backgroundColor: "#232F3E" }}
            className="md:hidden overflow-hidden"
          >
            <div className="flex flex-col p-4 gap-2">
              {!isAuthenticated ? (
                <div className="flex gap-2 mb-2">
                  <Link href="/auth/login" className="flex-1 text-center rounded py-2 text-sm font-medium text-white border border-gray-500">Login</Link>
                  <Link href="/auth/register" className="flex-1 text-center rounded py-2 text-sm font-medium text-black" style={{ backgroundColor: "#FF9900" }}>Sign Up</Link>
                </div>
              ) : (
                <div className="mb-2 text-white text-sm font-medium">Hello, {user?.full_name?.split(" ")[0] || user?.username}</div>
              )}
              {CATEGORIES.map((cat) => (
                <Link
                  key={cat}
                  href={`/products?category=${cat}`}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="text-white text-sm py-1.5 border-b border-gray-600"
                >
                  {cat}
                </Link>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
