
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Loader2,
  MapPin,
  Package,
  RefreshCw,
  Search,
  ShoppingBag,
  Truck,
  XCircle,
} from "lucide-react";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

type OrderItem = {
  name: string;
  image?: string;
  unit?: string;
  price: number;
  quantity: number;
};

type ManagerOrder = {
  _id: string;
  customerName?: string;
  customerEmail?: string;
  phone?: string;
  address?: string;
  city?: string;
  postalCode?: string;
  notes?: string;
  items: OrderItem[];
  managerSubtotal?: number;
  total: number;
  status: string;
  paymentStatus: string;
  paymentMethod?: string;
  createdAt: string;
  containsOtherStoreItems?: boolean;
};

const statuses = [
  "pending",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
];

const money = (amount: number) =>
  new Intl.NumberFormat("en-BD", {
    style: "currency",
    currency: "BDT",
    maximumFractionDigits: 0,
  }).format(amount || 0);

const statusStyle = (status: string) => {
  switch (status) {
    case "delivered":
      return "bg-emerald-50 text-emerald-700";
    case "cancelled":
      return "bg-red-50 text-red-700";
    case "shipped":
      return "bg-blue-50 text-blue-700";
    case "processing":
      return "bg-violet-50 text-violet-700";
    case "confirmed":
      return "bg-cyan-50 text-cyan-700";
    default:
      return "bg-amber-50 text-amber-700";
  }
};

export default function ManagerOrdersPage() {
  const [orders, setOrders] = useState<ManagerOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [reload, setReload] = useState(0);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${API_URL}/api/manager/orders`, {
        credentials: "include",
        cache: "no-store",
        headers: { Accept: "application/json" },
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Could not load your orders.");
      }

      const data = Array.isArray(result.data)
        ? result.data
        : Array.isArray(result.data?.orders)
          ? result.data.orders
          : [];

      setOrders(data);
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
  }, [loadOrders, reload]);

  const updateStatus = async (order: ManagerOrder, status: string) => {
    if (status === order.status) return;

    setUpdatingId(order._id);
    setError("");
    setSuccess("");

    try {
      const response = await fetch(
        `${API_URL}/api/manager/orders/${order._id}/status`,
        {
          method: "PATCH",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({ status }),
        },
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Could not update order status.");
      }

      setOrders((current) =>
        current.map((item) =>
          item._id === order._id ? { ...item, status } : item,
        ),
      );

      setSuccess(`Order status updated to ${status.replace("_", " ")}.`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong.",
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const filteredOrders = orders.filter((order) => {
    const matchesFilter = filter === "all" || order.status === filter;
    const query = search.trim().toLowerCase();

    const matchesSearch =
      !query ||
      (order.customerName || "").toLowerCase().includes(query) ||
      (order.customerEmail || "").toLowerCase().includes(query) ||
      order._id.toLowerCase().includes(query) ||
      (order.phone || "").toLowerCase().includes(query);

    return matchesFilter && matchesSearch;
  });

  const pendingCount = orders.filter(
    (order) => order.status === "pending",
  ).length;

  const activeCount = orders.filter((order) =>
    ["confirmed", "processing", "shipped"].includes(order.status),
  ).length;

  const completedCount = orders.filter(
    (order) => order.status === "delivered",
  ).length;

  return (
    <main className="min-h-screen bg-[#f7f8f5] px-4 py-8 text-[#17251d] sm:px-6 lg:px-10">
      <div className="mx-auto max-w-7xl">
        <Link
          href="/dashboard/manager"
          className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-gray-500 transition hover:text-emerald-700"
        >
          <ArrowLeft size={17} />
          Back to dashboard
        </Link>

        <header className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-emerald-700">
              <ShoppingBag size={17} />
              Store operations
            </div>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Manage orders
            </h1>
            <p className="mt-2 text-sm text-gray-500">
              Review customer orders and keep delivery progress up to date.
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
            Refresh orders
          </button>
        </header>

        <section className="mb-6 grid gap-4 sm:grid-cols-3">
          {[
            {
              label: "Pending orders",
              value: pendingCount,
              icon: Clock3,
              color: "bg-amber-50 text-amber-700",
            },
            {
              label: "In progress",
              value: activeCount,
              icon: Truck,
              color: "bg-blue-50 text-blue-700",
            },
            {
              label: "Delivered",
              value: completedCount,
              icon: CheckCircle2,
              color: "bg-emerald-50 text-emerald-700",
            },
          ].map((stat) => {
            const Icon = stat.icon;

            return (
              <article
                key={stat.label}
                className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-gray-500">
                    {stat.label}
                  </p>
                  <span className={`rounded-xl p-2.5 ${stat.color}`}>
                    <Icon size={19} />
                  </span>
                </div>
                <p className="mt-4 text-3xl font-bold">{stat.value}</p>
              </article>
            );
          })}
        </section>

        {error && (
          <div className="mb-5 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <XCircle size={18} className="mt-0.5 shrink-0" />
            <p>{error}</p>
          </div>
        )}

        {success && (
          <div className="mb-5 flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
            <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
            <p>{success}</p>
          </div>
        )}

        <section className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
          <div className="flex flex-col gap-4 border-b border-gray-100 p-5 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="text-lg font-bold">Order history</h2>
              <p className="mt-1 text-sm text-gray-500">
                {filteredOrders.length} of {orders.length} orders
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="relative">
                <Search
                  size={17}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search customer or order..."
                  className="w-full rounded-xl border border-gray-200 bg-gray-50 py-3 pl-10 pr-4 text-sm outline-none focus:border-emerald-500 sm:w-64"
                />
              </div>

              <select
                value={filter}
                onChange={(event) => setFilter(event.target.value)}
                className="rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-emerald-500"
              >
                <option value="all">All statuses</option>
                {statuses.map((status) => (
                  <option key={status} value={status}>
                    {status.replace("_", " ").replace(/\b\w/g, (c) => c.toUpperCase())}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {loading ? (
            <div className="space-y-4 p-5">
              {[1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="h-48 animate-pulse rounded-xl bg-gray-100"
                />
              ))}
            </div>
          ) : filteredOrders.length === 0 ? (
            <div className="px-5 py-16 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
                <ShoppingBag size={25} />
              </div>
              <h3 className="mt-4 text-lg font-bold">No orders found</h3>
              <p className="mt-2 text-sm text-gray-500">
                {search || filter !== "all"
                  ? "Try changing your search or status filter."
                  : "New customer orders for your store will appear here."}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {filteredOrders.map((order) => {
                const terminal = ["delivered", "cancelled"].includes(
                  order.status,
                );

                return (
                  <article key={order._id} className="p-5 sm:p-6">
                    <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-bold">
                            Order #{order._id.slice(-8).toUpperCase()}
                          </h3>
                          <span
                            className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${statusStyle(order.status)}`}
                          >
                            {order.status.replace("_", " ")}
                          </span>
                        </div>

                        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-2 text-xs text-gray-500">
                          <span className="inline-flex items-center gap-1.5">
                            <CalendarDays size={14} />
                            {new Date(order.createdAt).toLocaleString()}
                          </span>
                          <span>
                            Payment:{" "}
                            <strong className="capitalize text-gray-700">
                              {order.paymentStatus || "unpaid"}
                            </strong>
                          </span>
                          <span>
                            Method:{" "}
                            <strong className="uppercase text-gray-700">
                              {order.paymentMethod || "COD"}
                            </strong>
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                        <span className="text-lg font-bold text-emerald-700">
                          {money(order.managerSubtotal ?? order.total)}
                        </span>

                        <select
                          value={order.status}
                          disabled={terminal || updatingId === order._id}
                          onChange={(event) =>
                            void updateStatus(order, event.target.value)
                          }
                          className="rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm font-semibold outline-none focus:border-emerald-500 disabled:cursor-not-allowed disabled:bg-gray-100 disabled:opacity-60"
                        >
                          {statuses.map((status) => (
                            <option key={status} value={status}>
                              {status.replace("_", " ").replace(/\b\w/g, (c) => c.toUpperCase())}
                            </option>
                          ))}
                        </select>

                        {updatingId === order._id && (
                          <Loader2
                            size={18}
                            className="animate-spin text-emerald-700"
                          />
                        )}
                      </div>
                    </div>

                    <div className="mt-5 grid gap-5 lg:grid-cols-2">
                      <div>
                        <p className="mb-3 text-xs font-bold uppercase tracking-wide text-gray-400">
                          Ordered items
                        </p>
                        <div className="space-y-3">
                          {(order.items || []).map((item, index) => (
                            <div
                              key={`${item.name}-${index}`}
                              className="flex items-center justify-between gap-3"
                            >
                              <div className="flex min-w-0 items-center gap-3">
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-gray-100 text-gray-400">
                                  {item.image ? (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img
                                      src={item.image}
                                      alt={item.name}
                                      className="h-full w-full object-cover"
                                    />
                                  ) : (
                                    <Package size={17} />
                                  )}
                                </div>
                                <div className="min-w-0">
                                  <p className="truncate text-sm font-semibold">
                                    {item.name}
                                  </p>
                                  <p className="text-xs text-gray-500">
                                    {item.quantity} × {money(item.price)}
                                    {item.unit ? ` / ${item.unit}` : ""}
                                  </p>
                                </div>
                              </div>
                              <span className="shrink-0 text-sm font-semibold">
                                {money(item.price * item.quantity)}
                              </span>
                            </div>
                          ))}
                        </div>

                        {order.containsOtherStoreItems && (
                          <p className="mt-3 rounded-lg bg-amber-50 p-3 text-xs text-amber-800">
                            This customer order also contains items from another store.
The amount shown is your store&apos;s subtotal.                          </p>
                        )}
                      </div>

                      <div className="rounded-xl bg-[#f7f8f5] p-4">
                        <p className="mb-3 text-xs font-bold uppercase tracking-wide text-gray-400">
                          Customer details
                        </p>
                        <p className="font-semibold">
                          {order.customerName || "Customer"}
                        </p>
                        {order.customerEmail && (
                          <p className="mt-1 break-all text-sm text-gray-500">
                            {order.customerEmail}
                          </p>
                        )}
                        {order.phone && (
                          <p className="mt-1 text-sm text-gray-500">
                            {order.phone}
                          </p>
                        )}
                        {(order.address || order.city) && (
                          <p className="mt-3 flex items-start gap-2 text-sm text-gray-600">
                            <MapPin
                              size={16}
                              className="mt-0.5 shrink-0 text-emerald-700"
                            />
                            <span>
                              {[order.address, order.city, order.postalCode]
                                .filter(Boolean)
                                .join(", ")}
                            </span>
                          </p>
                        )}
                        {order.notes && (
                          <p className="mt-3 border-t border-gray-200 pt-3 text-sm text-gray-500">
                            <strong className="text-gray-700">Note:</strong>{" "}
                            {order.notes}
                          </p>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <footer className="mt-8 border-t border-gray-200 py-5 text-xs text-gray-400">
          GreenBasket Manager Workspace · Order management
        </footer>
      </div>
    </main>
  );
}
