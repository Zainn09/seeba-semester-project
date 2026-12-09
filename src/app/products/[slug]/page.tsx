import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getProductBySlug } from '@/lib/queries';
import { formatCents } from '@/lib/money';
import { categoryEmoji } from '@/components/ProductCard';
import AddToCartButton from '@/components/AddToCartButton';

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return { title: 'Product not found' };
  return { title: product.name, description: product.description.slice(0, 160) };
}

export const instant = false; // blocking route: renders at request time

export default async function ProductDetailPage({ params }: Params) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product || !product.isActive) notFound();

  const emoji = categoryEmoji[product.category.slug] ?? '📦';
  const out = product.stockQuantity <= 0;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <nav className="text-sm text-slate-500" aria-label="Breadcrumb">
        <Link href="/products" className="hover:text-indigo-600">
          Products
        </Link>
        {' / '}
        <Link
          href={`/products?category=${product.category.slug}`}
          className="hover:text-indigo-600"
        >
          {product.category.name}
        </Link>
        {' / '}
        <span className="text-slate-700">{product.name}</span>
      </nav>

      <div className="mt-6 grid gap-8 lg:grid-cols-2">
        <div
          className="flex h-72 items-center justify-center rounded-2xl bg-gradient-to-br from-slate-100 to-slate-200 text-8xl sm:h-96"
          aria-hidden
        >
          {product.imageUrl ? '🖼️' : emoji}
        </div>

        <div>
          <p className="text-sm font-medium uppercase tracking-wide text-indigo-600">
            {product.category.name}
          </p>
          <h1 className="mt-1 text-3xl font-bold text-slate-900">{product.name}</h1>
          <p className="mt-1 text-sm text-slate-500">SKU: {product.sku}</p>

          <p className="mt-4 text-4xl font-bold text-slate-900">
            {formatCents(product.priceCents)}
          </p>

          <div className="mt-3">
            {out ? (
              <span className="rounded-full bg-red-50 px-3 py-1 text-sm font-medium text-red-600">
                Out of stock
              </span>
            ) : (
              <span className="rounded-full bg-emerald-50 px-3 py-1 text-sm font-medium text-emerald-700">
                {product.stockQuantity} in stock
              </span>
            )}
          </div>

          <p className="mt-5 leading-relaxed text-slate-700">{product.description}</p>

          <div className="mt-8">
            <AddToCartButton
              product={{
                productId: product.id,
                slug: product.slug,
                name: product.name,
                priceCents: product.priceCents,
                imageUrl: product.imageUrl,
                stockQuantity: product.stockQuantity,
              }}
            />
          </div>

          <ul className="mt-8 space-y-1.5 border-t border-slate-200 pt-5 text-sm text-slate-600">
            <li>✓ Free shipping on orders over $50</li>
            <li>✓ 30-day easy returns</li>
            <li>✓ Secure checkout</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
