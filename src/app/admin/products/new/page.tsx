import type { Metadata } from 'next';
import { listCategories } from '@/lib/queries';
import ProductForm from '@/components/admin/ProductForm';

export const metadata: Metadata = { title: 'New Product' };
export const instant = false; // blocking route: renders at request time

export default async function NewProductPage() {
  const categories = await listCategories();
  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900">New product</h1>
      <p className="mt-1 text-sm text-slate-500">Add a product to the storefront.</p>
      <div className="mt-6">
        <ProductForm categories={categories} />
      </div>
    </div>
  );
}
