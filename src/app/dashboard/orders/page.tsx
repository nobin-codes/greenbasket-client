
"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock3,
  CreditCard,
  MapPin,
  Package,
  RefreshCw,
  Search,
  ShoppingBag,
  Truck,
  X,
  XCircle,
} from "lucide-react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

type OrderItem = {
  name: string;
  image?: string;
  quantity: number;
  price: number;
  unit: string;
};

type Order = {
  _id: string;
  customerName: string;
  customerEmail: string;
  phone: string;
  address: string;
  city: string;
  postalCode?: string;
  notes?: string;
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  paymentMethod: string;
  paymentStatus: string;
  status: string;
  createdAt: string;
};

const money = (amount: number) =>
  new Intl.NumberFormat("en-BD", {
    style: "currency",
    currency: "BDT",
    maximumFractionDigits: 0,
  }).format(amount);

const statusStyles: Record<string, string> = {
  pending: "bg-amber-50 text-amber-700",
  confirmed: "bg-blue-50 text-blue-700",
  processing: "bg-violet-50 text-violet-700",
  shipped: "bg-indigo-50 text-indigo-700",
  delivered: "bg-emerald-50 text-emerald-700",
  cancelled: "bg-red-50 text-red-700",
};

const statusSteps = [
  "pending",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
];

export default function MyOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [cancellingId, setCancellingId] = useState("");
  const [cancelError, setCancelError] = useState("");
  const [cancelSuccess, setCancelSuccess] = useState("");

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

  const cancelOrder = async (order: Order) => {
    if (order.status !== "pending" || order.paymentStatus !== "unpaid") {
      return;
    }

    const confirmed = window.confirm(
      "Are you sure you want to cancel this order? This action cannot be undone.",
    );

    if (!confirmed) return;

    setCancellingId(order._id);
    setCancelError("");
    setCancelSuccess("");

    try {
      const response = await fetch(
        `${API_URL}/api/orders/${order._id}/cancel`,
        {
          method: "PATCH",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
        },
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Unable to cancel this order.");
      }

      const updatedOrder: Order = result.data
        ? result.data
        : { ...order, status: "cancelled" };

      setOrders((currentOrders) =>
        currentOrders.map((item) =>
          item._id === order._id ? updatedOrder : item,
        ),
      );

      setSelectedOrder((current) =>
        current?._id === order._id ? updatedOrder : current,
      );

      setCancelSuccess("Your order has been cancelled successfully.");
    } catch (err) {
      setCancelError(
        err instanceof Error ? err.message : "Something went wrong.",
      );
    } finally {
      setCancellingId("");
    }
  };

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      const matchesSearch =
        order._id.toLowerCase().includes(search.toLowerCase()) ||
        order.items?.some((item) =>
          item.name.toLowerCase().includes(search.toLowerCase()),
        );

      const matchesFilter =
        filter === "all" || order.status === filter;

      return matchesSearch && matchesFilter;
    });
  }, [orders, search, filter]);

  const selectedStatusIndex = selectedOrder
    ? statusSteps.indexOf(selectedOrder.status)
    : -1;

  return (
    <main className="min-h-screen bg-[#f7f8f5] px-4 py-8 text-[#17251d] sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <Link
          href="/dashboard"
          className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-gray-500 transition hover:text-emerald-700"
        >
          <ArrowLeft size={16} />
          Back to dashboard
        </Link>

        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <div className="mb-2 flex items-center gap-2 text-sm font-medium text-emerald-700">
              <Package size={16} />
              Shopping history
            </div>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              My Orders
            </h1>
            <p className="mt-2 text-sm text-gray-500">
              View your purchases and follow their delivery progress.
            </p>
          </div>

          <button
            onClick={() => void loadOrders()}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-semibold transition hover:border-emerald-300 disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={loading ? "animate-spin" : ""}
            />
            Refresh orders
          </button>
        </div>

        <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            {
              label: "All orders",
              value: orders.length,
              icon: ShoppingBag,
            },
            {
              label: "In progress",
              value: orders.filter(
                (order) =>
                  !["delivered", "cancelled"].includes(order.status),
              ).length,
              icon: Clock3,
            },
            {
              label: "Delivered",
              value: orders.filter(
                (order) => order.status === "delivered",
              ).length,
              icon: CheckCircle2,
            },
            {
              label: "Cancelled",
              value: orders.filter(
                (order) => order.status === "cancelled",
              ).length,
              icon: Truck,
            },
          ].map((item) => {
            const Icon = item.icon;

            return (
              <div
                key={item.label}
                className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm"
              >
                <Icon size={19} className="text-emerald-700" />
                <p className="mt-3 text-2xl font-bold">
                  {loading ? "..." : item.value}
                </p>
                <p className="mt-1 text-xs text-gray-500">{item.label}</p>
              </div>
            );
          })}
        </div>

        {cancelSuccess && (
          <div className="mb-5 flex items-center gap-2 rounded-xl border border-emerald-100 bg-emerald-50 p-4 text-sm text-emerald-800">
            <CheckCircle2 size={18} />
            {cancelSuccess}
            <button
              onClick={() => setCancelSuccess("")}
              className="ml-auto text-emerald-700"
              aria-label="Dismiss success message"
            >
              <X size={17} />
            </button>
          </div>
        )}

        {cancelError && (
          <div className="mb-5 flex items-center gap-2 rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-700">
            <XCircle size={18} />
            {cancelError}
            <button
              onClick={() => setCancelError("")}
              className="ml-auto"
              aria-label="Dismiss error message"
            >
              <X size={17} />
            </button>
          </div>
        )}

        <div className="mb-5 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search
              size={18}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
            />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by order ID or product name..."
              className="w-full rounded-xl border border-gray-200 bg-white py-3 pl-11 pr-4 text-sm outline-none transition focus:border-emerald-500"
            />
          </div>

          <select
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
            className="rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-emerald-500"
          >
            <option value="all">All statuses</option>
            <option value="pending">Pending</option>
            <option value="confirmed">Confirmed</option>
            <option value="processing">Processing</option>
            <option value="shipped">Shipped</option>
            <option value="delivered">Delivered</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>

        {error ? (
          <div className="rounded-2xl border border-red-100 bg-white p-10 text-center">
            <p className="text-sm text-red-600">{error}</p>
            <button
              onClick={() => void loadOrders()}
              className="mt-4 rounded-xl bg-emerald-700 px-5 py-3 text-sm font-semibold text-white"
            >
              Try again
            </button>
          </div>
        ) : loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="h-36 animate-pulse rounded-2xl bg-white"
              />
            ))}
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="rounded-2xl border border-gray-100 bg-white px-6 py-16 text-center shadow-sm">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
              <ShoppingBag size={28} />
            </div>
            <h2 className="mt-5 text-lg font-bold">
              {orders.length === 0
                ? "No orders yet"
                : "No matching orders"}
            </h2>
            <p className="mt-2 text-sm text-gray-500">
              {orders.length === 0
                ? "Your grocery purchases will appear here."
                : "Try changing your search or status filter."}
            </p>
            {orders.length === 0 && (
              <Link
                href="/shop"
                className="mt-6 inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-800"
              >
                Explore products <ArrowRight size={16} />
              </Link>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {filteredOrders.map((order) => (
              <article
                key={order._id}
                className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm transition hover:shadow-md sm:p-6"
              >
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div>
                    <div className="flex flex-wrap items-center gap-3">
                      <h2 className="font-bold">
                        Order #{order._id.slice(-8).toUpperCase()}
                      </h2>
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                          statusStyles[order.status] ||
                          "bg-gray-100 text-gray-600"
                        }`}
                      >
                        {order.status.replace("_", " ")}
                      </span>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-4 text-xs text-gray-500">
                      <span className="flex items-center gap-1">
                        <CalendarDays size={14} />
                        {new Date(order.createdAt).toLocaleDateString(
                          undefined,
                          {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          },
                        )}
                      </span>
                      <span className="flex items-center gap-1">
                        <Package size={14} />
                        {order.items?.length || 0} products
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-4 sm:justify-end">
                    <div className="sm:text-right">
                      <p className="text-xs text-gray-500">Order total</p>
                      <p className="mt-1 text-lg font-bold">
                        {money(order.total)}
                      </p>
                    </div>
                    <button
                      onClick={() => setSelectedOrder(order)}
                      className="inline-flex items-center gap-2 rounded-xl border border-gray-200 px-4 py-3 text-sm font-semibold transition hover:border-emerald-400 hover:text-emerald-700"
                    >
                      Details <ArrowRight size={15} />
                    </button>
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap gap-2">
                  {order.items?.slice(0, 3).map((item, index) => (
                    <span
                      key={`${item.name}-${index}`}
                      className="rounded-lg bg-gray-50 px-3 py-2 text-xs text-gray-600"
                    >
                      {item.name} × {item.quantity}
                    </span>
                  ))}
                  {(order.items?.length || 0) > 3 && (
                    <span className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700">
                      +{order.items.length - 3} more
                    </span>
                  )}
                </div>

                {order.status === "pending" &&
                  order.paymentStatus === "unpaid" && (
                    <div className="mt-5 border-t border-gray-100 pt-4">
                      <button
                        onClick={() => void cancelOrder(order)}
                        disabled={cancellingId === order._id}
                        className="inline-flex items-center gap-2 rounded-xl border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {cancellingId === order._id ? (
                          <RefreshCw size={15} className="animate-spin" />
                        ) : (
                          <XCircle size={16} />
                        )}
                        {cancellingId === order._id
                          ? "Cancelling..."
                          : "Cancel order"}
                      </button>
                    </div>
                  )}
              </article>
            ))}
          </div>
        )}

        {selectedOrder && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 sm:p-6"
            onClick={() => setSelectedOrder(null)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="order-details-title"
              className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="sticky top-0 z-10 flex items-center justify-between border-b border-gray-100 bg-white p-5">
                <div>
                  <p className="text-xs text-gray-500">Order details</p>
                  <h2
                    id="order-details-title"
                    className="mt-1 font-bold"
                  >
                    #{selectedOrder._id.slice(-8).toUpperCase()}
                  </h2>
                </div>
                <button
                  onClick={() => setSelectedOrder(null)}
                  aria-label="Close order details"
                  className="rounded-xl p-2 text-gray-500 hover:bg-gray-100"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="space-y-6 p-5 sm:p-6">
                <section>
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="font-bold">Delivery progress</h3>
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                        statusStyles[selectedOrder.status] ||
                        "bg-gray-100 text-gray-600"
                      }`}
                    >
                      {selectedOrder.status}
                    </span>
                  </div>

                  {selectedOrder.status === "cancelled" ? (
                    <div className="mt-4 rounded-xl bg-red-50 p-4 text-sm text-red-700">
                      This order has been cancelled.
                    </div>
                  ) : (
                    <div className="mt-5 grid grid-cols-5 gap-1">
                      {statusSteps.map((step, index) => {
                        const completed = index <= selectedStatusIndex;

                        return (
                          <div key={step} className="text-center">
                            <div
                              className={`mx-auto flex h-8 w-8 items-center justify-center rounded-full ${
                                completed
                                  ? "bg-emerald-700 text-white"
                                  : "bg-gray-100 text-gray-400"
                              }`}
                            >
                              {index === 0 ? (
                                <Clock3 size={15} />
                              ) : index === 4 ? (
                                <CheckCircle2 size={15} />
                              ) : (
                                <Package size={15} />
                              )}
                            </div>
                            <p className="mt-2 text-[10px] capitalize text-gray-500 sm:text-xs">
                              {step}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {selectedOrder.status === "pending" &&
                    selectedOrder.paymentStatus === "unpaid" && (
                      <button
                        onClick={() => void cancelOrder(selectedOrder)}
                        disabled={cancellingId === selectedOrder._id}
                        className="mt-5 inline-flex items-center gap-2 rounded-xl border border-red-200 px-4 py-3 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                      >
                        {cancellingId === selectedOrder._id ? (
                          <RefreshCw size={16} className="animate-spin" />
                        ) : (
                          <XCircle size={16} />
                        )}
                        {cancellingId === selectedOrder._id
                          ? "Cancelling..."
                          : "Cancel this order"}
                      </button>
                    )}
                </section>

                <section className="border-t border-gray-100 pt-5">
                  <h3 className="mb-4 font-bold">Products ordered</h3>
                  <div className="space-y-4">
                    {selectedOrder.items?.map((item, index) => (
                      <div
                        key={`${item.name}-${index}`}
                        className="flex items-center justify-between gap-3"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gray-50 text-emerald-700">
                            {item.image ? (
                              <img
                                src={item.image}
                                alt={item.name}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <Package size={20} />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold">
                              {item.name}
                            </p>
                            <p className="mt-1 text-xs text-gray-500">
                              {item.quantity} × {money(item.price)} / {item.unit}
                            </p>
                          </div>
                        </div>
                        <p className="shrink-0 text-sm font-bold">
                          {money(item.price * item.quantity)}
                        </p>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="border-t border-gray-100 pt-5">
                  <h3 className="mb-3 font-bold">Delivery address</h3>
                  <div className="flex gap-3 rounded-xl bg-gray-50 p-4">
                    <MapPin
                      size={19}
                      className="mt-0.5 shrink-0 text-emerald-700"
                    />
                    <div className="text-sm text-gray-600">
                      <p className="font-semibold text-[#17251d]">
                        {selectedOrder.customerName}
                      </p>
                      <p className="mt-1">{selectedOrder.phone}</p>
                      <p className="mt-1">{selectedOrder.address}</p>
                      <p>
                        {selectedOrder.city} {selectedOrder.postalCode}
                      </p>
                      {selectedOrder.notes && (
                        <p className="mt-2 text-xs text-gray-500">
                          Note: {selectedOrder.notes}
                        </p>
                      )}
                    </div>
                  </div>
                </section>

                <section className="border-t border-gray-100 pt-5">
                  <h3 className="mb-3 font-bold">Payment summary</h3>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between text-gray-500">
                      <span>Subtotal</span>
                      <span>{money(selectedOrder.subtotal)}</span>
                    </div>
                    <div className="flex justify-between text-gray-500">
                      <span>Delivery fee</span>
                      <span>{money(selectedOrder.deliveryFee)}</span>
                    </div>
                    <div className="flex justify-between border-t border-gray-100 pt-3 text-base font-bold">
                      <span>Total</span>
                      <span>{money(selectedOrder.total)}</span>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-gray-50 p-4 text-sm">
                    <span className="flex items-center gap-2 text-gray-600">
                      <CreditCard size={17} />
                      {selectedOrder.paymentMethod.toUpperCase()}
                    </span>
                    <span className="font-semibold capitalize text-emerald-700">
                      {selectedOrder.paymentStatus}
                    </span>
                  </div>
                </section>

                <p className="text-xs text-gray-400">
                  Placed on{" "}
                  {new Date(selectedOrder.createdAt).toLocaleString()}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
