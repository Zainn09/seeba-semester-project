'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import { useCart } from './CartProvider';
import { formatCents } from '@/lib/money';

export default function CheckoutForm({ defaultName, defaultEmail }: { defaultName: string; defaultEmail: string }) {
  const { items, totalCents, clear } = useCart();
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [idempotencyKey, setIdempotencyKey] = useState('');

  useEffect(() => {
    // One key per checkout attempt — retries reuse it, so a double-click or
    // network retry can never create two orders.
    setIdempotencyKey(crypto.randomUUID());
  }, []);

  const shipping = totalCents >= 5000 ? 0 : 499;
  const grandTotal = totalCents + shipping;

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (items.length === 0) return;
    setError(null);
    setPending(true);
    const form = new FormData(e.currentTarget);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey },
        body: JSON.stringify({
          customerName: form.get('name'),
          customerEmail: form.get('email'),
          items: items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error?.message ?? 'Could not place the order');
        return;
      }
      clear();
      router.push(`/orders/${data.order.orderNumber}`);
      router.refresh();
    } catch {
      setError('Network error — your order was not placed, please retry');
    } finally {
      setPending(false);
    }
  }

  if (items.length === 0 && !pending) {
    return (
      <div className="mt-8 rounded-xl border border-dashed border-slate-300 p-10 text-center">
        <p className="font-semibold text-slate-700">Nothing to check out</p>
        <Link href="/products" className="mt-4 inline-block text-sm font-medium text-indigo-600 hover:underline">
          Browse products
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="mt-6 grid gap-8 lg:grid-cols-3">
      <div className="space-y-4 lg:col-span-2">
        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="font-bold text-slate-900">Shipping details</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="name" className="block text-sm font-medium text-slate-700">
                Full name
              </label>
              <input
                id="name"
                name="name"
                required
                minLength={2}
                maxLength={80}
                defaultValue={defaultName}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
              />
            </div>
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-slate-700">
                Email
              </label>
              <input
                id="email"
                name="email"
                type="email"
                required
                maxLength={254}
                defaultValue={defaultEmail}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
              />
            </div>
          </div>
          <p className="mt-3 text-xs text-slate-500">
            Demo store — no real payment is collected. Orders are marked PENDING on placement.
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="font-bold text-slate-900">Items ({items.length})</h2>
          <ul className="mt-3 divide-y divide-slate-100">
            {items.map((i) => (
              <li key={i.productId} className="flex justify-between py-2 text-sm">
                <span className="text-slate-700">
                  {i.name} <span className="text-slate-400">× {i.quantity}</span>
                </span>
                <span className="font-medium text-slate-900">
                  {formatCents(i.priceCents * i.quantity)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="h-fit rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="font-bold text-slate-900">Total</h2>
        <dl className="mt-4 space-y-2 text-sm">
          <div className="flex justify-between text-slate-600">
            <dt>Subtotal</dt>
            <dd>{formatCents(totalCents)}</dd>
          </div>
          <div className="flex justify-between text-slate-600">
            <dt>Shipping</dt>
            <dd>{shipping === 0 ? 'Free' : formatCents(shipping)}</dd>
          </div>
          <div className="flex justify-between border-t border-slate-200 pt-3 text-base font-bold text-slate-900">
            <dt>Payable</dt>
            <dd>{formatCents(grandTotal)}</dd>
          </div>
        </dl>

        {error && (
          <div role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={pending}
          className="mt-6 w-full rounded-lg bg-indigo-600 px-5 py-3 font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
        >
          {pending ? 'Placing order…' : `Place order · ${formatCents(grandTotal)}`}
        </button>
      </div>
    </form>
  );
}
