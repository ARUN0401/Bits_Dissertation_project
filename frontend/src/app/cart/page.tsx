"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import {
  ShoppingCart, Plus, Minus, ShieldCheck,
  Package, MapPin, ChevronRight, ArrowLeft, Sparkles
} from "lucide-react";
import { cartAPI, ordersAPI } from "@/lib/api";
import { useCartStore } from "@/store/cartStore";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { CartItem } from "@/types";
import toast from "react-hot-toast";

type Step = "cart" | "address";

interface ShippingForm {
  full_name: string;
  mobile: string;
  address_line1: string;
  address_line2: string;
  city: string;
  state: string;
  pincode: string;
}

const INDIA_STATES = [
  "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh",
  "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jharkhand", "Karnataka",
  "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram",
  "Nagaland", "Odisha", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu",
  "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal",
  "Delhi", "Jammu & Kashmir", "Ladakh", "Puducherry",
];

export default function CartPage() {
  const router = useRouter();
  const { setCart } = useCartStore();
  const [items, setItems] = useState<CartItem[]>([]);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [step, setStep] = useState<Step>("cart");
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [shippingForm, setShippingForm] = useState<ShippingForm>({
    full_name: "",
    mobile: "",
    address_line1: "",
    address_line2: "",
    city: "",
    state: "Telangana",
    pincode: "",
  });
  const [formErrors, setFormErrors] = useState<Partial<ShippingForm>>({});

  const fetchCart = async () => {
    try {
      const res = await cartAPI.get();
      setItems(res.data.items);
      setTotal(res.data.total);
      setCart(res.data.items, res.data.total);
    } catch {
      setItems([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => { fetchCart(); }, []);

  const updateQuantity = async (cartItemId: number, currentQty: number, delta: number) => {
    const newQty = currentQty + delta;
    if (newQty < 1) {
      await removeItem(cartItemId);
      return;
    }
    setUpdatingId(cartItemId);
    try {
      await cartAPI.update(cartItemId, newQty);
      await fetchCart();
    } catch {
      toast.error("Failed to update quantity");
    } finally {
      setUpdatingId(null);
    }
  };

  const removeItem = async (cartItemId: number) => {
    setUpdatingId(cartItemId);
    try {
      await cartAPI.remove(cartItemId);
      toast.success("Item removed from cart");
      await fetchCart();
    } catch {
      toast.error("Failed to remove item");
    } finally {
      setUpdatingId(null);
    }
  };

  const validateForm = (): boolean => {
    const errors: Partial<ShippingForm> = {};
    if (!shippingForm.full_name.trim()) errors.full_name = "Full name is required";
    if (!/^[6-9]\d{9}$/.test(shippingForm.mobile)) errors.mobile = "Enter valid 10-digit mobile number";
    if (!shippingForm.address_line1.trim()) errors.address_line1 = "Address is required";
    if (!shippingForm.city.trim()) errors.city = "City is required";
    if (!shippingForm.state) errors.state = "State is required";
    if (!/^\d{6}$/.test(shippingForm.pincode)) errors.pincode = "Enter valid 6-digit pincode";
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handlePlaceOrder = async () => {
    if (!validateForm()) return;
    setIsCheckingOut(true);
    try {
      const addressStr = [
        shippingForm.full_name,
        shippingForm.address_line1,
        shippingForm.address_line2 ? shippingForm.address_line2 : null,
        `${shippingForm.city}, ${shippingForm.state} - ${shippingForm.pincode}`,
        `Phone: ${shippingForm.mobile}`,
      ].filter(Boolean).join(", ");

      const res = await ordersAPI.checkout({
        shipping_address: addressStr,
        payment_method: "demo",
      });
      toast.success(`🎉 Order ${res.data.order_number} placed successfully!`);
      await fetchCart();
      router.push("/orders");
    } catch {
      toast.error("Checkout failed. Please make sure you are logged in.");
    } finally {
      setIsCheckingOut(false);
    }
  };

  const handleFormChange = (field: keyof ShippingForm, value: string) => {
    setShippingForm((prev) => ({ ...prev, [field]: value }));
    if (formErrors[field]) setFormErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const itemCount = items.reduce((s, i) => s + i.quantity, 0);
  const savings = items.reduce((s, i) => {
    const orig = (i.product as { original_price?: number }).original_price;
    return orig && orig > i.product.price ? s + (orig - i.product.price) * i.quantity : s;
  }, 0);

  if (isLoading) {
    return (
      <div className="min-h-screen" style={{ backgroundColor: "#F3F3F3" }}>
        <Navbar />
        <div className="container mx-auto px-4 py-6">
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
            <div className="lg:col-span-3 bg-white rounded p-4 space-y-4">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="h-28 bg-gray-100 animate-pulse rounded" />
              ))}
            </div>
            <div className="bg-white rounded p-4 h-48 animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen" style={{ backgroundColor: "#F3F3F3" }}>
      <Navbar />

      {/* Breadcrumb */}
      <div className="bg-white border-b border-gray-200 py-2 px-4">
        <div className="container mx-auto text-xs text-gray-500 flex items-center gap-1">
          <Link href="/" className="hover:text-orange-500">Home</Link>
          <ChevronRight className="h-3 w-3" />
          <span className="text-gray-900 font-medium">Shopping Cart</span>
          {step === "address" && (
            <>
              <ChevronRight className="h-3 w-3" />
              <span className="text-gray-900 font-medium">Shipping Address</span>
            </>
          )}
        </div>
      </div>

      <div className="container mx-auto px-4 py-4">
        {items.length === 0 ? (
          /* ── Empty Cart ── */
          <div className="bg-white rounded border border-gray-200 p-12 text-center">
            <ShoppingCart className="h-16 w-16 text-gray-300 mx-auto mb-4" />
            <h2 className="text-2xl font-medium text-gray-800 mb-2">Your Amazon Cart is empty</h2>
            <p className="text-sm text-gray-500 mb-6">
              Shop today's deals · <Link href="/search?q=" className="text-blue-600 hover:underline">AI-powered search</Link>
            </p>
            <Link
              href="/products"
              className="inline-flex items-center gap-2 px-6 py-2 rounded-full text-sm font-medium text-black"
              style={{ backgroundColor: "#FFD814" }}
            >
              <Sparkles className="h-4 w-4" /> Start Shopping with AI
            </Link>
          </div>
        ) : (
          <div className="flex flex-col lg:flex-row gap-4 items-start">

            {/* ── Left column ── */}
            <div className="flex-1 min-w-0">

              {step === "cart" ? (
                /* ── Cart Items View ── */
                <div className="bg-white border border-gray-200 rounded p-4">
                  <div className="flex items-center justify-between mb-4 pb-3 border-b border-gray-200">
                    <h1 className="text-2xl font-medium text-gray-900">Shopping Cart</h1>
                    <span className="text-sm text-gray-500">Price</span>
                  </div>

                  <div className="divide-y divide-gray-200">
                    {items.map((item) => (
                      <div key={item.cart_item_id} className="py-4 flex gap-4">
                        {/* Image */}
                        <Link href={`/products/${item.product.id}`} className="flex-shrink-0">
                          <div className="h-24 w-24 border border-gray-200 rounded overflow-hidden bg-gray-50 flex items-center justify-center p-1">
                            {item.product.image_url ? (
                              <Image
                                src={item.product.image_url}
                                alt={item.product.name}
                                width={88}
                                height={88}
                                className="object-contain w-full h-full"
                              />
                            ) : (
                              <Package className="h-10 w-10 text-gray-300" />
                            )}
                          </div>
                        </Link>

                        {/* Details */}
                        <div className="flex-1 min-w-0">
                          <Link href={`/products/${item.product.id}`}>
                            <h3 className="text-sm font-medium text-gray-900 hover:text-orange-600 line-clamp-2 leading-snug">
                              {item.product.name}
                            </h3>
                          </Link>
                          {item.product.brand && (
                            <p className="text-xs mt-0.5" style={{ color: "#007185" }}>{item.product.brand}</p>
                          )}
                          <p className="text-xs text-green-700 font-medium mt-1">In Stock</p>
                          <p className="text-xs text-green-700">FREE Delivery</p>

                          {/* Quantity controls + Remove */}
                          <div className="flex items-center gap-4 mt-2 flex-wrap">
                            <div className="flex items-center border border-gray-300 rounded overflow-hidden">
                              <button
                                onClick={() => updateQuantity(item.cart_item_id, item.quantity, -1)}
                                disabled={updatingId === item.cart_item_id}
                                className="px-2.5 py-1 bg-gray-100 hover:bg-gray-200 transition-colors disabled:opacity-50 text-gray-700"
                              >
                                <Minus className="h-3 w-3" />
                              </button>
                              <span className="px-3 py-1 text-sm font-medium bg-white min-w-[2rem] text-center">
                                {updatingId === item.cart_item_id ? "..." : item.quantity}
                              </span>
                              <button
                                onClick={() => updateQuantity(item.cart_item_id, item.quantity, 1)}
                                disabled={updatingId === item.cart_item_id}
                                className="px-2.5 py-1 bg-gray-100 hover:bg-gray-200 transition-colors disabled:opacity-50 text-gray-700"
                              >
                                <Plus className="h-3 w-3" />
                              </button>
                            </div>
                            <span className="text-gray-300">|</span>
                            <button
                              onClick={() => removeItem(item.cart_item_id)}
                              disabled={updatingId === item.cart_item_id}
                              className="text-sm text-blue-600 hover:text-orange-600 hover:underline transition-colors disabled:opacity-50"
                            >
                              Delete
                            </button>
                            <span className="text-gray-300">|</span>
                            <span className="text-sm text-blue-600 cursor-pointer hover:underline">Save for later</span>
                          </div>
                        </div>

                        {/* Price */}
                        <div className="text-right flex-shrink-0">
                          <p className="text-lg font-bold text-gray-900">
                            ₹{(item.product.price * item.quantity).toLocaleString("en-IN")}
                          </p>
                          {item.quantity > 1 && (
                            <p className="text-xs text-gray-500">₹{item.product.price.toLocaleString("en-IN")} each</p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="pt-3 border-t border-gray-200 text-right">
                    <p className="text-lg">
                      Subtotal ({itemCount} {itemCount === 1 ? "item" : "items"}):
                      <span className="font-bold ml-2">₹{total.toLocaleString("en-IN")}</span>
                    </p>
                    {savings > 0 && (
                      <p className="text-sm text-green-700 mt-1">
                        Your savings: ₹{Math.floor(savings).toLocaleString("en-IN")}
                      </p>
                    )}
                  </div>
                </div>

              ) : (
                /* ── Shipping Address Form ── */
                <div className="bg-white border border-gray-200 rounded p-6">
                  <div className="flex items-center gap-3 mb-5">
                    <button
                      onClick={() => setStep("cart")}
                      className="flex items-center gap-1 text-sm text-blue-600 hover:text-orange-600 hover:underline"
                    >
                      <ArrowLeft className="h-4 w-4" /> Back to Cart
                    </button>
                  </div>

                  <h2 className="text-xl font-medium text-gray-900 mb-1 flex items-center gap-2">
                    <MapPin className="h-5 w-5 text-orange-500" />
                    Enter a new delivery address
                  </h2>
                  <p className="text-sm text-gray-500 mb-5">All fields marked with * are required</p>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-2xl">
                    {/* Full Name */}
                    <div className="md:col-span-2">
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Full name (First and Last name) *
                      </label>
                      <input
                        type="text"
                        value={shippingForm.full_name}
                        onChange={(e) => handleFormChange("full_name", e.target.value)}
                        className={`w-full border rounded px-3 py-2 text-sm outline-none focus:border-orange-400 focus:ring-1 focus:ring-orange-400 ${formErrors.full_name ? "border-red-500" : "border-gray-300"}`}
                        placeholder="e.g. Arun Kumar"
                      />
                      {formErrors.full_name && <p className="text-xs text-red-600 mt-1">{formErrors.full_name}</p>}
                    </div>

                    {/* Mobile */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Mobile number *</label>
                      <div className="flex">
                        <span className="inline-flex items-center px-3 border border-r-0 border-gray-300 rounded-l bg-gray-50 text-sm text-gray-500">+91</span>
                        <input
                          type="tel"
                          value={shippingForm.mobile}
                          onChange={(e) => handleFormChange("mobile", e.target.value.replace(/\D/g, "").slice(0, 10))}
                          className={`flex-1 border rounded-r px-3 py-2 text-sm outline-none focus:border-orange-400 focus:ring-1 focus:ring-orange-400 ${formErrors.mobile ? "border-red-500" : "border-gray-300"}`}
                          placeholder="10-digit mobile number"
                        />
                      </div>
                      {formErrors.mobile && <p className="text-xs text-red-600 mt-1">{formErrors.mobile}</p>}
                    </div>

                    {/* Pincode */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Pincode *</label>
                      <input
                        type="text"
                        value={shippingForm.pincode}
                        onChange={(e) => handleFormChange("pincode", e.target.value.replace(/\D/g, "").slice(0, 6))}
                        className={`w-full border rounded px-3 py-2 text-sm outline-none focus:border-orange-400 focus:ring-1 focus:ring-orange-400 ${formErrors.pincode ? "border-red-500" : "border-gray-300"}`}
                        placeholder="6-digit pincode"
                      />
                      {formErrors.pincode && <p className="text-xs text-red-600 mt-1">{formErrors.pincode}</p>}
                    </div>

                    {/* Address Line 1 */}
                    <div className="md:col-span-2">
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Flat, House no., Building, Apartment *
                      </label>
                      <input
                        type="text"
                        value={shippingForm.address_line1}
                        onChange={(e) => handleFormChange("address_line1", e.target.value)}
                        className={`w-full border rounded px-3 py-2 text-sm outline-none focus:border-orange-400 focus:ring-1 focus:ring-orange-400 ${formErrors.address_line1 ? "border-red-500" : "border-gray-300"}`}
                        placeholder="e.g. Flat 301, Green Park Apartments"
                      />
                      {formErrors.address_line1 && <p className="text-xs text-red-600 mt-1">{formErrors.address_line1}</p>}
                    </div>

                    {/* Address Line 2 */}
                    <div className="md:col-span-2">
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Area, Colony, Street, Sector, Village
                      </label>
                      <input
                        type="text"
                        value={shippingForm.address_line2}
                        onChange={(e) => handleFormChange("address_line2", e.target.value)}
                        className="w-full border border-gray-300 rounded px-3 py-2 text-sm outline-none focus:border-orange-400 focus:ring-1 focus:ring-orange-400"
                        placeholder="e.g. Jubilee Hills, Road No. 36"
                      />
                    </div>

                    {/* City */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Town/City *</label>
                      <input
                        type="text"
                        value={shippingForm.city}
                        onChange={(e) => handleFormChange("city", e.target.value)}
                        className={`w-full border rounded px-3 py-2 text-sm outline-none focus:border-orange-400 focus:ring-1 focus:ring-orange-400 ${formErrors.city ? "border-red-500" : "border-gray-300"}`}
                        placeholder="e.g. Hyderabad"
                      />
                      {formErrors.city && <p className="text-xs text-red-600 mt-1">{formErrors.city}</p>}
                    </div>

                    {/* State */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">State *</label>
                      <select
                        value={shippingForm.state}
                        onChange={(e) => handleFormChange("state", e.target.value)}
                        className="w-full border border-gray-300 rounded px-3 py-2 text-sm outline-none focus:border-orange-400 focus:ring-1 focus:ring-orange-400"
                      >
                        {INDIA_STATES.map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <button
                    onClick={handlePlaceOrder}
                    disabled={isCheckingOut}
                    className="mt-6 px-8 py-2.5 rounded text-sm font-medium text-black disabled:opacity-60 transition-all"
                    style={{ backgroundColor: isCheckingOut ? "#e6c000" : "#FFD814" }}
                  >
                    {isCheckingOut ? "Placing Order..." : "Use this address & Place Order"}
                  </button>
                </div>
              )}
            </div>

            {/* ── Right: Order Summary ── */}
            <div className="w-full lg:w-72 flex-shrink-0">
              <div className="bg-white border border-gray-200 rounded p-4 sticky top-20">
                {/* Proceed button */}
                {step === "cart" && (
                  <button
                    onClick={() => setStep("address")}
                    className="w-full py-2.5 rounded-full text-sm font-medium text-black mb-4 transition-all hover:bg-yellow-300"
                    style={{ backgroundColor: "#FFD814" }}
                  >
                    Proceed to Buy ({itemCount} {itemCount === 1 ? "item" : "items"})
                  </button>
                )}

                {step === "address" && (
                  <button
                    onClick={handlePlaceOrder}
                    disabled={isCheckingOut}
                    className="w-full py-2.5 rounded-full text-sm font-medium text-black mb-4 transition-all hover:bg-orange-500 disabled:opacity-60"
                    style={{ backgroundColor: "#FF9900" }}
                  >
                    {isCheckingOut ? "Placing Order..." : "Place Your Order"}
                  </button>
                )}

                {/* Summary */}
                <div className="space-y-2 text-sm mb-3">
                  <div className="flex justify-between">
                    <span className="text-gray-600">
                      Items ({itemCount}):
                    </span>
                    <span>₹{total.toLocaleString("en-IN")}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Delivery:</span>
                    <span className="text-green-700 font-medium">FREE</span>
                  </div>
                  {savings > 0 && (
                    <div className="flex justify-between text-green-700">
                      <span>Your savings:</span>
                      <span>-₹{Math.floor(savings).toLocaleString("en-IN")}</span>
                    </div>
                  )}
                  <hr className="border-gray-200" />
                  <div className="flex justify-between font-bold text-base">
                    <span>Order Total:</span>
                    <span>₹{total.toLocaleString("en-IN")}</span>
                  </div>
                  {savings > 0 && (
                    <p className="text-xs text-green-700 font-medium">
                      Your order is eligible for FREE Delivery. Details
                    </p>
                  )}
                </div>

                <div className="flex items-start gap-2 text-xs text-gray-500 mt-3 pt-3 border-t border-gray-200">
                  <ShieldCheck className="h-4 w-4 text-green-600 flex-shrink-0 mt-0.5" />
                  <span>Safe & Secure payment. Powered by AI Shopieee Demo mode.</span>
                </div>

                {/* Mini cart items */}
                <div className="mt-4 pt-3 border-t border-gray-200 space-y-2">
                  {items.slice(0, 3).map((item) => (
                    <div key={item.cart_item_id} className="flex gap-2 items-center">
                      <div className="h-10 w-10 bg-gray-50 border border-gray-100 rounded flex-shrink-0 overflow-hidden">
                        {item.product.image_url ? (
                          <Image
                            src={item.product.image_url}
                            alt={item.product.name}
                            width={40}
                            height={40}
                            className="object-contain w-full h-full p-0.5"
                          />
                        ) : (
                          <Package className="h-5 w-5 text-gray-300 m-auto" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs text-gray-700 line-clamp-1">{item.product.name}</p>
                        <p className="text-xs font-medium">₹{item.product.price.toLocaleString("en-IN")} × {item.quantity}</p>
                      </div>
                    </div>
                  ))}
                  {items.length > 3 && (
                    <p className="text-xs text-gray-500 text-center">+{items.length - 3} more item{items.length - 3 > 1 ? "s" : ""}</p>
                  )}
                </div>
              </div>

              {/* AI recommendation nudge */}
              <div className="mt-3 bg-white border border-orange-200 rounded p-3">
                <p className="text-xs font-semibold text-gray-900 flex items-center gap-1.5 mb-1">
                  <Sparkles className="h-3.5 w-3.5 text-orange-500" />
                  AI Shopping Tip
                </p>
                <p className="text-xs text-gray-600">
                  Search with natural language like <span className="text-orange-600 font-medium">"similar items under ₹5000"</span> to find more deals!
                </p>
                <Link href="/search?q=" className="mt-2 block text-xs text-blue-600 hover:underline">
                  Try AI Search →
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>

      <Footer />
    </div>
  );
}
