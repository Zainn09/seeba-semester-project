import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { db } from '@/lib/db';
import { listCategories } from '@/lib/queries';
import ProductForm from '@/components/admin/ProductForm';

export const metadata: Metadata = { title: 'Edit Product' };
export const instant = false; // blocking route: renders at request time

export default async function EditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [product, categories] = await Promise.all([
    db.product.findUnique({ where: { id } }),
    listCategories(),
  ]);
  if (!product) notFound();

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900">Edit product</h1>
      <p className="mt-1 text-sm text-slate-500">{product.name}</p>
      <div className="mt-6">
        <ProductForm
          categories={categories}
          product={{
            id: product.id,
            name: product.name,
            slug: product.slug,
            description: product.description,
            price: (product.priceCents / 100).toFixed(2),
            sku: product.sku,
            imageUrl: product.imageUrl ?? '',
            stockQuantity: product.stockQuantity,
            lowStockThreshold: product.lowStockThreshold,
            isActive: product.isActive,
            categoryId: product.categoryId,
          }}
        />
      </div>
    </div>
  );
}
