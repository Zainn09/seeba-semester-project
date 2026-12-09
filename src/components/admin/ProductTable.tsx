'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { formatCents } from '@/lib/money';

type Row = {
  id: string;
  name: string;
  sku: string;
  slug: string;
  priceCents: number;
  stockQuantity: number;
  lowStockThreshold: number;
  isActive: boolean;
  category: { name: string };
};

export default function ProductTable({ products }: { products: Row[] }) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function deactivate(p: Row) {
    if (!confirm(`Deactivate “${p.name}”? It will be hidden from the store.`)) return;
    setBusyId(p.id);
    setError(null);
    try {
      const res = await fetch(`/api/products/${p.id}`, { method: 'DELETE' });
      if (!res.ok) {
        const data = await res.json();
        setError(data?.error?.message ?? 'Failed to deactivate');
        return;
      }
      router.refresh();
    } catch {
      setError('Network error');
    } finally {
      setBusyId(null);
    }
  }

  async function reactivate(p: Row) {
    setBusyId(p.id);
    setError(null);
    try {
      const res = await fetch(`/api/products/${p.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: true }),
      });
      if (!res.ok) {
        const data = await res.json();
        setError(data?.error?.message ?? 'Failed to reactivate');
        return;
      }
      router.refresh();
    } catch {
      setError('Network error');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div>
      {error && (
        <div role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3">Product</th>
              <th className="px-4 py-3">SKU</th>
              <th className="px-4 py-3">Price</th>
              <th className="px-4 py-3">Stock</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {products.map((p) => {
              const low = p.stockQuantity <= p.lowStockThreshold;
              return (
                <tr key={p.id} className={p.isActive ? '' : 'opacity-60'}>
                  <td className="px-4 py-3">
                    <p className="font-medium text-slate-900">{p.name}</p>
                    <p className="text-xs text-slate-500">{p.category.name}</p>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-600">{p.sku}</td>
                  <td className="px-4 py-3 font-medium text-slate-800">{formatCents(p.priceCents)}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                        p.stockQuantity === 0
                          ? 'bg-red-50 text-red-600'
                          : low
                            ? 'bg-amber-50 text-amber-700'
                            : 'bg-emerald-50 text-emerald-700'
                      }`}
                    >
                      {p.stockQuantity}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                        p.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {p.isActive ? 'Active' : 'Hidden'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      href={`/admin/products/${p.id}/edit`}
                      className="mr-3 font-medium text-indigo-600 hover:underline"
                    >
                      Edit
                    </Link>
                    {p.isActive ? (
                      <button
                        onClick={() => deactivate(p)}
                        disabled={busyId === p.id}
                        className="font-medium text-red-600 hover:underline disabled:opacity-50"
                      >
                        {busyId === p.id ? '…' : 'Hide'}
                      </button>
                    ) : (
                      <button
                        onClick={() => reactivate(p)}
                        disabled={busyId === p.id}
                        className="font-medium text-emerald-600 hover:underline disabled:opacity-50"
                      >
                        {busyId === p.id ? '…' : 'Show'}
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
            {products.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-slate-500">
                  No products yet — create your first one.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
