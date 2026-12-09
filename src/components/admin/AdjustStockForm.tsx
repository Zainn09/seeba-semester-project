'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';

type Option = { id: string; name: string; sku: string; stockQuantity: number };

const REASONS = [
  { value: 'RESTOCK', label: 'Restock (+)' },
  { value: 'ADJUSTMENT', label: 'Manual correction' },
  { value: 'DAMAGE', label: 'Damage / write-off' },
  { value: 'RETURN', label: 'Return to supplier' },
];

export default function AdjustStockForm({ products }: { products: Option[] }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setOk(null);
    setPending(true);
    const form = new FormData(e.currentTarget);
    const productId = String(form.get('productId'));
    const reason = String(form.get('reason'));
    const raw = String(form.get('change'));
    // RESTOCK is always positive; the other reasons record stock leaving.
    const magnitude = Math.abs(Number(raw));
    const change = reason === 'RESTOCK' ? magnitude : -magnitude;
    try {
      const res = await fetch('/api/inventory/adjust', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId, change, reason, note: String(form.get('note') ?? '') }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error?.message ?? 'Adjustment failed');
        return;
      }
      setOk(`Updated — new stock: ${data.product.stockQuantity}`);
      router.refresh();
    } catch {
      setError('Network error — adjustment not applied');
    } finally {
      setPending(false);
    }
  }

  const inputCls =
    'mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200';

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      {error && (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}
      {ok && (
        <div role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {ok}
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="productId" className="block text-sm font-medium text-slate-700">Product</label>
          <select id="productId" name="productId" required className={inputCls}>
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.sku}) — stock: {p.stockQuantity}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="reason" className="block text-sm font-medium text-slate-700">Reason</label>
          <select id="reason" name="reason" required defaultValue="RESTOCK" className={inputCls}>
            {REASONS.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="change" className="block text-sm font-medium text-slate-700">Quantity</label>
          <input
            id="change"
            name="change"
            type="number"
            min={1}
            max={1000000}
            required
            defaultValue={10}
            className={inputCls}
          />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="note" className="block text-sm font-medium text-slate-700">Note</label>
          <input
            id="note"
            name="note"
            maxLength={500}
            placeholder="e.g. Supplier delivery #4821"
            className={inputCls}
          />
        </div>
      </div>
      <button
        type="submit"
        disabled={pending}
        className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
      >
        {pending ? 'Applying…' : 'Apply adjustment'}
      </button>
    </form>
  );
}
