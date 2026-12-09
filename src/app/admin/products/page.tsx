import type { Metadata } from 'next';
import Link from 'next/link';
import { listAllProducts } from '@/lib/queries';
import ProductTable from '@/components/admin/ProductTable';

export const metadata: Metadata = { title: 'Manage Products' };
export const instant = false; // blocking route: renders at request time

export default async function AdminProductsPage() {
  const products = await listAllProducts();

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Products</h1>
          <p className="mt-1 text-sm text-slate-500">{products.length} products in the catalog</p>
        </div>
        <Link
          href="/admin/products/new"
          className="rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          + New product
        </Link>
      </div>
      <div className="mt-6">
        <ProductTable products={products} />
      </div>
    </div>
  );
}
