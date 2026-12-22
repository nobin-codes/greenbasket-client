"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Search,
  SlidersHorizontal,
  ArrowUpDown,
  ShoppingBasket,
  PackageSearch,
  ChevronLeft,
  ChevronRight,
  X,
} from "lucide-react";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

type Category = {
  _id: string;
  name: string;
  slug: string;
};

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
  category?: Category;
  store?: {
    name: string;
  };
};

type Pagination = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

const formatPrice = (price: number) =>
  `৳${price.toLocaleString("en-BD", { maximumFractionDigits: 2 })}`;

export default function ShopPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: 12,
    total: 0,
    totalPages: 1,
  });

  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("");
  const [sort, setSort] = useState("newest");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const fetchCategories = useCallback(async () => {
    try {
      const response = await fetch(`${API_URL}/api/categories`);
      if (!response.ok) throw new Error("Could not load categories.");

      const result = await response.json();
      setCategories(result.data || []);
    } catch (err) {
      console.error(err);
    }
  }, []);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams({
        page: String(pagination.page),
        limit: String(pagination.limit),
        sort,
      });

      if (search.trim()) params.set("search", search.trim());
      if (activeCategory) params.set("category", activeCategory);

      const response = await fetch(
        `${API_URL}/api/products?${params.toString()}`
      );

      if (!response.ok) {
        throw new Error("Unable to load products. Please try again.");
      }

      const result = await response.json();

      setProducts(result.data || []);

      if (result.pagination) {
        setPagination((current) => ({
          ...current,
          ...result.pagination,
        }));
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }, [
    activeCategory,
    pagination.limit,
    pagination.page,
    search,
    sort,
  ]);

  useEffect(() => {
    void fetchCategories();
  }, [fetchCategories]);

  useEffect(() => {
  let cancelled = false;

  const timeout = setTimeout(async () => {
    if (!cancelled) {
      await fetchProducts();
    }
  }, 300);

  return () => {
    cancelled = true;
    clearTimeout(timeout);
  };
}, [fetchProducts]);

  const changeCategory = (slug: string) => {
    setActiveCategory(slug);
    setPagination((current) => ({ ...current, page: 1 }));
    setMobileFiltersOpen(false);
  };

  const changeSort = (value: string) => {
    setSort(value);
    setPagination((current) => ({ ...current, page: 1 }));
  };

  const changeSearch = (value: string) => {
    setSearch(value);
    setPagination((current) => ({ ...current, page: 1 }));
  };

  const getDiscountedPrice = (product: Product) =>
    product.price * (1 - product.discount / 100);

  const filters = (
    <div className="space-y-8">
      <div>
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-semibold text-gray-900">Categories</h3>
          {activeCategory && (
            <button
              onClick={() => changeCategory("")}
              className="text-xs font-medium text-emerald-700 hover:text-emerald-800"
            >
              Clear
            </button>
          )}
        </div>

        <div className="space-y-1">
          <button
            onClick={() => changeCategory("")}
            className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm transition ${
              !activeCategory
                ? "bg-emerald-50 font-semibold text-emerald-800"
                : "text-gray-600 hover:bg-gray-50"
            }`}
          >
            <span>All products</span>
          </button>

          {categories.map((category) => (
            <button
              key={category._id}
              onClick={() => changeCategory(category.slug)}
              className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm transition ${
                activeCategory === category.slug
                  ? "bg-emerald-50 font-semibold text-emerald-800"
                  : "text-gray-600 hover:bg-gray-50"
              }`}
            >
              <span>{category.name}</span>
              {activeCategory === category.slug && (
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
              )}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-2xl bg-emerald-50 p-5">
        <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-white text-emerald-700">
          <ShoppingBasket size={20} />
        </div>
        <h3 className="font-semibold text-gray-900">
          Freshness delivered
        </h3>
        <p className="mt-2 text-sm leading-6 text-gray-600">
          Discover everyday essentials and fresh picks for your home.
        </p>
      </div>
    </div>
  );

  return (
    <main className="min-h-screen bg-[#fafbf9]">
      <section className="border-b border-gray-100 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <div className="max-w-2xl">
            <p className="mb-3 text-sm font-semibold uppercase tracking-[0.18em] text-emerald-700">
              The GreenBasket collection
            </p>
            <h1 className="text-4xl font-bold tracking-tight text-gray-950 sm:text-5xl">
              Good food starts <span className="text-emerald-700">here.</span>
            </h1>
            <p className="mt-4 max-w-xl text-base leading-7 text-gray-500">
              Explore fresh groceries, everyday essentials and quality picks
              for everything on your shopping list.
            </p>
          </div>

          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search
                size={19}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <input
                type="search"
                value={search}
                onChange={(event) => changeSearch(event.target.value)}
                placeholder="Search fruits, vegetables, dairy..."
                className="h-13 w-full rounded-xl border border-gray-200 bg-gray-50 pl-11 pr-4 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-emerald-500 focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
              />
            </div>

            <button
              onClick={() => setMobileFiltersOpen(true)}
              className="flex h-13 items-center justify-center gap-2 rounded-xl border border-gray-200 px-5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 lg:hidden"
            >
              <SlidersHorizontal size={17} />
              Categories
            </button>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-9 sm:px-6 lg:px-8">
        <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-xl font-bold text-gray-950">
              {activeCategory
                ? categories.find((item) => item.slug === activeCategory)
                    ?.name || "Products"
                : "Explore our products"}
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              {pagination.total} products available
            </p>
          </div>

          <div className="flex items-center gap-2">
            <ArrowUpDown size={16} className="text-gray-400" />
            <label htmlFor="product-sort" className="text-sm text-gray-500">
              Sort by
            </label>
            <select
              id="product-sort"
              value={sort}
              onChange={(event) => changeSort(event.target.value)}
              className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-700 outline-none focus:border-emerald-500"
            >
              <option value="newest">Newest</option>
              <option value="popular">Most popular</option>
              <option value="price-low">Price: Low to high</option>
              <option value="price-high">Price: High to low</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[230px_minmax(0,1fr)]">
          <aside className="hidden lg:block">{filters}</aside>

          <div>
            {loading ? (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {Array.from({ length: 6 }).map((_, index) => (
                  <div
                    key={index}
                    className="animate-pulse overflow-hidden rounded-2xl border border-gray-100 bg-white"
                  >
                    <div className="aspect-[4/3] bg-gray-100" />
                    <div className="space-y-3 p-4">
                      <div className="h-3 w-1/3 rounded bg-gray-100" />
                      <div className="h-4 w-3/4 rounded bg-gray-100" />
                      <div className="h-4 w-1/2 rounded bg-gray-100" />
                      <div className="h-10 rounded-lg bg-gray-100" />
                    </div>
                  </div>
                ))}
              </div>
            ) : error ? (
              <div className="rounded-2xl border border-red-100 bg-white px-6 py-16 text-center">
                <p className="font-semibold text-gray-900">
                  Could not load products
                </p>
                <p className="mt-2 text-sm text-gray-500">{error}</p>
                <button
                  onClick={() => void fetchProducts()}
                  className="mt-5 rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800"
                >
                  Try again
                </button>
              </div>
            ) : products.length === 0 ? (
              <div className="rounded-2xl border border-gray-100 bg-white px-6 py-20 text-center">
                <PackageSearch
                  size={38}
                  className="mx-auto text-gray-300"
                />
                <h3 className="mt-4 text-lg font-semibold text-gray-900">
                  No products found
                </h3>
                <p className="mt-2 text-sm text-gray-500">
                  Try another search or choose a different category.
                </p>
                <button
                  onClick={() => {
                    setSearch("");
                    changeCategory("");
                  }}
                  className="mt-5 text-sm font-semibold text-emerald-700 hover:text-emerald-800"
                >
                  Clear filters
                </button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                  {products.map((product) => {
                    const discountedPrice = getDiscountedPrice(product);

                    return (
                      <article
                        key={product._id}
                        className="group overflow-hidden rounded-2xl border border-gray-100 bg-white transition duration-300 hover:-translate-y-1 hover:border-emerald-100 hover:shadow-xl hover:shadow-gray-200/50"
                      >
                        <Link
                          href={`/shop/${product.slug}`}
                          className="relative block aspect-[4/3] overflow-hidden bg-gray-50"
                        >
                          {product.image ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={product.image}
                              alt={product.name}
                              className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                            />
                          ) : (
                            <div className="flex h-full items-center justify-center text-gray-300">
                              <ShoppingBasket size={42} />
                            </div>
                          )}

                          {product.discount > 0 && (
                            <span className="absolute left-3 top-3 rounded-lg bg-emerald-700 px-2.5 py-1 text-xs font-bold text-white">
                              {product.discount}% OFF
                            </span>
                          )}

                          {product.stock <= 0 && (
                            <span className="absolute bottom-3 left-3 rounded-lg bg-gray-900/85 px-3 py-1.5 text-xs font-semibold text-white">
                              Out of stock
                            </span>
                          )}
                        </Link>

                        <div className="p-4">
                          <div className="mb-2 flex items-center justify-between gap-2">
                            <span className="text-xs font-medium text-emerald-700">
                              {product.category?.name || "Grocery"}
                            </span>
                            <span
                              className={`text-xs ${
                                product.stock > 0
                                  ? "text-green-600"
                                  : "text-red-500"
                              }`}
                            >
                              {product.stock > 0
                                ? "In stock"
                                : "Unavailable"}
                            </span>
                          </div>

                          <Link
                            href={`/shop/${product.slug}`}
                            className="line-clamp-1 text-base font-semibold text-gray-900 transition hover:text-emerald-700"
                          >
                            {product.name}
                          </Link>

                          <p className="mt-1 text-xs text-gray-400">
                            Per {product.unit}
                          </p>

                          <div className="mt-4 flex items-end justify-between gap-3">
                            <div>
                              <p className="text-lg font-bold text-gray-950">
                                {formatPrice(discountedPrice)}
                              </p>
                              {product.discount > 0 && (
                                <p className="text-xs text-gray-400 line-through">
                                  {formatPrice(product.price)}
                                </p>
                              )}
                            </div>

                            <Link
                              href={`/shop/${product.slug}`}
                              className="rounded-xl bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-700 hover:text-white"
                            >
                              View details
                            </Link>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>

                {pagination.totalPages > 1 && (
                  <div className="mt-9 flex items-center justify-center gap-3">
                    <button
                      disabled={pagination.page <= 1}
                      onClick={() =>
                        setPagination((current) => ({
                          ...current,
                          page: current.page - 1,
                        }))
                      }
                      className="flex h-10 w-10 items-center justify-center rounded-xl border border-gray-200 text-gray-600 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
                      aria-label="Previous page"
                    >
                      <ChevronLeft size={18} />
                    </button>

                    <span className="text-sm text-gray-600">
                      Page <strong>{pagination.page}</strong> of{" "}
                      <strong>{pagination.totalPages}</strong>
                    </span>

                    <button
                      disabled={pagination.page >= pagination.totalPages}
                      onClick={() =>
                        setPagination((current) => ({
                          ...current,
                          page: current.page + 1,
                        }))
                      }
                      className="flex h-10 w-10 items-center justify-center rounded-xl border border-gray-200 text-gray-600 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
                      aria-label="Next page"
                    >
                      <ChevronRight size={18} />
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </section>

      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            className="absolute inset-0 bg-black/40"
            onClick={() => setMobileFiltersOpen(false)}
            aria-label="Close filters"
          />
          <div className="absolute right-0 top-0 h-full w-[min(340px,90%)] overflow-y-auto bg-white p-6 shadow-2xl">
            <div className="mb-8 flex items-center justify-between">
              <h2 className="text-lg font-bold text-gray-900">Categories</h2>
              <button
                onClick={() => setMobileFiltersOpen(false)}
                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
                aria-label="Close"
              >
                <X size={20} />
              </button>
            </div>
            {filters}
          </div>
        </div>
      )}
    </main>
  );
}