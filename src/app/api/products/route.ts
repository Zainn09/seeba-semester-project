// GET /api/products — public product catalog with search, filter, sort, pagination.
import { listProducts, type ProductSort } from '@/lib/queries';
import { connection } from 'next/server';
import { jsonError, jsonOk } from '@/lib/api';

const VALID_SORTS: ProductSort[] = ['newest', 'price-asc', 'price-desc', 'name'];

export async function GET(request: Request) {
  await connection();
  try {
    const url = new URL(request.url);
    const q = url.searchParams.get('q') ?? undefined;
    const category = url.searchParams.get('category') ?? undefined;
    const sortParam = url.searchParams.get('sort') as ProductSort | null;
    const sort = sortParam && VALID_SORTS.includes(sortParam) ? sortParam : 'newest';
    const page = Math.max(1, Number(url.searchParams.get('page') ?? 1) || 1);

    const result = await listProducts({ q, category, sort, page });

    return jsonOk({
      items: result.items.map((p) => ({
        id: p.id,
        name: p.name,
        slug: p.slug,
        description: p.description,
        priceCents: p.priceCents,
        sku: p.sku,
        imageUrl: p.imageUrl,
        stockQuantity: p.stockQuantity,
        inStock: p.stockQuantity > 0,
        category: p.category,
        createdAt: p.createdAt,
      })),
      total: result.total,
      page: result.page,
      totalPages: result.totalPages,
    });
  } catch (err) {
    console.error('[api/products] list failed', err);
    return jsonError(500, 'INTERNAL_ERROR', 'Failed to load products');
  }
}
