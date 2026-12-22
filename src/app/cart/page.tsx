"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Minus,
  Plus,
  ShoppingBag,
  ShoppingCart,
  Trash2,
  Truck,
  ShieldCheck,
  Leaf,
  Package,
} from "lucide-react";

type CartItem = {
  productId: string;
  name: string;
  slug: string;
  image: string;
  price: number;
  originalPrice: number;
  discount: number;
  unit: string;
  storeName: string;
  quantity: number;
  stock: number;
};

const CART_KEY = "greenbasket-cart";

const formatPrice = (price: number) =>
  `৳${price.toLocaleString("en-BD", {
    maximumFractionDigits: 2,
  })}`;

export default function CartPage() {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const syncCart = () => {
      try {
        const storedCart = localStorage.getItem(CART_KEY);
        const parsed: CartItem[] = storedCart
          ? JSON.parse(storedCart)
          : [];

        setCart(Array.isArray(parsed) ? parsed : []);
      } catch {
        setCart([]);
      }

      setLoading(false);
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

  const saveCart = (updatedCart: CartItem[]) => {
    setCart(updatedCart);
    localStorage.setItem(CART_KEY, JSON.stringify(updatedCart));
    window.dispatchEvent(new Event("greenbasket-cart-updated"));
  };

  const updateQuantity = (productId: string, change: number) => {
    const updatedCart = cart
      .map((item) => {
        if (item.productId !== productId) return item;

        const nextQuantity = Math.min(
          item.stock,
          Math.max(1, item.quantity + change)
        );

        return {
          ...item,
          quantity: nextQuantity,
        };
      })
      .filter((item) => item.quantity > 0);

    saveCart(updatedCart);
  };

  const removeItem = (productId: string) => {
    saveCart(cart.filter((item) => item.productId !== productId));
  };

  const clearCart = () => {
    saveCart([]);
  };

  const subtotal = cart.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  );

  const totalItems = cart.reduce(
    (total, item) => total + item.quantity,
    0
  );

  if (loading) {
    return (
      <main className="min-h-screen bg-[#fafaf7] px-5 py-16">
        <div className="mx-auto max-w-6xl animate-pulse">
          <div className="mb-10 h-9 w-48 rounded-lg bg-gray-200" />
          <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
            <div className="h-80 rounded-2xl bg-gray-200" />
            <div className="h-72 rounded-2xl bg-gray-200" />
          </div>
        </div>
      </main>
    );
  }

  if (cart.length === 0) {
    return (
      <main className="flex min-h-[75vh] items-center justify-center bg-[#fafaf7] px-5 py-16">
        <div className="mx-auto max-w-md text-center">
          <div className="mx-auto mb-7 flex h-24 w-24 items-center justify-center rounded-full bg-[#edf5e9]">
            <ShoppingBag size={42} className="text-[#3d783d]" />
          </div>

          <p className="mb-3 text-sm font-semibold uppercase tracking-[0.2em] text-[#56834b]">
            Your shopping bag
          </p>

          <h1 className="text-3xl font-bold tracking-tight text-[#202c20] sm:text-4xl">
            Your cart is empty
          </h1>

          <p className="mt-4 text-sm leading-7 text-gray-500">
            Looks like you haven&apos;t added anything to your basket yet.
            Explore our fresh collection and find something you love.
          </p>

          <Link
            href="/shop"
            className="mt-8 inline-flex items-center justify-center gap-2 rounded-xl bg-[#397b3c] px-7 py-4 text-sm font-semibold text-white transition hover:bg-[#2d6531]"
          >
            Explore groceries
            <ArrowRight size={17} />
          </Link>

          <Link
            href="/"
            className="mt-5 block text-sm font-medium text-gray-500 transition hover:text-[#397b3c]"
          >
            Back to home
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#fafaf7] px-4 py-10 sm:px-6 sm:py-14">
      <div className="mx-auto max-w-6xl">
        {/* Page heading */}
        <div className="mb-9">
          <Link
            href="/shop"
            className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-gray-500 transition hover:text-[#397b3c]"
          >
            <ArrowLeft size={16} />
            Continue shopping
          </Link>

          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="mb-2 text-sm font-semibold uppercase tracking-[0.18em] text-[#56834b]">
                Your basket
              </p>
              <h1 className="text-3xl font-bold tracking-tight text-[#202c20] sm:text-4xl">
                Shopping Cart
              </h1>
              <p className="mt-2 text-sm text-gray-500">
                {totalItems} {totalItems === 1 ? "item" : "items"} in your cart
              </p>
            </div>

            <button
              onClick={clearCart}
              className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-red-500 transition hover:bg-red-50"
            >
              <Trash2 size={16} />
              Clear cart
            </button>
          </div>
        </div>

        <div className="grid items-start gap-8 lg:grid-cols-[1fr_350px]">
          {/* Cart items */}
          <section className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
            <div className="border-b border-gray-100 px-5 py-5 sm:px-7">
              <h2 className="font-semibold text-[#202c20]">
                Cart items ({cart.length})
              </h2>
            </div>

            <div className="divide-y divide-gray-100">
              {cart.map((item) => (
                <article
                  key={item.productId}
                  className="flex flex-col gap-4 px-5 py-6 sm:flex-row sm:items-center sm:px-7"
                >
                  {/* Product image */}
                  <Link
                    href={`/shop/${item.slug}`}
                    className="flex h-28 w-full shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#f5f7f1] sm:h-28 sm:w-28"
                  >
                    {item.image ? (
                      <img
                        src={item.image}
                        alt={item.name}
                        className="h-full w-full object-cover transition duration-300 hover:scale-105"
                      />
                    ) : (
                      <Package size={34} className="text-gray-300" />
                    )}
                  </Link>

                  {/* Product information */}
                  <div className="min-w-0 flex-1">
                    <p className="mb-1 text-xs font-medium text-[#56834b]">
                      {item.storeName || "GreenBasket Store"}
                    </p>

                    <Link
                      href={`/shop/${item.slug}`}
                      className="font-semibold text-[#202c20] transition hover:text-[#397b3c]"
                    >
                      {item.name}
                    </Link>

                    <p className="mt-1 text-xs text-gray-400">
                      Per {item.unit || "unit"}
                    </p>

                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <span className="font-bold text-[#397b3c]">
                        {formatPrice(item.price)}
                      </span>

                      {item.originalPrice > item.price && (
                        <span className="text-xs text-gray-400 line-through">
                          {formatPrice(item.originalPrice)}
                        </span>
                      )}

                      {item.discount > 0 && (
                        <span className="rounded-md bg-[#edf5e9] px-2 py-1 text-[10px] font-bold text-[#397b3c]">
                          {item.discount}% OFF
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Quantity and remove */}
                  <div className="flex items-center justify-between gap-5 sm:flex-col sm:items-end sm:justify-center">
                    <div className="flex items-center rounded-lg border border-gray-200">
                      <button
                        onClick={() => updateQuantity(item.productId, -1)}
                        disabled={item.quantity <= 1}
                        aria-label={`Decrease ${item.name} quantity`}
                        className="flex h-9 w-9 items-center justify-center text-gray-500 transition hover:text-[#397b3c] disabled:cursor-not-allowed disabled:opacity-30"
                      >
                        <Minus size={15} />
                      </button>

                      <span className="min-w-9 text-center text-sm font-semibold text-[#202c20]">
                        {item.quantity}
                      </span>

                      <button
                        onClick={() => updateQuantity(item.productId, 1)}
                        disabled={item.quantity >= item.stock}
                        aria-label={`Increase ${item.name} quantity`}
                        className="flex h-9 w-9 items-center justify-center text-gray-500 transition hover:text-[#397b3c] disabled:cursor-not-allowed disabled:opacity-30"
                      >
                        <Plus size={15} />
                      </button>
                    </div>

                    <div className="flex items-center gap-4 sm:text-right">
                      <span className="text-sm font-bold text-[#202c20]">
                        {formatPrice(item.price * item.quantity)}
                      </span>

                      <button
                        onClick={() => removeItem(item.productId)}
                        aria-label={`Remove ${item.name} from cart`}
                        className="rounded-lg p-2 text-gray-400 transition hover:bg-red-50 hover:text-red-500"
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>

            <div className="border-t border-gray-100 bg-[#fcfcfa] px-5 py-4 sm:px-7">
              <Link
                href="/shop"
                className="inline-flex items-center gap-2 text-sm font-semibold text-[#397b3c] transition hover:gap-3"
              >
                <ArrowLeft size={16} />
                Add more groceries
              </Link>
            </div>
          </section>

          {/* Order summary */}
          <aside className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm sm:p-7">
            <h2 className="text-lg font-bold text-[#202c20]">
              Order Summary
            </h2>

            <div className="mt-6 space-y-4">
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">
                  Subtotal ({totalItems} items)
                </span>
                <span className="font-semibold text-[#202c20]">
                  {formatPrice(subtotal)}
                </span>
              </div>

              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Delivery fee</span>
                <span className="text-xs font-medium text-gray-400">
                  Calculated at checkout
                </span>
              </div>

              <div className="border-t border-dashed border-gray-200 pt-4">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#202c20]">
                    Estimated total
                  </span>
                  <span className="text-xl font-bold text-[#397b3c]">
                    {formatPrice(subtotal)}
                  </span>
                </div>
                <p className="mt-2 text-xs text-gray-400">
                  Final delivery charges and taxes, if applicable, will be
                  shown at checkout.
                </p>
              </div>
            </div>

            <Link
              href="/checkout"
              className="mt-7 flex w-full items-center justify-center gap-2 rounded-xl bg-[#397b3c] px-5 py-4 text-sm font-semibold text-white shadow-sm transition hover:bg-[#2d6531]"
            >
              Proceed to checkout
              <ArrowRight size={17} />
            </Link>

            <div className="mt-6 space-y-4 border-t border-gray-100 pt-5">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#edf5e9] text-[#397b3c]">
                  <Truck size={17} />
                </div>
                <div>
                  <p className="text-xs font-semibold text-[#202c20]">
                    Convenient delivery
                  </p>
                  <p className="text-[11px] text-gray-400">
                    Delivery details at checkout
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#edf5e9] text-[#397b3c]">
                  <ShieldCheck size={17} />
                </div>
                <div>
                  <p className="text-xs font-semibold text-[#202c20]">
                    Secure checkout
                  </p>
                  <p className="text-[11px] text-gray-400">
                    Your order details stay protected
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#edf5e9] text-[#397b3c]">
                  <Leaf size={17} />
                </div>
                <div>
                  <p className="text-xs font-semibold text-[#202c20]">
                    Freshness first
                  </p>
                  <p className="text-[11px] text-gray-400">
                    Shop fresh, live better
                  </p>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}