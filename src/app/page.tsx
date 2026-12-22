
"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { motion } from "motion/react";
import {
  ArrowRight,
  ArrowUpRight,
  ShoppingBag,
  Menu,
  X,
  Leaf,
  Truck,
  ShieldCheck,
  Heart,
  Star,
  Headphones,
  Sparkles,
  Plus,
  Check,
  RefreshCw,
} from "lucide-react";

const MotionLink = motion.create(Link);

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

type Category = {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  image?: string;
  productCount?: number;
};

type Product = {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  image: string;
  category?: Category | string;
  unit: string;
  price: number;
  discount: number;
  stock: number;
  store?: { name?: string } | string;
};

const categoryColors = [
  "#e8efdc",
  "#f8e8d8",
  "#f4edda",
  "#f2e2df",
  "#e7ebdf",
  "#e4edf0",
];

const benefits = [
  {
    icon: Leaf,
    title: "Freshness you can trust",
    description:
      "Carefully selected produce, sourced from trusted local farms.",
  },
  {
    icon: Truck,
    title: "Delivery at your door",
    description:
      "Get your everyday essentials delivered right to your doorstep.",
  },
  {
    icon: ShieldCheck,
    title: "Secure shopping",
    description: "Shop with confidence using safe and secure payment options.",
  },
  {
    icon: Headphones,
    title: "Here to help",
    description: "Friendly support whenever you need a hand with your order.",
  },
];

const reveal = {
  hidden: { opacity: 0, y: 24 },
  visible: { opacity: 1, y: 0 },
};

const heroSlides = [
  {
    eyebrow: "GOOD FOOD. GOOD MOOD.",
    heading: "Eat fresh.",
    accent: "Live well.",
    ending: "Every day.",
    description:
      "From the farm to your table, find the freshest everyday essentials and a little more goodness in every basket.",
    image:
      "https://images.unsplash.com/photo-1542838132-92c53300491e?w=1800&q=90",
    note: "Fresh picks, happy days",
  },
  {
    eyebrow: "A FRESHER WAY TO SHOP",
    heading: "Good food.",
    accent: "Better days.",
    ending: "Start here.",
    description:
      "Discover fresh fruits, vegetables and everyday essentials, carefully selected to make every meal better.",
    image:
      "https://images.unsplash.com/photo-1540420773420-3366772f4999?w=1800&q=90",
    note: "Quality in every basket",
  },
  {
    eyebrow: "EVERYDAY GOODNESS",
    heading: "Fill your",
    accent: "basket with",
    ending: "goodness.",
    description:
      "Your everyday grocery favourites, great value and convenient delivery, all in one place.",
    image:
      "https://images.unsplash.com/photo-1543168256-418811576931?w=1800&q=90",
    note: "More goodness, less hassle",
  },
];

function getCategoryName(category: Product["category"]): string {
  if (!category) return "Groceries";
  if (typeof category === "string") return category;
  return category.name || "Groceries";
}

function getCategoryId(category: Product["category"]): string {
  if (!category) return "";
  if (typeof category === "string") return category;
  return category._id || "";
}

function formatPrice(value: number): string {
  return new Intl.NumberFormat("en-BD", {
    maximumFractionDigits: 2,
  }).format(value);
}

function getSalePrice(price: number, discount: number): number {
  return Math.round(price * (1 - discount / 100));
}

export default function Home() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [cartCount, setCartCount] = useState(0);
  const [addedProducts, setAddedProducts] = useState<string[]>([]);
  const [activeSlide, setActiveSlide] = useState(0);

  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    const interval = window.setInterval(() => {
      setActiveSlide((current) => (current + 1) % heroSlides.length);
    }, 5000);

    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    async function loadCatalogue() {
      setLoading(true);
      setLoadError("");

      try {
        const [categoryResponse, productResponse] = await Promise.all([
          fetch(`${API_URL}/api/categories`, {
            signal: controller.signal,
            cache: "no-store",
          }),
          fetch(`${API_URL}/api/products`, {
            signal: controller.signal,
            cache: "no-store",
          }),
        ]);

        if (!categoryResponse.ok || !productResponse.ok) {
          throw new Error("We couldn't load the catalogue. Please try again.");
        }

        const [categoryPayload, productPayload] = await Promise.all([
          categoryResponse.json(),
          productResponse.json(),
        ]);

        if (
          categoryPayload.success === false ||
          productPayload.success === false
        ) {
          throw new Error("The catalogue is temporarily unavailable.");
        }

        const categoryList = Array.isArray(categoryPayload.data)
          ? categoryPayload.data
          : Array.isArray(categoryPayload.results)
            ? categoryPayload.results
            : [];

        const productList = Array.isArray(productPayload.data)
          ? productPayload.data
          : [];

        setCategories(categoryList);
        setProducts(productList);
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") return;

        setLoadError(
          error instanceof Error
            ? error.message
            : "Something went wrong while loading the catalogue.",
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void loadCatalogue();

    return () => controller.abort();
  }, []);

  function addToCart(id: string) {
    if (addedProducts.includes(id)) return;

    setCartCount((count) => count + 1);
    setAddedProducts((current) => [...current, id]);
  }

  function retryCatalogue() {
    window.location.reload();
  }

  const featuredProducts = products.slice(0, 4);

  const featuredCategories = categories.slice(0, 4).map((category) => ({
    ...category,
    count: products.filter(
      (product) =>
        getCategoryId(product.category) === category._id ||
        getCategoryName(product.category) === category.name,
    ).length,
  }));

  return (
    <main className="min-h-screen overflow-hidden bg-[#fbfaf6] text-[#203d30]">
      {/* Announcement bar */}
      <div className="bg-[#203d30] px-4 py-2.5 text-center text-[11px] font-medium tracking-[0.12em] text-white sm:text-xs">
        A LITTLE FRESHNESS GOES A LONG WAY
        <span className="mx-2 text-[#c5d99a]">•</span>
        FREE DELIVERY ON YOUR FIRST ORDER
      </div>

      {/* Navigation */}
      <header className="sticky top-0 z-50 border-b border-[#203d30]/[0.07] bg-[#fbfaf6]/95 backdrop-blur-xl">
        <div className="mx-auto flex h-[76px] max-w-[1440px] items-center justify-between px-5 sm:px-8 lg:px-14">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#203d30] text-[#d7e7b2]">
              <Leaf size={21} strokeWidth={2.2} />
            </div>
            <div>
              <span className="block text-[22px] font-bold leading-none tracking-[-1.2px]">
                green<span className="text-[#8b9e5b]">basket.</span>
              </span>
              <span className="mt-1 block text-[8px] font-semibold tracking-[2.5px] text-[#879080]">
                FRESHNESS DELIVERED
              </span>
            </div>
          </Link>

          <nav className="hidden items-center gap-9 md:flex">
            <Link href="/" className="text-sm font-semibold text-[#203d30]">
              Home
            </Link>
            <a
              href="#categories"
              className="text-sm font-medium text-[#777e72] transition hover:text-[#203d30]"
            >
              Categories
            </a>
            <Link
              href="/shop"
              className="text-sm font-medium text-[#777e72] transition hover:text-[#203d30]"
            >
              Shop
            </Link>
            <a
              href="#about"
              className="text-sm font-medium text-[#777e72] transition hover:text-[#203d30]"
            >
              About us
            </a>
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            <Link
              href="/login"
              className="rounded-full px-5 py-3 text-sm font-semibold transition hover:bg-[#203d30]/5"
            >
              Sign in
            </Link>
            <Link
              href="/register"
              className="flex items-center gap-2 rounded-full bg-[#203d30] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#315541]"
            >
              Get started <ArrowUpRight size={16} />
            </Link>
            <Link
              href="/cart"
              aria-label="Shopping cart"
              className="relative ml-1 flex h-11 w-11 items-center justify-center rounded-full border border-[#203d30]/10 transition hover:bg-[#e9eddf]"
            >
              <ShoppingBag size={19} />
              <span className="absolute -right-1 -top-1 flex h-[19px] min-w-[19px] items-center justify-center rounded-full bg-[#d88b5a] px-1 text-[10px] font-bold text-white">
                {cartCount}
              </span>
            </Link>
          </div>

          <div className="flex items-center gap-3 md:hidden">
            <Link
              href="/cart"
              aria-label="Shopping cart"
              className="relative flex h-10 w-10 items-center justify-center rounded-full border border-[#203d30]/10"
            >
              <ShoppingBag size={18} />
              <span className="absolute -right-1 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#d88b5a] px-1 text-[10px] font-bold text-white">
                {cartCount}
              </span>
            </Link>
            <button
              onClick={() => setMenuOpen(!menuOpen)}
              aria-label="Toggle navigation"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-[#203d30] text-white"
            >
              {menuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        {menuOpen && (
          <div className="border-t border-[#203d30]/10 bg-[#fbfaf6] px-6 py-5 md:hidden">
            <nav className="flex flex-col gap-5 text-sm font-medium">
              <Link href="/" onClick={() => setMenuOpen(false)}>
                Home
              </Link>
              <a href="#categories" onClick={() => setMenuOpen(false)}>
                Categories
              </a>
              <Link href="/shop" onClick={() => setMenuOpen(false)}>
                Shop
              </Link>
              <a href="#about" onClick={() => setMenuOpen(false)}>
                About us
              </a>
              <div className="flex gap-3 border-t border-[#203d30]/10 pt-4">
                <Link
                  href="/login"
                  className="flex-1 rounded-full border border-[#203d30]/20 py-3 text-center"
                >
                  Sign in
                </Link>
                <Link
                  href="/register"
                  className="flex-1 rounded-full bg-[#203d30] py-3 text-center text-white"
                >
                  Get started
                </Link>
              </div>
            </nav>
          </div>
        )}
      </header>

      {/* Hero carousel */}
      <section className="mx-auto max-w-[1440px] px-5 pb-16 pt-8 sm:px-8 sm:pt-12 lg:px-14 lg:pb-24">
        <div className="relative min-h-[550px] overflow-hidden rounded-[28px] bg-[#e8eddf] sm:min-h-[590px] lg:min-h-[620px]">
          <motion.div
            key={activeSlide}
            initial={{ opacity: 0, scale: 1.035 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.9, ease: "easeOut" }}
            className="absolute inset-0 bg-cover bg-center"
            style={{
              backgroundImage: `linear-gradient(90deg, rgba(232,237,223,0.99) 0%, rgba(232,237,223,0.94) 39%, rgba(232,237,223,0.2) 75%), url('${heroSlides[activeSlide].image}')`,
            }}
          />

          <div className="absolute -left-24 -top-24 h-72 w-72 rounded-full border border-[#203d30]/10" />
          <div className="absolute -left-12 -top-12 h-48 w-48 rounded-full border border-[#203d30]/10" />

          <div className="relative z-10 flex min-h-[550px] items-center px-7 py-14 sm:min-h-[590px] sm:px-12 lg:min-h-[620px] lg:px-20">
            <motion.div
              key={`content-${activeSlide}`}
              initial={{ opacity: 0, y: 22 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, ease: "easeOut" }}
              className="max-w-[570px]"
            >
              <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-[#203d30]/15 bg-white/60 px-4 py-2 text-[10px] font-bold tracking-[0.17em] text-[#526b45] backdrop-blur-sm sm:text-xs">
                <Sparkles size={14} />
                {heroSlides[activeSlide].eyebrow}
              </div>

              <h1 className="text-[48px] font-semibold leading-[1.04] tracking-[-2.8px] text-[#203d30] sm:text-6xl lg:text-[76px]">
                {heroSlides[activeSlide].heading}
                <br />
                <span className="font-serif font-normal italic text-[#8a9d5c]">
                  {heroSlides[activeSlide].accent}
                </span>
                <br />
                {heroSlides[activeSlide].ending}
              </h1>

              <p className="mt-6 max-w-[410px] text-sm leading-7 text-[#5e6d5a] sm:text-base sm:leading-8">
                {heroSlides[activeSlide].description}
              </p>

              <div className="mt-9 flex flex-wrap items-center gap-4">
                <Link
                  href="/shop"
                  className="group inline-flex items-center gap-3 rounded-full bg-[#203d30] px-7 py-4 text-sm font-semibold text-white shadow-lg shadow-[#203d30]/10 transition hover:-translate-y-1 hover:bg-[#315541]"
                >
                  Explore the shop
                  <ArrowRight
                    size={17}
                    className="transition group-hover:translate-x-1"
                  />
                </Link>
                <div className="flex items-center gap-2 text-xs font-medium text-[#526b45]">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/70">
                    <Leaf size={15} />
                  </span>
                  {heroSlides[activeSlide].note}
                </div>
              </div>

              <div className="mt-12 flex items-center gap-5">
                <div className="flex -space-x-3">
                  {[
                    "photo-1534528741775-53994a69daeb",
                    "photo-1500648767791-00dcc994a43e",
                    "photo-1531123897727-8f129e1688ce",
                  ].map((photo) => (
                    <div
                      key={photo}
                      className="h-9 w-9 rounded-full border-[3px] border-[#e8eddf] bg-cover bg-center"
                      style={{
                        backgroundImage: `url(https://images.unsplash.com/${photo}?w=100&q=80)`,
                      }}
                    />
                  ))}
                </div>
                <div>
                  <div className="flex items-center gap-1 text-[#c68c4f]">
                    {[1, 2, 3, 4, 5].map((item) => (
                      <Star key={item} size={12} fill="currentColor" />
                    ))}
                    <span className="ml-1 text-xs font-bold text-[#203d30]">
                      4.9/5
                    </span>
                  </div>
                  <p className="mt-0.5 text-[10px] text-[#687663]">
                    Made for everyday goodness
                  </p>
                </div>
              </div>
            </motion.div>
          </div>

          <div className="absolute bottom-7 left-7 z-20 flex items-center gap-2 sm:left-12 lg:left-20">
            {heroSlides.map((slide, index) => (
              <button
                key={slide.eyebrow}
                type="button"
                onClick={() => setActiveSlide(index)}
                aria-label={`Show slide ${index + 1}`}
                aria-current={activeSlide === index ? "true" : undefined}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  activeSlide === index
                    ? "w-10 bg-[#203d30]"
                    : "w-5 bg-[#203d30]/25 hover:bg-[#203d30]/50"
                }`}
              />
            ))}
            <span className="ml-2 text-[10px] font-semibold tracking-widest text-[#526b45]">
              0{activeSlide + 1} / 03
            </span>
          </div>

          <div className="absolute bottom-7 right-8 hidden items-center gap-3 rounded-full border border-white/60 bg-white/70 px-4 py-3 shadow-sm backdrop-blur-md lg:flex">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#e5edd7] text-[#527044]">
              <Leaf size={17} />
            </span>
            <div>
              <p className="text-[10px] font-bold text-[#203d30]">
                Picked with care
              </p>
              <p className="text-[9px] text-[#7d8877]">
                Freshness in every basket
              </p>
            </div>
          </div>
        </div>

        <div className="mt-8 grid grid-cols-2 gap-5 border-b border-[#203d30]/10 pb-8 sm:grid-cols-4 sm:gap-4">
          {[
            ["01", "Fresh every day"],
            ["02", "Fair local prices"],
            ["03", "Easy online orders"],
            ["04", "Careful delivery"],
          ].map(([number, label]) => (
            <div key={number} className="flex items-center gap-3">
              <span className="font-serif text-lg italic text-[#9ba87c]">
                {number}
              </span>
              <span className="text-xs font-semibold text-[#52614f]">
                {label}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Categories */}
      <section
        id="categories"
        className="mx-auto max-w-[1440px] px-5 py-12 sm:px-8 lg:px-14 lg:py-16"
      >
        <div className="mb-9 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="mb-3 text-[10px] font-bold tracking-[0.2em] text-[#8a9d5c]">
              A WORLD OF FRESHNESS
            </p>
            <h2 className="text-3xl font-semibold tracking-[-1.2px] sm:text-[40px]">
              Shop by{" "}
              <span className="font-serif font-normal italic text-[#8a9d5c]">
                category.
              </span>
            </h2>
            <p className="mt-3 text-sm text-[#7c8276]">
              The good stuff, all in one place.
            </p>
          </div>
          <Link
            href="/shop"
            className="group flex items-center gap-2 pb-1 text-xs font-bold text-[#526b45]"
          >
            Browse all{" "}
            <ArrowUpRight
              size={16}
              className="transition group-hover:translate-x-1 group-hover:-translate-y-1"
            />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-5">
            {[1, 2, 3, 4].map((item) => (
              <div
                key={item}
                className="overflow-hidden rounded-[20px] border border-[#203d30]/[0.06] bg-white"
              >
                <div className="aspect-[1.12/1] animate-pulse bg-[#e9eddf]" />
                <div className="space-y-3 p-5">
                  <div className="h-4 w-3/4 animate-pulse rounded bg-[#e9eddf]" />
                  <div className="h-3 w-1/2 animate-pulse rounded bg-[#f0f1eb]" />
                </div>
              </div>
            ))}
          </div>
        ) : featuredCategories.length > 0 ? (
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-5">
            {featuredCategories.map((category, index) => (
              <MotionLink
                key={category._id}
                href={`/shop?category=${encodeURIComponent(category.slug)}`}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, amount: 0.2 }}
                variants={reveal}
                transition={{ delay: index * 0.08, duration: 0.5 }}
                className="group overflow-hidden rounded-[20px] border border-[#203d30]/[0.06] bg-white transition hover:-translate-y-1 hover:shadow-xl hover:shadow-[#203d30]/[0.06]"
              >
                <div
                  className="relative aspect-[1.12/1] overflow-hidden"
                  style={{
                    backgroundColor:
                      categoryColors[index % categoryColors.length],
                  }}
                >
                  {category.image ? (
                    <div
                      className="absolute inset-0 bg-cover bg-center transition duration-700 group-hover:scale-110"
                      style={{
                        backgroundImage: `url("${category.image}")`,
                      }}
                    />
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center text-[#8a9d5c]">
                      <Leaf size={54} strokeWidth={1.2} />
                    </div>
                  )}
                  <span className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-[#203d30] shadow-sm transition group-hover:bg-[#203d30] group-hover:text-white">
                    <ArrowUpRight size={16} />
                  </span>
                </div>
                <div className="p-4 sm:p-5">
                  <h3 className="text-sm font-bold sm:text-base">
                    {category.name}
                  </h3>
                  <p className="mt-1 text-[11px] text-[#92988c]">
                    {category.count}{" "}
                    {category.count === 1 ? "product" : "products"}
                  </p>
                </div>
              </MotionLink>
            ))}
          </div>
        ) : (
          <div className="rounded-[20px] border border-dashed border-[#203d30]/20 bg-white p-10 text-center">
            <Leaf className="mx-auto text-[#8a9d5c]" size={30} />
            <p className="mt-4 font-semibold">No categories available yet</p>
            <p className="mt-2 text-sm text-[#7c8276]">
              Please check back soon.
            </p>
          </div>
        )}
      </section>

      {/* Featured products */}
      <section
        id="products"
        className="mx-auto max-w-[1440px] px-5 py-16 sm:px-8 lg:px-14 lg:py-20"
      >
        <div className="mb-9 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="mb-3 text-[10px] font-bold tracking-[0.2em] text-[#8a9d5c]">
              GOOD THINGS, HANDPICKED
            </p>
            <h2 className="text-3xl font-semibold tracking-[-1.2px] sm:text-[40px]">
              Today&apos;s{" "}
              <span className="font-serif font-normal italic text-[#8a9d5c]">
                fresh picks.
              </span>
            </h2>
            <p className="mt-3 text-sm text-[#7c8276]">
              Everyday favourites, picked just for you.
            </p>
          </div>
          <Link
            href="/shop"
            className="group flex items-center gap-2 pb-1 text-xs font-bold text-[#526b45]"
          >
            View all products{" "}
            <ArrowUpRight
              size={16}
              className="transition group-hover:translate-x-1 group-hover:-translate-y-1"
            />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-5">
            {[1, 2, 3, 4].map((item) => (
              <div
                key={item}
                className="overflow-hidden rounded-[20px] border border-[#203d30]/[0.07] bg-white"
              >
                <div className="aspect-square animate-pulse bg-[#e9eddf]" />
                <div className="space-y-3 p-5">
                  <div className="h-3 w-1/2 animate-pulse rounded bg-[#e9eddf]" />
                  <div className="h-4 w-3/4 animate-pulse rounded bg-[#e9eddf]" />
                  <div className="h-5 w-1/3 animate-pulse rounded bg-[#f0f1eb]" />
                </div>
              </div>
            ))}
          </div>
        ) : featuredProducts.length > 0 ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-5">
            {featuredProducts.map((product, index) => {
              const discountedPrice = getSalePrice(
                product.price,
                product.discount,
              );
              const isAdded = addedProducts.includes(product._id);
              const isOutOfStock = product.stock <= 0;

              return (
                <motion.article
                  key={product._id}
                  initial="hidden"
                  whileInView="visible"
                  viewport={{ once: true, amount: 0.15 }}
                  variants={reveal}
                  transition={{ delay: index * 0.08, duration: 0.45 }}
                  className="group overflow-hidden rounded-[20px] border border-[#203d30]/[0.07] bg-white transition hover:-translate-y-1 hover:shadow-xl hover:shadow-[#203d30]/[0.06]"
                >
                  <div className="relative aspect-square overflow-hidden bg-[#f0f0e9]">
                    <Link
                      href={`/shop/${product.slug}`}
                      aria-label={`View ${product.name}`}
                      className="absolute inset-0 block overflow-hidden"
                    >
                      {product.image ? (
                        <div
                          className="absolute inset-0 bg-cover bg-center transition duration-700 group-hover:scale-105"
                          style={{
                            backgroundImage: `url("${product.image}")`,
                          }}
                        />
                      ) : (
                        <div className="absolute inset-0 flex items-center justify-center text-[#8a9d5c]">
                          <ShoppingBag size={48} strokeWidth={1.2} />
                        </div>
                      )}

                      <span className="absolute left-3 top-3 rounded-full bg-white/95 px-3 py-1.5 text-[9px] font-bold text-[#526b45] shadow-sm">
                        {product.discount > 0
                          ? `${product.discount}% OFF`
                          : "Fresh pick"}
                      </span>

                      {isOutOfStock && (
                        <span className="absolute bottom-3 left-3 rounded-full bg-[#203d30]/90 px-3 py-1.5 text-[9px] font-bold text-white">
                          Out of stock
                        </span>
                      )}
                    </Link>

                    <button
                      type="button"
                      aria-label={`Add ${product.name} to wishlist`}
                      onClick={() => {
                        // Wishlist functionality will be connected later.
                      }}
                      className="absolute bottom-3 right-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white/95 text-[#66715d] shadow-sm transition hover:bg-[#203d30] hover:text-white"
                    >
                      <Heart size={16} />
                    </button>
                  </div>

                  <div className="p-3.5 sm:p-5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-[9px] font-semibold uppercase tracking-[0.1em] text-[#98a08e]">
                        {getCategoryName(product.category)}
                      </span>
                      <span
                        className={`shrink-0 text-[9px] font-semibold ${
                          isOutOfStock
                            ? "text-[#c16e55]"
                            : "text-[#718654]"
                        }`}
                      >
                        {isOutOfStock ? "Unavailable" : "In stock"}
                      </span>
                    </div>

                    <Link href={`/shop/${product.slug}`}>
                      <h3 className="mt-2 line-clamp-2 min-h-10 text-sm font-bold text-[#293e30] transition hover:text-[#718654] sm:text-base">
                        {product.name}
                      </h3>
                    </Link>

                    <p className="mt-1 text-[10px] text-[#9a9e94]">
                      {product.unit}
                    </p>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="text-base font-bold text-[#203d30]">
                          ৳{formatPrice(discountedPrice)}
                        </span>
                        {product.discount > 0 && (
                          <span className="ml-1.5 text-[10px] text-[#a6a99f] line-through">
                            ৳{formatPrice(product.price)}
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => addToCart(product._id)}
                        disabled={isAdded || isOutOfStock}
                        className="flex h-9 w-9 items-center justify-center rounded-full bg-[#203d30] text-white transition hover:bg-[#527044] disabled:bg-[#8a9d5c]"
                        aria-label={`Add ${product.name} to cart`}
                      >
                        {isAdded ? <Check size={16} /> : <Plus size={17} />}
                      </button>
                    </div>
                  </div>
                </motion.article>
              );
            })}
          </div>
        ) : (
          <div className="rounded-[20px] border border-dashed border-[#203d30]/20 bg-white p-10 text-center">
            <ShoppingBag className="mx-auto text-[#8a9d5c]" size={32} />
            <p className="mt-4 font-semibold">No products available yet</p>
            <p className="mt-2 text-sm text-[#7c8276]">
              New fresh picks will appear here soon.
            </p>
            <Link
              href="/shop"
              className="mt-5 inline-flex rounded-full bg-[#203d30] px-5 py-3 text-xs font-semibold text-white"
            >
              Explore the shop
            </Link>
          </div>
        )}

        {loadError && (
          <div className="mt-6 flex flex-col items-center gap-3 rounded-[18px] border border-[#d88b5a]/25 bg-[#fff8f1] p-5 text-center">
            <p className="text-sm font-semibold text-[#8a5938]">
              {loadError}
            </p>
            <button
              type="button"
              onClick={retryCatalogue}
              className="inline-flex items-center gap-2 rounded-full bg-[#203d30] px-5 py-2.5 text-xs font-semibold text-white"
            >
              <RefreshCw size={14} /> Try again
            </button>
          </div>
        )}
      </section>

      {/* Special offer */}
      <section className="mx-auto max-w-[1440px] px-5 py-8 sm:px-8 lg:px-14 lg:py-12">
        <div className="relative overflow-hidden rounded-[26px] bg-[#263f31]">
          <div className="absolute -right-20 -top-40 h-[440px] w-[440px] rounded-full border border-white/10" />
          <div className="absolute -right-5 -top-24 h-[300px] w-[300px] rounded-full border border-white/10" />

          <div className="grid items-center lg:grid-cols-[1fr_0.8fr]">
            <div className="relative z-10 px-7 py-12 sm:px-12 sm:py-16 lg:px-16">
              <span className="inline-flex items-center gap-2 rounded-full bg-[#d6e5b1]/15 px-4 py-2 text-[10px] font-bold tracking-[0.15em] text-[#d6e5b1]">
                <Sparkles size={13} /> A LITTLE SOMETHING EXTRA
              </span>

              <h2 className="mt-7 max-w-[520px] text-4xl font-semibold leading-[1.12] tracking-[-1.5px] text-white sm:text-5xl">
                Make room for
                <br />
                <span className="font-serif font-normal italic text-[#d6e5b1]">
                  more goodness.
                </span>
              </h2>

              <p className="mt-5 max-w-[390px] text-sm leading-7 text-white/65">
                Discover special offers on everyday essentials. A fuller
                basket doesn&apos;t have to mean a bigger bill.
              </p>

              <Link
                href="/shop"
                className="mt-8 inline-flex items-center gap-3 rounded-full bg-[#d6e5b1] px-7 py-4 text-sm font-bold text-[#203d30] transition hover:-translate-y-1 hover:bg-white"
              >
                Shop special offers <ArrowRight size={17} />
              </Link>
            </div>

            <div className="relative hidden h-full min-h-[360px] lg:block">
              <div
                className="absolute inset-0 bg-cover bg-center"
                style={{
                  backgroundImage:
                    "linear-gradient(90deg, #263f31 0%, rgba(38,63,49,0.08) 40%), url('https://images.unsplash.com/photo-1543168256-418811576931?w=1000&q=90')",
                }}
              />
              <div className="absolute bottom-9 right-10 rounded-2xl border border-white/20 bg-white/10 px-5 py-4 backdrop-blur-md">
                <p className="text-[10px] font-semibold tracking-[0.12em] text-white/65">
                  GOOD DEALS, GOOD DAYS
                </p>
                <p className="mt-1 font-serif text-2xl italic text-[#d6e5b1]">
                  Every little helps.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Benefits */}
      <section
        id="about"
        className="mx-auto max-w-[1440px] px-5 py-20 sm:px-8 lg:px-14 lg:py-24"
      >
        <div className="mx-auto mb-12 max-w-[590px] text-center">
          <p className="mb-3 text-[10px] font-bold tracking-[0.2em] text-[#8a9d5c]">
            THE GREENBASKET PROMISE
          </p>
          <h2 className="text-3xl font-semibold tracking-[-1.3px] sm:text-[42px]">
            Good food.{" "}
            <span className="font-serif font-normal italic text-[#8a9d5c]">
              Good choices.
            </span>
          </h2>
          <p className="mt-4 text-sm leading-7 text-[#7c8276]">
            We believe shopping for everyday essentials should feel simple,
            thoughtful and a little more rewarding.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-5">
          {benefits.map((benefit, index) => {
            const Icon = benefit.icon;

            return (
              <motion.div
                key={benefit.title}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, amount: 0.2 }}
                variants={reveal}
                transition={{ delay: index * 0.08 }}
                className="rounded-[20px] border border-[#203d30]/[0.07] bg-white p-6 transition hover:-translate-y-1 hover:shadow-lg hover:shadow-[#203d30]/[0.05]"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#edf1e5] text-[#627b4e]">
                  <Icon size={22} strokeWidth={1.7} />
                </div>
                <h3 className="mt-6 text-base font-bold">
                  {benefit.title}
                </h3>
                <p className="mt-2 text-xs leading-6 text-[#82897d]">
                  {benefit.description}
                </p>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* Closing CTA */}
      <section className="px-5 pb-20 sm:px-8 lg:px-14">
        <div className="mx-auto max-w-[1440px] rounded-[24px] bg-[#e9eddf] px-6 py-12 text-center sm:px-10 sm:py-16">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-white text-[#718654]">
            <Leaf size={22} />
          </div>
          <h2 className="mt-5 text-3xl font-semibold tracking-[-1px] sm:text-4xl">
            Your next good meal starts here.
          </h2>
          <p className="mx-auto mt-3 max-w-[440px] text-sm leading-7 text-[#75806f]">
            Fill your basket with fresh finds and everyday favourites. Let&apos;s
            make every meal a little better.
          </p>
          <Link
            href="/shop"
            className="mt-7 inline-flex items-center gap-3 rounded-full bg-[#203d30] px-7 py-4 text-sm font-semibold text-white transition hover:-translate-y-1 hover:bg-[#315541]"
          >
            Start shopping <ArrowRight size={17} />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#203d30] text-white">
        <div className="mx-auto grid max-w-[1440px] gap-12 px-6 py-14 sm:px-8 lg:grid-cols-[1.5fr_1fr_1fr_1fr] lg:px-14 lg:py-16">
          <div>
            <Link href="/" className="inline-flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#d6e5b1] text-[#203d30]">
                <Leaf size={21} />
              </div>
              <span className="text-[22px] font-bold tracking-[-1.2px]">
                green<span className="text-[#d6e5b1]">basket.</span>
              </span>
            </Link>

            <p className="mt-5 max-w-[280px] text-xs leading-7 text-white/55">
              A fresher way to shop for the things you love. Good food,
              thoughtful choices and everyday goodness.
            </p>

            <div className="mt-6 flex gap-3">
              <a
                href="#"
                aria-label="Instagram"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 text-xs font-bold transition hover:bg-white/10"
              >
                IG
              </a>
              <a
                href="#"
                aria-label="Facebook"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 text-xs font-bold transition hover:bg-white/10"
              >
                f
              </a>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-bold tracking-[0.12em] text-[#d6e5b1]">
              EXPLORE
            </h3>
            <div className="mt-6 flex flex-col gap-4 text-xs text-white/60">
              <Link href="/" className="transition hover:text-white">
                Home
              </Link>
              <Link href="/shop" className="transition hover:text-white">
                Shop all
              </Link>
              <a href="#categories" className="transition hover:text-white">
                Categories
              </a>
              <a href="#about" className="transition hover:text-white">
                About us
              </a>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-bold tracking-[0.12em] text-[#d6e5b1]">
              YOUR ACCOUNT
            </h3>
            <div className="mt-6 flex flex-col gap-4 text-xs text-white/60">
              <Link href="/login" className="transition hover:text-white">
                Sign in
              </Link>
              <Link href="/register" className="transition hover:text-white">
                Create account
              </Link>
              <Link href="/cart" className="transition hover:text-white">
                Your basket
              </Link>
              <Link href="/orders" className="transition hover:text-white">
                Track an order
              </Link>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-bold tracking-[0.12em] text-[#d6e5b1]">
              NEED A HAND?
            </h3>
            <p className="mt-6 text-xs leading-6 text-white/60">
              We&apos;re here to make your shopping experience easier.
            </p>
            <a
              href="mailto:hello@greenbasket.com"
              className="mt-4 inline-flex items-center gap-2 text-xs font-semibold text-[#d6e5b1] hover:text-white"
            >
              hello@greenbasket.com <ArrowUpRight size={14} />
            </a>
          </div>
        </div>

        <div className="border-t border-white/10">
          <div className="mx-auto flex max-w-[1440px] flex-col items-center justify-between gap-3 px-6 py-6 text-[10px] text-white/40 sm:flex-row sm:px-8 lg:px-14">
            <p>© 2026 GreenBasket. Made for fresher everyday living.</p>
            <p>
              Freshness delivered, with care.{" "}
              <span className="text-[#d6e5b1]">♥</span>
            </p>
          </div>
        </div>
      </footer>
    </main>
  );
}
