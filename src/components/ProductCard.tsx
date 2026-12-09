import Link from 'next/link';
import { formatCents } from '@/lib/money';

export const categoryEmoji: Record<string, string> = {
  electronics: '📱',
  'home-kitchen': '🏠',
  clothing: '👕',
  'sports-outdoors': '⚽',
  books: '📚',
};

type Product = {
  slug: string;
  name: string;
  priceCents: number;
  stockQuantity: number;
  imageUrl: string | null;
  category: { name: string; slug: string };
};

export default function ProductCard({ product }: { product: Product }) {
  const emoji = categoryEmoji[product.category.slug] ?? '📦';
  const out = product.stockQuantity <= 0;

  return (
    <Link
      href={`/products/${product.slug}`}
      className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition hover:border-indigo-300 hover:shadow-md"
    >
      <div
        className="flex h-40 items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200 text-5xl"
        aria-hidden
      >
        <span className="transition group-hover:scale-110">{product.imageUrl ? '🖼️' : emoji}</span>
      </div>
      <div className="flex flex-1 flex-col gap-1 p-4">
        <p className="text-xs font-medium uppercase tracking-wide text-indigo-600">
          {product.category.name}
        </p>
        <h3 className="line-clamp-2 font-semibold text-slate-900">{product.name}</h3>
        <div className="mt-auto flex items-center justify-between pt-2">
          <span className="text-lg font-bold text-slate-900">
            {formatCents(product.priceCents)}
          </span>
          {out ? (
            <span className="rounded-full bg-red-50 px-2 py-0.5 text-xs font-medium text-red-600">
              Out of stock
            </span>
          ) : product.stockQuantity <= 5 ? (
            <span className="rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700">
              Only {product.stockQuantity} left
            </span>
          ) : (
            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700">
              In stock
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
