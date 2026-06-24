"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Store, Mail, Lock, Eye, EyeOff, User, Building2 } from "lucide-react";
import { authAPI } from "@/lib/api";
import { useAuthStore } from "@/store/authStore";
import toast from "react-hot-toast";

export default function SellerRegisterPage() {
  const router = useRouter();
  const { setAuth } = useAuthStore();
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [form, setForm] = useState({
    email: "", username: "", full_name: "",
    password: "", business_name: "", business_description: "",
  });

  const set = (key: string, val: string) => setForm((f) => ({ ...f, [key]: val }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      const res = await authAPI.registerSeller({
        email: form.email,
        username: form.username,
        full_name: form.full_name,
        password: form.password,
        business_name: form.business_name,
        business_description: form.business_description,
      });
      setAuth(res.data.user, res.data.access_token);
      toast.success("Seller account created! Welcome to AI Shopieee.");
      router.push("/seller");
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail || "Registration failed";
      toast.error(msg);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-orange-900/10 to-slate-900 flex items-center justify-center p-4">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md">

        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-500 to-amber-600 shadow-lg shadow-orange-500/30 mb-4">
            <Store className="h-7 w-7 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-white">Open Your Store</h1>
          <p className="text-slate-400 text-sm mt-1">Register as a Seller on AI Shopieee</p>
        </div>

        <div className="rounded-2xl border border-slate-700/50 bg-slate-800/60 backdrop-blur p-6">
          <form onSubmit={handleSubmit} className="space-y-4">

            {/* Business name */}
            <div>
              <label className="text-sm font-medium text-slate-300 mb-1.5 block">Business / Store Name <span className="text-orange-400">*</span></label>
              <div className="relative">
                <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input type="text" value={form.business_name} onChange={(e) => set("business_name", e.target.value)}
                  placeholder="e.g. TechGadgets Store"
                  className="w-full rounded-xl border border-slate-700 bg-slate-900/50 pl-10 pr-4 py-3 text-sm text-white placeholder:text-slate-500 outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500/50 transition-all"
                  required />
              </div>
            </div>

            {/* Full name */}
            <div>
              <label className="text-sm font-medium text-slate-300 mb-1.5 block">Your Full Name</label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input type="text" value={form.full_name} onChange={(e) => set("full_name", e.target.value)}
                  placeholder="Full name"
                  className="w-full rounded-xl border border-slate-700 bg-slate-900/50 pl-10 pr-4 py-3 text-sm text-white placeholder:text-slate-500 outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500/50 transition-all" />
              </div>
            </div>

            {/* Username + email in grid */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-sm font-medium text-slate-300 mb-1.5 block">Username <span className="text-orange-400">*</span></label>
                <input type="text" value={form.username} onChange={(e) => set("username", e.target.value)}
                  placeholder="seller_handle"
                  className="w-full rounded-xl border border-slate-700 bg-slate-900/50 px-4 py-3 text-sm text-white placeholder:text-slate-500 outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500/50 transition-all"
                  required />
              </div>
              <div>
                <label className="text-sm font-medium text-slate-300 mb-1.5 block">Email <span className="text-orange-400">*</span></label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input type="email" value={form.email} onChange={(e) => set("email", e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-slate-700 bg-slate-900/50 pl-9 pr-4 py-3 text-sm text-white placeholder:text-slate-500 outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500/50 transition-all"
                    required />
                </div>
              </div>
            </div>

            {/* Password */}
            <div>
              <label className="text-sm font-medium text-slate-300 mb-1.5 block">Password <span className="text-orange-400">*</span></label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input type={showPassword ? "text" : "password"} value={form.password} onChange={(e) => set("password", e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-slate-700 bg-slate-900/50 pl-10 pr-10 py-3 text-sm text-white placeholder:text-slate-500 outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500/50 transition-all"
                  required />
                <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200">
                  {showPassword ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {/* Business description */}
            <div>
              <label className="text-sm font-medium text-slate-300 mb-1.5 block">Store Description <span className="text-slate-500">(optional)</span></label>
              <textarea value={form.business_description} onChange={(e) => set("business_description", e.target.value)}
                placeholder="What do you sell? e.g. Premium electronics and gadgets at competitive prices"
                rows={2}
                className="w-full rounded-xl border border-slate-700 bg-slate-900/50 px-4 py-3 text-sm text-white placeholder:text-slate-500 outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500/50 transition-all resize-none" />
            </div>

            <button type="submit" disabled={isLoading}
              className="w-full rounded-xl bg-gradient-to-r from-orange-500 to-amber-600 py-3 font-semibold text-white hover:from-orange-600 hover:to-amber-700 disabled:opacity-50 transition-all shadow-lg shadow-orange-500/20">
              {isLoading ? "Creating store…" : "Create Seller Account"}
            </button>
          </form>

          <p className="text-center text-sm text-slate-400 mt-4">
            Already have an account?{" "}
            <Link href="/auth/login" className="text-orange-400 hover:text-orange-300 font-medium">Sign in</Link>
          </p>
        </div>

        <p className="text-center text-xs text-slate-500 mt-4">
          MTech AIML Dissertation — Multi-Agent AI E-Commerce Platform
        </p>
      </motion.div>
    </div>
  );
}
