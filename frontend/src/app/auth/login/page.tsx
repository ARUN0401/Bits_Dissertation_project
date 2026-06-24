"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Bot, Mail, Lock, Eye, EyeOff, ShoppingBag, Store, Shield } from "lucide-react";
import { authAPI } from "@/lib/api";
import { useAuthStore } from "@/store/authStore";
import toast from "react-hot-toast";

const DEMO_PORTALS = [
  {
    role: "customer" as const,
    label: "Customer",
    sublabel: "Shop & Browse",
    icon: ShoppingBag,
    color: "from-blue-600/20 to-blue-500/10",
    border: "border-blue-500/30 hover:border-blue-500/60",
    text: "text-blue-300",
    dot: "bg-blue-500",
    redirect: "/",
  },
  {
    role: "seller" as const,
    label: "GameZone Pro",
    sublabel: "Seller Dashboard",
    icon: Store,
    color: "from-orange-600/20 to-orange-500/10",
    border: "border-orange-500/30 hover:border-orange-500/60",
    text: "text-orange-300",
    dot: "bg-orange-500",
    redirect: "/seller",
  },
  {
    role: "admin" as const,
    label: "Admin",
    sublabel: "Platform Owner",
    icon: Shield,
    color: "from-violet-600/20 to-violet-500/10",
    border: "border-violet-500/30 hover:border-violet-500/60",
    text: "text-violet-300",
    dot: "bg-violet-500",
    redirect: "/admin",
  },
];

export default function LoginPage() {
  const router = useRouter();
  const { setAuth } = useAuthStore();
  const [form, setForm] = useState({ email: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      const res = await authAPI.login(form.email, form.password);
      const user = res.data.user;
      setAuth(user, res.data.access_token);
      toast.success(`Welcome back, ${user.full_name || user.username}!`);
      // Role-based redirect
      if (user.role === "admin") router.push("/admin");
      else if (user.role === "seller") router.push("/seller");
      else router.push("/");
    } catch {
      toast.error("Invalid email or password");
    } finally {
      setIsLoading(false);
    }
  };

  const handleDemoLogin = async (role: "customer" | "seller" | "admin") => {
    setDemoLoading(role);
    try {
      const res = await authAPI.demoLogin(role);
      const user = res.data.user;
      setAuth(user, res.data.access_token);
      const portal = DEMO_PORTALS.find((p) => p.role === role);
      toast.success(`Demo ${role} portal — welcome!`);
      router.push(portal?.redirect || "/");
    } catch {
      toast.error("Demo login failed");
    } finally {
      setDemoLoading(null);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-lg"
      >
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-indigo-600 shadow-lg shadow-violet-500/30 mb-4">
            <Bot className="h-7 w-7 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-white">AI Shopieee</h1>
          <p className="text-slate-400 text-sm mt-1">Multi-Agent AI E-Commerce Platform</p>
        </div>

        <div className="rounded-2xl border border-slate-700/50 bg-slate-800/60 backdrop-blur p-6">

          {/* 3 Portal Demo Buttons */}
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-widest mb-3 text-center">
            Quick Demo Access — Choose Your Role
          </p>
          <div className="grid grid-cols-3 gap-3 mb-6">
            {DEMO_PORTALS.map(({ role, label, sublabel, icon: Icon, color, border, text, dot }) => (
              <button
                key={role}
                onClick={() => handleDemoLogin(role)}
                disabled={demoLoading !== null}
                className={`relative flex flex-col items-center gap-1.5 rounded-xl bg-gradient-to-br ${color} border ${border} py-4 px-2 transition-all disabled:opacity-60 group`}
              >
                <div className={`h-8 w-8 rounded-lg bg-slate-800/60 flex items-center justify-center`}>
                  <Icon className={`h-4 w-4 ${text}`} />
                </div>
                <span className={`text-sm font-bold ${text}`}>{label}</span>
                <span className="text-[10px] text-slate-500">{sublabel}</span>
                {demoLoading === role && (
                  <div className="absolute inset-0 flex items-center justify-center rounded-xl bg-slate-900/60">
                    <div className={`h-5 w-5 rounded-full border-2 border-t-transparent ${dot} animate-spin`} style={{borderColor: 'currentColor', borderTopColor: 'transparent'}} />
                  </div>
                )}
              </button>
            ))}
          </div>

          {/* Role explanation */}
          <div className="grid grid-cols-3 gap-2 mb-6">
            <div className="rounded-lg bg-blue-500/5 border border-blue-500/15 p-2.5 text-[10px] text-slate-400 leading-relaxed">
              <span className="text-blue-400 font-semibold block mb-0.5">Customer</span>
              Browse, search with AI, cart, checkout, view personal profile
            </div>
            <div className="rounded-lg bg-orange-500/5 border border-orange-500/15 p-2.5 text-[10px] text-slate-400 leading-relaxed">
              <span className="text-orange-400 font-semibold block mb-0.5">GameZone Pro</span>
              100 gaming products, buyer analytics & AI pricing for own listings
            </div>
            <div className="rounded-lg bg-violet-500/5 border border-violet-500/15 p-2.5 text-[10px] text-slate-400 leading-relaxed">
              <span className="text-violet-400 font-semibold block mb-0.5">Admin / Owner</span>
              Full platform view, all sellers, all users, 6 AI agents demo
            </div>
          </div>

          <div className="flex items-center gap-3 mb-5">
            <hr className="flex-1 border-slate-700" />
            <span className="text-xs text-slate-500">or sign in with credentials</span>
            <hr className="flex-1 border-slate-700" />
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="text-sm font-medium text-slate-300 mb-1.5 block">Email</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-slate-700 bg-slate-900/50 pl-10 pr-4 py-3 text-sm text-white placeholder:text-slate-500 outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500/50 transition-all"
                  required
                />
              </div>
            </div>

            <div>
              <label className="text-sm font-medium text-slate-300 mb-1.5 block">Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type={showPassword ? "text" : "password"}
                  value={form.password}
                  onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-slate-700 bg-slate-900/50 pl-10 pr-10 py-3 text-sm text-white placeholder:text-slate-500 outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500/50 transition-all"
                  required
                />
                <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200">
                  {showPassword ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 py-3 font-semibold text-white hover:from-violet-700 hover:to-indigo-700 disabled:opacity-50 transition-all shadow-lg shadow-violet-500/20"
            >
              {isLoading ? "Signing in..." : "Sign In"}
            </button>
          </form>

          <div className="flex items-center justify-between mt-4 text-sm text-slate-400">
            <span>New customer?{" "}
              <Link href="/auth/register" className="text-blue-400 hover:text-blue-300 font-medium">Sign up</Link>
            </span>
            <span>Seller?{" "}
              <Link href="/auth/register-seller" className="text-orange-400 hover:text-orange-300 font-medium">Register store</Link>
            </span>
          </div>
        </div>

        <p className="text-center text-xs text-slate-500 mt-4">
          MTech AIML Dissertation — 3-Role Multi-Agent AI E-Commerce System
        </p>
      </motion.div>
    </div>
  );
}
