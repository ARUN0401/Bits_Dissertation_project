export interface Product {
  id: number;
  product_id: string;
  name: string;
  brand?: string;
  description?: string;
  category: string;
  subcategory?: string;
  price: number;
  original_price?: number;
  discount_percent: number;
  rating: number;
  reviews_count: number;
  image_url?: string;
  tags: string[];
  specifications: Record<string, string>;
  inventory_count: number;
  popularity_score: number;
  is_featured: boolean;
  is_trending: boolean;
  created_at: string;
}

export interface User {
  id: number;
  email: string;
  username: string;
  full_name?: string;
  role: "customer" | "seller" | "admin";
  avatar_url?: string;
  business_name?: string;
  business_description?: string;
}

export interface CartItem {
  cart_item_id: number;
  product: {
    id: number;
    name: string;
    brand?: string;
    price: number;
    image_url?: string;
    category: string;
  };
  quantity: number;
  subtotal: number;
}

export interface CartState {
  items: CartItem[];
  total: number;
  item_count: number;
}

export interface Recommendation {
  product_id: number;
  product_name: string;
  brand?: string;
  price: number;
  rating: number;
  image_url?: string;
  category: string;
  similarity_score: number;
  reason: string;
  recommendation_type: string;
}

export interface SearchResult {
  id: number;
  name: string;
  brand?: string;
  price: number;
  original_price?: number;
  discount_percent?: number;
  rating: number;
  reviews_count?: number;
  image_url?: string;
  category: string;
  similarity_score: number;
  reason?: string;
  tags?: string[];
  specifications?: Record<string, string>;
}

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  timestamp?: string;
  products?: SearchResult[];
}

export interface AdminDashboard {
  kpis: {
    total_revenue: number;
    orders_today: number;
    total_users: number;
    active_users: number;
    total_products: number;
    total_searches: number;
    ai_agent_executions: number;
    avg_ai_confidence: number;
  };
  revenue_trend: { date: string; revenue: number }[];
  top_categories: { name: string; count: number }[];
  top_products: { name: string; category: string; price: number; rating: number }[];
}
