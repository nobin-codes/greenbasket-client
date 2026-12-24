
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  Banknote,
  Boxes,
  Building2,
  CheckCircle2,
  Clock3,
  LayoutDashboard,
  Package,
  RefreshCw,
  ShoppingBag,
  Store,
  Users,
  XCircle,
} from "lucide-react";

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
).replace(/\/$/, "");

type Overview = {
  users: {
    total: number;
    customers: number;
    managers: number;
    admins: number;
  };
  stores: { total: number };
  products: {
    total: number;
    active: number;
    inactive: number;
  };
  orders: {
    total: number;
    pending: number;
    confirmed: number;
    processing: number;
    shipped: number;
    delivered: number;
    cancelled: number;
    paid: number;
  };
  applications: { pending: number };
  revenue: number;
};

const formatNumber = (value: number) =>
  new Intl.NumberFormat("en-US").format(value || 0);

const formatMoney = (value: number) =>
  new Intl.NumberFormat("en-BD", {
    style: "currency",
    currency: "BDT",
    maximumFractionDigits: 0,
  }).format(value || 0);

const quickActions = [
  {
    title: "Manage orders",
    description: "Review orders and update their delivery status.",
    href: "/admin/orders",
    icon: ShoppingBag,
    color: "bg-orange-50 text-orange-600",
  },
  {
    title: "Manage managers",
    description: "View store managers and control account access.",
    href: "/admin/managers",
    icon: Users,
    color: "bg-blue-50 text-blue-600",
  },
  {
    title: "Manager applications",
    description: "Review and approve store manager applications.",
    href: "/admin/manager-applications",
    icon: Building2,
    color: "bg-violet-50 text-violet-600",
  },
  {
    title: "Browse products",
    description: "View products currently listed in the marketplace.",
    href: "/shop",
    icon: Package,
    color: "bg-emerald-50 text-emerald-600",
  },
  {
    title: "View marketplace",
    description: "Visit the customer-facing GreenBasket website.",
    href: "/",
    icon: Store,
    color: "bg-blue-50 text-blue-600",
  },
];

export default function AdminDashboardPage() {
  const [overview, setOverview] = useState<Overview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${API_URL}/api/admin/overview`, {
        method: "GET",
        credentials: "include",
        headers: { Accept: "application/json" },
        cache: "no-store",
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message ||
            (response.status === 401 || response.status === 403
              ? "You do not have permission to access this dashboard."
              : "Unable to load dashboard data."),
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
          label: "Total users",
          value: formatNumber(overview.users.total),
          detail: `${formatNumber(overview.users.customers)} customers`,
          icon: Users,
          color: "bg-blue-50 text-blue-600",
        },
        {
          label: "Store managers",
          value: formatNumber(overview.users.managers),
          detail: `${formatNumber(overview.stores.total)} stores`,
          icon: Store,
          color: "bg-violet-50 text-violet-600",
        },
        {
          label: "Total products",
          value: formatNumber(overview.products.total),
          detail: `${formatNumber(overview.products.active)} active`,
          icon: Package,
          color: "bg-emerald-50 text-emerald-600",
        },
        {
          label: "Total orders",
          value: formatNumber(overview.orders.total),
          detail: `${formatNumber(overview.orders.pending)} pending`,
          icon: ShoppingBag,
          color: "bg-orange-50 text-orange-600",
        },
      ]
    : [];

  const orderStatuses = overview
    ? [
        { label: "Pending", value: overview.orders.pending, color: "bg-amber-500" },
        { label: "Confirmed", value: overview.orders.confirmed, color: "bg-blue-500" },
        { label: "Processing", value: overview.orders.processing, color: "bg-violet-500" },
        { label: "Shipped", value: overview.orders.shipped, color: "bg-cyan-500" },
        { label: "Delivered", value: overview.orders.delivered, color: "bg-emerald-500" },
        { label: "Cancelled", value: overview.orders.cancelled, color: "bg-rose-500" },
      ]
    : [];

  const totalOrders = overview?.orders.total || 0;

  return (
    <main className="min-h-screen bg-[#f7f8f5] px-4 pb-10 pt-28 text-[#17251d] sm:px-6 sm:pt-32 lg:px-10">
      <div className="mx-auto max-w-7xl">
        <header className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <div className="mb-2 flex items-center gap-2 text-sm font-medium text-emerald-700">
              <LayoutDashboard size={16} />
              GreenBasket Administration
            </div>

            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Dashboard overview
            </h1>

            <p className="mt-2 text-sm text-gray-500">
              Monitor and manage your GreenBasket marketplace.
            </p>
          </div>

          <button
            onClick={() => setReload((value) => value + 1)}
            disabled={loading}
            className="inline-flex w-fit items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold shadow-sm transition hover:border-emerald-300 hover:text-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            Refresh data
          </button>
        </header>

        {error && (
          <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-red-200 bg-red-50 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <XCircle className="mt-0.5 shrink-0 text-red-600" size={20} />
              <div>
                <p className="font-semibold text-red-800">
                  Could not load dashboard
                </p>
                <p className="mt-1 text-sm text-red-700">{error}</p>
              </div>
            </div>

            <button
              onClick={() => setReload((value) => value + 1)}
              disabled={loading}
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
                className="h-36 animate-pulse rounded-2xl border border-gray-100 bg-white"
              />
            ))}
            <div className="h-80 animate-pulse rounded-2xl bg-white sm:col-span-2" />
            <div className="h-80 animate-pulse rounded-2xl bg-white sm:col-span-2" />
          </div>
        ) : overview ? (
          <>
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

                    <p className="mt-1 text-xs text-gray-500">
                      {stat.detail}
                    </p>
                  </article>
                );
              })}
            </section>

            <section className="mt-8">
              <div className="mb-4">
                <h2 className="text-xl font-bold">Quick actions</h2>
                <p className="mt-1 text-sm text-gray-500">
                  Go directly to your marketplace management pages.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
                {quickActions.map((action) => {
                  const Icon = action.icon;

                  return (
                    <Link
                      key={action.href}
                      href={action.href}
                      className="group flex min-h-36 items-start justify-between gap-3 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:border-emerald-200 hover:shadow-md"
                    >
                      <div>
                        <div className={`mb-4 inline-flex rounded-xl p-2.5 ${action.color}`}>
                          <Icon size={20} />
                        </div>

                        <h3 className="font-bold">{action.title}</h3>
                        <p className="mt-1 text-xs leading-5 text-gray-500">
                          {action.description}
                        </p>
                      </div>

                      <ArrowRight
                        size={18}
                        className="mt-1 shrink-0 text-gray-400 transition group-hover:translate-x-1 group-hover:text-emerald-700"
                      />
                    </Link>
                  );
                })}
              </div>
            </section>

            <section className="mt-8 grid gap-6 lg:grid-cols-3">
              <article className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm lg:col-span-2">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold">Order overview</h2>
                    <p className="mt-1 text-sm text-gray-500">
                      Current order status breakdown
                    </p>
                  </div>

                  <div className="rounded-xl bg-orange-50 p-3 text-orange-600">
                    <Boxes size={21} />
                  </div>
                </div>

                <div className="mt-7 space-y-5">
                  {orderStatuses.map((status) => {
                    const percentage =
                      totalOrders > 0
                        ? (status.value / totalOrders) * 100
                        : 0;

                    return (
                      <div key={status.label}>
                        <div className="mb-2 flex items-center justify-between text-sm">
                          <span className="font-medium text-gray-600">
                            {status.label}
                          </span>
                          <span className="font-semibold">
                            {formatNumber(status.value)}
                          </span>
                        </div>

                        <div className="h-2.5 overflow-hidden rounded-full bg-gray-100">
                          <div
                            className={`h-full rounded-full transition-all duration-700 ${status.color}`}
                            style={{ width: `${percentage}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-7 grid grid-cols-2 gap-3 border-t border-gray-100 pt-5">
                  <div>
                    <p className="text-xs text-gray-500">Total orders</p>
                    <p className="mt-1 text-xl font-bold">
                      {formatNumber(overview.orders.total)}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-gray-500">Paid orders</p>
                    <p className="mt-1 text-xl font-bold text-emerald-600">
                      {formatNumber(overview.orders.paid)}
                    </p>
                  </div>
                </div>

                <Link
                  href="/admin/orders"
                  className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-emerald-700 hover:text-emerald-800"
                >
                  Manage all orders <ArrowRight size={16} />
                </Link>
              </article>

              <article className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-lg font-bold">Revenue</h2>
                    <p className="mt-1 text-sm text-gray-500">
                      From successful payments
                    </p>
                  </div>

                  <div className="rounded-xl bg-emerald-50 p-3 text-emerald-600">
                    <Banknote size={21} />
                  </div>
                </div>

                <p className="mt-8 break-words text-3xl font-bold tracking-tight text-emerald-700">
                  {formatMoney(overview.revenue)}
                </p>

                <div className="mt-4 flex items-center gap-2 text-xs text-gray-500">
                  <CheckCircle2 size={15} className="text-emerald-600" />
                  Based on orders marked as paid
                </div>

                <div className="mt-8 rounded-xl bg-[#f5f8f3] p-4">
                  <p className="text-sm font-semibold">Payment summary</p>

                  <div className="mt-3 flex items-center justify-between text-sm">
                    <span className="text-gray-500">Paid orders</span>
                    <span className="font-semibold">
                      {formatNumber(overview.orders.paid)}
                    </span>
                  </div>

                  <div className="mt-2 flex items-center justify-between text-sm">
                    <span className="text-gray-500">Unpaid orders</span>
                    <span className="font-semibold">
                      {formatNumber(
                        Math.max(
                          0,
                          overview.orders.total - overview.orders.paid,
                        ),
                      )}
                    </span>
                  </div>
                </div>
              </article>
            </section>

            <section className="mt-8 grid gap-6 md:grid-cols-2">
              <Link
                href="/admin/manager-applications"
                className="group block rounded-2xl border border-gray-100 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:border-violet-200 hover:shadow-md"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="rounded-xl bg-violet-50 p-3 text-violet-600">
                      <Building2 size={21} />
                    </div>

                    <div>
                      <h2 className="font-bold">Manager applications</h2>
                      <p className="text-sm text-gray-500">
                        Review store applications
                      </p>
                    </div>
                  </div>

                  <ArrowRight
                    size={18}
                    className="shrink-0 text-gray-400 transition group-hover:translate-x-1 group-hover:text-violet-700"
                  />
                </div>

                <p className="mt-6 text-3xl font-bold">
                  {formatNumber(overview.applications.pending)}
                </p>

                <p className="mt-1 text-sm text-gray-500">
                  Pending applications
                </p>

                <div className="mt-5 flex items-center gap-2 text-sm font-medium text-amber-600">
                  <Clock3 size={16} />
                  {overview.applications.pending > 0
                    ? "Requires admin review"
                    : "No pending applications"}
                </div>
              </Link>

              <article className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
                    <Activity size={21} />
                  </div>

                  <div>
                    <h2 className="font-bold">Marketplace health</h2>
                    <p className="text-sm text-gray-500">
                      Current platform activity
                    </p>
                  </div>
                </div>

                <div className="mt-6 grid grid-cols-2 gap-5">
                  <div>
                    <p className="text-xs text-gray-500">Active products</p>
                    <p className="mt-1 text-2xl font-bold text-emerald-600">
                      {formatNumber(overview.products.active)}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-gray-500">Inactive products</p>
                    <p className="mt-1 text-2xl font-bold text-gray-700">
                      {formatNumber(overview.products.inactive)}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-gray-500">Customers</p>
                    <p className="mt-1 text-xl font-bold">
                      {formatNumber(overview.users.customers)}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-gray-500">Administrators</p>
                    <p className="mt-1 text-xl font-bold">
                      {formatNumber(overview.users.admins)}
                    </p>
                  </div>
                </div>
              </article>
            </section>

            <footer className="mt-8 flex flex-wrap items-center justify-between gap-2 border-t border-gray-200 py-5 text-xs text-gray-400">
              <span>GreenBasket Admin Dashboard</span>
              <span>Live marketplace data</span>
            </footer>
          </>
        ) : null}
      </div>
    </main>
  );
}
