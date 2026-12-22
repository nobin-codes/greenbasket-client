
"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ArrowLeft,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Eye,
  Filter,
  MapPin,
  Package,
  Phone,
  RefreshCw,
  Search,
  ShoppingBag,
  User,
  X,
  CheckCircle2,
  CreditCard,
} from "lucide-react";
import Link from "next/link";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

type OrderItem = {
  product: string;
  name: string;
  image: string;
  unit: string;
  price: number;
  quantity: number;
};

type Order = {
  _id: string;
  customerName: string;
  customerEmail: string;
  phone: string;
  address: string;
  city: string;
  postalCode: string;
  notes: string;
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  paymentMethod: string;
  paymentStatus: "unpaid" | "paid" | "failed";
  status:
    | "pending"
    | "confirmed"
    | "processing"
    | "shipped"
    | "delivered"
    | "cancelled";
  createdAt: string;
};

type Pagination = {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
};

const statuses = [
  "pending",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
] as const;

const statusStyles: Record<string, string> = {
  pending: "bg-amber-50 text-amber-700",
  confirmed: "bg-blue-50 text-blue-700",
  processing: "bg-violet-50 text-violet-700",
  shipped: "bg-cyan-50 text-cyan-700",
  delivered: "bg-emerald-50 text-emerald-700",
  cancelled: "bg-rose-50 text-rose-700",
};

const formatMoney = (value: number) =>
  new Intl.NumberFormat("en-BD", {
    style: "currency",
    currency: "BDT",
    maximumFractionDigits: 0,
  }).format(value || 0);

const formatDate = (value: string) =>
  new Intl.DateTimeFormat("en-BD", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));

const formatStatus = (value: string) =>
  value.charAt(0).toUpperCase() + value.slice(1);

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [pagination, setPagination] = useState<Pagination>({
    total: 0,
    page: 1,
    limit: 20,
    totalPages: 0,
  });
  const [status, setStatus] = useState("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [updating, setUpdating] = useState(false);
  const [notice, setNotice] = useState("");

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams({
        page: String(pagination.page),
        limit: String(pagination.limit),
      });

      if (status !== "all") params.set("status", status);
      if (search.trim()) params.set("search", search.trim());

      const response = await fetch(
        `${API_URL}/api/orders/admin/all?${params.toString()}`,
        {
          credentials: "include",
          headers: { Accept: "application/json" },
          cache: "no-store",
        },
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to load orders. Please try again.",
        );
      }

      setOrders(result.data || []);
      setPagination((current) => ({
        ...current,
        ...(result.pagination || {}),
      }));
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while loading orders.",
      );
    } finally {
      setLoading(false);
    }
  }, [pagination.page, pagination.limit, status, search]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadOrders();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [loadOrders, reload]);

  const updateOrder = async (
    orderId: string,
    updates: { status?: string; paymentStatus?: string },
  ) => {
    setUpdating(true);
    setNotice("");

    try {
      const response = await fetch(
        `${API_URL}/api/orders/admin/${orderId}`,
        {
          method: "PATCH",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify(updates),
        },
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to update this order.");
      }

      setSelectedOrder(result.data);
      setNotice("Order updated successfully.");
      await loadOrders();
    } catch (err) {
      setNotice(
        err instanceof Error ? err.message : "Unable to update this order.",
      );
    } finally {
      setUpdating(false);
    }
  };

  const handleSearch = (value: string) => {
    setSearch(value);
    setPagination((current) => ({ ...current, page: 1 }));
  };

  const handleStatusFilter = (value: string) => {
    setStatus(value);
    setPagination((current) => ({ ...current, page: 1 }));
  };

  const counts = {
    total: pagination.total,
    pending: orders.filter((order) => order.status === "pending").length,
    delivered: orders.filter((order) => order.status === "delivered").length,
  };

  return (
    <main className="min-h-screen bg-[#f7f8f5] px-4 py-8 text-[#17251d] sm:px-6 lg:px-10">
      <div className="mx-auto max-w-7xl">
        <header className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <Link
              href="/admin"
              className="mb-4 inline-flex items-center gap-2 text-sm font-medium text-gray-500 transition hover:text-emerald-700"
            >
              <ArrowLeft size={16} />
              Back to dashboard
            </Link>
            <div className="mb-2 flex items-center gap-2 text-sm font-medium text-emerald-700">
              <ShoppingBag size={16} />
              GreenBasket Administration
            </div>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Order management
            </h1>
            <p className="mt-2 text-sm text-gray-500">
              Review customer orders, delivery details and payment status.
            </p>
          </div>

          <button
            onClick={() => setReload((value) => value + 1)}
            disabled={loading}
            className="inline-flex w-fit items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold shadow-sm transition hover:border-emerald-300 hover:text-emerald-700 disabled:opacity-60"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            Refresh orders
          </button>
        </header>

        <section className="mb-6 grid gap-4 sm:grid-cols-3">
          <article className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">Total matching orders</p>
            <p className="mt-3 text-3xl font-bold">{counts.total}</p>
            <p className="mt-1 text-xs text-gray-400">Based on current filters</p>
          </article>
          <article className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">Pending on this page</p>
            <p className="mt-3 text-3xl font-bold text-amber-600">
              {counts.pending}
            </p>
            <p className="mt-1 text-xs text-gray-400">Awaiting confirmation</p>
          </article>
          <article className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">Delivered on this page</p>
            <p className="mt-3 text-3xl font-bold text-emerald-600">
              {counts.delivered}
            </p>
            <p className="mt-1 text-xs text-gray-400">Successfully delivered</p>
          </article>
        </section>

        <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="text-lg font-bold">All orders</h2>
              <p className="mt-1 text-sm text-gray-500">
                Search and manage marketplace orders.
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
                  onChange={(event) => handleSearch(event.target.value)}
                  placeholder="Search customer or order..."
                  className="w-full rounded-xl border border-gray-200 bg-white py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 sm:w-72"
                />
              </div>

              <div className="relative">
                <Filter
                  size={16}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                />
                <select
                  value={status}
                  onChange={(event) => handleStatusFilter(event.target.value)}
                  className="w-full appearance-none rounded-xl border border-gray-200 bg-white py-2.5 pl-9 pr-8 text-sm outline-none focus:border-emerald-500 sm:w-44"
                >
                  <option value="all">All statuses</option>
                  {statuses.map((item) => (
                    <option key={item} value={item}>
                      {formatStatus(item)}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {error && (
            <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              {error}
              <button
                onClick={() => setReload((value) => value + 1)}
                className="ml-2 font-semibold underline"
              >
                Try again
              </button>
            </div>
          )}

          {loading ? (
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, index) => (
                <div
                  key={index}
                  className="h-20 animate-pulse rounded-xl bg-gray-100"
                />
              ))}
            </div>
          ) : orders.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-gray-200 px-5 py-16 text-center">
              <Package className="mx-auto text-gray-300" size={36} />
              <h3 className="mt-4 font-semibold">No orders found</h3>
              <p className="mt-1 text-sm text-gray-500">
                Try changing your search or status filter.
              </p>
            </div>
          ) : (
            <>
              <div className="space-y-3">
                {orders.map((order) => (
                  <article
                    key={order._id}
                    className="flex flex-col gap-4 rounded-xl border border-gray-100 p-4 transition hover:border-emerald-200 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold">
                          #{order._id.slice(-8).toUpperCase()}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusStyles[order.status]}`}
                        >
                          {formatStatus(order.status)}
                        </span>
                      </div>

                      <p className="mt-2 flex items-center gap-2 text-sm font-medium text-gray-700">
                        <User size={14} className="text-gray-400" />
                        {order.customerName}
                      </p>
                      <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-500">
                        <span className="flex items-center gap-1">
                          <CalendarDays size={13} />
                          {formatDate(order.createdAt)}
                        </span>
                        <span className="flex items-center gap-1">
                          <Package size={13} />
                          {order.items.length} item(s)
                        </span>
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-4 sm:justify-end">
                      <div className="text-left sm:text-right">
                        <p className="font-bold">{formatMoney(order.total)}</p>
                        <p className="mt-1 text-xs text-gray-500">
                          {order.paymentMethod.toUpperCase()} ·{" "}
                          {formatStatus(order.paymentStatus)}
                        </p>
                      </div>
                      <button
                        onClick={() => {
                          setNotice("");
                          setSelectedOrder(order);
                        }}
                        className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#edf5ec] px-3.5 py-2.5 text-sm font-semibold text-emerald-800 transition hover:bg-emerald-100"
                      >
                        <Eye size={16} />
                        Details
                      </button>
                    </div>
                  </article>
                ))}
              </div>

              <div className="mt-6 flex flex-col gap-3 border-t border-gray-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm text-gray-500">
                  Showing {orders.length} of {pagination.total} orders · Page{" "}
                  {pagination.page} of {Math.max(1, pagination.totalPages)}
                </p>
                <div className="flex items-center gap-2">
                  <button
                    disabled={pagination.page <= 1 || loading}
                    onClick={() =>
                      setPagination((current) => ({
                        ...current,
                        page: current.page - 1,
                      }))
                    }
                    className="rounded-lg border border-gray-200 p-2 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
                    aria-label="Previous page"
                  >
                    <ChevronLeft size={18} />
                  </button>
                  <button
                    disabled={
                      pagination.page >= pagination.totalPages || loading
                    }
                    onClick={() =>
                      setPagination((current) => ({
                        ...current,
                        page: current.page + 1,
                      }))
                    }
                    className="rounded-lg border border-gray-200 p-2 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
                    aria-label="Next page"
                  >
                    <ChevronRight size={18} />
                  </button>
                </div>
              </div>
            </>
          )}
        </section>

        {selectedOrder && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-3 backdrop-blur-sm sm:p-6"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget && !updating) {
                setSelectedOrder(null);
              }
            }}
          >
            <section className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
              <div className="sticky top-0 z-10 flex items-center justify-between border-b border-gray-100 bg-white px-5 py-4 sm:px-6">
                <div>
                  <p className="text-xs font-medium text-emerald-700">
                    ORDER DETAILS
                  </p>
                  <h2 className="mt-1 text-lg font-bold">
                    #{selectedOrder._id.slice(-8).toUpperCase()}
                  </h2>
                </div>
                <button
                  onClick={() => setSelectedOrder(null)}
                  disabled={updating}
                  className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
                  aria-label="Close order details"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="space-y-6 p-5 sm:p-6">
                {notice && (
                  <div className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">
                    {notice}
                  </div>
                )}

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="rounded-xl bg-gray-50 p-4">
                    <div className="mb-3 flex items-center gap-2 text-sm font-semibold">
                      <User size={16} className="text-emerald-700" />
                      Customer
                    </div>
                    <p className="text-sm font-medium">
                      {selectedOrder.customerName}
                    </p>
                    <p className="mt-1 break-all text-xs text-gray-500">
                      {selectedOrder.customerEmail}
                    </p>
                    <p className="mt-2 flex items-center gap-2 text-xs text-gray-600">
                      <Phone size={13} />
                      {selectedOrder.phone}
                    </p>
                  </div>

                  <div className="rounded-xl bg-gray-50 p-4">
                    <div className="mb-3 flex items-center gap-2 text-sm font-semibold">
                      <MapPin size={16} className="text-emerald-700" />
                      Delivery address
                    </div>
                    <p className="text-sm">{selectedOrder.address}</p>
                    <p className="mt-1 text-xs text-gray-500">
                      {selectedOrder.city}
                      {selectedOrder.postalCode
                        ? `, ${selectedOrder.postalCode}`
                        : ""}
                    </p>
                    {selectedOrder.notes && (
                      <p className="mt-2 text-xs text-gray-600">
                        Note: {selectedOrder.notes}
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <h3 className="mb-3 font-bold">Ordered products</h3>
                  <div className="space-y-3">
                    {selectedOrder.items.map((item, index) => (
                      <div
                        key={`${item.product}-${index}`}
                        className="flex items-center justify-between gap-3 rounded-xl border border-gray-100 p-3"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold">
                            {item.name}
                          </p>
                          <p className="mt-1 text-xs text-gray-500">
                            {item.quantity} × {formatMoney(item.price)} /{" "}
                            {item.unit}
                          </p>
                        </div>
                        <p className="shrink-0 text-sm font-bold">
                          {formatMoney(item.price * item.quantity)}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl bg-[#f5f8f3] p-4">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Subtotal</span>
                    <span className="font-medium">
                      {formatMoney(selectedOrder.subtotal)}
                    </span>
                  </div>
                  <div className="mt-2 flex justify-between text-sm">
                    <span className="text-gray-500">Delivery fee</span>
                    <span className="font-medium">
                      {formatMoney(selectedOrder.deliveryFee)}
                    </span>
                  </div>
                  <div className="mt-3 flex justify-between border-t border-gray-200 pt-3">
                    <span className="font-bold">Total</span>
                    <span className="text-lg font-bold text-emerald-700">
                      {formatMoney(selectedOrder.total)}
                    </span>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-sm font-semibold">
                      Order status
                    </label>
                    <select
                      value={selectedOrder.status}
                      disabled={updating}
                      onChange={(event) =>
                        void updateOrder(selectedOrder._id, {
                          status: event.target.value,
                        })
                      }
                      className="w-full rounded-xl border border-gray-200 bg-white px-3 py-3 text-sm outline-none focus:border-emerald-500 disabled:opacity-60"
                    >
                      {statuses.map((item) => (
                        <option key={item} value={item}>
                          {formatStatus(item)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold">
                      Payment status
                    </label>
                    <select
                      value={selectedOrder.paymentStatus}
                      disabled={updating}
                      onChange={(event) =>
                        void updateOrder(selectedOrder._id, {
                          paymentStatus: event.target.value,
                        })
                      }
                      className="w-full rounded-xl border border-gray-200 bg-white px-3 py-3 text-sm outline-none focus:border-emerald-500 disabled:opacity-60"
                    >
                      <option value="unpaid">Unpaid</option>
                      <option value="paid">Paid</option>
                      <option value="failed">Failed</option>
                    </select>
                  </div>
                </div>

                {updating && (
                  <p className="flex items-center gap-2 text-sm text-gray-500">
                    <Clock3 size={15} className="animate-spin" />
                    Saving changes...
                  </p>
                )}

                <div className="flex items-center gap-2 text-xs text-gray-400">
                  <CreditCard size={14} />
                  {selectedOrder.paymentMethod.toUpperCase()} payment
                  <span>·</span>
                  <CheckCircle2 size={14} />
                  Placed {formatDate(selectedOrder.createdAt)}
                </div>
              </div>
            </section>
          </div>
        )}
      </div>
    </main>
  );
}
