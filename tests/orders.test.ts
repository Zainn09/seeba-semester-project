// Integration tests for order creation against the throwaway test database.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { db } from '@/lib/db';
import { createOrder, OrderError } from '@/lib/orders';

let categoryId = '';
let productId = '';
let userId = '';

beforeAll(async () => {
  const category = await db.category.create({
    data: { name: `Test Cat ${Date.now()}`, slug: `test-cat-${Date.now()}` },
  });
  categoryId = category.id;

  const user = await db.user.create({
    data: {
      email: `test-${Date.now()}@test.dev`,
      name: 'Test User',
      passwordHash: 'scrypt$16384$8$1$AAAAAAAAAAAAAAAAAAAAAA==$AAAA',
      role: 'CUSTOMER',
    },
  });
  userId = user.id;

  const product = await db.product.create({
    data: {
      name: 'Test Product',
      slug: `test-product-${Date.now()}`,
      description: 'integration test product',
      priceCents: 1500,
      sku: `TP-${Date.now()}`,
      stockQuantity: 10,
      lowStockThreshold: 2,
      categoryId,
    },
  });
  productId = product.id;
});

afterAll(async () => {
  await db.stockMovement.deleteMany({ where: { productId } });
  await db.orderItem.deleteMany({ where: { product: { categoryId } } });
  await db.order.deleteMany({ where: { userId } });
  await db.product.deleteMany({ where: { categoryId } });
  await db.category.deleteMany({ where: { id: categoryId } });
  await db.user.deleteMany({ where: { id: userId } });
  await db.$disconnect();
});

describe('createOrder', () => {
  it('rejects an empty cart', async () => {
    await expect(
      createOrder({ userId, customerName: 'T', customerEmail: 't@t.dev', items: [] })
    ).rejects.toThrowError(OrderError);
  });

  it('rejects duplicate line items', async () => {
    await expect(
      createOrder({
        userId,
        customerName: 'T',
        customerEmail: 't@t.dev',
        items: [
          { productId, quantity: 1 },
          { productId, quantity: 2 },
        ],
      })
    ).rejects.toThrowError(/Duplicate/i);
  });

  it('creates an order, decrements stock and records a movement', async () => {
    const before = await db.product.findUniqueOrThrow({ where: { id: productId } });

    const order = await createOrder({
      userId,
      customerName: 'Test User',
      customerEmail: 't@t.dev',
      items: [{ productId, quantity: 3 }],
    });

    expect(order.orderNumber.startsWith('STK-')).toBe(true);
    expect(order.totalCents).toBe(4500);

    const after = await db.product.findUniqueOrThrow({ where: { id: productId } });
    expect(after.stockQuantity).toBe(before.stockQuantity - 3);

    const movement = await db.stockMovement.findFirst({
      where: { productId, reason: 'ORDER', note: { contains: order.orderNumber } },
    });
    expect(movement).not.toBeNull();
    expect(movement?.change).toBe(-3);
  });

  it('is idempotent for the same key (no double stock deduction)', async () => {
    const key = `idem-${Date.now()}`;
    const stockBefore = (await db.product.findUniqueOrThrow({ where: { id: productId } })).stockQuantity;

    const first = await createOrder({
      userId,
      customerName: 'Test User',
      customerEmail: 't@t.dev',
      items: [{ productId, quantity: 2 }],
      idempotencyKey: key,
    });
    const second = await createOrder({
      userId,
      customerName: 'Test User',
      customerEmail: 't@t.dev',
      items: [{ productId, quantity: 2 }],
      idempotencyKey: key,
    });

    expect(second.id).toBe(first.id);
    const stockAfter = (await db.product.findUniqueOrThrow({ where: { id: productId } })).stockQuantity;
    expect(stockAfter).toBe(stockBefore - 2); // deducted exactly once
  });

  it('refuses to oversell beyond available stock', async () => {
    await expect(
      createOrder({
        userId,
        customerName: 'Test User',
        customerEmail: 't@t.dev',
        items: [{ productId, quantity: 999 }], // valid range, but far beyond stock
      })
    ).rejects.toThrowError(/Only \d+ left/);
  });
});
