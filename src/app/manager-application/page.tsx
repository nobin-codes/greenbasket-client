"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Leaf,
  Store,
  Loader2,
  CheckCircle2,
  Building2,
  Phone,
  MapPin,
  FileText,
} from "lucide-react";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

export default function ManagerApplicationPage() {
  const [businessName, setBusinessName] = useState("");
  const [description, setDescription] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [address, setAddress] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/api/manager-applications`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          businessName,
          description,
          contactPhone,
          address,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Unable to submit your application.",
        );
      }

      setSubmitted(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#fafaf7] px-4 py-10 sm:px-6 sm:py-16">
      <div className="mx-auto max-w-2xl">
        <Link
          href="/"
          className="mb-10 inline-flex items-center gap-2 text-xl font-bold text-[#244c2b]"
        >
          <Leaf size={25} />
          GreenBasket
        </Link>

        <div className="rounded-3xl border border-gray-100 bg-white p-6 shadow-sm sm:p-10">
          {submitted ? (
            <div className="py-8 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-50">
                <CheckCircle2 size={34} className="text-green-600" />
              </div>

              <h1 className="mt-6 text-2xl font-bold text-[#202c20]">
                Application submitted!
              </h1>

              <p className="mx-auto mt-3 max-w-md text-sm leading-7 text-gray-500">
                Your store manager application has been received. Our
                administrator will review your business information.
                You will get manager access after approval.
              </p>

              <Link
                href="/"
                className="mt-8 inline-flex items-center gap-2 rounded-xl bg-[#397b3c] px-6 py-3.5 text-sm font-bold text-white transition hover:bg-[#2d6531]"
              >
                Back to home <ArrowRight size={17} />
              </Link>
            </div>
          ) : (
            <>
              <div className="mb-8">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#f0f6ed] text-[#397b3c]">
                  <Store size={25} />
                </div>

                <p className="mt-6 text-xs font-bold uppercase tracking-[0.2em] text-[#56834b]">
                  Store manager application
                </p>

                <h1 className="mt-3 text-3xl font-bold tracking-tight text-[#202c20]">
                  Tell us about your business
                </h1>

                <p className="mt-3 text-sm leading-6 text-gray-500">
                  Share your store details. Our team will review your
                  application before granting store management access.
                </p>
              </div>

              {error && (
                <div
                  role="alert"
                  className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                >
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-5">
                <div>
                  <label
                    htmlFor="businessName"
                    className="mb-2 block text-sm font-semibold text-gray-700"
                  >
                    Business name
                  </label>
                  <div className="relative">
                    <Building2
                      size={18}
                      className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                    />
                    <input
                      id="businessName"
                      required
                      minLength={2}
                      maxLength={100}
                      value={businessName}
                      onChange={(e) => setBusinessName(e.target.value)}
                      placeholder="Your grocery store name"
                      className="w-full rounded-xl border border-gray-200 py-3.5 pl-11 pr-4 text-sm outline-none transition focus:border-[#56834b] focus:ring-2 focus:ring-[#56834b]/10"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="description"
                    className="mb-2 block text-sm font-semibold text-gray-700"
                  >
                    Business description
                  </label>
                  <div className="relative">
                    <FileText
                      size={18}
                      className="absolute left-4 top-4 text-gray-400"
                    />
                    <textarea
                      id="description"
                      required
                      minLength={20}
                      maxLength={1000}
                      rows={5}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Tell us about your store and the products you sell..."
                      className="w-full resize-y rounded-xl border border-gray-200 py-3.5 pl-11 pr-4 text-sm outline-none transition focus:border-[#56834b] focus:ring-2 focus:ring-[#56834b]/10"
                    />
                  </div>
                  <p className="mt-1 text-right text-xs text-gray-400">
                    {description.length}/1000
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="contactPhone"
                    className="mb-2 block text-sm font-semibold text-gray-700"
                  >
                    Contact phone
                  </label>
                  <div className="relative">
                    <Phone
                      size={18}
                      className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                    />
                    <input
                      id="contactPhone"
                      type="tel"
                      required
                      minLength={7}
                      maxLength={20}
                      value={contactPhone}
                      onChange={(e) => setContactPhone(e.target.value)}
                      placeholder="Your business contact number"
                      className="w-full rounded-xl border border-gray-200 py-3.5 pl-11 pr-4 text-sm outline-none transition focus:border-[#56834b] focus:ring-2 focus:ring-[#56834b]/10"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="address"
                    className="mb-2 block text-sm font-semibold text-gray-700"
                  >
                    Business address
                  </label>
                  <div className="relative">
                    <MapPin
                      size={18}
                      className="absolute left-4 top-4 text-gray-400"
                    />
                    <textarea
                      id="address"
                      required
                      minLength={5}
                      maxLength={300}
                      rows={3}
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Street, city, postal code, country"
                      className="w-full resize-y rounded-xl border border-gray-200 py-3.5 pl-11 pr-4 text-sm outline-none transition focus:border-[#56834b] focus:ring-2 focus:ring-[#56834b]/10"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#397b3c] px-5 py-4 text-sm font-bold text-white transition hover:bg-[#2d6531] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loading ? (
                    <>
                      <Loader2 size={18} className="animate-spin" />
                      Submitting application...
                    </>
                  ) : (
                    <>
                      Submit application
                      <ArrowRight size={18} />
                    </>
                  )}
                </button>
              </form>

              <p className="mt-6 text-center text-xs leading-5 text-gray-400">
                Your application will remain pending until an administrator
                reviews it.
              </p>
            </>
          )}
        </div>
      </div>
    </main>
  );
}