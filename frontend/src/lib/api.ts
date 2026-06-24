/**
 * Axios API client for the AI Shopieee backend.
 *
 * Base URL: NEXT_PUBLIC_API_URL env var (default: http://localhost:8000)
 *
 * Interceptors:
 *   Request  — attaches the JWT Bearer token from cookie/localStorage
 *   Response — redirects to /auth/login on 401 Unauthorized
 */
import axios from "axios";
import Cookies from "js-cookie";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export const api = axios.create({
  baseURL: API_URL,
  timeout: 30000,
  headers: { "Content-Type": "application/json" },
});

// Request interceptor — attach JWT
api.interceptors.request.use((config) => {
  const token = Cookies.get("token") || (typeof window !== "undefined" ? localStorage.getItem("token") : null);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor — handle 401
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      Cookies.remove("token");
      if (typeof window !== "undefined") {
        localStorage.removeItem("token");
        window.location.href = "/auth/login";
      }
    }
    return Promise.reject(error);
  }
);

// ─── API Functions ────────────────────────────────────────────────────────────

export const authAPI = {
  login: (email: string, password: string) =>
    api.post("/api/auth/login", { email, password }),
  register: (data: { email: string; username: string; full_name?: string; password: string }) =>
    api.post("/api/auth/register", data),
  registerSeller: (data: {
    email: string; username: string; full_name?: string;
    password: string; business_name: string; business_description?: string;
  }) => api.post("/api/auth/register-seller", data),
  demoLogin: (role: "customer" | "seller" | "admin" = "customer") =>
    api.post(`/api/auth/demo-login?role=${role}`),
  getMe: () => api.get("/api/auth/me"),
};

export const productsAPI = {
  list: (params?: Record<string, unknown>) => api.get("/api/products", { params }),
  get: (id: number) => api.get(`/api/products/${id}`),
  featured: (limit?: number) => api.get("/api/products/featured", { params: { limit } }),
  trending: (limit?: number) => api.get("/api/products/trending", { params: { limit } }),
  categories: () => api.get("/api/products/categories"),
};

export const searchAPI = {
  semantic: (query: string, params?: Record<string, unknown>) =>
    api.get("/api/search/semantic", { params: { q: query, ...params } }),
  suggestions: (query: string) =>
    api.get("/api/search/suggestions", { params: { q: query } }),
  trending: () => api.get("/api/search/trending-queries"),
};

export const recommendationsAPI = {
  forUser: (userId: number, params?: Record<string, unknown>) =>
    api.get(`/api/recommendations/user/${userId}`, { params }),
  similar: (productId: number, limit?: number) =>
    api.get(`/api/recommendations/product/${productId}/similar`, { params: { limit } }),
  trending: (category?: string, limit?: number) =>
    api.get("/api/recommendations/trending", { params: { category, limit } }),
  query: (data: { query: string; user_id?: number; context?: Record<string, unknown> }) =>
    api.post("/api/recommendations/query", data),
};

export const cartAPI = {
  get: () => api.get("/api/cart"),
  add: (productId: number, quantity: number = 1) =>
    api.post("/api/cart/add", { product_id: productId, quantity }),
  update: (cartItemId: number, quantity: number) =>
    api.put(`/api/cart/${cartItemId}`, { quantity }),
  remove: (cartItemId: number) => api.delete(`/api/cart/${cartItemId}`),
  clear: () => api.delete("/api/cart"),
};

export const ordersAPI = {
  checkout: (data: { shipping_address: string; payment_method: string }) =>
    api.post("/api/orders/checkout", data),
  myOrders: () => api.get("/api/orders/my-orders"),
};

export const chatAPI = {
  send: (message: string, userId?: number, history?: unknown[]) =>
    api.post("/api/chat/message", {
      message,
      user_id: userId,
      conversation_history: history || [],
    }),
};

export const analyticsAPI = {
  track: (event: { user_id: number; product_id?: number; action: string; metadata?: Record<string, unknown> }) =>
    api.post("/api/analytics/track", event),
  userProfile: (userId: number) => api.get(`/api/analytics/user/${userId}/profile`),
  recentInteractions: (userId: number, limit = 20) =>
    api.get(`/api/analytics/user/${userId}/recent-interactions`, { params: { limit } }),
};

export const adminAPI = {
  dashboard: () => api.get("/api/admin/dashboard"),
  aiPerformance: () => api.get("/api/admin/ai-performance"),
  customers: () => api.get("/api/admin/customers"),
  customerBehavior: (userId: number) => api.get(`/api/admin/customers/${userId}/behavior`),
  pricingAnalytics: () => api.get("/api/admin/pricing-analytics"),
  sellers: () => api.get("/api/admin/sellers"),
  sellerDetail: (sellerId: number) => api.get(`/api/admin/sellers/${sellerId}`),
};

export const pricingAPI = {
  optimize: (productId: number) => api.get(`/api/pricing/optimize/${productId}`),
};

export const sellerAPI = {
  dashboard: () => api.get("/api/seller/dashboard"),
  products: (params?: Record<string, unknown>) => api.get("/api/seller/products", { params }),
  addProduct: (data: {
    name: string; brand?: string; category: string; description?: string;
    price: number; original_price?: number; inventory_count: number;
    image_url?: string; tags?: string[]; specifications?: Record<string, string>;
  }) => api.post("/api/seller/products", data),
  deactivateProduct: (productId: number) => api.delete(`/api/seller/products/${productId}`),
  customers: () => api.get("/api/seller/customers"),
  customerBehavior: (userId: number) => api.get(`/api/seller/customers/${userId}/behavior`),
  pricingAnalytics: () => api.get("/api/seller/pricing-analytics"),
};
