"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Mail,
  MapPin,
  Phone,
  RefreshCw,
  Search,
  ShieldCheck,
  X,
  XCircle,
} from "lucide-react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

type Application = {
  _id: string;
  applicantId: string;
  contactEmail: string;
  businessName: string;
  description: string;
  contactPhone: string;
  address: string;
  status: "pending" | "approved" | "rejected";
  adminNote: string;
  reviewedBy?: string | null;
  reviewedAt?: string | null;
  createdAt: string;
};

type Filter = "all" | "pending" | "approved" | "rejected";

const filters: Filter[] = ["all", "pending", "approved", "rejected"];

const dateFormat = (value: string) => {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Date unavailable";

  return new Intl.DateTimeFormat("en", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
};

export default function ManagerApplicationsPage() {
  const [applications, setApplications] = useState<Application[]>([]);
  const [filter, setFilter] = useState<Filter>("pending");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [actionId, setActionId] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [selected, setSelected] = useState<Application | null>(null);
  const [adminNote, setAdminNote] = useState("");

  // Always load all applications so dashboard counts stay accurate.
  const loadApplications = useCallback(async () => {
    setError("");

    try {
      const response = await fetch(
        `${API_URL}/api/admin/manager-applications`,
        {
          credentials: "include",
          headers: { Accept: "application/json" },
          cache: "no-store",
        },
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Could not load applications.");
      }

      setApplications(Array.isArray(result.data) ? result.data : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    const fetchApplications = async () => {
      try {
        const response = await fetch(
          `${API_URL}/api/admin/manager-applications`,
          {
            credentials: "include",
            headers: { Accept: "application/json" },
            cache: "no-store",
          },
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(result.message || "Could not load applications.");
        }

        if (!cancelled) {
          setApplications(Array.isArray(result.data) ? result.data : []);
          setError("");
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Something went wrong.",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void fetchApplications();

    return () => {
      cancelled = true;
    };
  }, []);
  const reviewApplication = async (
    application: Application,
    action: "approve" | "reject",
  ) => {
    const confirmation =
      action === "approve"
        ? `Approve ${application.businessName} and create its store?`
        : `Reject ${application.businessName}'s application?`;

    if (!window.confirm(confirmation)) return;

    setActionId(application._id);
    setError("");
    setMessage("");

    try {
      const response = await fetch(
        `${API_URL}/api/admin/manager-applications/${application._id}/${action}`,
        {
          method: "PATCH",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ adminNote: adminNote.trim() }),
        },
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to review application.");
      }

      setMessage(result.message || "Application updated successfully.");
      setSelected(null);
      setAdminNote("");
      setLoading(true);

      await loadApplications();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setActionId("");
    }
  };

  // Apply status filter and search together.
  const visibleApplications = applications.filter((application) => {
    const matchesFilter = filter === "all" || application.status === filter;

    const value = search.trim().toLowerCase();

    const matchesSearch =
      !value ||
      application.businessName.toLowerCase().includes(value) ||
      application.contactEmail.toLowerCase().includes(value) ||
      application.contactPhone.toLowerCase().includes(value);

    return matchesFilter && matchesSearch;
  });

  // Counts always use the complete application list.
  const counts = {
    total: applications.length,
    pending: applications.filter((item) => item.status === "pending").length,
    approved: applications.filter((item) => item.status === "approved").length,
    rejected: applications.filter((item) => item.status === "rejected").length,
  };

  const statusStyle = (status: Application["status"]) => {
    if (status === "approved") return "bg-emerald-50 text-emerald-700";
    if (status === "rejected") return "bg-red-50 text-red-700";
    return "bg-amber-50 text-amber-700";
  };

  return (
    <main className="min-h-screen bg-[#f7f8f5] px-4 py-8 text-[#17251d] sm:px-6 lg:px-10">
      <div className="mx-auto max-w-7xl">
        <header className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-emerald-700">
              <ShieldCheck size={17} />
              GreenBasket Administration
            </div>

            <h1 className="text-3xl font-bold tracking-tight">
              Manager applications
            </h1>

            <p className="mt-2 text-sm text-gray-500">
              Review business applications and manage store approvals.
            </p>
          </div>

          <button
            onClick={() => {
              setLoading(true);
              void loadApplications();
            }}
            disabled={loading}
            className="flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-semibold shadow-sm hover:border-emerald-300 disabled:opacity-50"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
        </header>

        {message && (
          <div className="mb-5 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
            <CheckCircle2 size={18} />
            {message}
            <button
              onClick={() => setMessage("")}
              className="ml-auto"
              aria-label="Dismiss message"
            >
              <X size={17} />
            </button>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mb-5 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          >
            <XCircle size={18} />
            {error}
          </div>
        )}

        <section className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            {
              label: "Total applications",
              value: counts.total,
              icon: Building2,
            },
            { label: "Pending", value: counts.pending, icon: Clock3 },
            { label: "Approved", value: counts.approved, icon: CheckCircle2 },
            { label: "Rejected", value: counts.rejected, icon: XCircle },
          ].map((item) => (
            <article
              key={item.label}
              className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-gray-500">
                  {item.label}
                </p>
                <item.icon size={20} className="text-emerald-700" />
              </div>

              <p className="mt-4 text-3xl font-bold">{item.value}</p>
            </article>
          ))}
        </section>

        <section className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
          <div className="border-b border-gray-100 p-5 sm:p-6">
            <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
              <div>
                <h2 className="text-lg font-bold">All applications</h2>
                <p className="mt-1 text-sm text-gray-500">
                  Search and review submitted store applications.
                </p>
              </div>

              <div className="relative w-full lg:max-w-xs">
                <Search
                  size={17}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                />

                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search business or email..."
                  className="w-full rounded-xl border border-gray-200 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            <div className="mt-5 flex flex-wrap gap-2">
              {filters.map((item) => (
                <button
                  key={item}
                  onClick={() => setFilter(item)}
                  className={`rounded-full px-4 py-2 text-sm font-semibold capitalize transition ${
                    filter === item
                      ? "bg-[#173d2a] text-white"
                      : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                  }`}
                >
                  {item}
                  {item !== "all" && (
                    <span className="ml-2 opacity-75">{counts[item]}</span>
                  )}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="space-y-3 p-6">
              {[1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="h-24 animate-pulse rounded-xl bg-gray-100"
                />
              ))}
            </div>
          ) : visibleApplications.length === 0 ? (
            <div className="px-5 py-16 text-center">
              <Building2 size={35} className="mx-auto text-gray-300" />

              <h3 className="mt-4 font-bold">No applications found</h3>

              <p className="mt-1 text-sm text-gray-500">
                Try another filter or search term.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {visibleApplications.map((application) => (
                <article
                  key={application._id}
                  className="flex flex-col justify-between gap-4 p-5 transition hover:bg-gray-50 sm:flex-row sm:items-center sm:px-6"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-bold">{application.businessName}</h3>

                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${statusStyle(application.status)}`}
                      >
                        {application.status}
                      </span>
                    </div>

                    <p className="mt-2 flex items-center gap-2 text-sm text-gray-500">
                      <Mail size={14} />
                      {application.contactEmail}
                    </p>

                    <p className="mt-1 flex items-center gap-2 text-sm text-gray-500">
                      <CalendarDays size={14} />
                      Submitted {dateFormat(application.createdAt)}
                    </p>
                  </div>

                  <button
                    onClick={() => {
                      setSelected(application);
                      setAdminNote(application.adminNote || "");
                    }}
                    className="rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold hover:border-emerald-400 hover:text-emerald-700"
                  >
                    Review application
                  </button>
                </article>
              ))}
            </div>
          )}
        </section>

        <footer className="mt-8 border-t border-gray-200 py-5 text-xs text-gray-400">
          GreenBasket Admin · Manager application management
        </footer>
      </div>

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
          <div className="my-auto w-full max-w-2xl rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-gray-100 p-5 sm:p-6">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
                  Application review
                </p>

                <h2 className="mt-1 text-xl font-bold">
                  {selected.businessName}
                </h2>
              </div>

              <button
                onClick={() => setSelected(null)}
                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
                aria-label="Close review"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-5 p-5 sm:p-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl bg-gray-50 p-4">
                  <p className="text-xs text-gray-500">Contact email</p>
                  <p className="mt-1 break-all text-sm font-semibold">
                    {selected.contactEmail}
                  </p>
                </div>

                <div className="rounded-xl bg-gray-50 p-4">
                  <p className="text-xs text-gray-500">Contact phone</p>
                  <p className="mt-1 flex items-center gap-2 text-sm font-semibold">
                    <Phone size={14} />
                    {selected.contactPhone}
                  </p>
                </div>
              </div>

              <div>
                <p className="mb-2 text-sm font-semibold">Business address</p>

                <p className="flex items-start gap-2 text-sm leading-6 text-gray-600">
                  <MapPin size={16} className="mt-1 shrink-0" />
                  {selected.address}
                </p>
              </div>

              <div>
                <p className="mb-2 text-sm font-semibold">
                  Business description
                </p>

                <p className="whitespace-pre-wrap rounded-xl bg-gray-50 p-4 text-sm leading-7 text-gray-600">
                  {selected.description}
                </p>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Admin note
                  <span className="ml-2 font-normal text-gray-400">
                    Optional, maximum 500 characters
                  </span>
                </label>

                <textarea
                  value={adminNote}
                  onChange={(event) => setAdminNote(event.target.value)}
                  maxLength={500}
                  rows={3}
                  placeholder="Add feedback or a reason for your decision..."
                  className="w-full resize-y rounded-xl border border-gray-200 p-3 text-sm outline-none focus:border-emerald-500"
                />

                <p className="mt-1 text-right text-xs text-gray-400">
                  {adminNote.length}/500
                </p>
              </div>

              {selected.status === "pending" ? (
                <div className="flex flex-col-reverse gap-3 border-t border-gray-100 pt-5 sm:flex-row sm:justify-end">
                  <button
                    disabled={!!actionId}
                    onClick={() => reviewApplication(selected, "reject")}
                    className="rounded-xl border border-red-200 px-5 py-3 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                  >
                    {actionId === selected._id ? "Processing..." : "Reject"}
                  </button>

                  <button
                    disabled={!!actionId}
                    onClick={() => reviewApplication(selected, "approve")}
                    className="flex items-center justify-center gap-2 rounded-xl bg-[#173d2a] px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                  >
                    <CheckCircle2 size={17} />
                    {actionId === selected._id
                      ? "Processing..."
                      : "Approve & create store"}
                  </button>
                </div>
              ) : (
                <div className="rounded-xl bg-gray-50 p-4 text-sm text-gray-600">
                  This application has already been {selected.status}.
                  {selected.adminNote && (
                    <p className="mt-2">
                      <strong>Admin note:</strong> {selected.adminNote}
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
