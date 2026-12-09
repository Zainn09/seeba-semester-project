'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

const STATUSES = ['PENDING', 'PAID', 'SHIPPED', 'DELIVERED', 'CANCELLED'] as const;

export default function OrderStatusSelect({
  orderNumber,
  status,
}: {
  orderNumber: string;
  status: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function change(next: string) {
    if (next === status) return;
    if (next === 'CANCELLED' && !confirm(`Cancel order ${orderNumber}? Stock will be returned to inventory.`)) {
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/orders/${orderNumber}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: next }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error?.message ?? 'Update failed');
        return;
      }
      router.refresh();
    } catch {
      setError('Network error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <select
        value={status}
        disabled={busy}
        onChange={(e) => change(e.target.value)}
        className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm font-medium focus:border-indigo-500 focus:outline-none disabled:opacity-60"
        aria-label={`Status for order ${orderNumber}`}
      >
        {STATUSES.map((s) => (
          <option key={s} value={s}>
            {s}
          </option>
        ))}
      </select>
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}
