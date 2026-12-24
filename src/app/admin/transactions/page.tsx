
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock3,
  CreditCard,
  Download,
  Filter,
  RefreshCw,
  Search,
  ShoppingBag,
  XCircle,
} from "lucide-react";

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
).replace(/\/$/, "");

type PaymentStatus = "unpaid" | "paid" | "failed";
type PaymentMethod = "cod" | "sslcommerz";

type Transaction = {
  orderId: string;
  transactionId: string | null;
  customer: {
    id: string;
    name: string;
    email: string;
  };
  amount: number;
  currency: string;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  paymentFailureReason: string;
  cancellationReason: string;
  orderStatus: string;
  createdAt: string;
  paymentCompletedAt: string | null;
};

type Pagination = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
};

type StatusFilter = "all" | PaymentStatus;
type MethodFilter = "all" | PaymentMethod;

const formatDate = (value?: string | null) => {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Not available";

  return new Intl.DateTimeFormat("en-BD", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
};

const formatAmount = (amount: number, currency = "BDT") =>
  new Intl.NumberFormat("en-BD", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(amount);

const shortId = (value: string) =>
  value.length > 14
    ? `${value.slice(0, 8)}...${value.slice(-4)}`
    : value;

function StatusBadge({ status }: { status: PaymentStatus }) {
  const styles = {
    paid: "bg-emerald-50 text-emerald-700",
    unpaid: "bg-amber-50 text-amber-700",
    failed: "bg-rose-50 text-rose-700",
  };

  const icons = {
    paid: <CheckCircle2 size={14} />,
    unpaid: <Clock3 size={14} />,
    failed: <XCircle size={14} />,
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold capitalize ${styles[status]}`}
    >
      {icons[status]}
      {status}
    </span>
  );
}

function MethodBadge({ method }: { method: PaymentMethod }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-lg bg-gray-100 px-3 py-2 text-xs font-semibold text-gray-700">
      <CreditCard size={14} className="text-gray-500" />
      {method === "cod" ? "Cash on delivery" : "SSLCommerz"}
    </span>
  );
}

export default function AdminTransactionsPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [method, setMethod] = useState<MethodFilter>("all");
  const [page, setPage] = useState(1);

  const loadTransactions = useCallback(
    async (signal: AbortSignal) => {
      setLoading(true);
      setError("");

      try {
        const params = new URLSearchParams({
          page: String(page),
          limit: "10",
        });

        if (status !== "all") params.set("status", status);
        if (method !== "all") params.set("paymentMethod", method);
        if (search.trim()) params.set("search", search.trim());

        const response = await fetch(
          `${API_URL}/api/admin/transactions?${params.toString()}`,
          {
            method: "GET",
            credentials: "include",
            headers: { Accept: "application/json" },
            cache: "no-store",
            signal,
          },
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(
            result.message || "Unable to load transactions.",
          );
        }

        setTransactions(
          Array.isArray(result.data)
            ? result.data.map((item: Transaction) => ({
                ...item,
                paymentFailureReason: item.paymentFailureReason || "",
                cancellationReason: item.cancellationReason || "",
              }))
            : [],
        );

        setPagination(result.pagination || null);
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;

        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong. Please try again.",
        );
      } finally {
        if (!signal.aborted) {
          setLoading(false);
        }
      }
    },
    [page, status, method, search],
  );

  useEffect(() => {
    const controller = new AbortController();

    const timer = window.setTimeout(() => {
      void loadTransactions(controller.signal);
    }, 300);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [loadTransactions, reload]);

  const changeStatus = (value: StatusFilter) => {
    setStatus(value);
    setPage(1);
  };

  const changeMethod = (value: MethodFilter) => {
    setMethod(value);
    setPage(1);
  };

  const exportCSV = () => {
    if (transactions.length === 0) return;

    const headers = [
      "Order ID",
      "Transaction ID",
      "Customer Name",
      "Customer Email",
      "Amount",
      "Currency",
      "Payment Method",
      "Payment Status",
      "Payment Failure Reason",
      "Cancellation Reason",
      "Order Status",
      "Created At",
      "Payment Completed At",
    ];

    const escapeCSV = (value: unknown) =>
      `"${String(value ?? "").replace(/"/g, '""')}"`;

    const rows = transactions.map((item) => [
      item.orderId,
      item.transactionId || "",
      item.customer.name,
      item.customer.email,
      item.amount,
      item.currency,
      item.paymentMethod,
      item.paymentStatus,
      item.paymentFailureReason,
      item.cancellationReason,
      item.orderStatus,
      item.createdAt,
      item.paymentCompletedAt || "",
    ]);

    const csv = [headers, ...rows]
      .map((row) => row.map(escapeCSV).join(","))
      .join("\r\n");

    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");

    anchor.href = url;
    anchor.download = `greenbasket-transactions-page-${page}.csv`;
    anchor.click();

    URL.revokeObjectURL(url);
  };

  return (
    <main className="min-h-screen bg-[#f7f8f5] px-4 pb-12 pt-28 text-[#17251d] sm:px-6 sm:pt-32 lg:px-10">
      <div className="mx-auto max-w-7xl">
        <Link
          href="/admin"
          className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-gray-500 transition hover:text-emerald-700"
        >
          <ArrowLeft size={17} />
          Back to dashboard
        </Link>

        <header className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <div className="mb-2 flex items-center gap-2 text-sm font-medium text-emerald-700">
              <CreditCard size={17} />
              Marketplace administration
            </div>

            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Transactions
            </h1>

            <p className="mt-2 max-w-xl text-sm leading-6 text-gray-500">
              Monitor customer payments, transaction references and payment
              statuses across GreenBasket.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={exportCSV}
              disabled={transactions.length === 0 || loading}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold shadow-sm transition hover:border-emerald-300 hover:text-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Download size={16} />
              Export CSV
            </button>

            <button
              type="button"
              onClick={() => setReload((value) => value + 1)}
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold shadow-sm transition hover:border-emerald-300 hover:text-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <RefreshCw
                size={16}
                className={loading ? "animate-spin" : ""}
              />
              Refresh
            </button>
          </div>
        </header>

        {/* Summary */}
        <section className="mb-7 grid gap-4 sm:grid-cols-3">
          <article className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-gray-500">
                Matching transactions
              </p>
              <div className="rounded-xl bg-blue-50 p-2.5 text-blue-600">
                <ShoppingBag size={20} />
              </div>
            </div>
            <p className="mt-5 text-3xl font-bold">
              {pagination?.total ?? 0}
            </p>
            <p className="mt-1 text-xs text-gray-500">
              Records matching current filters
            </p>
          </article>

          <article className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-gray-500">
                Paid on this page
              </p>
              <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-600">
                <CheckCircle2 size={20} />
              </div>
            </div>
            <p className="mt-5 text-3xl font-bold text-emerald-700">
              {transactions.filter((item) => item.paymentStatus === "paid").length}
            </p>
            <p className="mt-1 text-xs text-gray-500">
              Successfully paid records
            </p>
          </article>

          <article className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-gray-500">
                Failed on this page
              </p>
              <div className="rounded-xl bg-rose-50 p-2.5 text-rose-600">
                <XCircle size={20} />
              </div>
            </div>
            <p className="mt-5 text-3xl font-bold text-rose-600">
              {transactions.filter((item) => item.paymentStatus === "failed").length}
            </p>
            <p className="mt-1 text-xs text-gray-500">
              Failed payment records
            </p>
          </article>
        </section>

        {/* Search and filters */}
        <section className="mb-5 rounded-2xl border border-gray-100 bg-white p-4 shadow-sm sm:p-5">
          <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-gray-700">
            <Filter size={16} />
            Search and filters
          </div>

          <div className="grid gap-4 lg:grid-cols-[1fr_190px_190px]">
            <div className="relative">
              <Search
                size={18}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <input
                type="search"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
                placeholder="Search transaction ID, order ID, customer..."
                className="w-full rounded-xl border border-gray-200 bg-gray-50 py-3 pl-10 pr-4 text-sm outline-none transition placeholder:text-gray-400 focus:border-emerald-400 focus:bg-white focus:ring-2 focus:ring-emerald-100"
              />
            </div>

            <select
              value={status}
              onChange={(event) =>
                changeStatus(event.target.value as StatusFilter)
              }
              className="rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm font-medium text-gray-700 outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
            >
              <option value="all">All payment statuses</option>
              <option value="paid">Paid</option>
              <option value="unpaid">Unpaid</option>
              <option value="failed">Failed</option>
            </select>

            <select
              value={method}
              onChange={(event) =>
                changeMethod(event.target.value as MethodFilter)
              }
              className="rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm font-medium text-gray-700 outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
            >
              <option value="all">All payment methods</option>
              <option value="cod">Cash on delivery</option>
              <option value="sslcommerz">SSLCommerz</option>
            </select>
          </div>

          {(search || status !== "all" || method !== "all") && (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setStatus("all");
                setMethod("all");
                setPage(1);
              }}
              className="mt-4 text-sm font-semibold text-emerald-700 transition hover:text-emerald-800"
            >
              Clear all filters
            </button>
          )}
        </section>

        {/* Error */}
        {error && (
          <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-red-200 bg-red-50 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <XCircle size={20} className="mt-0.5 shrink-0 text-red-600" />
              <div>
                <p className="font-semibold text-red-800">
                  Could not load transactions
                </p>
                <p className="mt-1 text-sm text-red-700">{error}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setReload((value) => value + 1)}
              className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
            >
              Try again
            </button>
          </div>
        )}

        {/* Transaction table */}
        <section className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 px-5 py-5 sm:px-6">
            <div>
              <h2 className="text-lg font-bold">Payment records</h2>
              <p className="mt-1 text-sm text-gray-500">
                {pagination?.total ?? 0} records found
              </p>
            </div>

            <span className="flex items-center gap-2 text-xs text-gray-400">
              <Clock3 size={15} />
              Newest first
            </span>
          </div>

          {loading && transactions.length === 0 ? (
            <div className="space-y-4 p-5 sm:p-6">
              {Array.from({ length: 5 }).map((_, index) => (
                <div
                  key={index}
                  className="h-20 animate-pulse rounded-xl bg-gray-100"
                />
              ))}
            </div>
          ) : !loading && transactions.length === 0 ? (
            <div className="px-5 py-16 text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gray-100 text-gray-400">
                <CreditCard size={25} />
              </div>

              <h3 className="font-bold text-gray-800">
                No transactions found
              </h3>

              <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-gray-500">
                No payment records match your current search and filters.
              </p>

              {(search || status !== "all" || method !== "all") && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setStatus("all");
                    setMethod("all");
                    setPage(1);
                  }}
                  className="mt-5 text-sm font-semibold text-emerald-700 hover:text-emerald-800"
                >
                  Clear filters
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[1050px] text-left">
                  <thead className="bg-gray-50 text-[11px] font-bold uppercase tracking-wider text-gray-400">
                    <tr>
                      <th className="px-6 py-4">Transaction / Order</th>
                      <th className="px-6 py-4">Customer</th>
                      <th className="px-6 py-4">Amount</th>
                      <th className="px-6 py-4">Method</th>
                      <th className="px-6 py-4">Payment status</th>
                      <th className="px-6 py-4">Date</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-gray-100">
                    {transactions.map((item) => (
                      <tr
                        key={item.orderId}
                        className="transition hover:bg-gray-50/70"
                      >
                        <td className="px-6 py-5">
                          <p className="font-mono text-sm font-semibold text-gray-800">
                            {item.transactionId
                              ? shortId(item.transactionId)
                              : "No transaction ID"}
                          </p>
                          <p
                            title={item.orderId}
                            className="mt-1 text-xs text-gray-400"
                          >
                            Order #{shortId(item.orderId)}
                          </p>
                          <p className="mt-1 text-[11px] capitalize text-gray-400">
                            Order: {item.orderStatus.replace(/_/g, " ")}
                          </p>
                        </td>

                        <td className="max-w-[220px] px-6 py-5">
                          <p className="truncate text-sm font-semibold text-gray-800">
                            {item.customer.name}
                          </p>
                          <p className="mt-1 break-all text-xs text-gray-400">
                            {item.customer.email}
                          </p>
                        </td>

                        <td className="whitespace-nowrap px-6 py-5">
                          <p className="text-sm font-bold text-gray-900">
                            {formatAmount(item.amount, item.currency)}
                          </p>
                        </td>

                        <td className="px-6 py-5">
                          <MethodBadge method={item.paymentMethod} />
                        </td>

                        <td className="px-6 py-5">
                          <StatusBadge status={item.paymentStatus} />

                          {item.paymentFailureReason && (
                            <p
                              title={item.paymentFailureReason}
                              className="mt-2 max-w-[220px] text-xs leading-5 text-rose-600"
                            >
                              <span className="font-semibold">
                                Payment failure:
                              </span>{" "}
                              {item.paymentFailureReason}
                            </p>
                          )}

                          {item.cancellationReason && (
                            <p
                              title={item.cancellationReason}
                              className="mt-2 max-w-[220px] text-xs leading-5 text-gray-500"
                            >
                              <span className="font-semibold">
                                Cancellation:
                              </span>{" "}
                              {item.cancellationReason}
                            </p>
                          )}
                        </td>

                        <td className="whitespace-nowrap px-6 py-5">
                          <p className="text-sm text-gray-700">
                            {formatDate(item.createdAt)}
                          </p>
                          {item.paymentCompletedAt && (
                            <p className="mt-1 text-xs text-emerald-600">
                              Paid {formatDate(item.paymentCompletedAt)}
                            </p>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              <div className="flex flex-col gap-4 border-t border-gray-100 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                <p className="text-sm text-gray-500">
                  Showing{" "}
                  <span className="font-semibold text-gray-800">
                    {pagination?.total
                      ? (page - 1) * (pagination?.limit ?? 10) + 1
                      : 0}
                    {" - "}
                    {Math.min(
                      page * (pagination?.limit ?? 10),
                      pagination?.total ?? 0,
                    )}
                  </span>{" "}
                  of{" "}
                  <span className="font-semibold text-gray-800">
                    {pagination?.total ?? 0}
                  </span>{" "}
                  records
                </p>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setPage((value) => Math.max(1, value - 1))}
                    disabled={!pagination?.hasPreviousPage || loading}
                    className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-600 transition hover:border-emerald-300 hover:text-emerald-700 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ArrowLeft size={15} />
                    Previous
                  </button>

                  <span className="text-sm font-semibold text-gray-600">
                    {pagination?.page ?? page} / {pagination?.totalPages ?? 0}
                  </span>

                  <button
                    type="button"
                    onClick={() => setPage((value) => value + 1)}
                    disabled={!pagination?.hasNextPage || loading}
                    className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-600 transition hover:border-emerald-300 hover:text-emerald-700 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Next
                    <ArrowRight size={15} />
                  </button>
                </div>
              </div>
            </>
          )}
        </section>

        <footer className="mt-7 flex flex-wrap items-center justify-between gap-2 border-t border-gray-200 py-5 text-xs text-gray-400">
          <span>GreenBasket Transaction Management</span>
          <span>Payment records are read-only</span>
        </footer>
      </div>
    </main>
  );
}
