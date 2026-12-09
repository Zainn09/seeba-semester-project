// GET  /api/products — public product catalog with search, filter, sort, pagination.
// POST /api/products — create a product (admin only).
import { listProducts, type ProductSort } from '@/lib/queries';
import { connection } from 'next/server';
import { jsonError, jsonOk, rateLimit, ValidationError, clientKey } from '@/lib/api';
import { requireAdmin, AuthError } from '@/lib/authz';
import { validateProductInput } from '@/lib/validate-product';
import { db } from '@/lib/db';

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

export async function POST(request: Request) {
  await connection();
  try {
    await requireAdmin();
  } catch (err) {
    if (err instanceof AuthError) return jsonError(err.status, 'FORBIDDEN', err.message);
    return jsonError(500, 'INTERNAL_ERROR', 'Authorization check failed');
  }

  const key = await clientKey(request);
  if (!rateLimit(`product-write:${key}`, 30)) {
    return jsonError(429, 'RATE_LIMITED', 'Too many requests, try again in a minute');
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return jsonError(400, 'BAD_JSON', 'Request body must be valid JSON');
  }

  try {
    const input = validateProductInput(body);
    const category = await db.category.findUnique({ where: { id: input.categoryId } });
    if (!category) return jsonError(400, 'VALIDATION', 'Unknown category');

    const product = await db.product.create({ data: input });
    return jsonOk({ product }, 201);
  } catch (err) {
    if (err instanceof ValidationError) return jsonError(400, 'VALIDATION', err.message);
    if (err && typeof err === 'object' && 'code' in err && String((err as { code: unknown }).code) === 'P2002') {
      return jsonError(409, 'DUPLICATE', 'A product with this slug or SKU already exists');
    }
    console.error('[api/products] create failed', err);
    return jsonError(500, 'INTERNAL_ERROR', 'Could not create product');
  }
}
