
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock3,
  Mail,
  MapPin,
  RefreshCw,
  Search,
  ShieldCheck,
  ShieldOff,
  Store,
  Users,
  X,
  XCircle,
} from "lucide-react";

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
).replace(/\/$/, "");

type Manager = {
  id: string;
  name: string;
  email: string;
  image?: string | null;
  isActive: boolean;
  banReason?: string | null;
  banExpires?: string | null;
  createdAt?: string;
  store: {
    id: string;
    name: string;
    slug: string;
    isActive: boolean;
  } | null;
};

type Filter = "all" | "active" | "deactivated";

const formatDate = (value?: string) => {
  if (!value) return "Date unavailable";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Date unavailable";

  return new Intl.DateTimeFormat("en-BD", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
};

export default function AdminManagersPage() {
  const [managers, setManagers] = useState<Manager[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [reload, setReload] = useState(0);

  const [selectedManager, setSelectedManager] = useState<Manager | null>(null);
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState("");
  const [message, setMessage] = useState("");

  const loadManagers = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${API_URL}/api/admin/managers`, {
        method: "GET",
        credentials: "include",
        headers: { Accept: "application/json" },
        cache: "no-store",
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to load store managers.",
        );
      }

      setManagers(Array.isArray(result.data) ? result.data : []);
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
      void loadManagers();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [loadManagers, reload]);

  const filteredManagers = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return managers.filter((manager) => {
      const matchesFilter =
        filter === "all" ||
        (filter === "active" && manager.isActive) ||
        (filter === "deactivated" && !manager.isActive);

      const matchesSearch =
        !normalizedSearch ||
        manager.name?.toLowerCase().includes(normalizedSearch) ||
        manager.email?.toLowerCase().includes(normalizedSearch) ||
        manager.store?.name?.toLowerCase().includes(normalizedSearch);

      return matchesFilter && matchesSearch;
    });
  }, [managers, search, filter]);

  const activeCount = managers.filter((manager) => manager.isActive).length;
  const deactivatedCount = managers.length - activeCount;

  const openAction = (manager: Manager) => {
    setSelectedManager(manager);
    setReason("");
    setActionError("");
    setMessage("");
  };

  const updateManagerStatus = async () => {
    if (!selectedManager || saving) return;

    const nextStatus = !selectedManager.isActive;

    setSaving(true);
    setActionError("");

    try {
      const response = await fetch(
        `${API_URL}/api/admin/managers/${encodeURIComponent(selectedManager.id)}/status`,
        {
          method: "PATCH",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({
            active: nextStatus,
            ...(reason.trim() ? { reason: reason.trim() } : {}),
          }),
        },
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to update manager account.",
        );
      }

      const managerName = selectedManager.name;

      setSelectedManager(null);
      setReason("");
      setMessage(
        result.message ||
          `Manager account ${nextStatus ? "activated" : "deactivated"} successfully.`,
      );

      setManagers((current) =>
        current.map((manager) =>
          manager.id === selectedManager.id
            ? {
                ...manager,
                isActive: nextStatus,
                banReason: nextStatus ? null : reason.trim() || null,
              }
            : manager,
        ),
      );

      if (!managerName) {
        setMessage(result.message || "Manager status updated successfully.");
      }
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      setSaving(false);
    }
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
              <ShieldCheck size={17} />
              Marketplace administration
            </div>

            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Manage managers
            </h1>

            <p className="mt-2 max-w-xl text-sm leading-6 text-gray-500">
              Manage approved store managers and control their platform access.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setReload((value) => value + 1)}
            disabled={loading}
            className="inline-flex w-fit items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold shadow-sm transition hover:border-emerald-300 hover:text-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw
              size={16}
              className={loading ? "animate-spin" : ""}
            />
            Refresh managers
          </button>
        </header>

        {message && (
          <div className="mb-6 flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            <div className="flex items-center gap-2">
              <CheckCircle2 size={18} />
              {message}
            </div>
            <button
              type="button"
              onClick={() => setMessage("")}
              aria-label="Dismiss message"
            >
              <X size={17} />
            </button>
          </div>
        )}

        {error && (
          <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-red-200 bg-red-50 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <XCircle size={20} className="mt-0.5 shrink-0 text-red-600" />
              <div>
                <p className="font-semibold text-red-800">
                  Could not load managers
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

        {/* Statistics */}
        <section className="mb-7 grid gap-4 sm:grid-cols-3">
          <article className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-gray-500">
                Total managers
              </p>
              <div className="rounded-xl bg-blue-50 p-2.5 text-blue-600">
                <Users size={20} />
              </div>
            </div>
            <p className="mt-5 text-3xl font-bold">{managers.length}</p>
            <p className="mt-1 text-xs text-gray-500">
              Approved manager accounts
            </p>
          </article>

          <article className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-gray-500">
                Active managers
              </p>
              <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-600">
                <CheckCircle2 size={20} />
              </div>
            </div>
            <p className="mt-5 text-3xl font-bold text-emerald-700">
              {activeCount}
            </p>
            <p className="mt-1 text-xs text-gray-500">
              Accounts with platform access
            </p>
          </article>

          <article className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-gray-500">
                Deactivated managers
              </p>
              <div className="rounded-xl bg-rose-50 p-2.5 text-rose-600">
                <ShieldOff size={20} />
              </div>
            </div>
            <p className="mt-5 text-3xl font-bold text-rose-600">
              {deactivatedCount}
            </p>
            <p className="mt-1 text-xs text-gray-500">
              Accounts currently restricted
            </p>
          </article>
        </section>

        {/* Search and filters */}
        <section className="mb-5 rounded-2xl border border-gray-100 bg-white p-4 shadow-sm sm:p-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative w-full lg:max-w-md">
              <Search
                size={18}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search by name, email or store..."
                className="w-full rounded-xl border border-gray-200 bg-gray-50 py-3 pl-10 pr-4 text-sm outline-none transition placeholder:text-gray-400 focus:border-emerald-400 focus:bg-white focus:ring-2 focus:ring-emerald-100"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              {(
                [
                  ["all", "All managers", managers.length],
                  ["active", "Active", activeCount],
                  ["deactivated", "Deactivated", deactivatedCount],
                ] as const
              ).map(([value, label, count]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setFilter(value)}
                  className={`rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                    filter === value
                      ? "bg-[#173e2b] text-white shadow-sm"
                      : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                  }`}
                >
                  {label}
                  <span className="ml-2 opacity-70">{count}</span>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Manager list */}
        <section className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 px-5 py-5 sm:px-6">
            <div>
              <h2 className="text-lg font-bold">Store managers</h2>
              <p className="mt-1 text-sm text-gray-500">
                {filteredManagers.length}{" "}
                {filteredManagers.length === 1 ? "manager" : "managers"} found
              </p>
            </div>

            <div className="flex items-center gap-2 text-xs text-gray-400">
              <Clock3 size={15} />
              Account access controls
            </div>
          </div>

          {loading && managers.length === 0 ? (
            <div className="space-y-4 p-5 sm:p-6">
              {Array.from({ length: 4 }).map((_, index) => (
                <div
                  key={index}
                  className="h-28 animate-pulse rounded-xl bg-gray-100"
                />
              ))}
            </div>
          ) : !loading && filteredManagers.length === 0 ? (
            <div className="px-5 py-16 text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gray-100 text-gray-400">
                <Store size={25} />
              </div>

              <h3 className="font-bold text-gray-800">
                {managers.length === 0
                  ? "No managers yet"
                  : "No matching managers"}
              </h3>

              <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-gray-500">
                {managers.length === 0
                  ? "Approved store managers will appear here."
                  : "Try another search term or change the selected filter."}
              </p>

              {(search || filter !== "all") && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setFilter("all");
                  }}
                  className="mt-5 text-sm font-semibold text-emerald-700 hover:text-emerald-800"
                >
                  Clear search and filters
                </button>
              )}
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {filteredManagers.map((manager) => (
                <article
                  key={manager.id}
                  className="flex flex-col gap-5 px-5 py-6 transition hover:bg-gray-50/70 sm:px-6 lg:flex-row lg:items-center lg:justify-between"
                >
                  <div className="flex min-w-0 items-start gap-4">
                    {manager.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={manager.image}
                        alt=""
                        className="h-12 w-12 shrink-0 rounded-full border border-gray-100 object-cover"
                      />
                    ) : (
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-lg font-bold text-emerald-700">
                        {manager.name?.charAt(0)?.toUpperCase() || "M"}
                      </div>
                    )}

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="truncate font-bold text-gray-900">
                          {manager.name || "Unnamed manager"}
                        </h3>

                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
                            manager.isActive
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-rose-50 text-rose-700"
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              manager.isActive
                                ? "bg-emerald-500"
                                : "bg-rose-500"
                            }`}
                          />
                          {manager.isActive ? "Active" : "Deactivated"}
                        </span>
                      </div>

                      <p className="mt-2 flex items-center gap-2 break-all text-sm text-gray-500">
                        <Mail size={14} className="shrink-0" />
                        {manager.email}
                      </p>

                      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-gray-400">
                        <span className="flex items-center gap-1.5">
                          <Clock3 size={13} />
                          Joined {formatDate(manager.createdAt)}
                        </span>

                        {manager.banExpires && !manager.isActive && (
                          <span>
                            Restriction expires {formatDate(manager.banExpires)}
                          </span>
                        )}
                      </div>

                      {!manager.isActive && manager.banReason && (
                        <p className="mt-2 text-xs text-rose-600">
                          Reason: {manager.banReason}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col gap-4 border-t border-gray-100 pt-4 sm:flex-row sm:items-center sm:justify-between lg:min-w-[360px] lg:border-0 lg:pt-0">
                    <div className="min-w-0">
                      <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-gray-400">
                        Assigned store
                      </p>

                      {manager.store ? (
                        <>
                          <div className="flex items-center gap-2 text-sm font-semibold text-gray-800">
                            <Building2
                              size={16}
                              className="shrink-0 text-emerald-700"
                            />
                            <span className="truncate">
                              {manager.store.name}
                            </span>
                          </div>

                          <div className="mt-1 flex items-center gap-1.5 text-xs text-gray-400">
                            <MapPin size={13} />
                            <span>
                              {manager.store.isActive
                                ? "Store active"
                                : "Store inactive"}
                            </span>
                          </div>
                        </>
                      ) : (
                        <p className="text-sm text-amber-600">
                          No store assigned
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => openAction(manager)}
                      className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                        manager.isActive
                          ? "border border-rose-200 bg-white text-rose-600 hover:bg-rose-50"
                          : "bg-emerald-700 text-white hover:bg-emerald-800"
                      }`}
                    >
                      {manager.isActive ? (
                        <>
                          <ShieldOff size={16} />
                          Deactivate
                        </>
                      ) : (
                        <>
                          <ShieldCheck size={16} />
                          Activate
                        </>
                      )}
                      <ArrowRight size={15} />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <footer className="mt-7 flex flex-wrap items-center justify-between gap-2 border-t border-gray-200 py-5 text-xs text-gray-400">
          <span>GreenBasket Manager Administration</span>
          <span>{managers.length} manager accounts</span>
        </footer>
      </div>

      {/* Activation / deactivation confirmation */}
      {selectedManager && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !saving) {
              setSelectedManager(null);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="manager-action-title"
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
          >
            <div className="mb-5 flex items-start justify-between">
              <div
                className={`rounded-xl p-3 ${
                  selectedManager.isActive
                    ? "bg-rose-50 text-rose-600"
                    : "bg-emerald-50 text-emerald-600"
                }`}
              >
                {selectedManager.isActive ? (
                  <ShieldOff size={23} />
                ) : (
                  <ShieldCheck size={23} />
                )}
              </div>

              <button
                type="button"
                onClick={() => setSelectedManager(null)}
                disabled={saving}
                aria-label="Close dialog"
                className="rounded-lg p-2 text-gray-400 transition hover:bg-gray-100 hover:text-gray-700 disabled:opacity-50"
              >
                <X size={20} />
              </button>
            </div>

            <h2
              id="manager-action-title"
              className="text-xl font-bold text-gray-900"
            >
              {selectedManager.isActive
                ? "Deactivate manager?"
                : "Activate manager?"}
            </h2>

            <p className="mt-2 text-sm leading-6 text-gray-500">
              {selectedManager.isActive
                ? `This will restrict ${selectedManager.name}'s account access. Their existing sessions will be revoked.`
                : `This will restore ${selectedManager.name}'s account access.`}
            </p>

            <div className="mt-5 rounded-xl bg-gray-50 p-4">
              <p className="font-semibold text-gray-800">
                {selectedManager.name}
              </p>
              <p className="mt-1 break-all text-sm text-gray-500">
                {selectedManager.email}
              </p>
              {selectedManager.store && (
                <p className="mt-2 flex items-center gap-2 text-xs text-gray-500">
                  <Store size={14} />
                  {selectedManager.store.name}
                </p>
              )}
            </div>

            {selectedManager.isActive && (
              <div className="mt-5">
                <label
                  htmlFor="deactivation-reason"
                  className="mb-2 block text-sm font-semibold text-gray-700"
                >
                  Reason <span className="font-normal text-gray-400">(optional)</span>
                </label>

                <textarea
                  id="deactivation-reason"
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                  maxLength={500}
                  rows={3}
                  placeholder="Enter a reason for deactivation..."
                  className="w-full resize-none rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none transition placeholder:text-gray-400 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
                />
                <p className="mt-1 text-right text-xs text-gray-400">
                  {reason.length}/500
                </p>
              </div>
            )}

            {actionError && (
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {actionError}
              </div>
            )}

            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setSelectedManager(null)}
                disabled={saving}
                className="rounded-xl border border-gray-200 px-5 py-3 text-sm font-semibold text-gray-600 transition hover:bg-gray-50 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={() => void updateManagerStatus()}
                disabled={saving}
                className={`inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold text-white transition disabled:cursor-not-allowed disabled:opacity-60 ${
                  selectedManager.isActive
                    ? "bg-rose-600 hover:bg-rose-700"
                    : "bg-emerald-700 hover:bg-emerald-800"
                }`}
              >
                {saving && (
                  <RefreshCw size={15} className="animate-spin" />
                )}
                {saving
                  ? "Updating..."
                  : selectedManager.isActive
                    ? "Deactivate manager"
                    : "Activate manager"}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
