'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';

type Category = { id: string; name: string };

type ProductValues = {
  id?: string;
  name: string;
  slug: string;
  description: string;
  price: string; // dollar string for the input
  sku: string;
  imageUrl: string;
  stockQuantity: number;
  lowStockThreshold: number;
  isActive: boolean;
  categoryId: string;
};

const empty: ProductValues = {
  name: '',
  slug: '',
  description: '',
  price: '',
  sku: '',
  imageUrl: '',
  stockQuantity: 0,
  lowStockThreshold: 10,
  isActive: true,
  categoryId: '',
};

export default function ProductForm({
  categories,
  product,
}: {
  categories: Category[];
  product?: ProductValues;
}) {
  const router = useRouter();
  const editing = !!product?.id;
  const [values, setValues] = useState<ProductValues>(product ?? { ...empty, categoryId: categories[0]?.id ?? '' });
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  function set<K extends keyof ProductValues>(key: K, v: ProductValues[K]) {
    setValues((prev) => ({ ...prev, [key]: v }));
  }

  function autoSlug(name: string) {
    return name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 140);
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setPending(true);
    try {
      const payload = {
        ...values,
        price: values.price,
        imageUrl: values.imageUrl || null,
      };
      const res = await fetch(editing ? `/api/products/${values.id}` : '/api/products', {
        method: editing ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error?.message ?? 'Save failed');
        return;
      }
      router.push('/admin/products');
      router.refresh();
    } catch {
      setError('Network error — not saved');
    } finally {
      setPending(false);
    }
  }

  const inputCls =
    'mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200';

  return (
    <form onSubmit={onSubmit} className="max-w-2xl space-y-4">
      {error && (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="name" className="block text-sm font-medium text-slate-700">Name *</label>
          <input
            id="name"
            required
            minLength={2}
            maxLength={120}
            value={values.name}
            onChange={(e) => {
              set('name', e.target.value);
              if (!editing) set('slug', autoSlug(e.target.value));
            }}
            className={inputCls}
          />
        </div>

        <div>
          <label htmlFor="slug" className="block text-sm font-medium text-slate-700">Slug *</label>
          <input
            id="slug"
            required
            minLength={2}
            maxLength={140}
            pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
            title="lowercase letters, numbers and hyphens"
            value={values.slug}
            onChange={(e) => set('slug', e.target.value)}
            className={inputCls}
          />
        </div>

        <div>
          <label htmlFor="sku" className="block text-sm font-medium text-slate-700">SKU *</label>
          <input
            id="sku"
            required
            minLength={2}
            maxLength={32}
            pattern="[A-Za-z0-9][A-Za-z0-9_-]*"
            value={values.sku}
            onChange={(e) => set('sku', e.target.value)}
            className={inputCls}
          />
        </div>

        <div>
          <label htmlFor="price" className="block text-sm font-medium text-slate-700">Price (USD) *</label>
          <input
            id="price"
            required
            inputMode="decimal"
            placeholder="19.99"
            pattern="\d+(\.\d{1,2})?"
            value={values.price}
            onChange={(e) => set('price', e.target.value)}
            className={inputCls}
          />
        </div>

        <div>
          <label htmlFor="category" className="block text-sm font-medium text-slate-700">Category *</label>
          <select
            id="category"
            required
            value={values.categoryId}
            onChange={(e) => set('categoryId', e.target.value)}
            className={inputCls}
          >
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="stock" className="block text-sm font-medium text-slate-700">Stock quantity</label>
          <input
            id="stock"
            type="number"
            min={0}
            max={1000000}
            value={values.stockQuantity}
            onChange={(e) => set('stockQuantity', Number(e.target.value))}
            className={inputCls}
            disabled={editing} // stock changes go through inventory adjustments
          />
          {editing && <p className="mt-1 text-xs text-slate-500">Use the Inventory page to adjust stock.</p>}
        </div>

        <div>
          <label htmlFor="threshold" className="block text-sm font-medium text-slate-700">Low-stock threshold</label>
          <input
            id="threshold"
            type="number"
            min={0}
            max={1000000}
            value={values.lowStockThreshold}
            onChange={(e) => set('lowStockThreshold', Number(e.target.value))}
            className={inputCls}
          />
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="imageUrl" className="block text-sm font-medium text-slate-700">Image URL</label>
          <input
            id="imageUrl"
            type="url"
            maxLength={2048}
            placeholder="https://… (optional)"
            value={values.imageUrl}
            onChange={(e) => set('imageUrl', e.target.value)}
            className={inputCls}
          />
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="description" className="block text-sm font-medium text-slate-700">Description</label>
          <textarea
            id="description"
            rows={4}
            maxLength={4000}
            value={values.description}
            onChange={(e) => set('description', e.target.value)}
            className={inputCls}
          />
        </div>

        <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
          <input
            type="checkbox"
            checked={values.isActive}
            onChange={(e) => set('isActive', e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-indigo-600"
          />
          Visible in store
        </label>
      </div>

      <div className="flex gap-3 pt-2">
        <button
          type="submit"
          disabled={pending}
          className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
        >
          {pending ? 'Saving…' : editing ? 'Save changes' : 'Create product'}
        </button>
        <button
          type="button"
          onClick={() => router.back()}
          className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
