import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/layout/Providers";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "AI Shopieee — Smart Shopping Powered by Multi-Agent AI",
  description: "AI Shopieee: Next-gen e-commerce with Multi-Agent AI. Just describe what you want — no filters needed. Semantic search, dynamic pricing, and intelligent recommendations.",
  keywords: ["AI e-commerce", "multi-agent AI", "semantic search", "AI shopping", "AI Shopieee"],
  openGraph: {
    title: "AI Shopieee — Shop Smarter with AI",
    description: "No filters. Just ask. Powered by 6 AI agents.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={inter.className}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
