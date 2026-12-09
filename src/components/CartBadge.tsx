'use client';

import Link from 'next/link';
import { useCart } from './CartProvider';

export default function CartBadge() {
  const { count } = useCart();
  return (
    <Link
      href="/cart"
      className="relative inline-flex items-center rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
      aria-label={`Cart with ${count} items`}
    >
      🛒 Cart
      {count > 0 && (
        <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-indigo-600 px-1 text-xs font-semibold text-white">
          {count > 99 ? '99+' : count}
        </span>
      )}
    </Link>
  );
}
