"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Loader2,
  MapPin,
  Package,
  ShieldCheck,
  ShoppingBag,
  Truck,
} from "lucide-react";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

const CART_KEY = "greenbasket-cart";

type CartItem = {
  productId: string;
  name: string;
  slug: string;
  image: string;
  price: number;
  quantity: number;
  unit: string;
};

type DeliveryForm = {
  customerName: string;
  phone: string;
  address: string;
  city: string;
  postalCode: string;
  notes: string;
};

const initialForm: DeliveryForm = {
  customerName: "",
  phone: "",
  address: "",
  city: "",
  postalCode: "",
  notes: "",
};

const money = (value: number) =>
  `৳${value.toLocaleString("en-BD", {
    maximumFractionDigits: 2,
  })}`;

export default function CheckoutPage() {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [form, setForm] = useState<DeliveryForm>(initialForm);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [orderId, setOrderId] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const saved = localStorage.getItem(CART_KEY);
        const parsed = saved ? JSON.parse(saved) : [];
        setCart(Array.isArray(parsed) ? parsed : []);
      } catch {
        setCart([]);
      }
      setLoading(false);
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  const subtotal = cart.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  const totalItems = cart.reduce(
    (sum, item) => sum + item.quantity,
    0
  );

  const updateField = (field: keyof DeliveryForm, value: string) => {
    setForm((previous) => ({ ...previous, [field]: value }));
  };

  const placeOrder = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    if (!cart.length) {
      setError("Your cart is empty. Add some products before checkout.");
      return;
    }

    setSubmitting(true);

    try {
      const response = await fetch(`${API_URL}/api/orders`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...form,
          items: cart.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
          })),
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to place your order. Please try again."
        );
      }

      const createdOrderId = result.data?._id || "";

      localStorage.removeItem(CART_KEY);
      window.dispatchEvent(new Event("greenbasket-cart-updated"));

      setCart([]);
      setOrderId(createdOrderId);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <main className="min-h-[70vh] bg-[#fafaf7] px-5 py-16">
        <div className="mx-auto max-w-6xl animate-pulse">
          <div className="mb-8 h-9 w-56 rounded-lg bg-gray-200" />
          <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
            <div className="h-[500px] rounded-2xl bg-gray-200" />
            <div className="h-80 rounded-2xl bg-gray-200" />
          </div>
        </div>
      </main>
    );
  }

  if (orderId) {
    return (
      <main className="flex min-h-[75vh] items-center justify-center bg-[#fafaf7] px-5 py-16">
        <div className="w-full max-w-lg rounded-3xl border border-gray-100 bg-white p-8 text-center shadow-sm sm:p-12">
          <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-[#edf5e9]">
            <CheckCircle2 size={42} className="text-[#397b3c]" />
          </div>

          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#56834b]">
            Order confirmed
          </p>

          <h1 className="mt-3 text-3xl font-bold text-[#202c20]">
            Thank you for your order!
          </h1>

          <p className="mt-4 text-sm leading-7 text-gray-500">
            Your order has been placed successfully. You can pay when your
            groceries arrive.
          </p>

          <div className="mt-7 rounded-xl bg-[#f7f9f4] p-4">
            <p className="text-xs text-gray-500">Order reference</p>
            <p className="mt-1 break-all font-semibold text-[#202c20]">
              {orderId}
            </p>
          </div>

          <div className="mt-7 flex flex-col gap-3">
            <Link
              href="/shop"
              className="flex items-center justify-center gap-2 rounded-xl bg-[#397b3c] px-6 py-4 text-sm font-semibold text-white transition hover:bg-[#2d6531]"
            >
              Continue shopping
              <ArrowRight size={17} />
            </Link>

            <Link
              href="/"
              className="rounded-xl border border-gray-200 px-6 py-4 text-sm font-semibold text-gray-600 transition hover:bg-gray-50"
            >
              Back to home
            </Link>
          </div>
        </div>
      </main>
    );
  }

  if (!cart.length) {
    return (
      <main className="flex min-h-[70vh] items-center justify-center bg-[#fafaf7] px-5 py-16">
        <div className="max-w-md text-center">
          <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-[#edf5e9]">
            <ShoppingBag size={36} className="text-[#397b3c]" />
          </div>
          <h1 className="text-3xl font-bold text-[#202c20]">
            Nothing to checkout
          </h1>
          <p className="mt-3 text-sm leading-7 text-gray-500">
            Your shopping cart is empty. Explore our fresh groceries to get
            started.
          </p>
          <Link
            href="/shop"
            className="mt-7 inline-flex items-center gap-2 rounded-xl bg-[#397b3c] px-6 py-4 text-sm font-semibold text-white"
          >
            Explore groceries <ArrowRight size={17} />
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#fafaf7] px-4 py-10 sm:px-6 sm:py-14">
      <div className="mx-auto max-w-6xl">
        <Link
          href="/cart"
          className="mb-7 inline-flex items-center gap-2 text-sm font-medium text-gray-500 transition hover:text-[#397b3c]"
        >
          <ArrowLeft size={16} />
          Back to cart
        </Link>

        <div className="mb-9">
          <p className="mb-2 text-sm font-semibold uppercase tracking-[0.18em] text-[#56834b]">
            Almost there
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-[#202c20] sm:text-4xl">
            Checkout
          </h1>
          <p className="mt-2 text-sm text-gray-500">
            Add your delivery details to place your order.
          </p>
        </div>

        <form
          onSubmit={placeOrder}
          className="grid items-start gap-8 lg:grid-cols-[1fr_370px]"
        >
          <div className="space-y-6">
            <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-7">
              <div className="mb-6 flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#edf5e9] text-[#397b3c]">
                  <MapPin size={20} />
                </div>
                <div>
                  <h2 className="font-bold text-[#202c20]">
                    Delivery information
                  </h2>
                  <p className="text-xs text-gray-400">
                    Where should we deliver your groceries?
                  </p>
                </div>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <label className="sm:col-span-2">
                  <span className="mb-2 block text-sm font-medium text-gray-700">
                    Full name *
                  </span>
                  <input
                    required
                    minLength={2}
                    maxLength={100}
                    value={form.customerName}
                    onChange={(e) =>
                      updateField("customerName", e.target.value)
                    }
                    placeholder="Enter your full name"
                    className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3.5 text-sm outline-none transition placeholder:text-gray-400 focus:border-[#559253] focus:ring-2 focus:ring-[#559253]/10"
                  />
                </label>

                <label>
                  <span className="mb-2 block text-sm font-medium text-gray-700">
                    Phone number *
                  </span>
                  <input
                    required
                    type="tel"
                    minLength={7}
                    maxLength={20}
                    value={form.phone}
                    onChange={(e) => updateField("phone", e.target.value)}
                    placeholder="+880 1XXXXXXXXX"
                    className="w-full rounded-xl border border-gray-200 px-4 py-3.5 text-sm outline-none transition placeholder:text-gray-400 focus:border-[#559253] focus:ring-2 focus:ring-[#559253]/10"
                  />
                </label>

                <label>
                  <span className="mb-2 block text-sm font-medium text-gray-700">
                    City *
                  </span>
                  <input
                    required
                    maxLength={80}
                    value={form.city}
                    onChange={(e) => updateField("city", e.target.value)}
                    placeholder="Your city"
                    className="w-full rounded-xl border border-gray-200 px-4 py-3.5 text-sm outline-none transition placeholder:text-gray-400 focus:border-[#559253] focus:ring-2 focus:ring-[#559253]/10"
                  />
                </label>

                <label className="sm:col-span-2">
                  <span className="mb-2 block text-sm font-medium text-gray-700">
                    Full delivery address *
                  </span>
                  <textarea
                    required
                    minLength={5}
                    maxLength={500}
                    rows={3}
                    value={form.address}
                    onChange={(e) => updateField("address", e.target.value)}
                    placeholder="House, road, area and delivery instructions"
                    className="w-full resize-y rounded-xl border border-gray-200 px-4 py-3.5 text-sm outline-none transition placeholder:text-gray-400 focus:border-[#559253] focus:ring-2 focus:ring-[#559253]/10"
                  />
                </label>

                <label className="sm:col-span-2">
                  <span className="mb-2 block text-sm font-medium text-gray-700">
                    Postal code
                  </span>
                  <input
                    maxLength={15}
                    value={form.postalCode}
                    onChange={(e) =>
                      updateField("postalCode", e.target.value)
                    }
                    placeholder="Optional"
                    className="w-full rounded-xl border border-gray-200 px-4 py-3.5 text-sm outline-none transition placeholder:text-gray-400 focus:border-[#559253] focus:ring-2 focus:ring-[#559253]/10"
                  />
                </label>

                <label className="sm:col-span-2">
                  <span className="mb-2 block text-sm font-medium text-gray-700">
                    Order notes
                  </span>
                  <textarea
                    rows={2}
                    maxLength={500}
                    value={form.notes}
                    onChange={(e) => updateField("notes", e.target.value)}
                    placeholder="Optional instructions for your delivery"
                    className="w-full resize-y rounded-xl border border-gray-200 px-4 py-3.5 text-sm outline-none transition placeholder:text-gray-400 focus:border-[#559253] focus:ring-2 focus:ring-[#559253]/10"
                  />
                </label>
              </div>
            </section>

            <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-7">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#edf5e9] text-[#397b3c]">
                  <Truck size={20} />
                </div>
                <div>
                  <h2 className="font-bold text-[#202c20]">
                    Payment method
                  </h2>
                  <p className="text-xs text-gray-400">
                    Simple and convenient payment
                  </p>
                </div>
              </div>

              <div className="mt-5 flex items-start gap-3 rounded-xl border border-[#a8cba0] bg-[#f5f9f1] p-4">
                <div className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-[6px] border-[#397b3c] bg-white" />
                <div>
                  <p className="text-sm font-semibold text-[#202c20]">
                    Cash on Delivery
                  </p>
                  <p className="mt-1 text-xs leading-5 text-gray-500">
                    Pay in cash when your groceries arrive at your doorstep.
                  </p>
                </div>
              </div>
            </section>

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
              >
                {error}
              </div>
            )}
          </div>

          {/* Order summary */}
          <aside className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-7 lg:sticky lg:top-6">
            <h2 className="text-lg font-bold text-[#202c20]">
              Order summary
            </h2>

            <div className="mt-5 max-h-64 space-y-4 overflow-y-auto">
              {cart.map((item) => (
                <div
                  key={item.productId}
                  className="flex items-center gap-3"
                >
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#f5f7f1]">
                    {item.image ? (
                      <img
                        src={item.image}
                        alt={item.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <Package size={22} className="text-gray-300" />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-[#202c20]">
                      {item.name}
                    </p>
                    <p className="mt-1 text-xs text-gray-400">
                      {item.quantity} × {money(item.price)}
                    </p>
                  </div>

                  <p className="shrink-0 text-sm font-semibold text-[#202c20]">
                    {money(item.price * item.quantity)}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-6 space-y-3 border-t border-gray-100 pt-5">
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">
                  Subtotal ({totalItems} items)
                </span>
                <span className="font-semibold text-[#202c20]">
                  {money(subtotal)}
                </span>
              </div>

              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Delivery fee</span>
                <span className="text-xs text-gray-400">
                  Confirmed later
                </span>
              </div>

              <div className="flex justify-between border-t border-dashed border-gray-200 pt-4">
                <span className="font-bold text-[#202c20]">
                  Estimated total
                </span>
                <span className="text-xl font-bold text-[#397b3c]">
                  {money(subtotal)}
                </span>
              </div>
              <p className="text-[11px] leading-5 text-gray-400">
                The server will calculate the final product total using
                current catalogue prices. Delivery charges are currently
                set to ৳0.
              </p>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-[#397b3c] px-5 py-4 text-sm font-semibold text-white transition hover:bg-[#2d6531] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  Placing your order...
                </>
              ) : (
                <>
                  Place order
                  <ArrowRight size={17} />
                </>
              )}
            </button>

            <div className="mt-5 flex items-center justify-center gap-2 text-xs text-gray-400">
              <ShieldCheck size={15} />
              Secure order submission
            </div>
          </aside>
        </form>
      </div>
    </main>
  );
}