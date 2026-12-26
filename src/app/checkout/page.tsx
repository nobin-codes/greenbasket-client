
"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from "react";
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
type PaymentResult = "cod" | "online";

type DeliveryForm = {
  customerName: string;
  phone: string;
  address: string;
  city: string;
  postalCode: string;
  notes: string;
};

type CustomerOrder = {
  _id: string;
  paymentStatus?: string;
  stripeSessionId?: string;
};

type ApiResponse<T> = {
  success?: boolean;
  message?: string;
  error?: string;
  data?: T;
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
        item.price >= 0 &&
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

function getErrorMessage(
  result: ApiResponse<unknown>,
  fallback: string,
) {
  return (
    (typeof result.message === "string" && result.message) ||
    (typeof result.error === "string" && result.error) ||
    fallback
  );
}

export default function CheckoutPage() {
  const router = useRouter();

  const { data: session, isPending: sessionPending } =
    authClient.useSession();

  // GreenBasket may expose the user's role as either "role"
  // or "accountType", depending on the auth configuration.
  const user = session?.user as
    | {
        role?: string;
        accountType?: string;
      }
    | undefined;

  const accountType = (
    user?.role ||
    user?.accountType ||
    ""
  ).toLowerCase();

  const isCustomer = accountType === "customer";

  const accessDenied = Boolean(
    session && !sessionPending && !isCustomer,
  );

  const [cart, setCart] = useState<CartItem[]>([]);
  const [form, setForm] = useState<DeliveryForm>(initialForm);
  const [paymentMethod, setPaymentMethod] =
    useState<PaymentMethod>("cod");

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [orderId, setOrderId] = useState("");
  const [confirmedPayment, setConfirmedPayment] =
    useState<PaymentResult>("cod");

  const subtotal = useMemo(
    () =>
      cart.reduce(
        (total, item) => total + item.price * item.quantity,
        0,
      ),
    [cart],
  );

  const totalItems = useMemo(
    () => cart.reduce((total, item) => total + item.quantity, 0),
    [cart],
  );

  const updateField = useCallback(
    <K extends keyof DeliveryForm>(
      field: K,
      value: DeliveryForm[K],
    ) => {
      setForm((current) => ({
        ...current,
        [field]: value,
      }));
    },
    [],
  );

  // Redirect only when Better Auth confirms there is no session.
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

  // Initialize cart and verify Stripe payments.
  useEffect(() => {
    if (sessionPending || !session || !isCustomer) return;

    let cancelled = false;
    let verificationTimer: ReturnType<typeof setTimeout> | undefined;

    const initialize = async () => {
      try {
        const params = new URLSearchParams(window.location.search);
        const paymentStatus = params.get("payment");

        if (paymentStatus === "success") {
          const stripeSessionId = params.get("session_id");

          if (!stripeSessionId) {
            setCart(readCart());
            setError(
              "The Stripe payment reference is missing. Please check your orders before trying again.",
            );
          } else {
            let verifiedOrder: CustomerOrder | null = null;
            let verificationRequestFailed = false;

            for (let attempt = 0; attempt < 15; attempt++) {
              if (cancelled) return;

              try {
                const response = await fetch(
                  `${API_URL}/api/orders/my-orders`,
                  {
                    method: "GET",
                    credentials: "include",
                    cache: "no-store",
                  },
                );

                if (response.status === 401) {
                  router.replace(
                    `/login?callbackURL=${encodeURIComponent("/checkout")}`,
                  );
                  return;
                }

                if (!response.ok) {
                  verificationRequestFailed = true;
                } else {
                  const result =
                    (await response.json()) as ApiResponse<
                      CustomerOrder[]
                    >;

                  if (Array.isArray(result.data)) {
                    verificationRequestFailed = false;

                    verifiedOrder =
                      result.data.find(
                        (order) =>
                          order.stripeSessionId === stripeSessionId &&
                          order.paymentStatus === "paid" &&
                          typeof order._id === "string",
                      ) || null;

                    if (verifiedOrder) break;
                  } else {
                    verificationRequestFailed = true;
                  }
                }
              } catch {
                verificationRequestFailed = true;
              }

              if (attempt < 14 && !cancelled) {
                await new Promise<void>((resolve) => {
                  verificationTimer = setTimeout(resolve, 2000);
                });
              }
            }

            if (cancelled) return;

            if (verifiedOrder) {
              clearCart();
              setCart([]);
              setOrderId(verifiedOrder._id);
              setConfirmedPayment("online");
            } else {
              setCart(readCart());

              setError(
                verificationRequestFailed
                  ? "We could not verify your payment with the server. Your cart is saved. Please check your orders before retrying."
                  : "Your payment is not confirmed yet. Your cart is saved. Please check your orders shortly. Do not submit another payment until you confirm the order status.",
              );
            }
          }

          window.history.replaceState({}, "", "/checkout");
        } else {
          setCart(readCart());

          if (paymentStatus === "failed") {
            setError(
              "Payment failed. Your cart is saved. You can try again.",
            );
          } else if (paymentStatus === "cancelled") {
            setError(
              "You cancelled the Stripe payment. Your cart is still saved.",
            );
          } else if (paymentStatus === "verification_failed") {
            setError(
              "We could not verify your payment. Your cart is saved. Please check your orders before retrying.",
            );
          }

          if (paymentStatus) {
            window.history.replaceState({}, "", "/checkout");
          }
        }
      } catch {
        if (!cancelled) {
          setCart(readCart());
          setError("Unable to initialize checkout. Please refresh and try again.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    const initialTimer = setTimeout(() => {
      void initialize();
    }, 0);

    return () => {
      cancelled = true;
      clearTimeout(initialTimer);

      if (verificationTimer) {
        clearTimeout(verificationTimer);
      }
    };
  }, [session, sessionPending, isCustomer, router]);

  // Submit COD order or create Stripe Checkout session.
  const placeOrder = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (submitting) return;

    setError("");

    if (!session || !isCustomer) {
      setError("Your customer session could not be verified. Please refresh and sign in again.");
      return;
    }

    if (!cart.length) {
      setError("Your cart is empty. Add products before checkout.");
      return;
    }

    const customerName = form.customerName.trim();
    const phone = form.phone.trim();
    const address = form.address.trim();
    const city = form.city.trim();
    const postalCode = form.postalCode.trim();
    const notes = form.notes.trim();

    if (
      customerName.length < 2 ||
      phone.length < 7 ||
      address.length < 5 ||
      !city
    ) {
      setError("Please enter valid delivery information.");
      return;
    }

    const invalidCartItem = cart.some(
      (item) =>
        !item.productId ||
        !Number.isFinite(item.quantity) ||
        item.quantity <= 0 ||
        !Number.isFinite(item.price) ||
        item.price < 0,
    );

    if (invalidCartItem) {
      setError(
        "Your cart contains an invalid product. Please update your cart and try again.",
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
          customerName,
          phone,
          address,
          city,
          postalCode,
          notes,
          paymentMethod,
          items: cart.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
          })),
        }),
      });

      const result =
        (await response.json()) as ApiResponse<{
          _id?: string;
          paymentUrl?: string;
          stripeSessionId?: string;
        }>;

      if (!response.ok || !result.success || !result.data) {
        if (response.status === 401) {
          throw new Error(
            "Your session could not be verified by the server. Please sign out and sign in again.",
          );
        }

        throw new Error(
          getErrorMessage(
            result,
            "Unable to place your order. Please try again.",
          ),
        );
      }

      // Stripe: redirect to hosted Checkout.
      if (paymentMethod === "stripe") {
        const paymentUrl = result.data.paymentUrl;

        if (typeof paymentUrl !== "string" || !paymentUrl) {
          throw new Error(
            "Stripe Checkout URL was not returned by the server. Please try again.",
          );
        }

        let parsedPaymentUrl: URL;

        try {
          parsedPaymentUrl = new URL(paymentUrl);
        } catch {
          throw new Error("The Stripe Checkout URL is invalid.");
        }

        if (parsedPaymentUrl.protocol !== "https:") {
          throw new Error(
            "The Stripe Checkout URL is not secure. Please contact support.",
          );
        }

        window.location.assign(parsedPaymentUrl.toString());
        return;
      }

      // COD: order created successfully.
      const createdOrderId = result.data._id;

      if (
        typeof createdOrderId !== "string" ||
        !createdOrderId
      ) {
        throw new Error(
          "The order was created, but the server did not return an order reference. Please check your orders.",
        );
      }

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

  // Account access protection.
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

  // Loading state.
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

  // Order confirmation.
  if (orderId) {
    return (
      <main className="flex min-h-[75vh] items-center justify-center bg-[#fafaf7] px-5 py-16">
        <div className="w-full max-w-lg rounded-3xl border border-gray-100 bg-white p-8 text-center shadow-sm sm:p-12">
          <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-[#edf5e9]">
            <CheckCircle2 size={42} className="text-[#397b3c]" />
          </div>

          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#56834b]">
            Order confirmed
          </p>

          <h1 className="mt-3 text-3xl font-bold text-[#202c20]">
            Thank you for your order!
          </h1>

          <p className="mt-4 text-sm leading-7 text-gray-500">
            {confirmedPayment === "online"
              ? "Your Stripe payment has been verified. Your order is confirmed."
              : "Your order has been placed successfully. You can pay when your groceries arrive."}
          </p>

          <div className="mt-7 rounded-xl bg-[#f7f9f4] p-4">
            <p className="text-xs text-gray-500">Order reference</p>
            <p className="mt-1 break-all font-semibold text-[#202c20]">
              {orderId}
            </p>
          </div>

          <div className="mt-4 flex items-center justify-center gap-2 text-sm font-medium text-[#397b3c]">
            {confirmedPayment === "online" ? (
              <>
                <CreditCard size={17} />
                Paid with Stripe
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
              Track your order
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

  // Empty cart.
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
                    onChange={(e) =>
                      updateField("phone", e.target.value)
                    }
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
                    onChange={(e) =>
                      updateField("city", e.target.value)
                    }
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
                    onChange={(e) =>
                      updateField("address", e.target.value)
                    }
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
                    onChange={(e) =>
                      updateField("notes", e.target.value)
                    }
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
                <p className="mt-4 rounded-lg bg-amber-50 p-3 text-xs leading-5 text-amber-800">
                  You will be redirected to Stripe Checkout to complete
                  your payment. Your cart will remain saved until the
                  server verifies your payment.
                </p>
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
                The server calculates the final product total using current
                catalogue prices. Delivery charges are currently set to ৳0.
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
