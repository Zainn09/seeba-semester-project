// POST /api/inventory/adjust — record a stock adjustment (admin only).
// { productId, change, reason, note } — change can be positive (restock)
// or negative (damage/return-out); stock can never go below zero.
import { connection } from 'next/server';
import { requireAdmin, AuthError } from '@/lib/authz';
import { clientKey, jsonError, jsonOk, rateLimit, requireInt, requireString, ValidationError } from '@/lib/api';
import { db } from '@/lib/db';

const ALLOWED_REASONS = ['RESTOCK', 'ADJUSTMENT', 'DAMAGE', 'RETURN', 'PURCHASE'];

export async function POST(request: Request) {
  await connection();
  try {
    const admin = await requireAdmin();

    const key = await clientKey(request);
    if (!rateLimit(`inventory:${key}`, 30)) {
      return jsonError(429, 'RATE_LIMITED', 'Too many requests, try again in a minute');
    }

    let body: Record<string, unknown>;
    try {
      body = (await request.json()) as Record<string, unknown>;
    } catch {
      return jsonError(400, 'BAD_JSON', 'Request body must be valid JSON');
    }

    try {
      const productId = requireString(body.productId, 'productId');
      const change = requireInt(body.change, 'change', -1_000_000, 1_000_000);
      if (change === 0) throw new ValidationError('change', 'change cannot be zero');
      const reason = requireString(body.reason, 'reason');
      if (!ALLOWED_REASONS.includes(reason)) {
        throw new ValidationError('reason', `reason must be one of: ${ALLOWED_REASONS.join(', ')}`);
      }
      const note = typeof body.note === 'string' ? body.note.trim().slice(0, 500) : '';

      const product = await db.product.findUnique({ where: { id: productId } });
      if (!product) return jsonError(404, 'NOT_FOUND', 'Product not found');
      if (product.stockQuantity + change < 0) {
        return jsonError(
          409,
          'INSUFFICIENT_STOCK',
          `Adjustment would make stock negative (current: ${product.stockQuantity})`
        );
      }

      const [updated] = await db.$transaction([
        db.product.update({
          where: { id: productId },
          data: { stockQuantity: { increment: change } },
        }),
        db.stockMovement.create({
          data: { productId, change, reason, note, userId: admin.uid },
        }),
      ]);

      return jsonOk({ product: updated });
    } catch (err) {
      if (err instanceof ValidationError) return jsonError(400, 'VALIDATION', err.message);
      console.error('[api/inventory/adjust] failed', err);
      return jsonError(500, 'INTERNAL_ERROR', 'Could not adjust stock');
    }
  } catch (err) {
    if (err instanceof AuthError) return jsonError(err.status, 'FORBIDDEN', err.message);
    console.error('[api/inventory/adjust] auth failed', err);
    return jsonError(500, 'INTERNAL_ERROR', 'Authorization check failed');
  }
}
