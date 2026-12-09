import type { Metadata } from 'next';
import Link from 'next/link';
import { listCategories, listProducts, type ProductSort } from '@/lib/queries';
import ProductCard from '@/components/ProductCard';

export const metadata: Metadata = { title: 'Products' };

type Search = {
  q?: string;
  category?: string;
  sort?: string;
  page?: string;
};

export const instant = false; // blocking route: renders at request time

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  const sp = await searchParams;
  const q = sp.q?.slice(0, 100);
  const category = sp.category;
  const sort: ProductSort = ['newest', 'price-asc', 'price-desc', 'name'].includes(sp.sort ?? '')
    ? (sp.sort as ProductSort)
    : 'newest';
  const page = Math.max(1, Number(sp.page) || 1);

  const [categories, result] = await Promise.all([
    listCategories(),
    listProducts({ q, category, sort, page }),
  ]);

  const buildQuery = (overrides: Record<string, string | undefined>) => {
    const params = new URLSearchParams();
    const merged = { q, category, sort, page: String(page), ...overrides };
    for (const [k, v] of Object.entries(merged)) {
      if (v !== undefined && v !== '' && v !== '1' && !(k === 'page' && v === '1')) {
        params.set(k, v);
      }
    }
    const s = params.toString();
    return s ? `/products?${s}` : '/products';
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-2xl font-bold text-slate-900">Products</h1>

      {/* Search + sort */}
      <form method="GET" action="/products" className="mt-4 flex flex-wrap gap-2">
        {category && <input type="hidden" name="category" value={category} />}
        <input
          type="search"
          name="q"
          defaultValue={q ?? ''}
          placeholder="Search products, SKUs…"
          maxLength={100}
          className="w-full max-w-md rounded-lg border border-slate-300 px-4 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
        />
        <select
          name="sort"
          defaultValue={sort}
          className="rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
        >
          <option value="newest">Newest</option>
          <option value="price-asc">Price: low → high</option>
          <option value="price-desc">Price: high → low</option>
          <option value="name">Name A–Z</option>
        </select>
        <button
          type="submit"
          className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          Search
        </button>
        {(q || category) && (
          <Link
            href="/products"
            className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50"
          >
            Clear
          </Link>
        )}
      </form>

      {/* Category pills */}
      <div className="mt-4 flex flex-wrap gap-2">
        <Link
          href={buildQuery({ category: undefined, page: '1' })}
          className={`rounded-full px-3 py-1.5 text-sm font-medium ${
            !category
              ? 'bg-indigo-600 text-white'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          All
        </Link>
        {categories.map((c) => (
          <Link
            key={c.id}
            href={buildQuery({ category: c.slug, page: '1' })}
            className={`rounded-full px-3 py-1.5 text-sm font-medium ${
              category === c.slug
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            {c.name}
          </Link>
        ))}
      </div>

      {/* Results */}
      <p className="mt-6 text-sm text-slate-500">
        {result.total} product{result.total === 1 ? '' : 's'} found
        {q && <> for “{q}”</>}
      </p>

      {result.items.length === 0 ? (
        <div className="mt-10 rounded-xl border border-dashed border-slate-300 p-12 text-center">
          <p className="text-4xl">🔍</p>
          <p className="mt-3 font-semibold text-slate-700">No products match your search</p>
          <p className="mt-1 text-sm text-slate-500">Try different keywords or clear filters.</p>
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {result.items.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}

      {/* Pagination */}
      {result.totalPages > 1 && (
        <nav className="mt-8 flex items-center justify-center gap-2" aria-label="Pagination">
          {page > 1 && (
            <Link
              href={buildQuery({ page: String(page - 1) })}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
            >
              ← Previous
            </Link>
          )}
          <span className="px-3 text-sm text-slate-500">
            Page {result.page} of {result.totalPages}
          </span>
          {page < result.totalPages && (
            <Link
              href={buildQuery({ page: String(page + 1) })}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
            >
              Next →
            </Link>
          )}
        </nav>
      )}
    </div>
  );
}
