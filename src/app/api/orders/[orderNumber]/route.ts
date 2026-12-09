// PATCH /api/orders/[orderNumber] — update order status (admin only).
import { connection } from 'next/server';
import { requireAdmin, AuthError } from '@/lib/authz';
import { jsonError, jsonOk, requireString, ValidationError } from '@/lib/api';
import { db } from '@/lib/db';

const VALID_STATUSES = ['PENDING', 'PAID', 'SHIPPED', 'DELIVERED', 'CANCELLED'];

export async function PATCH(request: Request, ctx: { params: Promise<{ orderNumber: string }> }) {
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
    const { orderNumber } = await ctx.params;
    const status = requireString(body.status, 'status');
    if (!VALID_STATUSES.includes(status)) {
      throw new ValidationError('status', `status must be one of: ${VALID_STATUSES.join(', ')}`);
    }

    const existing = await db.order.findUnique({ where: { orderNumber } });
    if (!existing) return jsonError(404, 'NOT_FOUND', 'Order not found');

    // Cancelling an order returns its stock to inventory.
    if (status === 'CANCELLED' && existing.status !== 'CANCELLED') {
      const items = await db.orderItem.findMany({ where: { orderId: existing.id } });
      await db.$transaction([
        db.order.update({ where: { id: existing.id }, data: { status } }),
        ...items.map((i) =>
          db.product.update({
            where: { id: i.productId },
            data: { stockQuantity: { increment: i.quantity } },
          })
        ),
        ...items.map((i) =>
          db.stockMovement.create({
            data: {
              productId: i.productId,
              change: i.quantity,
              reason: 'RETURN',
              note: `Order ${orderNumber} cancelled`,
            },
          })
        ),
      ]);
    } else {
      await db.order.update({ where: { id: existing.id }, data: { status } });
    }

    const order = await db.order.findUnique({
      where: { id: existing.id },
      include: { items: true },
    });
    return jsonOk({ order });
  } catch (err) {
    if (err instanceof ValidationError) return jsonError(400, 'VALIDATION', err.message);
    console.error('[api/orders/:orderNumber] update failed', err);
    return jsonError(500, 'INTERNAL_ERROR', 'Could not update order');
  }
}
