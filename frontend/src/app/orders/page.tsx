"use client";

import { useQuery } from "@tanstack/react-query";
import { Package, CheckCircle, Truck, Clock, ShoppingBag, ChevronRight } from "lucide-react";
import { ordersAPI } from "@/lib/api";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import Link from "next/link";

const STATUS_CONFIG: Record<string, { icon: React.ElementType; color: string; bg: string; label: string }> = {
  confirmed: { icon: CheckCircle, color: "text-green-700", bg: "bg-green-100", label: "Order Confirmed" },
  shipped:   { icon: Truck,        color: "text-blue-700",  bg: "bg-blue-100",  label: "Shipped"         },
  delivered: { icon: Package,      color: "text-gray-700",  bg: "bg-gray-100",  label: "Delivered"       },
  pending:   { icon: Clock,        color: "text-amber-700", bg: "bg-amber-100", label: "Pending"         },
};

export default function OrdersPage() {
  const { data, isLoading } = useQuery({
    queryKey: ["my-orders"],
    queryFn: () => ordersAPI.myOrders().then((r) => r.data),
  });

  return (
    <div className="min-h-screen" style={{ backgroundColor: "#F3F3F3" }}>
      <Navbar />

      {/* Breadcrumb */}
      <div className="bg-white border-b border-gray-200 py-2 px-4">
        <div className="container mx-auto text-xs text-gray-500 flex items-center gap-1">
          <Link href="/" className="hover:text-orange-500">Home</Link>
          <ChevronRight className="h-3 w-3" />
          <span className="text-gray-900 font-medium">Your Orders</span>
        </div>
      </div>

      <div className="container mx-auto px-4 py-6">
        <div className="flex flex-col lg:flex-row gap-4 items-start">

          {/* Left: Orders list */}
          <div className="flex-1">
            <div className="bg-white border border-gray-200 rounded p-4">
              <h1 className="text-2xl font-medium text-gray-900 mb-1">Your Orders</h1>
              {!isLoading && data?.orders && (
                <p className="text-sm text-gray-500 mb-4">{data.orders.length} order{data.orders.length !== 1 ? "s" : ""} placed</p>
              )}

              {isLoading ? (
                <div className="space-y-3">
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className="h-24 bg-gray-100 animate-pulse rounded" />
                  ))}
                </div>
              ) : data?.orders?.length === 0 ? (
                <div className="text-center py-16">
                  <Package className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                  <h2 className="text-xl font-medium text-gray-700 mb-2">No orders placed yet</h2>
                  <p className="text-sm text-gray-500 mb-6">Looks like you have not ordered anything yet.</p>
                  <Link
                    href="/products"
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full text-sm font-medium text-black"
                    style={{ backgroundColor: "#FFD814" }}
                  >
                    Continue Shopping
                  </Link>
                </div>
              ) : (
                <div className="divide-y divide-gray-200">
                  {(data?.orders || []).map((order: {
                    id: number;
                    order_number: string;
                    status: string;
                    total: number;
                    created_at: string;
                  }) => {
                    const config = STATUS_CONFIG[order.status] || STATUS_CONFIG.pending;
                    const Icon = config.icon;
                    return (
                      <div key={order.id} className="py-4">
                        {/* Order header bar */}
                        <div className="flex items-center justify-between bg-gray-50 border border-gray-200 rounded-t px-4 py-2.5 text-xs text-gray-600">
                          <div className="flex gap-6 flex-wrap">
                            <div>
                              <p className="uppercase font-semibold text-gray-500">Order Placed</p>
                              <p className="text-gray-900 font-medium mt-0.5">
                                {new Date(order.created_at).toLocaleDateString("en-IN", {
                                  day: "numeric", month: "long", year: "numeric",
                                })}
                              </p>
                            </div>
                            <div>
                              <p className="uppercase font-semibold text-gray-500">Total</p>
                              <p className="text-gray-900 font-medium mt-0.5">₹{order.total.toLocaleString("en-IN")}</p>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="uppercase font-semibold text-gray-500">Order #</p>
                            <p className="text-blue-600 font-medium mt-0.5">{order.order_number}</p>
                          </div>
                        </div>

                        {/* Order body */}
                        <div className="border border-t-0 border-gray-200 rounded-b px-4 py-3 flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className={`h-9 w-9 rounded-full ${config.bg} flex items-center justify-center flex-shrink-0`}>
                              <Icon className={`h-5 w-5 ${config.color}`} />
                            </div>
                            <div>
                              <p className={`font-semibold text-sm ${config.color}`}>{config.label}</p>
                              <p className="text-xs text-gray-500 mt-0.5">
                                Payment: Demo mode · FREE delivery applied
                              </p>
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <button className="text-sm px-4 py-1.5 border border-gray-300 rounded text-gray-700 hover:border-orange-400 transition-colors">
                              View Details
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Right: Quick actions */}
          <div className="w-full lg:w-64 flex-shrink-0 space-y-3">
            <div className="bg-white border border-gray-200 rounded p-4">
              <h3 className="font-bold text-sm text-gray-900 mb-3 flex items-center gap-2">
                <ShoppingBag className="h-4 w-4 text-orange-500" />
                Quick Actions
              </h3>
              <div className="space-y-2">
                <Link
                  href="/products"
                  className="block w-full text-center py-2 text-sm font-medium text-black rounded-full"
                  style={{ backgroundColor: "#FFD814" }}
                >
                  Continue Shopping
                </Link>
                <Link
                  href="/cart"
                  className="block w-full text-center py-2 text-sm font-medium text-black rounded-full border border-gray-300 hover:border-orange-400 transition-colors"
                >
                  View Cart
                </Link>
              </div>
            </div>

            <div className="bg-white border border-gray-200 rounded p-4 text-xs text-gray-600 space-y-2">
              <p className="font-semibold text-gray-900 text-sm">Order Information</p>
              <p>• All orders are in <span className="font-medium text-green-700">Demo mode</span></p>
              <p>• FREE delivery on all orders</p>
              <p>• Orders are auto-confirmed</p>
              <p>• AI agents track your preferences</p>
            </div>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}
