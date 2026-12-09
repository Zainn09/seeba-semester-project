// Order creation — validates against live DB state, decrements stock, and
// records stock movements inside a single transaction.
import { db } from './db';

export class OrderError extends Error {
  constructor(
    public code: string,
    message: string,
    public status: 400 | 409 | 422
  ) {
    super(message);
  }
}

export type OrderItemInput = {
  productId: string;
  quantity: number;
};

function generateOrderNumber(): string {
  const t = Date.now().toString(36).toUpperCase();
  const r = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `STK-${t}${r}`;
}

export async function createOrder(input: {
  userId: string;
  customerName: string;
  customerEmail: string;
  items: OrderItemInput[];
  idempotencyKey?: string;
}) {
  const { userId, customerName, customerEmail, items, idempotencyKey } = input;

  if (!Array.isArray(items) || items.length === 0) {
    throw new OrderError('EMPTY_CART', 'Your cart is empty', 400);
  }
  if (items.length > 50) {
    throw new OrderError('TOO_MANY_ITEMS', 'Maximum 50 line items per order', 400);
  }
  const seen = new Set<string>();
  for (const it of items) {
    if (!it || typeof it.productId !== 'string' || !Number.isInteger(it.quantity)) {
      throw new OrderError('INVALID_ITEM', 'Cart contains an invalid item', 400);
    }
    if (it.quantity < 1 || it.quantity > 999) {
      throw new OrderError('INVALID_QUANTITY', 'Quantity must be between 1 and 999', 400);
    }
    if (seen.has(it.productId)) {
      throw new OrderError('DUPLICATE_ITEM', 'Duplicate cart items are not allowed', 400);
    }
    seen.add(it.productId);
  }

  // Idempotent replay: same key → same order, no double charge of stock.
  if (idempotencyKey) {
    const existing = await db.order.findUnique({
      where: { idempotencyKey },
      include: { items: true },
    });
    if (existing) return existing;
  }

  try {
    const order = await db.$transaction(async (tx) => {
      // Re-validate every line against live stock and prices.
      let totalCents = 0;
      const validated: Array<{ productId: string; quantity: number; unitPriceCents: number; name: string }> = [];

      for (const it of items) {
        const product = await tx.product.findUnique({ where: { id: it.productId } });
        if (!product || !product.isActive) {
          throw new OrderError('PRODUCT_UNAVAILABLE', 'A product in your cart is unavailable', 422);
        }
        if (product.stockQuantity < it.quantity) {
          throw new OrderError(
            'INSUFFICIENT_STOCK',
            `Only ${product.stockQuantity} left of “${product.name}”`,
            409
          );
        }
        totalCents += product.priceCents * it.quantity;
        validated.push({
          productId: product.id,
          quantity: it.quantity,
          unitPriceCents: product.priceCents,
          name: product.name,
        });
      }

      const created = await tx.order.create({
        data: {
          orderNumber: generateOrderNumber(),
          idempotencyKey: idempotencyKey ?? null,
          status: 'PENDING',
          customerName,
          customerEmail,
          totalCents,
          userId,
          items: {
            create: validated.map((v) => ({
              productId: v.productId,
              quantity: v.quantity,
              unitPriceCents: v.unitPriceCents,
            })),
          },
        },
        include: { items: true },
      });

      for (const v of validated) {
        const updated = await tx.product.update({
          where: { id: v.productId },
          data: { stockQuantity: { decrement: v.quantity } },
        });
        if (updated.stockQuantity < 0) {
          throw new OrderError('INSUFFICIENT_STOCK', `Not enough stock for “${v.name}”`, 409);
        }
        await tx.stockMovement.create({
          data: {
            productId: v.productId,
            change: -v.quantity,
            reason: 'ORDER',
            note: `Order ${created.orderNumber}`,
            userId,
          },
        });
      }

      return created;
    });

    return order;
  } catch (err) {
    // Race on the idempotency key: another request created it first.
    if (idempotencyKey && err instanceof Error && err.message.includes('idempotencyKey')) {
      const existing = await db.order.findUnique({
        where: { idempotencyKey },
        include: { items: true },
      });
      if (existing) return existing;
    }
    throw err;
  }
}
