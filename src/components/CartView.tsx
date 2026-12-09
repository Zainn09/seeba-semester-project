'use client';

import Link from 'next/link';
import { useCart } from './CartProvider';
import { formatCents } from '@/lib/money';

export default function CartView() {
  const { items, totalCents, updateQuantity, removeItem, clear } = useCart();

  if (items.length === 0) {
    return (
      <div className="mt-10 rounded-xl border border-dashed border-slate-300 p-12 text-center">
        <p className="text-4xl">🛒</p>
        <p className="mt-3 font-semibold text-slate-700">Your cart is empty</p>
        <p className="mt-1 text-sm text-slate-500">Browse the catalog and add something great.</p>
        <Link
          href="/products"
          className="mt-6 inline-block rounded-lg bg-indigo-600 px-5 py-2.5 font-semibold text-white hover:bg-indigo-700"
        >
          Browse products
        </Link>
      </div>
    );
  }

  return (
    <div className="mt-6 grid gap-8 lg:grid-cols-3">
      <div className="space-y-3 lg:col-span-2">
        {items.map((item) => (
          <div
            key={item.productId}
            className="flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-4"
          >
            <div
              className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-2xl"
              aria-hidden
            >
              📦
            </div>
            <div className="min-w-0 flex-1">
              <Link
                href={`/products/${item.slug}`}
                className="truncate font-semibold text-slate-900 hover:text-indigo-600"
              >
                {item.name}
              </Link>
              <p className="text-sm text-slate-500">{formatCents(item.priceCents)} each</p>
              {item.quantity >= item.stockQuantity && (
                <p className="text-xs font-medium text-amber-600">
                  Max stock: {item.stockQuantity}
                </p>
              )}
            </div>
            <div className="flex items-center rounded-lg border border-slate-300">
              <button
                onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                className="px-3 py-1.5 text-slate-600 hover:bg-slate-100"
                aria-label={`Decrease ${item.name} quantity`}
              >
                −
              </button>
              <span className="w-9 text-center text-sm font-semibold">{item.quantity}</span>
              <button
                onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                className="px-3 py-1.5 text-slate-600 hover:bg-slate-100"
                aria-label={`Increase ${item.name} quantity`}
              >
                +
              </button>
            </div>
            <div className="w-24 text-right font-semibold text-slate-900">
              {formatCents(item.priceCents * item.quantity)}
            </div>
            <button
              onClick={() => removeItem(item.productId)}
              className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
              aria-label={`Remove ${item.name}`}
            >
              ✕
            </button>
          </div>
        ))}
        <button
          onClick={clear}
          className="text-sm font-medium text-slate-500 hover:text-red-600"
        >
          Clear cart
        </button>
      </div>

      <div className="h-fit rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="font-bold text-slate-900">Order summary</h2>
        <dl className="mt-4 space-y-2 text-sm">
          <div className="flex justify-between text-slate-600">
            <dt>Subtotal</dt>
            <dd>{formatCents(totalCents)}</dd>
          </div>
          <div className="flex justify-between text-slate-600">
            <dt>Shipping</dt>
            <dd>{totalCents >= 5000 ? 'Free' : formatCents(499)}</dd>
          </div>
          <div className="flex justify-between border-t border-slate-200 pt-3 text-base font-bold text-slate-900">
            <dt>Total</dt>
            <dd>{formatCents(totalCents >= 5000 ? totalCents : totalCents + 499)}</dd>
          </div>
        </dl>
        <Link
          href="/checkout"
          className="mt-6 block rounded-lg bg-indigo-600 px-5 py-3 text-center font-semibold text-white hover:bg-indigo-700"
        >
          Proceed to checkout
        </Link>
        <Link
          href="/products"
          className="mt-3 block text-center text-sm font-medium text-indigo-600 hover:underline"
        >
          Continue shopping
        </Link>
      </div>
    </div>
  );
}
