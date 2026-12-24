
"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import {
  ArrowLeft,
  Minus,
  Plus,
  ShoppingBasket,
  ShoppingCart,
  Truck,
  ShieldCheck,
  PackageCheck,
  Store,
} from "lucide-react";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

const CART_KEY = "greenbasket-cart";

type Product = {
  _id: string;
  name: string;
  slug: string;
  description: string;
  image: string;
  unit: string;
  price: number;
  discount: number;
  stock: number;
  category?: { name: string; slug?: string };
  store?: {
    name: string;
    address?: string;
    contactEmail?: string;
  };
};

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

function formatPrice(price: number) {
  return `৳${price.toLocaleString("en-BD", {
    maximumFractionDigits: 2,
  })}`;
}

function ProductDetailsContent() {
  const params = useParams<{ slug: string }>();
  const slug = params.slug;
  const router = useRouter();

  const { data: session, isPending: sessionPending } =
    authClient.useSession();

  const [product, setProduct] = useState<Product | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cartError, setCartError] = useState("");
  const [added, setAdded] = useState(false);

  // Redirect guests to login and return them to this product.
  useEffect(() => {
    if (sessionPending) return;

    if (!session) {
      router.replace(
        `/login?callbackURL=${encodeURIComponent(`/shop/${slug}`)}`,
      );
    }
  }, [session, sessionPending, router, slug]);

  // Load product details.
  useEffect(() => {
    let cancelled = false;

    async function loadProduct() {
      try {
        const response = await fetch(
          `${API_URL}/api/products/${encodeURIComponent(slug)}`,
          {
            cache: "no-store",
          },
        );

        if (!response.ok) {
          throw new Error(
            response.status === 404
              ? "This product could not be found."
              : "Unable to load product details.",
          );
        }

        const result = await response.json();

        if (!result.data) {
          throw new Error("Product information is unavailable.");
        }

        if (!cancelled) {
          setProduct(result.data);
          setQuantity(1);
          setError("");
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Something went wrong.",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadProduct();

    return () => {
      cancelled = true;
    };
  }, [slug]);

  const discountedPrice = product
    ? product.price * (1 - product.discount / 100)
    : 0;

  function addToCart() {
    if (sessionPending || !session || !product) return;

    const accountType = (
      session.user as typeof session.user & {
        accountType?: string;
      }
    ).accountType;

    if (accountType !== "customer") {
      setCartError(
        "Only customer accounts can add products to the cart.",
      );
      return;
    }

    if (product.stock < 1) return;

    try {
      const savedCart = localStorage.getItem(CART_KEY);
      const cart: CartItem[] = savedCart
        ? JSON.parse(savedCart)
        : [];

      if (!Array.isArray(cart)) {
        throw new Error("Invalid cart data.");
      }

      const existingIndex = cart.findIndex(
        (item) => item.productId === product._id,
      );

      if (existingIndex >= 0) {
        const currentQuantity =
          Number(cart[existingIndex].quantity) || 0;

        cart[existingIndex] = {
          ...cart[existingIndex],
          quantity: Math.min(
            currentQuantity + quantity,
            product.stock,
          ),
          stock: product.stock,
        };
      } else {
        cart.push({
          productId: product._id,
          name: product.name,
          slug: product.slug,
          image: product.image,
          price: discountedPrice,
          originalPrice: product.price,
          discount: product.discount,
          unit: product.unit,
          storeName: product.store?.name || "GreenBasket Store",
          quantity,
          stock: product.stock,
        });
      }

      localStorage.setItem(CART_KEY, JSON.stringify(cart));

      window.dispatchEvent(
        new Event("greenbasket-cart-updated"),
      );

      setAdded(true);
      setCartError("");

      window.setTimeout(() => setAdded(false), 2200);
    } catch {
      setCartError(
        "Unable to update your cart. Please try again.",
      );
    }
  }

  // Do not display product details before authentication is checked.
  if (sessionPending || !session || loading) {
    return (
      <main className="min-h-[70vh] bg-[#fafbf9] px-4 py-12">
        <div className="mx-auto grid max-w-6xl animate-pulse gap-10 md:grid-cols-2">
          <div className="aspect-square rounded-3xl bg-gray-200" />
          <div className="space-y-5 py-8">
            <div className="h-4 w-1/3 rounded bg-gray-200" />
            <div className="h-9 w-3/4 rounded bg-gray-200" />
            <div className="h-5 w-1/2 rounded bg-gray-200" />
            <div className="h-24 rounded bg-gray-200" />
            <div className="h-12 rounded bg-gray-200" />
          </div>
        </div>
      </main>
    );
  }

  if (error || !product) {
    return (
      <main className="flex min-h-[70vh] items-center justify-center bg-[#fafbf9] px-4">
        <div className="max-w-md rounded-3xl border border-gray-100 bg-white p-9 text-center shadow-sm">
          <PackageCheck className="mx-auto text-gray-300" size={42} />

          <h1 className="mt-5 text-2xl font-bold text-gray-900">
            Product unavailable
          </h1>

          <p className="mt-3 text-sm leading-6 text-gray-500">
            {error || "We couldn't find this product."}
          </p>

          <Link
            href="/shop"
            className="mt-7 inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-800"
          >
            <ArrowLeft size={16} />
            Back to shop
          </Link>
        </div>
      </main>
    );
  }

  const inStock = product.stock > 0;

  return (
    <main className="min-h-screen bg-[#fafbf9]">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <Link
          href="/shop"
          className="inline-flex items-center gap-2 text-sm font-medium text-gray-500 transition hover:text-emerald-700"
        >
          <ArrowLeft size={17} />
          Back to shop
        </Link>

        <div className="mt-8 grid gap-10 lg:grid-cols-2 lg:gap-16">
          <div className="relative flex aspect-square items-center justify-center overflow-hidden rounded-3xl border border-gray-100 bg-white">
            {product.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={product.image}
                alt={product.name}
                className="h-full w-full object-cover"
              />
            ) : (
              <ShoppingBasket size={72} className="text-gray-200" />
            )}

            {product.discount > 0 && (
              <span className="absolute left-5 top-5 rounded-xl bg-emerald-700 px-4 py-2 text-sm font-bold text-white">
                Save {product.discount}%
              </span>
            )}
          </div>

          <div className="flex flex-col justify-center py-2">
            <div className="flex flex-wrap items-center gap-3">
              <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800">
                {product.category?.name || "Grocery"}
              </span>

              <span
                className={`flex items-center gap-1.5 text-xs font-medium ${
                  inStock ? "text-green-700" : "text-red-600"
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    inStock ? "bg-green-500" : "bg-red-500"
                  }`}
                />
                {inStock
                  ? `${product.stock} available`
                  : "Out of stock"}
              </span>
            </div>

            <h1 className="mt-5 text-3xl font-bold tracking-tight text-gray-950 sm:text-4xl">
              {product.name}
            </h1>

            <p className="mt-2 text-sm text-gray-400">
              Sold per {product.unit}
            </p>

            <div className="mt-7 flex flex-wrap items-baseline gap-3">
              <span className="text-3xl font-bold text-emerald-800">
                {formatPrice(discountedPrice)}
              </span>

              {product.discount > 0 && (
                <>
                  <span className="text-lg text-gray-400 line-through">
                    {formatPrice(product.price)}
                  </span>

                  <span className="rounded-lg bg-red-50 px-2.5 py-1 text-xs font-bold text-red-600">
                    {product.discount}% OFF
                  </span>
                </>
              )}
            </div>

            <div className="my-8 h-px bg-gray-100" />

            <h2 className="text-sm font-semibold text-gray-900">
              Product description
            </h2>

            <p className="mt-3 whitespace-pre-line text-sm leading-7 text-gray-500">
              {product.description ||
                "Quality grocery product from GreenBasket."}
            </p>

            <div className="mt-8 rounded-2xl border border-gray-100 bg-white p-5">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                  <Store size={20} />
                </div>

                <div>
                  <p className="text-xs text-gray-400">Sold by</p>
                  <p className="mt-0.5 font-semibold text-gray-900">
                    {product.store?.name || "GreenBasket Store"}
                  </p>
                </div>
              </div>

              {product.store?.address && (
                <p className="mt-3 text-sm text-gray-500">
                  {product.store.address}
                </p>
              )}
            </div>

            <div className="mt-8">
              <p className="mb-3 text-sm font-semibold text-gray-900">
                Quantity
              </p>

              <div className="flex flex-wrap items-center gap-4">
                <div className="flex h-12 items-center rounded-xl border border-gray-200 bg-white">
                  <button
                    type="button"
                    onClick={() =>
                      setQuantity((value) => Math.max(1, value - 1))
                    }
                    disabled={!inStock || quantity <= 1}
                    aria-label="Decrease quantity"
                    className="flex h-full w-11 items-center justify-center text-gray-600 hover:text-emerald-700 disabled:opacity-30"
                  >
                    <Minus size={16} />
                  </button>

                  <span className="w-10 text-center text-sm font-semibold text-gray-900">
                    {quantity}
                  </span>

                  <button
                    type="button"
                    onClick={() =>
                      setQuantity((value) =>
                        Math.min(product.stock, value + 1),
                      )
                    }
                    disabled={!inStock || quantity >= product.stock}
                    aria-label="Increase quantity"
                    className="flex h-full w-11 items-center justify-center text-gray-600 hover:text-emerald-700 disabled:opacity-30"
                  >
                    <Plus size={16} />
                  </button>
                </div>

                <p className="text-xs text-gray-400">
                  Maximum {product.stock} units per order
                </p>
              </div>
            </div>

            {cartError && (
              <p
                role="alert"
                className="mt-4 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700"
              >
                {cartError}
              </p>
            )}

            <button
              type="button"
              onClick={addToCart}
              disabled={!inStock}
              className="mt-6 flex h-14 w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-6 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:bg-gray-300"
            >
              <ShoppingCart size={19} />
              {!inStock
                ? "Currently unavailable"
                : added
                  ? "Added to cart!"
                  : "Add to cart"}
            </button>

            <div className="mt-7 grid grid-cols-2 gap-4">
              <div className="flex items-center gap-2 text-xs text-gray-500">
                <Truck size={17} className="shrink-0 text-emerald-700" />
                Convenient delivery
              </div>

              <div className="flex items-center gap-2 text-xs text-gray-500">
                <ShieldCheck
                  size={17}
                  className="shrink-0 text-emerald-700"
                />
                Secure shopping
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

export default function ProductDetailsPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-[70vh] bg-[#fafbf9] px-4 py-12">
          <div className="mx-auto grid max-w-6xl animate-pulse gap-10 md:grid-cols-2">
            <div className="aspect-square rounded-3xl bg-gray-200" />
            <div className="space-y-5 py-8">
              <div className="h-4 w-1/3 rounded bg-gray-200" />
              <div className="h-9 w-3/4 rounded bg-gray-200" />
              <div className="h-24 rounded bg-gray-200" />
            </div>
          </div>
        </main>
      }
    >
      <ProductDetailsContent />
    </Suspense>
  );
}
