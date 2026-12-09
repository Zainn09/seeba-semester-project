// GET /api/products/[id] — fetch one product by id or ?slug=.
import { db } from '@/lib/db';
import { connection } from 'next/server';
import { jsonError, jsonOk, ValidationError } from '@/lib/api';
import { requireAdmin, AuthError } from '@/lib/authz';
import { validateProductInput } from '@/lib/validate-product';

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

// PATCH /api/products/[id] — update a product (admin only).
export async function PATCH(request: Request, ctx: { params: Promise<{ id: string }> }) {
  await connection();
  try {
    await requireAdmin();
  } catch (err) {
    if (err instanceof AuthError) return jsonError(err.status, 'FORBIDDEN', err.message);
    return jsonError(500, 'INTERNAL_ERROR', 'Authorization check failed');
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return jsonError(400, 'BAD_JSON', 'Request body must be valid JSON');
  }

  try {
    const { id } = await ctx.params;
    const existing = await db.product.findUnique({ where: { id } });
    if (!existing) return jsonError(404, 'NOT_FOUND', 'Product not found');

    // Partial update: only apply fields present in the body.
    // Price may arrive as `priceCents` (int) or `price` (dollar string).
    const merged: Record<string, unknown> = {
      name: body.name ?? existing.name,
      slug: body.slug ?? existing.slug,
      description: body.description ?? existing.description,
      priceCents:
        body.priceCents !== undefined
          ? body.priceCents
          : body.price !== undefined
            ? undefined
            : existing.priceCents,
      sku: body.sku ?? existing.sku,
      imageUrl: body.imageUrl !== undefined ? body.imageUrl : existing.imageUrl,
      stockQuantity: body.stockQuantity ?? existing.stockQuantity,
      lowStockThreshold: body.lowStockThreshold ?? existing.lowStockThreshold,
      isActive: typeof body.isActive === 'boolean' ? body.isActive : existing.isActive,
      categoryId: body.categoryId ?? existing.categoryId,
      price: body.price,
    };
    const input = validateProductInput(merged);

    const category = await db.category.findUnique({ where: { id: input.categoryId } });
    if (!category) return jsonError(400, 'VALIDATION', 'Unknown category');

    const product = await db.product.update({ where: { id }, data: input });
    return jsonOk({ product });
  } catch (err) {
    if (err instanceof ValidationError) return jsonError(400, 'VALIDATION', err.message);
    if (err && typeof err === 'object' && 'code' in err && String((err as { code: unknown }).code) === 'P2002') {
      return jsonError(409, 'DUPLICATE', 'A product with this slug or SKU already exists');
    }
    console.error('[api/products] update failed', err);
    return jsonError(500, 'INTERNAL_ERROR', 'Could not update product');
  }
}

// DELETE /api/products/[id] — soft-delete: deactivates the product (admin only).
export async function DELETE(request: Request, ctx: { params: Promise<{ id: string }> }) {
  await connection();
  try {
    await requireAdmin();
  } catch (err) {
    if (err instanceof AuthError) return jsonError(err.status, 'FORBIDDEN', err.message);
    return jsonError(500, 'INTERNAL_ERROR', 'Authorization check failed');
  }

  try {
    const { id } = await ctx.params;
    const existing = await db.product.findUnique({ where: { id } });
    if (!existing) return jsonError(404, 'NOT_FOUND', 'Product not found');
    const product = await db.product.update({ where: { id }, data: { isActive: false } });
    return jsonOk({ product });
  } catch (err) {
    console.error('[api/products] delete failed', err);
    return jsonError(500, 'INTERNAL_ERROR', 'Could not deactivate product');
  }
}
