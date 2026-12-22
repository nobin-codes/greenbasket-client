
"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  ArrowRight,
  ShoppingBag,
  Package,
  Clock3,
  CheckCircle2,
  Truck,
  XCircle,
  RefreshCw,
  LayoutDashboard,
  ShoppingCart,
  MapPin,
  CalendarDays,
  User,
} from "lucide-react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

type Order = {
  _id: string;
  items: {
    name: string;
    image?: string;
    quantity: number;
    price: number;
    unit: string;
  }[];
  total: number;
  status: string;
  paymentStatus: string;
  createdAt: string;
};

const money = (amount: number) =>
  new Intl.NumberFormat("en-BD", {
    style: "currency",
    currency: "BDT",
    maximumFractionDigits: 0,
  }).format(amount);

const statusStyle: Record<string, string> = {
  pending: "bg-amber-50 text-amber-700",
  confirmed: "bg-blue-50 text-blue-700",
  processing: "bg-violet-50 text-violet-700",
  shipped: "bg-indigo-50 text-indigo-700",
  delivered: "bg-emerald-50 text-emerald-700",
  cancelled: "bg-red-50 text-red-700",
};

export default function CustomerDashboard() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${API_URL}/api/orders/my-orders`, {
        credentials: "include",
        cache: "no-store",
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Unable to load your orders.");
      }

      setOrders(Array.isArray(result.data) ? result.data : []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadOrders();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [loadOrders]);

  const totalSpent = orders
    .filter((order) => order.paymentStatus === "paid")
    .reduce((sum, order) => sum + order.total, 0);

  const activeOrders = orders.filter(
    (order) =>
      !["delivered", "cancelled"].includes(order.status),
  ).length;

  const deliveredOrders = orders.filter(
    (order) => order.status === "delivered",
  ).length;

  const stats = [
    {
      label: "Total orders",
      value: orders.length,
      icon: ShoppingBag,
      color: "bg-blue-50 text-blue-600",
    },
    {
      label: "Active orders",
      value: activeOrders,
      icon: Clock3,
      color: "bg-amber-50 text-amber-600",
    },
    {
      label: "Delivered",
      value: deliveredOrders,
      icon: CheckCircle2,
      color: "bg-emerald-50 text-emerald-600",
    },
    {
      label: "Paid total",
      value: money(totalSpent),
      icon: Package,
      color: "bg-violet-50 text-violet-600",
    },
  ];

  return (
    <main className="min-h-screen bg-[#f7f8f5] px-4 py-8 text-[#17251d] sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="mb-2 flex items-center gap-2 text-sm font-medium text-emerald-700">
              <LayoutDashboard size={16} />
              Customer workspace
            </div>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              My Dashboard
            </h1>
            <p className="mt-2 text-sm text-gray-500">
              Track your grocery orders and manage your shopping.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              href="/shop"
              className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-semibold transition hover:border-emerald-300"
            >
              <ShoppingBag size={17} />
              Shop
            </Link>
            <Link
              href="/cart"
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-3 text-sm font-semibold text-white transition hover:bg-emerald-800"
            >
              <ShoppingCart size={17} />
              My Cart
            </Link>
          </div>
        </div>

        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat) => {
            const Icon = stat.icon;

            return (
              <div
                key={stat.label}
                className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500">{stat.label}</p>
                    <p className="mt-3 text-2xl font-bold">
                      {loading ? "..." : stat.value}
                    </p>
                  </div>
                  <div className={`rounded-xl p-3 ${stat.color}`}>
                    <Icon size={22} />
                  </div>
                </div>
              </div>
            );
          })}
        </section>

        <section className="mt-8 grid gap-6 lg:grid-cols-[1fr_300px]">
          <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 p-5">
              <div>
                <h2 className="text-lg font-bold">Recent orders</h2>
                <p className="mt-1 text-sm text-gray-500">
                  Your latest grocery purchases
                </p>
              </div>

              <button
                onClick={() => void loadOrders()}
                disabled={loading}
                className="inline-flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium transition hover:bg-gray-50 disabled:opacity-50"
              >
                <RefreshCw
                  size={15}
                  className={loading ? "animate-spin" : ""}
                />
                Refresh
              </button>
            </div>

            {error ? (
              <div className="p-8 text-center">
                <p className="text-sm text-red-600">{error}</p>
                <button
                  onClick={() => void loadOrders()}
                  className="mt-4 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white"
                >
                  Try again
                </button>
              </div>
            ) : loading ? (
              <div className="space-y-4 p-5">
                {[1, 2, 3].map((item) => (
                  <div
                    key={item}
                    className="h-20 animate-pulse rounded-xl bg-gray-100"
                  />
                ))}
              </div>
            ) : orders.length === 0 ? (
              <div className="px-6 py-16 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
                  <ShoppingBag size={25} />
                </div>
                <h3 className="mt-4 font-bold">No orders yet</h3>
                <p className="mt-2 text-sm text-gray-500">
                  Your grocery orders will appear here.
                </p>
                <Link
                  href="/shop"
                  className="mt-5 inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-800"
                >
                  Explore groceries <ArrowRight size={16} />
                </Link>
              </div>
            ) : (
              <div className="divide-y divide-gray-100">
                {orders.slice(0, 6).map((order) => (
                  <div
                    key={order._id}
                    className="flex flex-col gap-3 p-5 transition hover:bg-gray-50/70 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold">
                        Order #{order._id.slice(-8).toUpperCase()}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-gray-500">
                        <span className="inline-flex items-center gap-1">
                          <CalendarDays size={13} />
                          {new Date(order.createdAt).toLocaleDateString()}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Package size={13} />
                          {order.items?.length || 0} items
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-4 sm:justify-end">
                      <div className="text-left sm:text-right">
                        <p className="font-bold">{money(order.total)}</p>
                        <span
                          className={`mt-1 inline-flex rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${
                            statusStyle[order.status] ||
                            "bg-gray-100 text-gray-600"
                          }`}
                        >
                          {order.status.replace("_", " ")}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {!loading && orders.length > 0 && (
              <div className="border-t border-gray-100 p-4 text-center">
                <Link
                  href="/dashboard/orders"
                  className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-700 hover:text-emerald-800"
                >
                  View all orders <ArrowRight size={16} />
                </Link>
              </div>
            )}
          </div>

          <aside className="space-y-5">
            <div className="rounded-2xl bg-[#173d2c] p-6 text-white">
              <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-xl bg-white/10">
                <ShoppingBag size={22} />
              </div>
              <h3 className="text-xl font-bold">Fresh groceries, easier days.</h3>
              <p className="mt-2 text-sm leading-6 text-white/70">
                Discover quality products from trusted stores and get them
                delivered to your doorstep.
              </p>
              <Link
                href="/shop"
                className="mt-6 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-bold text-[#173d2c] transition hover:bg-emerald-50"
              >
                Start shopping <ArrowRight size={16} />
              </Link>
            </div>

            <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
              <h3 className="font-bold">Quick links</h3>
              <div className="mt-4 space-y-2">
                <Link
                  href="/shop"
                  className="flex items-center justify-between rounded-xl p-3 text-sm text-gray-600 transition hover:bg-emerald-50 hover:text-emerald-800"
                >
                  <span className="flex items-center gap-3">
                    <ShoppingBag size={17} /> Browse products
                  </span>
                  <ArrowRight size={15} />
                </Link>
                <Link
                  href="/cart"
                  className="flex items-center justify-between rounded-xl p-3 text-sm text-gray-600 transition hover:bg-emerald-50 hover:text-emerald-800"
                >
                  <span className="flex items-center gap-3">
                    <ShoppingCart size={17} /> Shopping cart
                  </span>
                  <ArrowRight size={15} />
                </Link>
                <Link
                  href="/dashboard/orders"
                  className="flex items-center justify-between rounded-xl p-3 text-sm text-gray-600 transition hover:bg-emerald-50 hover:text-emerald-800"
                >
                  <span className="flex items-center gap-3">
                    <Truck size={17} /> Order history
                  </span>
                  <ArrowRight size={15} />
                </Link>
              </div>
            </div>
          </aside>
        </section>

        <div className="mt-8 flex items-center gap-2 text-xs text-gray-400">
          <User size={14} />
          Your account and order information are private.
        </div>
      </div>
    </main>
  );
}
