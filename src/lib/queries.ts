// Storefront + admin data queries.
// Every helper calls connection() so rendering happens at request time
// (Cache Components would otherwise prerender DB reads at build time).
import { connection } from 'next/server';
import { db } from './db';
import type { Prisma } from '@prisma/client';

export const PRODUCTS_PER_PAGE = 12;

export type ProductSort = 'newest' | 'price-asc' | 'price-desc' | 'name';

export type ProductListParams = {
  q?: string;
  category?: string;
  sort?: ProductSort;
  page?: number;
};

const sortOrder: Record<ProductSort, Prisma.ProductOrderByWithRelationInput> = {
  newest: { createdAt: 'desc' },
  'price-asc': { priceCents: 'asc' },
  'price-desc': { priceCents: 'desc' },
  name: { name: 'asc' },
};

export async function listCategories() {
  await connection();
  return db.category.findMany({ orderBy: { name: 'asc' } });
}

export async function listProducts(params: ProductListParams = {}) {
  await connection();
  const { q, category, sort = 'newest', page = 1 } = params;

  const where: Prisma.ProductWhereInput = {
    isActive: true,
    ...(q
      ? {
          OR: [
            { name: { contains: q } },
            { description: { contains: q } },
            { sku: { contains: q } },
          ],
        }
      : {}),
    ...(category ? { category: { slug: category } } : {}),
  };

  const [items, total] = await Promise.all([
    db.product.findMany({
      where,
      include: { category: { select: { name: true, slug: true } } },
      orderBy: sortOrder[sort] ?? sortOrder.newest,
      take: PRODUCTS_PER_PAGE,
      skip: (page - 1) * PRODUCTS_PER_PAGE,
    }),
    db.product.count({ where }),
  ]);

  return {
    items,
    total,
    page,
    totalPages: Math.max(1, Math.ceil(total / PRODUCTS_PER_PAGE)),
  };
}

export async function getProductBySlug(slug: string) {
  await connection();
  return db.product.findUnique({
    where: { slug },
    include: { category: true },
  });
}

export async function getHomeData() {
  await connection();
  const [featured, categories, productCount] = await Promise.all([
    db.product.findMany({
      where: { isActive: true },
      include: { category: { select: { name: true, slug: true } } },
      orderBy: { createdAt: 'desc' },
      take: 8,
    }),
    db.category.findMany({ orderBy: { name: 'asc' } }),
    db.product.count({ where: { isActive: true } }),
  ]);
  return { featured, categories, productCount };
}

// ---------- Admin ----------

export async function getAdminStats() {
  await connection();
  const [productCount, allProducts, pendingOrders, revenue, recentOrders, categoryCount] =
    await Promise.all([
      db.product.count(),
      db.product.findMany({
        select: {
          id: true,
          name: true,
          sku: true,
          stockQuantity: true,
          lowStockThreshold: true,
        },
        orderBy: { stockQuantity: 'asc' },
      }),
      db.order.count({ where: { status: 'PENDING' } }),
      db.order.aggregate({ _sum: { totalCents: true }, where: { status: { not: 'CANCELLED' } } }),
      db.order.findMany({ orderBy: { createdAt: 'desc' }, take: 5 }),
      db.category.count(),
    ]);
  const lowStock = allProducts
    .filter((p) => p.stockQuantity <= p.lowStockThreshold)
    .slice(0, 10);
  return {
    productCount,
    lowStockCount: lowStock.length,
    lowStock,
    pendingOrders,
    totalRevenueCents: revenue._sum.totalCents ?? 0,
    recentOrders,
    categoryCount,
  };
}

export async function listAllProducts(adminSearch?: string) {
  await connection();
  return db.product.findMany({
    where: adminSearch
      ? {
          OR: [
            { name: { contains: adminSearch } },
            { sku: { contains: adminSearch } },
          ],
        }
      : {},
    include: { category: { select: { name: true } } },
    orderBy: { updatedAt: 'desc' },
  });
}

export async function listOrders(status?: string) {
  await connection();
  return db.order.findMany({
    where: status ? { status } : {},
    include: { items: { include: { product: { select: { name: true, slug: true } } } } },
    orderBy: { createdAt: 'desc' },
    take: 100,
  });
}

export async function listStockMovements(productId?: string) {
  await connection();
  return db.stockMovement.findMany({
    where: productId ? { productId } : {},
    include: {
      product: { select: { name: true, sku: true } },
      user: { select: { name: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: 100,
  });
}

export async function listLowStockProducts() {
  await connection();
  const products = await db.product.findMany({
    include: { category: { select: { name: true } } },
    orderBy: { stockQuantity: 'asc' },
  });
  return products.filter((p) => p.stockQuantity <= p.lowStockThreshold);
}

export async function getOrdersForUser(userId: string) {
  await connection();
  return db.order.findMany({
    where: { userId },
    include: { items: { include: { product: { select: { name: true, slug: true } } } } },
    orderBy: { createdAt: 'desc' },
  });
}
