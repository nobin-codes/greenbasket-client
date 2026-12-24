"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Eye,
  EyeOff,
  Leaf,
  Loader2,
  Mail,
  LockKeyhole,
  UserRound,
  Store,
  ShoppingBasket,
  CheckCircle2,
} from "lucide-react";
import { authClient } from "@/lib/auth-client";

type AccountType = "customer" | "manager";

export default function RegisterPage() {
  const router = useRouter();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [accountType, setAccountType] = useState<AccountType>("customer");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState("");

  const handleRegister = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    if (password.length < 6) {
      setError("Password must contain at least 6 characters.");
      return;
    }

    setLoading(true);

    try {
      const result = await authClient.signUp.email({
        name,
        email,
        password,
        callbackURL: "/",
        accountType,
      } as Parameters<typeof authClient.signUp.email>[0]);

      if (result.error) {
        throw new Error(result.error.message || "Registration failed.");
      }

      router.push(
  accountType === "manager"
    ? "/manager-application"
    : "/login?registered=true",
);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to create your account. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleRegister = async () => {
    setError("");
    setGoogleLoading(true);

    try {
      const result = await authClient.signIn.social({
        provider: "google",
        callbackURL: "/",
      });

      if (result.error) {
        throw new Error(result.error.message || "Google registration failed.");
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Google registration is unavailable.",
      );
      setGoogleLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#fafaf7] px-4 py-10 sm:px-6 sm:py-14">
      <div className="mx-auto grid max-w-5xl overflow-hidden rounded-3xl border border-gray-100 bg-white shadow-sm lg:grid-cols-2">
        <section className="relative hidden min-h-[720px] overflow-hidden bg-[#244c2b] p-10 text-white lg:flex lg:flex-col lg:justify-between">
          <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-[#6e9d58]/20 blur-3xl" />
          <div className="absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-[#a8c98a]/20 blur-3xl" />

          <Link href="/" className="relative z-10 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15">
              <Leaf size={25} />
            </div>
            <span className="text-xl font-bold">GreenBasket</span>
          </Link>

          <div className="relative z-10">
            <p className="mb-4 text-xs font-bold uppercase tracking-[0.25em] text-[#c5dfa9]">
              Grow with GreenBasket
            </p>
            <h1 className="max-w-md text-5xl font-bold leading-tight">
              Fresh choices.
              <br />
              Fresh beginnings.
            </h1>
            <p className="mt-6 max-w-sm text-sm leading-7 text-white/70">
              Join a better grocery experience. Shop everyday essentials or
              apply to manage your own store.
            </p>
          </div>

          <div className="relative z-10 space-y-4 text-sm text-white/75">
            <p className="flex items-center gap-3">
              <CheckCircle2 size={18} className="text-[#c5dfa9]" />
              Simple and secure account access
            </p>
            <p className="flex items-center gap-3">
              <CheckCircle2 size={18} className="text-[#c5dfa9]" />A growing
              grocery marketplace
            </p>
          </div>
        </section>

        <section className="flex items-center justify-center px-6 py-10 sm:px-10 lg:px-12">
          <div className="w-full max-w-md">
            <Link
              href="/"
              className="mb-8 inline-flex items-center gap-2 text-lg font-bold text-[#244c2b] lg:hidden"
            >
              <Leaf size={24} />
              GreenBasket
            </Link>

            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#56834b]">
                Join the community
              </p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight text-[#202c20]">
                Create your account
              </h2>
              <p className="mt-3 text-sm leading-6 text-gray-500">
                Choose how you want to get started with GreenBasket.
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleRegister} className="mt-7 space-y-5">
              <div>
                <label
                  htmlFor="name"
                  className="mb-2 block text-sm font-semibold text-gray-700"
                >
                  Full name
                </label>
                <div className="relative">
                  <UserRound
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                  />
                  <input
                    id="name"
                    required
                    minLength={2}
                    maxLength={100}
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your full name"
                    className="w-full rounded-xl border border-gray-200 py-3.5 pl-11 pr-4 text-sm outline-none transition focus:border-[#56834b] focus:ring-2 focus:ring-[#56834b]/10"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="email"
                  className="mb-2 block text-sm font-semibold text-gray-700"
                >
                  Email address
                </label>
                <div className="relative">
                  <Mail
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                  />
                  <input
                    id="email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-gray-200 py-3.5 pl-11 pr-4 text-sm outline-none transition focus:border-[#56834b] focus:ring-2 focus:ring-[#56834b]/10"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="mb-2 block text-sm font-semibold text-gray-700"
                >
                  Password
                </label>
                <div className="relative">
                  <LockKeyhole
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                  />
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={6}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    className="w-full rounded-xl border border-gray-200 py-3.5 pl-11 pr-12 text-sm outline-none transition focus:border-[#56834b] focus:ring-2 focus:ring-[#56834b]/10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              <div>
                <p className="mb-3 text-sm font-semibold text-gray-700">
                  Choose account type
                </p>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setAccountType("customer")}
                    className={`rounded-xl border p-4 text-left transition ${
                      accountType === "customer"
                        ? "border-[#397b3c] bg-[#f2f7ef] ring-1 ring-[#397b3c]"
                        : "border-gray-200 hover:border-gray-300"
                    }`}
                  >
                    <ShoppingBasket
                      size={22}
                      className={
                        accountType === "customer"
                          ? "text-[#397b3c]"
                          : "text-gray-400"
                      }
                    />
                    <p className="mt-3 text-sm font-bold text-[#202c20]">
                      Customer
                    </p>
                    <p className="mt-1 text-xs leading-5 text-gray-500">
                      Shop groceries
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setAccountType("manager")}
                    className={`rounded-xl border p-4 text-left transition ${
                      accountType === "manager"
                        ? "border-[#397b3c] bg-[#f2f7ef] ring-1 ring-[#397b3c]"
                        : "border-gray-200 hover:border-gray-300"
                    }`}
                  >
                    <Store
                      size={22}
                      className={
                        accountType === "manager"
                          ? "text-[#397b3c]"
                          : "text-gray-400"
                      }
                    />
                    <p className="mt-3 text-sm font-bold text-[#202c20]">
                      Store Manager
                    </p>
                    <p className="mt-1 text-xs leading-5 text-gray-500">
                      Apply to manage a store
                    </p>
                  </button>
                </div>

                {accountType === "manager" && (
                  <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs leading-5 text-amber-800">
                    Manager accounts require administrator approval before store
                    management access is granted.
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={loading || googleLoading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#397b3c] px-5 py-4 text-sm font-bold text-white transition hover:bg-[#2d6531] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <Loader2 size={18} className="animate-spin" />
                    Creating account...
                  </>
                ) : (
                  <>
                    Create account
                    <ArrowRight size={18} />
                  </>
                )}
              </button>
            </form>

            <div className="my-6 flex items-center gap-4">
              <div className="h-px flex-1 bg-gray-200" />
              <span className="text-xs text-gray-400">OR</span>
              <div className="h-px flex-1 bg-gray-200" />
            </div>

            <button
              type="button"
              onClick={handleGoogleRegister}
              disabled={loading || googleLoading}
              className="flex w-full items-center justify-center gap-3 rounded-xl border border-gray-200 px-5 py-3.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-60"
            >
              {googleLoading ? (
                <Loader2 size={19} className="animate-spin" />
              ) : (
                <span className="text-lg font-bold text-[#4285F4]">G</span>
              )}
              Continue with Google
            </button>

            <p className="mt-7 text-center text-sm text-gray-500">
              Already have an account?{" "}
              <Link
                href="/login"
                className="font-bold text-[#397b3c] hover:underline"
              >
                Sign in
              </Link>
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
