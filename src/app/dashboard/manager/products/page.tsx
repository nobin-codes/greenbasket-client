
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Boxes,
  Check,
  ImagePlus,
  Loader2,
  Package,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

type Category = {
  _id?: string;
  name: string;
  slug: string;
};

type Product = {
  _id: string;
  name: string;
  slug: string;
  description: string;
  image: string;
  category: Category | string;
  unit: string;
  price: number;
  discount: number;
  stock: number;
  isActive: boolean;
};

type ProductForm = {
  name: string;
  description: string;
  image: string;
  category: string;
  unit: string;
  price: string;
  discount: string;
  stock: string;
};

const emptyForm: ProductForm = {
  name: "",
  description: "",
  image: "",
  category: "",
  unit: "kg",
  price: "",
  discount: "0",
  stock: "0",
};

const money = (value: number) =>
  new Intl.NumberFormat("en-BD", {
    style: "currency",
    currency: "BDT",
    maximumFractionDigits: 0,
  }).format(value || 0);

export default function ManagerProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<ProductForm>(emptyForm);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [productResponse, categoryResponse] = await Promise.all([
        fetch(`${API_URL}/api/manager/products`, {
          credentials: "include",
          cache: "no-store",
          headers: { Accept: "application/json" },
        }),
        fetch(`${API_URL}/api/categories`, {
          credentials: "include",
          cache: "no-store",
          headers: { Accept: "application/json" },
        }),
      ]);

      const [productResult, categoryResult] = await Promise.all([
        productResponse.json(),
        categoryResponse.json(),
      ]);

      if (!productResponse.ok || !productResult.success) {
        throw new Error(
          productResult.message || "Could not load your products.",
        );
      }

      if (!categoryResponse.ok || !categoryResult.success) {
        throw new Error(
          categoryResult.message || "Could not load product categories.",
        );
      }

      setProducts(productResult.data || []);
      setCategories(categoryResult.data || []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
  const timer = window.setTimeout(() => {
    void loadData();
  }, 0);

  return () => window.clearTimeout(timer);
}, [loadData]);

  const filteredProducts = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return products;

    return products.filter((product) => {
      const categoryName =
        typeof product.category === "object"
          ? product.category?.name || ""
          : "";

      return (
        product.name.toLowerCase().includes(query) ||
        categoryName.toLowerCase().includes(query) ||
        product.unit.toLowerCase().includes(query)
      );
    });
  }, [products, search]);

  const openCreateForm = () => {
    setEditingId(null);
    setForm({
      ...emptyForm,
      category: categories[0]?._id || "",
    });
    setError("");
    setSuccess("");
    setShowForm(true);
  };

  const openEditForm = (product: Product) => {
    const categoryId =
      typeof product.category === "object"
        ? product.category?._id || ""
        : product.category;

    setEditingId(product._id);
    setForm({
      name: product.name,
      description: product.description,
      image: product.image,
      category: categoryId,
      unit: product.unit,
      price: String(product.price),
      discount: String(product.discount || 0),
      stock: String(product.stock),
    });
    setError("");
    setSuccess("");
    setShowForm(true);
  };

  const updateField = (field: keyof ProductForm, value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const saveProduct = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");

    const price = Number(form.price);
    const discount = Number(form.discount);
    const stock = Number(form.stock);

    if (!Number.isFinite(price) || price <= 0) {
      setError("Enter a valid product price.");
      setSaving(false);
      return;
    }

    if (!Number.isFinite(discount) || discount < 0 || discount > 100) {
      setError("Discount must be between 0 and 100.");
      setSaving(false);
      return;
    }

    if (!Number.isInteger(stock) || stock < 0) {
      setError("Stock must be a whole number of 0 or more.");
      setSaving(false);
      return;
    }

    try {
      const endpoint = editingId
        ? `${API_URL}/api/manager/products/${editingId}`
        : `${API_URL}/api/manager/products`;

      const response = await fetch(endpoint, {
        method: editingId ? "PATCH" : "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          name: form.name.trim(),
          description: form.description.trim(),
          image: form.image.trim(),
          category: form.category,
          unit: form.unit,
          price,
          discount,
          stock,
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Could not save this product.");
      }

      setShowForm(false);
      setForm(emptyForm);
      setEditingId(null);
      setSuccess(
        editingId
          ? "Product updated successfully."
          : "Product added successfully.",
      );

      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong.",
      );
    } finally {
      setSaving(false);
    }
  };

  const deleteProduct = async (product: Product) => {
    const confirmed = window.confirm(
      `Remove "${product.name}" from your store?`,
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");

    try {
      const response = await fetch(
        `${API_URL}/api/manager/products/${product._id}`,
        {
          method: "DELETE",
          credentials: "include",
          headers: { Accept: "application/json" },
        },
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Could not remove this product.");
      }

      setSuccess("Product removed successfully.");
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong.",
      );
    }
  };

  const activeCount = products.filter((product) => product.isActive).length;
  const lowStockCount = products.filter(
    (product) => product.stock > 0 && product.stock <= 5,
  ).length;
  const outOfStockCount = products.filter(
    (product) => product.stock === 0,
  ).length;

  return (
    <main className="min-h-screen bg-[#f7f8f5] px-4 py-8 text-[#17251d] sm:px-6 lg:px-10">
      <div className="mx-auto max-w-7xl">
        <Link
          href="/dashboard/manager"
          className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-gray-500 transition hover:text-emerald-700"
        >
          <ArrowLeft size={17} />
          Back to dashboard
        </Link>

        <header className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-emerald-700">
              <Package size={17} />
              Store inventory
            </div>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Manage products
            </h1>
            <p className="mt-2 text-sm text-gray-500">
              Add products, update pricing and keep your inventory accurate.
            </p>
          </div>

          <button
            onClick={openCreateForm}
            disabled={categories.length === 0}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#173d2c] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus size={18} />
            Add product
          </button>
        </header>

        <section className="mb-6 grid gap-4 sm:grid-cols-3">
          {[
            {
              label: "Total products",
              value: products.length,
              icon: Package,
              color: "bg-blue-50 text-blue-700",
            },
            {
              label: "Low stock",
              value: lowStockCount,
              icon: Boxes,
              color: "bg-amber-50 text-amber-700",
            },
            {
              label: "Out of stock",
              value: outOfStockCount,
              icon: Trash2,
              color: "bg-red-50 text-red-700",
            },
          ].map((stat) => {
            const Icon = stat.icon;

            return (
              <article
                key={stat.label}
                className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-gray-500">
                    {stat.label}
                  </p>
                  <span className={`rounded-xl p-2.5 ${stat.color}`}>
                    <Icon size={19} />
                  </span>
                </div>
                <p className="mt-4 text-3xl font-bold">
                  {stat.value}
                </p>
              </article>
            );
          })}
        </section>

        {error && (
          <div className="mb-5 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <X size={18} className="mt-0.5 shrink-0" />
            <p>{error}</p>
          </div>
        )}

        {success && (
          <div className="mb-5 flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
            <Check size={18} className="mt-0.5 shrink-0" />
            <p>{success}</p>
          </div>
        )}

        <section className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
          <div className="flex flex-col gap-4 border-b border-gray-100 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-bold">Your products</h2>
              <p className="mt-1 text-sm text-gray-500">
                {activeCount} active products in your inventory
              </p>
            </div>

            <div className="relative w-full sm:max-w-xs">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search products..."
                className="w-full rounded-xl border border-gray-200 bg-gray-50 py-3 pl-10 pr-4 text-sm outline-none transition focus:border-emerald-500 focus:bg-white"
              />
            </div>
          </div>

          {loading ? (
            <div className="space-y-3 p-5">
              {[1, 2, 3, 4].map((item) => (
                <div
                  key={item}
                  className="h-20 animate-pulse rounded-xl bg-gray-100"
                />
              ))}
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="px-5 py-16 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
                <Package size={25} />
              </div>
              <h3 className="mt-4 text-lg font-bold">
                {search ? "No matching products" : "No products yet"}
              </h3>
              <p className="mx-auto mt-2 max-w-sm text-sm text-gray-500">
                {search
                  ? "Try another search term."
                  : "Add your first product to start building your store inventory."}
              </p>
              {!search && (
                <button
                  onClick={openCreateForm}
                  disabled={categories.length === 0}
                  className="mt-5 rounded-xl bg-[#173d2c] px-5 py-3 text-sm font-semibold text-white disabled:opacity-50"
                >
                  Add your first product
                </button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left">
                <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                  <tr>
                    <th className="px-5 py-4 font-semibold">Product</th>
                    <th className="px-5 py-4 font-semibold">Category</th>
                    <th className="px-5 py-4 font-semibold">Price</th>
                    <th className="px-5 py-4 font-semibold">Stock</th>
                    <th className="px-5 py-4 font-semibold">Status</th>
                    <th className="px-5 py-4 text-right font-semibold">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredProducts.map((product) => {
                    const categoryName =
                      typeof product.category === "object"
                        ? product.category?.name || "Uncategorized"
                        : "Uncategorized";

                    return (
                      <tr key={product._id} className="transition hover:bg-gray-50/70">
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-gray-100">
                              {product.image ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={product.image}
                                  alt={product.name}
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <div className="flex h-full items-center justify-center text-gray-400">
                                  <Package size={20} />
                                </div>
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="max-w-[230px] truncate text-sm font-semibold">
                                {product.name}
                              </p>
                              <p className="mt-1 text-xs text-gray-400">
                                Per {product.unit}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-4 text-sm text-gray-600">
                          {categoryName}
                        </td>
                        <td className="px-5 py-4">
                          <p className="text-sm font-semibold">
                            {money(product.price)}
                          </p>
                          {product.discount > 0 && (
                            <p className="mt-1 text-xs text-emerald-700">
                              {product.discount}% discount
                            </p>
                          )}
                        </td>
                        <td className="px-5 py-4 text-sm font-semibold">
                          {product.stock}
                        </td>
                        <td className="px-5 py-4">
                          <span
                            className={`inline-flex rounded-full px-3 py-1.5 text-xs font-semibold ${
                              !product.isActive
                                ? "bg-gray-100 text-gray-600"
                                : product.stock === 0
                                  ? "bg-red-50 text-red-700"
                                  : product.stock <= 5
                                    ? "bg-amber-50 text-amber-700"
                                    : "bg-emerald-50 text-emerald-700"
                            }`}
                          >
                            {!product.isActive
                              ? "Inactive"
                              : product.stock === 0
                                ? "Out of stock"
                                : product.stock <= 5
                                  ? "Low stock"
                                  : "Available"}
                          </span>
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex justify-end gap-2">
                            <button
                              onClick={() => openEditForm(product)}
                              title="Edit product"
                              className="rounded-lg border border-gray-200 p-2.5 text-gray-600 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700"
                            >
                              <Pencil size={16} />
                            </button>
                            <button
                              onClick={() => void deleteProduct(product)}
                              title="Remove product"
                              className="rounded-lg border border-gray-200 p-2.5 text-gray-600 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {categories.length === 0 && !loading && (
          <p className="mt-4 text-sm text-amber-700">
            No categories are available. Ask an administrator to add product categories.
          </p>
        )}
      </div>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4 backdrop-blur-sm">
          <div className="my-auto w-full max-w-2xl rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-gray-100 p-5 sm:p-6">
              <div>
                <h2 className="text-xl font-bold">
                  {editingId ? "Edit product" : "Add new product"}
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  Enter the product information below.
                </p>
              </div>
              <button
                onClick={() => setShowForm(false)}
                disabled={saving}
                className="rounded-xl p-2 text-gray-500 transition hover:bg-gray-100"
                aria-label="Close form"
              >
                <X size={21} />
              </button>
            </div>

            <form onSubmit={saveProduct} className="space-y-4 p-5 sm:p-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block sm:col-span-2">
                  <span className="mb-2 block text-sm font-semibold">
                    Product name *
                  </span>
                  <input
                    required
                    minLength={2}
                    maxLength={100}
                    value={form.name}
                    onChange={(event) => updateField("name", event.target.value)}
                    placeholder="e.g. Fresh red apples"
                    className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-emerald-500"
                  />
                </label>

                <label className="block sm:col-span-2">
                  <span className="mb-2 block text-sm font-semibold">
                    Description *
                  </span>
                  <textarea
                    required
                    rows={3}
                    maxLength={2000}
                    value={form.description}
                    onChange={(event) =>
                      updateField("description", event.target.value)
                    }
                    placeholder="Describe the product..."
                    className="w-full resize-y rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-emerald-500"
                  />
                </label>

                <label className="block sm:col-span-2">
                  <span className="mb-2 flex items-center gap-2 text-sm font-semibold">
                    <ImagePlus size={16} />
                    Product image URL *
                  </span>
                  <input
                    required
                    type="url"
                    value={form.image}
                    onChange={(event) => updateField("image", event.target.value)}
                    placeholder="https://example.com/product-image.jpg"
                    className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-emerald-500"
                  />
                  {form.image && (
                    <div className="mt-3 h-28 w-28 overflow-hidden rounded-xl bg-gray-100">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={form.image}
                        alt="Product preview"
                        className="h-full w-full object-cover"
                      />
                    </div>
                  )}
                </label>

                <label className="block">
                  <span className="mb-2 block text-sm font-semibold">
                    Category *
                  </span>
                  <select
                    required
                    value={form.category}
                    onChange={(event) =>
                      updateField("category", event.target.value)
                    }
                    className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-emerald-500"
                  >
                    <option value="">Select category</option>
                    {categories.map((category) => (
                      <option
                        key={category._id || category.slug}
                        value={category._id || ""}
                      >
                        {category.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="mb-2 block text-sm font-semibold">
                    Unit *
                  </span>
                  <select
                    required
                    value={form.unit}
                    onChange={(event) => updateField("unit", event.target.value)}
                    className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-emerald-500"
                  >
                    {["kg", "g", "piece", "dozen", "liter", "ml", "pack", "bag"].map(
                      (unit) => (
                        <option key={unit} value={unit}>
                          {unit}
                        </option>
                      ),
                    )}
                  </select>
                </label>

                <label className="block">
                  <span className="mb-2 block text-sm font-semibold">
                    Price (BDT) *
                  </span>
                  <input
                    required
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={form.price}
                    onChange={(event) => updateField("price", event.target.value)}
                    placeholder="120"
                    className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-emerald-500"
                  />
                </label>

                <label className="block">
                  <span className="mb-2 block text-sm font-semibold">
                    Discount (%)
                  </span>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="1"
                    value={form.discount}
                    onChange={(event) =>
                      updateField("discount", event.target.value)
                    }
                    className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-emerald-500"
                  />
                </label>

                <label className="block sm:col-span-2">
                  <span className="mb-2 block text-sm font-semibold">
                    Available stock *
                  </span>
                  <input
                    required
                    type="number"
                    min="0"
                    step="1"
                    value={form.stock}
                    onChange={(event) => updateField("stock", event.target.value)}
                    placeholder="50"
                    className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-emerald-500"
                  />
                </label>
              </div>

              {error && (
                <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
                  {error}
                </p>
              )}

              <div className="flex flex-col-reverse gap-3 border-t border-gray-100 pt-5 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  disabled={saving}
                  className="rounded-xl border border-gray-200 px-5 py-3 text-sm font-semibold text-gray-600 transition hover:bg-gray-50 disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || categories.length === 0}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#173d2c] px-6 py-3 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:opacity-60"
                >
                  {saving ? (
                    <>
                      <Loader2 size={17} className="animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Check size={17} />
                      {editingId ? "Save changes" : "Create product"}
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
