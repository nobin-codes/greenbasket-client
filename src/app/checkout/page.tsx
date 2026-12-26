
"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Loader2,
  MapPin,
  Package,
  ShieldCheck,
  ShoppingBag,
  Truck,
  CreditCard,
  AlertCircle,
  Clock3,
} from "lucide-react";

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

const CART_KEY = "greenbasket-cart";

type CartItem = {
  productId: string;
  name: string;
  slug: string;
  image: string;
  price: number;
  quantity: number;
  unit: string;
};

type PaymentMethod = "cod" | "stripe";
type PaymentCurrency = "BDT" | "USD";
type PaymentResult = "cod" | "online_pending";

type DeliveryForm = {
  customerName: string;
  phone: string;
  address: string;
  city: string;
  postalCode: string;
  notes: string;
};

const initialForm: DeliveryForm = {
  customerName: "",
  phone: "",
  address: "",
  city: "",
  postalCode: "",
  notes: "",
};

const money = (value: number) =>
  `৳${value.toLocaleString("en-BD", {
    maximumFractionDigits: 2,
  })}`;

function readCart(): CartItem[] {
  try {
    const saved = localStorage.getItem(CART_KEY);
    const parsed: unknown = saved ? JSON.parse(saved) : [];

    if (!Array.isArray(parsed)) return [];

    return parsed.filter((item): item is CartItem => {
      return (
        item !== null &&
        typeof item === "object" &&
        typeof item.productId === "string" &&
        typeof item.name === "string" &&
        typeof item.price === "number" &&
        Number.isFinite(item.price) &&
        typeof item.quantity === "number" &&
        Number.isInteger(item.quantity) &&
        item.quantity > 0
      );
    });
  } catch {
    return [];
  }
}

function clearCart() {
  localStorage.removeItem(CART_KEY);
  window.dispatchEvent(new Event("greenbasket-cart-updated"));
}

export default function CheckoutPage() {
  const router = useRouter();

  const { data: session, isPending: sessionPending } =
    authClient.useSession();

  const accountType = (
    session?.user as { accountType?: string } | undefined
  )?.accountType;

  const isCustomer = accountType === "customer";
  const accessDenied = Boolean(session && !sessionPending && !isCustomer);

  const [cart, setCart] = useState<CartItem[]>([]);
  const [form, setForm] = useState<DeliveryForm>(initialForm);
  const [paymentMethod, setPaymentMethod] =
    useState<PaymentMethod>("cod");
  const [paymentCurrency, setPaymentCurrency] =
    useState<PaymentCurrency>("BDT");

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [orderId, setOrderId] = useState("");
  const [confirmedPayment, setConfirmedPayment] =
    useState<PaymentResult>("cod");

  // Redirect guests to login and preserve their intended destination.
  useEffect(() => {
    if (sessionPending || session) return;

    const currentPath =
      window.location.pathname + window.location.search;

    const safeCallbackURL =
      currentPath.startsWith("/") && !currentPath.startsWith("//")
        ? currentPath
        : "/checkout";

    router.replace(
      `/login?callbackURL=${encodeURIComponent(safeCallbackURL)}`,
    );
  }, [session, sessionPending, router]);

  // Initialize cart and process Stripe return URLs.
  useEffect(() => {
    if (sessionPending || !session || !isCustomer) return;

    const timer = window.setTimeout(() => {
      const params = new URLSearchParams(window.location.search);
      const paymentStatus = params.get("payment");

      if (paymentStatus === "success") {
        const returnedOrderId = params.get("orderId");

        if (returnedOrderId) {
          // A success redirect is not a substitute for webhook verification.
          // Keep the cart until the server confirms the payment.
          setCart(readCart());
          setOrderId(returnedOrderId);
          setConfirmedPayment("online_pending");
        } else {
          setCart(readCart());
          setError(
            "Payment returned without an order reference. Please contact support.",
          );
        }
      } else {
        setCart(readCart());

        if (paymentStatus === "failed") {
          setError(
            "Payment failed. Your cart is saved. You can try again.",
          );
        } else if (paymentStatus === "cancelled") {
          setError(
            "You cancelled the payment. Your cart is still saved. Your order may remain pending until the server processes the cancellation or session expiry.",
          );
        } else if (paymentStatus === "verification_failed") {
          setError(
            "We could not verify your payment. Please contact support before placing another order.",
          );
        }
      }

      if (paymentStatus) {
        window.history.replaceState({}, "", "/checkout");
      }

      setLoading(false);
    }, 0);

    return () => window.clearTimeout(timer);
  }, [session, sessionPending, isCustomer]);

  const subtotal = cart.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0,
  );

  const totalItems = cart.reduce(
    (sum, item) => sum + item.quantity,
    0,
  );

  const updateField = (field: keyof DeliveryForm, value: string) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const placeOrder = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (submitting) return;

    if (sessionPending) {
      setError("Please wait while we verify your account.");
      return;
    }

    if (!session) {
      router.push(
        `/login?callbackURL=${encodeURIComponent("/checkout")}`,
      );
      return;
    }

    if (!isCustomer) {
      setError("Checkout is available only for customer accounts.");
      return;
    }

    setError("");

    if (!cart.length) {
      setError("Your cart is empty. Add some products before checkout.");
      return;
    }

    if (
      cart.some(
        (item) =>
          !item.productId ||
          !Number.isInteger(item.quantity) ||
          item.quantity < 1,
      )
    ) {
      setError(
        "Your cart contains an invalid product. Please update your cart.",
      );
      return;
    }

    setSubmitting(true);

    try {
      const response = await fetch(`${API_URL}/api/orders`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...form,
          paymentMethod,
          paymentCurrency:
            paymentMethod === "stripe" ? paymentCurrency : "BDT",
          items: cart.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
          })),
        }),
      });

      const result = await response.json().catch(() => null);

      if (response.status === 401) {
        router.push(
          `/login?callbackURL=${encodeURIComponent("/checkout")}`,
        );
        return;
      }

      if (response.status === 403) {
        setError(
          result?.message ||
            "Your account does not have permission to place this order.",
        );
        return;
      }

      if (!response.ok || !result?.success) {
        throw new Error(
          result?.message ||
            "Unable to place your order. Please try again.",
        );
      }

      const createdOrderId =
        typeof result.data?._id === "string"
          ? result.data._id
          : "";

      if (paymentMethod === "stripe") {
        const paymentUrl = result.data?.paymentUrl;

        if (typeof paymentUrl !== "string") {
          throw new Error(
            "Stripe did not return a valid Checkout URL. Please contact support before retrying.",
          );
        }

        let checkoutURL: URL;

        try {
          checkoutURL = new URL(paymentUrl);
        } catch {
          throw new Error("Stripe returned an invalid Checkout URL.");
        }

        if (
          checkoutURL.protocol !== "https:" ||
          checkoutURL.hostname !== "checkout.stripe.com"
        ) {
          throw new Error(
            "The payment URL is not a trusted Stripe Checkout address.",
          );
        }

        // Keep the cart until payment is verified by the backend.
        window.location.assign(checkoutURL.toString());
        return;
      }

      if (!createdOrderId) {
        throw new Error(
          "The server did not return an order reference. Please check your orders before retrying.",
        );
      }

      // COD order creation succeeded.
      clearCart();
      setCart([]);
      setOrderId(createdOrderId);
      setConfirmedPayment("cod");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (sessionPending || loading || !session) {
    return (
      <main className="min-h-[70vh] bg-[#fafaf7] px-5 py-16">
        <div className="mx-auto max-w-6xl animate-pulse">
          <div className="mb-8 h-9 w-56 rounded-lg bg-gray-200" />
          <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
            <div className="h-[500px] rounded-2xl bg-gray-200" />
            <div className="h-80 rounded-2xl bg-gray-200" />
          </div>
        </div>
      </main>
    );
  }

  if (accessDenied) {
    return (
      <main className="flex min-h-[70vh] items-center justify-center bg-[#fafaf7] px-5 py-16">
        <div className="w-full max-w-md rounded-3xl border border-gray-100 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-amber-50">
            <ShieldCheck size={32} className="text-amber-600" />
          </div>

          <h1 className="text-2xl font-bold text-[#202c20]">
            Customer access only
          </h1>

          <p className="mt-3 text-sm leading-7 text-gray-500">
            Checkout is available only for customer accounts. Please sign
            in with a customer account to place an order.
          </p>

          <Link
            href="/"
            className="mt-7 inline-flex items-center justify-center rounded-xl bg-[#397b3c] px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-[#2d6531]"
          >
            Back to home
          </Link>
        </div>
      </main>
    );
  }

  if (orderId) {
    const onlinePaymentPending =
      confirmedPayment === "online_pending";

    return (
      <main className="flex min-h-[75vh] items-center justify-center bg-[#fafaf7] px-5 py-16">
        <div className="w-full max-w-lg rounded-3xl border border-gray-100 bg-white p-8 text-center shadow-sm sm:p-12">
          <div
            className={`mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full ${
              onlinePaymentPending ? "bg-amber-50" : "bg-[#edf5e9]"
            }`}
          >
            {onlinePaymentPending ? (
              <Clock3 size={42} className="text-amber-600" />
            ) : (
              <CheckCircle2 size={42} className="text-[#397b3c]" />
            )}
          </div>

          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#56834b]">
            {onlinePaymentPending
              ? "Payment processing"
              : "Order confirmed"}
          </p>

          <h1 className="mt-3 text-3xl font-bold text-[#202c20]">
            {onlinePaymentPending
              ? "Your payment is being confirmed"
              : "Thank you for your order!"}
          </h1>

          <p className="mt-4 text-sm leading-7 text-gray-500">
            {onlinePaymentPending
              ? "Stripe has returned you to GreenBasket. We are waiting for the server to confirm your payment. Please check your order status before attempting another payment."
              : "Your order has been placed successfully. You can pay when your groceries arrive."}
          </p>

          <div className="mt-7 rounded-xl bg-[#f7f9f4] p-4">
            <p className="text-xs text-gray-500">Order reference</p>
            <p className="mt-1 break-all font-semibold text-[#202c20]">
              {orderId}
            </p>
          </div>

          <div className="mt-4 flex items-center justify-center gap-2 text-sm font-medium text-[#397b3c]">
            {onlinePaymentPending ? (
              <>
                <CreditCard size={17} />
                Awaiting payment confirmation
              </>
            ) : (
              <>
                <Truck size={17} />
                Cash on Delivery
              </>
            )}
          </div>

          <div className="mt-7 flex flex-col gap-3">
            <Link
              href="/dashboard/orders"
              className="flex items-center justify-center gap-2 rounded-xl bg-[#397b3c] px-6 py-4 text-sm font-semibold text-white transition hover:bg-[#2d6531]"
            >
              Check order status
              <ArrowRight size={17} />
            </Link>

            <Link
              href="/shop"
              className="rounded-xl border border-gray-200 px-6 py-4 text-sm font-semibold text-gray-600 transition hover:bg-gray-50"
            >
              Continue shopping
            </Link>

            <Link
              href="/"
              className="text-sm font-medium text-gray-500 transition hover:text-[#397b3c]"
            >
              Back to home
            </Link>
          </div>
        </div>
      </main>
    );
  }

  if (!cart.length) {
    return (
      <main className="flex min-h-[70vh] items-center justify-center bg-[#fafaf7] px-5 py-16">
        <div className="max-w-md text-center">
          <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-[#edf5e9]">
            <ShoppingBag size={36} className="text-[#397b3c]" />
          </div>

          <h1 className="text-3xl font-bold text-[#202c20]">
            Nothing to checkout
          </h1>

          <p className="mt-3 text-sm leading-7 text-gray-500">
            Your shopping cart is empty. Explore our fresh groceries to get
            started.
          </p>

          {error && (
            <p
              role="alert"
              className="mt-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800"
            >
              {error}
            </p>
          )}

          <Link
            href="/shop"
            className="mt-7 inline-flex items-center gap-2 rounded-xl bg-[#397b3c] px-6 py-4 text-sm font-semibold text-white"
          >
            Explore groceries
            <ArrowRight size={17} />
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#fafaf7] px-4 py-10 sm:px-6 sm:py-14">
      <div className="mx-auto max-w-6xl">
        <Link
          href="/cart"
          className="mb-7 inline-flex items-center gap-2 text-sm font-medium text-gray-500 transition hover:text-[#397b3c]"
        >
          <ArrowLeft size={16} />
          Back to cart
        </Link>

        <div className="mb-9">
          <p className="mb-2 text-sm font-semibold uppercase tracking-[0.18em] text-[#56834b]">
            Almost there
          </p>

          <h1 className="text-3xl font-bold tracking-tight text-[#202c20] sm:text-4xl">
            Checkout
          </h1>

          <p className="mt-2 text-sm text-gray-500">
            Add your delivery details to place your order.
          </p>
        </div>

        <form
          onSubmit={placeOrder}
          className="grid items-start gap-8 lg:grid-cols-[1fr_370px]"
        >
          <div className="space-y-6">
            <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-7">
              <div className="mb-6 flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#edf5e9] text-[#397b3c]">
                  <MapPin size={20} />
                </div>

                <div>
                  <h2 className="font-bold text-[#202c20]">
                    Delivery information
                  </h2>
                  <p className="text-xs text-gray-400">
                    Where should we deliver your groceries?
                  </p>
                </div>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <label className="sm:col-span-2">
                  <span className="mb-2 block text-sm font-medium text-gray-700">
                    Full name *
                  </span>
                  <input
                    required
                    minLength={2}
                    maxLength={100}
                    value={form.customerName}
                    onChange={(e) =>
                      updateField("customerName", e.target.value)
                    }
                    placeholder="Enter your full name"
                    autoComplete="name"
                    className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3.5 text-sm outline-none transition placeholder:text-gray-400 focus:border-[#559253] focus:ring-2 focus:ring-[#559253]/10"
                  />
                </label>

                <label>
                  <span className="mb-2 block text-sm font-medium text-gray-700">
                    Phone number *
                  </span>
                  <input
                    required
                    type="tel"
                    minLength={7}
                    maxLength={20}
                    value={form.phone}
                    onChange={(e) => updateField("phone", e.target.value)}
                    placeholder="+880 1XXXXXXXXX"
                    autoComplete="tel"
                    className="w-full rounded-xl border border-gray-200 px-4 py-3.5 text-sm outline-none transition placeholder:text-gray-400 focus:border-[#559253] focus:ring-2 focus:ring-[#559253]/10"
                  />
                </label>

                <label>
                  <span className="mb-2 block text-sm font-medium text-gray-700">
                    City *
                  </span>
                  <input
                    required
                    maxLength={80}
                    value={form.city}
                    onChange={(e) => updateField("city", e.target.value)}
                    placeholder="Your city"
                    autoComplete="address-level2"
                    className="w-full rounded-xl border border-gray-200 px-4 py-3.5 text-sm outline-none transition placeholder:text-gray-400 focus:border-[#559253] focus:ring-2 focus:ring-[#559253]/10"
                  />
                </label>

                <label className="sm:col-span-2">
                  <span className="mb-2 block text-sm font-medium text-gray-700">
                    Full delivery address *
                  </span>
                  <textarea
                    required
                    minLength={5}
                    maxLength={500}
                    rows={3}
                    value={form.address}
                    onChange={(e) => updateField("address", e.target.value)}
                    placeholder="House, road, area and delivery instructions"
                    autoComplete="street-address"
                    className="w-full resize-y rounded-xl border border-gray-200 px-4 py-3.5 text-sm outline-none transition placeholder:text-gray-400 focus:border-[#559253] focus:ring-2 focus:ring-[#559253]/10"
                  />
                </label>

                <label className="sm:col-span-2">
                  <span className="mb-2 block text-sm font-medium text-gray-700">
                    Postal code
                  </span>
                  <input
                    maxLength={15}
                    value={form.postalCode}
                    onChange={(e) =>
                      updateField("postalCode", e.target.value)
                    }
                    placeholder="Optional"
                    autoComplete="postal-code"
                    className="w-full rounded-xl border border-gray-200 px-4 py-3.5 text-sm outline-none transition placeholder:text-gray-400 focus:border-[#559253] focus:ring-2 focus:ring-[#559253]/10"
                  />
                </label>

                <label className="sm:col-span-2">
                  <span className="mb-2 block text-sm font-medium text-gray-700">
                    Order notes
                  </span>
                  <textarea
                    rows={2}
                    maxLength={500}
                    value={form.notes}
                    onChange={(e) => updateField("notes", e.target.value)}
                    placeholder="Optional instructions for your delivery"
                    className="w-full resize-y rounded-xl border border-gray-200 px-4 py-3.5 text-sm outline-none transition placeholder:text-gray-400 focus:border-[#559253] focus:ring-2 focus:ring-[#559253]/10"
                  />
                </label>
              </div>
            </section>

            <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-7">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#edf5e9] text-[#397b3c]">
                  <CreditCard size={20} />
                </div>

                <div>
                  <h2 className="font-bold text-[#202c20]">
                    Payment method
                  </h2>
                  <p className="text-xs text-gray-400">
                    Choose how you want to pay
                  </p>
                </div>
              </div>

              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  disabled={submitting}
                  aria-pressed={paymentMethod === "cod"}
                  onClick={() => setPaymentMethod("cod")}
                  className={`rounded-xl border p-4 text-left transition disabled:cursor-not-allowed disabled:opacity-60 ${
                    paymentMethod === "cod"
                      ? "border-[#397b3c] bg-[#f5f9f1] ring-1 ring-[#397b3c]"
                      : "border-gray-200 hover:border-gray-300"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Truck size={19} className="text-[#397b3c]" />
                    <span className="text-sm font-semibold text-[#202c20]">
                      Cash on Delivery
                    </span>
                  </div>

                  <p className="mt-2 text-xs leading-5 text-gray-500">
                    Pay in cash when your groceries arrive.
                  </p>
                </button>

                <button
                  type="button"
                  disabled={submitting}
                  aria-pressed={paymentMethod === "stripe"}
                  onClick={() => setPaymentMethod("stripe")}
                  className={`rounded-xl border p-4 text-left transition disabled:cursor-not-allowed disabled:opacity-60 ${
                    paymentMethod === "stripe"
                      ? "border-[#397b3c] bg-[#f5f9f1] ring-1 ring-[#397b3c]"
                      : "border-gray-200 hover:border-gray-300"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <CreditCard size={19} className="text-[#397b3c]" />
                    <span className="text-sm font-semibold text-[#202c20]">
                      Stripe Payment
                    </span>
                  </div>

                  <p className="mt-2 text-xs leading-5 text-gray-500">
                    Pay securely through Stripe Checkout.
                  </p>
                </button>
              </div>

              {paymentMethod === "stripe" && (
                <div className="mt-5 space-y-3">
                  <label
                    htmlFor="paymentCurrency"
                    className="block text-sm font-semibold text-[#202c20]"
                  >
                    Payment currency
                  </label>

                  <select
                    id="paymentCurrency"
                    value={paymentCurrency}
                    onChange={(e) =>
                      setPaymentCurrency(
                        e.target.value as PaymentCurrency,
                      )
                    }
                    disabled={submitting}
                    className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3.5 text-sm outline-none transition focus:border-[#559253] focus:ring-2 focus:ring-[#559253]/10"
                  >
                    <option value="BDT">
                      BDT (Bangladeshi Taka)
                    </option>
                    <option value="USD">
                      USD (US Dollar)
                    </option>
                  </select>

                  <p className="rounded-lg bg-[#f5f9f1] p-3 text-xs leading-5 text-[#397b3c]">
                    You will be redirected to Stripe Checkout. Your
                    products are priced in BDT. USD checkout uses the
                    exchange rate configured on the server.
                  </p>
                </div>
              )}
            </section>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
              >
                <AlertCircle size={18} className="mt-0.5 shrink-0" />
                <p>{error}</p>
              </div>
            )}
          </div>

          <aside className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-7 lg:sticky lg:top-6">
            <h2 className="text-lg font-bold text-[#202c20]">
              Order summary
            </h2>

            <div className="mt-5 max-h-64 space-y-4 overflow-y-auto">
              {cart.map((item) => (
                <div
                  key={item.productId}
                  className="flex items-center gap-3"
                >
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#f5f7f1]">
                    {item.image ? (
                      <img
                        src={item.image}
                        alt={item.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <Package size={22} className="text-gray-300" />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-[#202c20]">
                      {item.name}
                    </p>
                    <p className="mt-1 text-xs text-gray-400">
                      {item.quantity} × {money(item.price)}
                    </p>
                  </div>

                  <p className="shrink-0 text-sm font-semibold text-[#202c20]">
                    {money(item.price * item.quantity)}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-6 space-y-3 border-t border-gray-100 pt-5">
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">
                  Subtotal ({totalItems} items)
                </span>
                <span className="font-semibold text-[#202c20]">
                  {money(subtotal)}
                </span>
              </div>

              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Delivery fee</span>
                <span className="text-xs text-gray-400">
                  Confirmed later
                </span>
              </div>

              <div className="flex justify-between border-t border-dashed border-gray-200 pt-4">
                <span className="font-bold text-[#202c20]">
                  Estimated total
                </span>
                <span className="text-xl font-bold text-[#397b3c]">
                  {money(subtotal)}
                </span>
              </div>

              <p className="text-[11px] leading-5 text-gray-400">
                The server calculates the final product total using
                current catalogue prices. Delivery charges are currently
                set to ৳0. The displayed total is an estimate.
              </p>
            </div>

            <button
              type="submit"
              disabled={submitting || !cart.length}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-[#397b3c] px-5 py-4 text-sm font-semibold text-white transition hover:bg-[#2d6531] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  {paymentMethod === "stripe"
                    ? "Connecting to Stripe..."
                    : "Placing your order..."}
                </>
              ) : (
                <>
                  {paymentMethod === "stripe"
                    ? "Continue to Stripe"
                    : "Place order"}
                  <ArrowRight size={17} />
                </>
              )}
            </button>

            <div className="mt-5 flex items-center justify-center gap-2 text-xs text-gray-400">
              <ShieldCheck size={15} />
              Secure order submission
            </div>
          </aside>
        </form>
      </div>
    </main>
  );
}
