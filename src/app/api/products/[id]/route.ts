// GET /api/products/[id] — fetch one product by id or ?slug=.
import { db } from '@/lib/db';
import { connection } from 'next/server';
import { jsonError, jsonOk } from '@/lib/api';

export async function GET(request: Request, ctx: { params: Promise<{ id: string }> }) {
  await connection();
  try {
    const { id } = await ctx.params;
    const url = new URL(request.url);
    const slug = url.searchParams.get('slug');

    const product = slug
      ? await db.product.findUnique({ where: { slug }, include: { category: true } })
      : await db.product.findUnique({ where: { id }, include: { category: true } });

    if (!product) return jsonError(404, 'NOT_FOUND', 'Product not found');

    return jsonOk({
      id: product.id,
      name: product.name,
      slug: product.slug,
      description: product.description,
      priceCents: product.priceCents,
      sku: product.sku,
      imageUrl: product.imageUrl,
      stockQuantity: product.stockQuantity,
      lowStockThreshold: product.lowStockThreshold,
      isActive: product.isActive,
      inStock: product.stockQuantity > 0,
      category: product.category,
      createdAt: product.createdAt,
      updatedAt: product.updatedAt,
    });
  } catch (err) {
    console.error('[api/products/:id] get failed', err);
    return jsonError(500, 'INTERNAL_ERROR', 'Failed to load product');
  }
}
