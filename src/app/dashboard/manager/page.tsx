
"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  ArrowRight,
  Banknote,
  Boxes,
  CheckCircle2,
  Clock3,
  LayoutDashboard,
  Package,
  RefreshCw,
  ShoppingBag,
  Store,
  TrendingUp,
  AlertTriangle,
  XCircle,
} from "lucide-react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

type Overview = {
  store: {
    name: string;
    address?: string;
    isActive: boolean;
  };
  products: {
    total: number;
    available: number;
    lowStock: number;
    outOfStock: number;
  };
  orders: {
    total: number;
    pending: number;
    completed: number;
  };
  sales: number;
};

const money = (amount: number) =>
  new Intl.NumberFormat("en-BD", {
    style: "currency",
    currency: "BDT",
    maximumFractionDigits: 0,
  }).format(amount || 0);

const number = (value: number) =>
  new Intl.NumberFormat("en-US").format(value || 0);

export default function ManagerDashboardPage() {
  const [overview, setOverview] = useState<Overview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${API_URL}/api/manager/overview`, {
        method: "GET",
        credentials: "include",
        headers: { Accept: "application/json" },
        cache: "no-store",
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to load your store dashboard.",
        );
      }

      setOverview(result.data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadOverview();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [loadOverview, reload]);

  const stats = overview
    ? [
        {
          label: "Total products",
          value: number(overview.products.total),
          detail: "Products in your store",
          icon: Package,
          color: "bg-blue-50 text-blue-600",
        },
        {
          label: "Available products",
          value: number(overview.products.available),
          detail: "Active and in stock",
          icon: CheckCircle2,
          color: "bg-emerald-50 text-emerald-600",
        },
        {
          label: "Pending orders",
          value: number(overview.orders.pending),
          detail: "Awaiting your attention",
          icon: Clock3,
          color: "bg-amber-50 text-amber-600",
        },
        {
          label: "Completed orders",
          value: number(overview.orders.completed),
          detail: "Successfully delivered",
          icon: ShoppingBag,
          color: "bg-violet-50 text-violet-600",
        },
      ]
    : [];

  return (
    <main className="min-h-screen bg-[#f7f8f5] px-4 py-8 text-[#17251d] sm:px-6 lg:px-10">
      <div className="mx-auto max-w-7xl">
        <header className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <div className="mb-2 flex items-center gap-2 text-sm font-medium text-emerald-700">
              <LayoutDashboard size={16} />
              GreenBasket Store Management
            </div>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Manager dashboard
            </h1>
            <p className="mt-2 text-sm text-gray-500">
              Manage your products, inventory, orders and store performance.
            </p>
          </div>

          <button
            onClick={() => setReload((value) => value + 1)}
            disabled={loading}
            className="inline-flex w-fit items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-semibold shadow-sm transition hover:border-emerald-300 disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={loading ? "animate-spin" : ""}
            />
            Refresh data
          </button>
        </header>

        {error && (
          <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-red-200 bg-red-50 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <XCircle size={20} className="mt-0.5 shrink-0 text-red-600" />
              <div>
                <p className="font-semibold text-red-800">
                  Could not load manager dashboard
                </p>
                <p className="mt-1 text-sm text-red-700">{error}</p>
              </div>
            </div>
            <button
              onClick={() => setReload((value) => value + 1)}
              className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
            >
              Try again
            </button>
          </div>
        )}

        {loading && !overview ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <div
                key={index}
                className="h-36 animate-pulse rounded-2xl bg-white"
              />
            ))}
            <div className="h-64 animate-pulse rounded-2xl bg-white sm:col-span-2" />
            <div className="h-64 animate-pulse rounded-2xl bg-white sm:col-span-2" />
          </div>
        ) : overview ? (
          <>
            <section className="mb-6 rounded-2xl bg-[#173d2c] p-6 text-white shadow-sm sm:p-8">
              <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
                <div>
                  <div className="flex items-center gap-2 text-sm text-emerald-200">
                    <Store size={16} />
                    Your assigned store
                  </div>
                  <h2 className="mt-3 text-2xl font-bold sm:text-3xl">
                    {overview.store.name}
                  </h2>
                  <p className="mt-2 text-sm text-white/65">
                    {overview.store.address || "Manage your store from one place."}
                  </p>
                </div>
                <span className={`inline-flex w-fit items-center gap-2 rounded-full px-3 py-2 text-xs font-semibold ${
                  overview.store.isActive
                    ? "bg-emerald-400/15 text-emerald-200"
                    : "bg-red-400/15 text-red-200"
                }`}>
                  <span className={`h-2 w-2 rounded-full ${
                    overview.store.isActive ? "bg-emerald-300" : "bg-red-300"
                  }`} />
                  {overview.store.isActive ? "Store active" : "Store inactive"}
                </span>
              </div>
            </section>

            <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {stats.map((stat) => {
                const Icon = stat.icon;

                return (
                  <article
                    key={stat.label}
                    className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium text-gray-500">
                        {stat.label}
                      </p>
                      <div className={`rounded-xl p-2.5 ${stat.color}`}>
                        <Icon size={20} />
                      </div>
                    </div>
                    <p className="mt-5 text-3xl font-bold tracking-tight">
                      {stat.value}
                    </p>
                    <p className="mt-1 text-xs text-gray-500">{stat.detail}</p>
                  </article>
                );
              })}
            </section>

            <section className="mt-6 grid gap-6 lg:grid-cols-3">
              <article className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm lg:col-span-2">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold">Inventory health</h2>
                    <p className="mt-1 text-sm text-gray-500">
                      Keep your store stocked and ready for customers.
                    </p>
                  </div>
                  <div className="rounded-xl bg-emerald-50 p-3 text-emerald-600">
                    <Boxes size={21} />
                  </div>
                </div>

                <div className="mt-7 space-y-6">
                  <div>
                    <div className="mb-2 flex justify-between text-sm">
                      <span className="font-medium text-gray-600">
                        Available stock
                      </span>
                      <span className="font-bold">
                        {number(overview.products.available)}
                      </span>
                    </div>
                    <div className="h-3 overflow-hidden rounded-full bg-gray-100">
                      <div
                        className="h-full rounded-full bg-emerald-500 transition-all"
                        style={{
                          width: `${
                            overview.products.total
                              ? (overview.products.available /
                                  overview.products.total) *
                                100
                              : 0
                          }%`,
                        }}
                      />
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="rounded-xl bg-amber-50 p-4">
                      <div className="flex items-center gap-2 text-amber-700">
                        <AlertTriangle size={18} />
                        <span className="text-sm font-semibold">Low stock</span>
                      </div>
                      <p className="mt-3 text-2xl font-bold text-amber-800">
                        {number(overview.products.lowStock)}
                      </p>
                      <p className="mt-1 text-xs text-amber-700">
                        Products with 1 to 5 units remaining
                      </p>
                    </div>

                    <div className="rounded-xl bg-red-50 p-4">
                      <div className="flex items-center gap-2 text-red-700">
                        <XCircle size={18} />
                        <span className="text-sm font-semibold">
                          Out of stock
                        </span>
                      </div>
                      <p className="mt-3 text-2xl font-bold text-red-800">
                        {number(overview.products.outOfStock)}
                      </p>
                      <p className="mt-1 text-xs text-red-700">
                        Active products needing restock
                      </p>
                    </div>
                  </div>
                </div>
              </article>

              <article className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-lg font-bold">Store sales</h2>
                    <p className="mt-1 text-sm text-gray-500">
                      From delivered orders
                    </p>
                  </div>
                  <div className="rounded-xl bg-emerald-50 p-3 text-emerald-600">
                    <Banknote size={21} />
                  </div>
                </div>

                <p className="mt-8 break-words text-3xl font-bold tracking-tight text-emerald-700">
                  {money(overview.sales)}
                </p>
                <div className="mt-4 flex items-center gap-2 text-xs text-gray-500">
                  <TrendingUp size={15} className="text-emerald-600" />
                  Total delivered order value
                </div>

                <div className="mt-8 rounded-xl bg-[#f5f8f3] p-4">
                  <p className="text-sm font-semibold">Order summary</p>
                  <div className="mt-3 flex items-center justify-between text-sm">
                    <span className="text-gray-500">All orders</span>
                    <span className="font-semibold">
                      {number(overview.orders.total)}
                    </span>
                  </div>
                  <div className="mt-2 flex items-center justify-between text-sm">
                    <span className="text-gray-500">Pending</span>
                    <span className="font-semibold text-amber-600">
                      {number(overview.orders.pending)}
                    </span>
                  </div>
                </div>
              </article>
            </section>

            <section className="mt-6 grid gap-4 sm:grid-cols-2">
              <Link
                href="/dashboard/manager/products"
                className="group rounded-2xl border border-gray-100 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-200 hover:shadow-md"
              >
                <div className="flex items-center justify-between">
                  <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
                    <Package size={22} />
                  </div>
                  <ArrowRight
                    size={19}
                    className="text-gray-400 transition group-hover:translate-x-1 group-hover:text-emerald-700"
                  />
                </div>
                <h3 className="mt-5 text-lg font-bold">Manage products</h3>
                <p className="mt-2 text-sm leading-6 text-gray-500">
                  Add products, update prices, manage inventory and availability.
                </p>
              </Link>

              <Link
                href="/dashboard/manager/orders"
                className="group rounded-2xl border border-gray-100 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-200 hover:shadow-md"
              >
                <div className="flex items-center justify-between">
                  <div className="rounded-xl bg-violet-50 p-3 text-violet-600">
                    <ShoppingBag size={22} />
                  </div>
                  <ArrowRight
                    size={19}
                    className="text-gray-400 transition group-hover:translate-x-1 group-hover:text-emerald-700"
                  />
                </div>
                <h3 className="mt-5 text-lg font-bold">Manage orders</h3>
                <p className="mt-2 text-sm leading-6 text-gray-500">
                  Review customer orders and update delivery progress.
                </p>
              </Link>
            </section>

            <footer className="mt-8 flex flex-wrap items-center justify-between gap-2 border-t border-gray-200 py-5 text-xs text-gray-400">
              <span>GreenBasket Manager Workspace</span>
              <span className="flex items-center gap-1">
                <Activity size={13} />
                Live store data
              </span>
            </footer>
          </>
        ) : null}
      </div>
    </main>
  );
}
