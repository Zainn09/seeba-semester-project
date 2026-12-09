// POST /api/orders — create an order from the cart (logged-in users only).
// GET  /api/orders — list the current user's orders.
import { connection } from 'next/server';
import { AuthError, getUserById } from '@/lib/auth-service';
import { createOrder, OrderError } from '@/lib/orders';
import { getSession } from '@/lib/session';
import { clientKey, jsonError, jsonOk, rateLimit, requireString } from '@/lib/api';
import { db } from '@/lib/db';

async function requireSessionUser() {
  const session = await getSession();
  if (!session) throw new AuthError('UNAUTHORIZED', 'You must be logged in to order', 401);
  const user = await getUserById(session.uid);
  if (!user) throw new AuthError('UNAUTHORIZED', 'Account no longer exists', 401);
  return user;
}

export async function POST(request: Request) {
  await connection();
  const key = await clientKey(request);
  if (!rateLimit(`order:${key}`, 5)) {
    return jsonError(429, 'RATE_LIMITED', 'Too many orders, try again in a minute');
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return jsonError(400, 'BAD_JSON', 'Request body must be valid JSON');
  }

  try {
    const user = await requireSessionUser();
    const customerName = requireString(body.customerName, 'customerName', { min: 2, max: 80 });
    const customerEmail = requireString(body.customerEmail, 'customerEmail', {
      min: 5,
      max: 254,
      pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    });
    const items = Array.isArray(body.items)
      ? (body.items as Array<{ productId?: unknown; quantity?: unknown }>).map((i) => ({
          productId: String(i?.productId ?? ''),
          quantity: Number(i?.quantity),
        }))
      : [];

    const idempotencyKey =
      request.headers.get('idempotency-key')?.slice(0, 128) ||
      (typeof body.idempotencyKey === 'string' ? body.idempotencyKey.slice(0, 128) : undefined);

    const order = await createOrder({
      userId: user.id,
      customerName,
      customerEmail,
      items,
      idempotencyKey,
    });

    return jsonOk(
      {
        order: {
          id: order.id,
          orderNumber: order.orderNumber,
          status: order.status,
          totalCents: order.totalCents,
          createdAt: order.createdAt,
          items: order.items,
        },
      },
      201
    );
  } catch (err) {
    if (err instanceof OrderError) return jsonError(err.status, err.code, err.message);
    if (err instanceof AuthError) return jsonError(err.status, 'UNAUTHORIZED', err.message);
    if (err && typeof err === 'object' && 'code' in err && 'meta' in err) {
      // Prisma validation/constraint error — don't leak details.
      console.error('[api/orders] db error', err);
      return jsonError(500, 'INTERNAL_ERROR', 'Could not create order');
    }
    console.error('[api/orders] failed', err);
    return jsonError(500, 'INTERNAL_ERROR', 'Could not create order');
  }
}

export async function GET() {
  await connection();
  try {
    const session = await getSession();
    if (!session) return jsonError(401, 'UNAUTHORIZED', 'You must be logged in');
    const orders = await db.order.findMany({
      where: { userId: session.uid },
      include: { items: { include: { product: { select: { name: true, slug: true } } } } },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    return jsonOk({ orders });
  } catch (err) {
    console.error('[api/orders] list failed', err);
    return jsonError(500, 'INTERNAL_ERROR', 'Failed to load orders');
  }
}
