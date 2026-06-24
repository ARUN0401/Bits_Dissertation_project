"use client";

import Link from "next/link";
import { Bot, Sparkles } from "lucide-react";

export function Footer() {
  return (
    <footer className="mt-8">
      {/* Amazon-style dark footer */}
      <div style={{ backgroundColor: "#232F3E" }} className="py-8 px-4">
        <div className="container mx-auto grid grid-cols-2 gap-8 md:grid-cols-4">
          <div>
            <h4 className="font-bold text-sm text-white mb-3">Get to Know Us</h4>
            <ul className="space-y-2 text-sm text-gray-300">
              {["About AI Shopieee", "AI Technology", "Dissertation Project", "Careers"].map((item) => (
                <li key={item}><span className="hover:text-orange-400 cursor-pointer transition-colors">{item}</span></li>
              ))}
            </ul>
          </div>
          <div>
            <h4 className="font-bold text-sm text-white mb-3">Shop by Category</h4>
            <ul className="space-y-2 text-sm text-gray-300">
              {["Electronics", "Mobiles", "Laptops", "Fashion", "Home Appliances"].map((item) => (
                <li key={item}><Link href={`/products?category=${item}`} className="hover:text-orange-400 transition-colors">{item}</Link></li>
              ))}
            </ul>
          </div>
          <div>
            <h4 className="font-bold text-sm text-white mb-3">AI Features</h4>
            <ul className="space-y-2 text-sm text-gray-300">
              {["Natural Language Search", "No Filter Needed", "AI Recommendations", "Dynamic Pricing", "Multi-Agent Pipeline"].map((item) => (
                <li key={item}><span className="hover:text-orange-400 cursor-pointer transition-colors">{item}</span></li>
              ))}
            </ul>
          </div>
          <div>
            <h4 className="font-bold text-sm text-white mb-3">Make Money With Us</h4>
            <ul className="space-y-2 text-sm text-gray-300">
              {["Sell on AI Shopieee", "Become an Affiliate", "Advertise Your Products", "Self-Publish"].map((item) => (
                <li key={item}><span className="hover:text-orange-400 cursor-pointer transition-colors">{item}</span></li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Logo divider */}
      <div style={{ backgroundColor: "#37475A" }} className="py-4 text-center">
        <div className="flex items-center justify-center gap-2">
          <div className="h-7 w-7 rounded-md flex items-center justify-center" style={{ backgroundColor: "#FF9900" }}>
            <Bot className="h-4 w-4 text-black" />
          </div>
          <span className="text-white font-extrabold text-lg">
            AI <span style={{ color: "#FF9900" }}>Shopieee</span>
          </span>
        </div>
      </div>

      {/* Bottom bar */}
      <div style={{ backgroundColor: "#131921" }} className="py-4 px-4">
        <div className="container mx-auto flex flex-col md:flex-row items-center justify-between gap-2">
          <p className="text-xs text-gray-400 text-center">
            © 2025 AI Shopieee — MTech AIML Dissertation | Multi-Agent AI E-Commerce System
          </p>
          <div className="flex items-center gap-2 text-xs text-gray-400">
            <Sparkles className="h-3 w-3 text-orange-400" />
            <span>Powered by 6 AI Agents · Groq Llama 3.3 70B · ChromaDB · FastAPI</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
