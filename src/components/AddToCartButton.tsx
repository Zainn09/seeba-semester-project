'use client';

import { useState } from 'react';
import { useCart } from './CartProvider';

type Props = {
  product: {
    productId: string;
    slug: string;
    name: string;
    priceCents: number;
    imageUrl: string | null;
    stockQuantity: number;
  };
};

export default function AddToCartButton({ product }: Props) {
  const { addItem } = useCart();
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const out = product.stockQuantity <= 0;

  if (out) {
    return (
      <button
        disabled
        className="w-full cursor-not-allowed rounded-lg bg-slate-200 px-6 py-3 font-semibold text-slate-500"
      >
        Out of stock
      </button>
    );
  }

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
      <div className="flex items-center rounded-lg border border-slate-300">
        <button
          type="button"
          onClick={() => setQty((q) => Math.max(1, q - 1))}
          className="px-3 py-2 text-slate-600 hover:bg-slate-100"
          aria-label="Decrease quantity"
        >
          −
        </button>
        <span className="w-10 text-center text-sm font-semibold" aria-live="polite">
          {qty}
        </span>
        <button
          type="button"
          onClick={() => setQty((q) => Math.min(product.stockQuantity, q + 1))}
          className="px-3 py-2 text-slate-600 hover:bg-slate-100"
          aria-label="Increase quantity"
        >
          +
        </button>
      </div>
      <button
        type="button"
        onClick={() => {
          addItem(product, qty);
          setAdded(true);
          setTimeout(() => setAdded(false), 1500);
        }}
        className="flex-1 rounded-lg bg-indigo-600 px-6 py-3 font-semibold text-white hover:bg-indigo-700"
      >
        {added ? '✓ Added to cart' : 'Add to cart'}
      </button>
    </div>
  );
}
