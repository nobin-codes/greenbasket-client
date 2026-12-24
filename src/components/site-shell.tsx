
"use client";

import { Suspense, useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Leaf,
  ShoppingCart,
  Menu,
  X,
  UserRound,
  LogOut,
  ChevronDown,
  LayoutDashboard,
  ClipboardList,
  Package,
  FileCheck,
} from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { AIGroceryAssistant } from "@/components/ai-grocery-assistant";

const CART_KEY = "greenbasket-cart";

type CartItem = {
  quantity?: number;
  qty?: number;
};

type DashboardLink = {
  label: string;
  href: string;
  icon: typeof LayoutDashboard;
};

export function Navbar() {
  const pathname = usePathname();
  const { data: session, isPending } = authClient.useSession();

  const [cartCount, setCartCount] = useState(0);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const user = session?.user as
    | {
        name?: string;
        email?: string;
        accountType?: string;
        role?: string;
      }
    | undefined;

  const isAdmin =
    user?.role === "admin" || user?.accountType === "admin";

  const isManager =
    !isAdmin && user?.accountType === "manager";

  const dashboardLinks: DashboardLink[] = isAdmin
    ? [
        { label: "Admin Dashboard", href: "/admin", icon: LayoutDashboard },
        { label: "Manage Orders", href: "/admin/orders", icon: ClipboardList },
        {
          label: "Manager Applications",
          href: "/admin/manager-applications",
          icon: FileCheck,
        },
      ]
    : isManager
      ? [
          {
            label: "Manager Dashboard",
            href: "/dashboard/manager",
            icon: LayoutDashboard,
          },
          {
            label: "Manage Products",
            href: "/dashboard/manager/products",
            icon: Package,
          },
          {
            label: "Manage Orders",
            href: "/dashboard/manager/orders",
            icon: ClipboardList,
          },
        ]
      : [
          { label: "My Dashboard", href: "/dashboard", icon: LayoutDashboard },
          { label: "My Orders", href: "/dashboard/orders", icon: ClipboardList },
        ];

  const accountRole = isAdmin
    ? "Administrator"
    : isManager
      ? "Store Manager"
      : "Customer";

  useEffect(() => {
    const syncCart = () => {
      try {
        const stored = localStorage.getItem(CART_KEY);
        const items: CartItem[] = stored ? JSON.parse(stored) : [];

        const total = Array.isArray(items)
          ? items.reduce(
              (sum, item) =>
                sum + Number(item.quantity ?? item.qty ?? 1),
              0,
            )
          : 0;

        setCartCount(total);
      } catch {
        setCartCount(0);
      }
    };

    const timer = window.setTimeout(syncCart, 0);

    window.addEventListener("storage", syncCart);
    window.addEventListener("greenbasket-cart-updated", syncCart);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("storage", syncCart);
      window.removeEventListener("greenbasket-cart-updated", syncCart);
    };
  }, []);

  const closeMenus = () => {
    setMobileOpen(false);
    setAccountOpen(false);
  };

  const handleLogout = async () => {
    if (loggingOut) return;

    setLoggingOut(true);

    try {
      const result = await authClient.signOut();

      if (result.error) {
        throw new Error(result.error.message || "Logout failed.");
      }

      closeMenus();

      // Reload with a fresh session after the server clears the cookie.
      window.location.replace("/");
    } catch (error) {
      console.error("GreenBasket logout failed:", error);
      setLoggingOut(false);
      window.alert("Unable to sign out. Please try again.");
    }
  };

  const navLinks = [
    { label: "Home", href: "/" },
    { label: "Shop", href: "/shop" },
  ];

  const isActive = (href: string) => pathname === href;

  return (
    <header className="sticky top-0 z-50 border-b border-[#e8eee5] bg-white/95 backdrop-blur-xl">
      <div className="mx-auto flex h-[76px] max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          onClick={closeMenus}
          className="flex shrink-0 items-center gap-2.5"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#eaf3e5] text-[#397b3c]">
            <Leaf size={23} />
          </span>
          <span className="text-xl font-extrabold tracking-tight text-[#244c2b]">
            Green<span className="text-[#75a85c]">Basket</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-9 md:flex">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={`text-sm font-semibold transition ${
                isActive(link.href)
                  ? "text-[#397b3c]"
                  : "text-[#59665a] hover:text-[#397b3c]"
              }`}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          <Link
            href="/cart"
            aria-label={`Shopping cart, ${cartCount} items`}
            className="relative flex h-11 w-11 items-center justify-center rounded-xl text-[#334b35] transition hover:bg-[#f0f5ed]"
          >
            <ShoppingCart size={21} />
            {cartCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#397b3c] px-1 text-[10px] font-bold text-white">
                {cartCount > 99 ? "99+" : cartCount}
              </span>
            )}
          </Link>

          {!isPending &&
            (user ? (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setAccountOpen(!accountOpen)}
                  aria-expanded={accountOpen}
                  className="flex items-center gap-2 rounded-xl border border-[#e8eee5] px-3 py-2.5 text-sm font-semibold text-[#334b35] transition hover:bg-[#f7faf5]"
                >
                  <UserRound size={17} />
                  <span className="max-w-28 truncate">
                    {user.name || "My account"}
                  </span>
                  <ChevronDown size={15} />
                </button>

                {accountOpen && (
                  <div className="absolute right-0 top-14 w-72 rounded-2xl border border-[#e8eee5] bg-white p-2 shadow-xl">
                    <div className="border-b border-gray-100 px-3 py-3">
                      <p className="truncate text-sm font-bold text-[#244c2b]">
                        {user.name || "GreenBasket user"}
                      </p>
                      <p className="mt-1 truncate text-xs text-gray-500">
                        {user.email}
                      </p>
                      <span className="mt-2 inline-flex rounded-full bg-[#edf5e9] px-2.5 py-1 text-[11px] font-bold text-[#397b3c]">
                        {accountRole}
                      </span>
                    </div>

                    <div className="py-2">
                      {dashboardLinks.map((link) => {
                        const Icon = link.icon;
                        return (
                          <Link
                            key={link.href}
                            href={link.href}
                            onClick={closeMenus}
                            className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold transition ${
                              isActive(link.href)
                                ? "bg-[#edf5e9] text-[#397b3c]"
                                : "text-[#445445] hover:bg-[#f7faf5]"
                            }`}
                          >
                            <Icon size={17} />
                            {link.label}
                          </Link>
                        );
                      })}
                    </div>

                    <div className="border-t border-gray-100 pt-2">
                      <button
                        type="button"
                        onClick={handleLogout}
                        disabled={loggingOut}
                        className="flex w-full items-center gap-2 rounded-xl px-3 py-3 text-left text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                      >
                        <LogOut size={17} />
                        {loggingOut ? "Signing out..." : "Sign out"}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <>
                <Link
                  href="/login"
                  className="rounded-xl px-4 py-2.5 text-sm font-bold text-[#397b3c] transition hover:bg-[#f0f5ed]"
                >
                  Log in
                </Link>
                <Link
                  href="/register"
                  className="rounded-xl bg-[#397b3c] px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#2d6531]"
                >
                  Get started
                </Link>
              </>
            ))}
        </div>

        <div className="flex items-center gap-2 md:hidden">
          <Link
            href="/cart"
            aria-label={`Shopping cart, ${cartCount} items`}
            className="relative flex h-10 w-10 items-center justify-center rounded-xl text-[#334b35]"
          >
            <ShoppingCart size={21} />
            {cartCount > 0 && (
              <span className="absolute right-0 top-0 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#397b3c] px-1 text-[9px] font-bold text-white">
                {cartCount > 99 ? "99+" : cartCount}
              </span>
            )}
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
            className="flex h-10 w-10 items-center justify-center rounded-xl text-[#244c2b] hover:bg-[#f0f5ed]"
          >
            {mobileOpen ? <X size={23} /> : <Menu size={23} />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-[#e8eee5] bg-white px-5 py-5 md:hidden">
          <nav className="flex flex-col gap-1">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={closeMenus}
                className={`rounded-xl px-4 py-3 text-sm font-semibold ${
                  isActive(link.href)
                    ? "bg-[#edf5e9] text-[#397b3c]"
                    : "text-[#445445] hover:bg-[#f7faf5]"
                }`}
              >
                {link.label}
              </Link>
            ))}

            {!isPending &&
              (user ? (
                <div className="mt-3 border-t border-gray-100 pt-3">
                  <div className="px-4 pb-3">
                    <p className="text-sm font-bold text-[#244c2b]">
                      {user.name || "My account"}
                    </p>
                    <p className="py-1 text-xs text-gray-500">
                      {user.email}
                    </p>
                    <span className="inline-flex rounded-full bg-[#edf5e9] px-2.5 py-1 text-[11px] font-bold text-[#397b3c]">
                      {accountRole}
                    </span>
                  </div>

                  {dashboardLinks.map((link) => {
                    const Icon = link.icon;
                    return (
                      <Link
                        key={link.href}
                        href={link.href}
                        onClick={closeMenus}
                        className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold ${
                          isActive(link.href)
                            ? "bg-[#edf5e9] text-[#397b3c]"
                            : "text-[#445445] hover:bg-[#f7faf5]"
                        }`}
                      >
                        <Icon size={17} />
                        {link.label}
                      </Link>
                    );
                  })}

                  <button
                    type="button"
                    onClick={handleLogout}
                    disabled={loggingOut}
                    className="mt-2 flex w-full items-center gap-2 rounded-xl px-4 py-3 text-left text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                  >
                    <LogOut size={17} />
                    {loggingOut ? "Signing out..." : "Sign out"}
                  </button>
                </div>
              ) : (
                <div className="mt-3 grid grid-cols-2 gap-3 border-t border-gray-100 pt-4">
                  <Link
                    href="/login"
                    onClick={closeMenus}
                    className="rounded-xl border border-[#dce8d7] py-3 text-center text-sm font-bold text-[#397b3c]"
                  >
                    Log in
                  </Link>
                  <Link
                    href="/register"
                    onClick={closeMenus}
                    className="rounded-xl bg-[#397b3c] py-3 text-center text-sm font-bold text-white"
                  >
                    Register
                  </Link>
                </div>
              ))}
          </nav>
        </div>
      )}
    </header>
  );
}

export function Footer() {
  return (
    <footer className="mt-auto bg-[#193b24] text-white">
      <div className="mx-auto max-w-7xl px-5 pb-10 pt-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div className="lg:col-span-2">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-[#b8d69f]">
                <Leaf size={23} />
              </span>
              <span className="text-xl font-extrabold">
                Green<span className="text-[#a9cf88]">Basket</span>
              </span>
            </Link>
            <p className="mt-5 max-w-sm text-sm leading-7 text-white/65">
              Fresh groceries, everyday essentials, and a simpler way to shop.
              Bringing quality products closer to your everyday life.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-bold">Explore</h3>
            <div className="mt-5 flex flex-col gap-3 text-sm text-white/65">
              <Link href="/" className="transition hover:text-white">Home</Link>
              <Link href="/shop" className="transition hover:text-white">
                Shop groceries
              </Link>
              <Link href="/cart" className="transition hover:text-white">
                Shopping cart
              </Link>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-bold">Your account</h3>
            <div className="mt-5 flex flex-col gap-3 text-sm text-white/65">
              <Link href="/login" className="transition hover:text-white">
                Log in
              </Link>
              <Link href="/register" className="transition hover:text-white">
                Create account
              </Link>
              <Link
                href="/manager-application"
                className="transition hover:text-white"
              >
                Become a store partner
              </Link>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-white/10 pt-6 text-xs text-white/45 sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 GreenBasket. All rights reserved.</p>
          <p>Thoughtfully bringing fresh choices to your doorstep.</p>
        </div>
      </div>
    </footer>
  );
}

export function SiteShell({ children }: { children: ReactNode }) {
  return (
    <>
      <Suspense fallback={<div className="h-[76px]" />}>
        <Navbar />
      </Suspense>
      <div className="flex-1">{children}</div>
      <Footer />
      <AIGroceryAssistant />
    </>
  );
}
