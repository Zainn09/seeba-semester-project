import Link from 'next/link';
import { getHomeData } from '@/lib/queries';
import ProductCard from '@/components/ProductCard';

export const instant = false; // blocking route: renders at request time

export default async function HomePage() {
  const { featured, categories, productCount } = await getHomeData();

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      {/* Hero */}
      <section className="rounded-2xl bg-gradient-to-br from-indigo-600 via-indigo-700 to-slate-900 px-6 py-14 text-white sm:px-12">
        <p className="text-sm font-semibold uppercase tracking-widest text-indigo-200">
          E-Commerce × Inventory
        </p>
        <h1 className="mt-3 max-w-2xl text-3xl font-bold leading-tight sm:text-5xl">
          Shop the catalog. Track the stock. Run the store.
        </h1>
        <p className="mt-4 max-w-xl text-indigo-100">
          {productCount} products live on Stocky — a full-stack storefront paired with a real
          inventory management dashboard.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href="/products"
            className="rounded-lg bg-white px-5 py-3 font-semibold text-indigo-700 hover:bg-indigo-50"
          >
            Browse products
          </Link>
          <Link
            href="/register"
            className="rounded-lg border border-white/40 px-5 py-3 font-semibold text-white hover:bg-white/10"
          >
            Create an account
          </Link>
        </div>
      </section>

      {/* Categories */}
      <section className="mt-12">
        <h2 className="text-xl font-bold text-slate-900">Shop by category</h2>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {categories.map((c) => (
            <Link
              key={c.id}
              href={`/products?category=${c.slug}`}
              className="rounded-xl border border-slate-200 bg-white px-4 py-5 text-center font-medium text-slate-700 transition hover:border-indigo-300 hover:text-indigo-700 hover:shadow-sm"
            >
              {c.name}
            </Link>
          ))}
        </div>
      </section>

      {/* Featured */}
      <section className="mt-12">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-slate-900">Latest products</h2>
          <Link href="/products" className="text-sm font-medium text-indigo-600 hover:underline">
            View all →
          </Link>
        </div>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {featured.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>
    </div>
  );
}
