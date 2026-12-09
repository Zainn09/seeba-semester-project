// seed.ts — loads demo categories, products, users, orders, and stock movements.
// Idempotent: safe to run multiple times (upserts on unique keys).
import { db } from '../src/lib/db.ts';
import { hashPassword } from '../src/lib/password.ts';

const categories = [
  { name: 'Electronics', slug: 'electronics' },
  { name: 'Home & Kitchen', slug: 'home-kitchen' },
  { name: 'Clothing', slug: 'clothing' },
  { name: 'Sports & Outdoors', slug: 'sports-outdoors' },
  { name: 'Books', slug: 'books' },
];

type ProductSeed = {
  name: string;
  slug: string;
  category: string;
  price: number; // dollars, converted to cents
  sku: string;
  stock: number;
  threshold: number;
  description: string;
};

const products: ProductSeed[] = [
  { name: 'Wireless Bluetooth Headphones', slug: 'wireless-bluetooth-headphones', category: 'electronics', price: 49.99, sku: 'EL-1001', stock: 42, threshold: 10, description: 'Over-ear wireless headphones with 30-hour battery life, noise isolation, and USB-C fast charging.' },
  { name: 'Mechanical Keyboard RGB', slug: 'mechanical-keyboard-rgb', category: 'electronics', price: 79.5, sku: 'EL-1002', stock: 18, threshold: 5, description: 'Tenkeyless mechanical keyboard with hot-swappable switches and per-key RGB lighting.' },
  { name: '27-inch IPS Monitor', slug: '27-inch-ips-monitor', category: 'electronics', price: 189.0, sku: 'EL-1003', stock: 7, threshold: 4, description: 'QHD 27-inch IPS display with 75Hz refresh rate and thin bezels — great for coding and design.' },
  { name: 'USB-C Hub 7-in-1', slug: 'usb-c-hub-7-in-1', category: 'electronics', price: 34.99, sku: 'EL-1004', stock: 60, threshold: 15, description: 'HDMI, USB 3.0, SD card, and 100W PD passthrough in an aluminium shell.' },
  { name: 'Stainless Steel Water Bottle', slug: 'stainless-steel-water-bottle', category: 'sports-outdoors', price: 19.99, sku: 'SP-2001', stock: 120, threshold: 20, description: 'Double-wall insulated 750ml bottle — keeps drinks cold for 24 hours.' },
  { name: 'Yoga Mat 6mm', slug: 'yoga-mat-6mm', category: 'sports-outdoors', price: 24.5, sku: 'SP-2002', stock: 35, threshold: 10, description: 'Non-slip TPE yoga mat with alignment lines and carrying strap.' },
  { name: 'Camping Lantern LED', slug: 'camping-lantern-led', category: 'sports-outdoors', price: 15.75, sku: 'SP-2003', stock: 3, threshold: 8, description: 'Rechargeable 400-lumen lantern with red SOS mode — runs 40 hours on low.' },
  { name: 'Cast Iron Skillet 12in', slug: 'cast-iron-skillet-12in', category: 'home-kitchen', price: 32.0, sku: 'HK-3001', stock: 25, threshold: 6, description: 'Pre-seasoned cast iron skillet, oven safe to 260°C, works on all cooktops.' },
  { name: 'Chef Knife 8in', slug: 'chef-knife-8in', category: 'home-kitchen', price: 45.99, sku: 'HK-3002', stock: 14, threshold: 5, description: 'High-carbon stainless steel chef knife with ergonomic pakkawood handle.' },
  { name: 'French Press Coffee Maker', slug: 'french-press-coffee-maker', category: 'home-kitchen', price: 22.25, sku: 'HK-3003', stock: 0, threshold: 5, description: '1L borosilicate glass French press with stainless steel filter — makes 8 cups.' },
  { name: 'Cotton Classic T-Shirt', slug: 'cotton-classic-t-shirt', category: 'clothing', price: 14.99, sku: 'CL-4001', stock: 200, threshold: 30, description: '100% combed cotton crew neck tee, pre-shrunk, available in everyday colours.' },
  { name: 'Hooded Sweatshirt', slug: 'hooded-sweatshirt', category: 'clothing', price: 39.0, sku: 'CL-4002', stock: 48, threshold: 12, description: 'Midweight fleece hoodie with kangaroo pocket and adjustable drawstring.' },
  { name: 'Running Shoes Flex', slug: 'running-shoes-flex', category: 'clothing', price: 64.95, sku: 'CL-4003', stock: 9, threshold: 6, description: 'Lightweight running shoes with breathable mesh upper and cushioned midsole.' },
  { name: 'Clean Code (Paperback)', slug: 'clean-code-paperback', category: 'books', price: 36.5, sku: 'BK-5001', stock: 30, threshold: 8, description: 'Robert C. Martin — a handbook of agile software craftsmanship.' },
  { name: 'The Pragmatic Programmer', slug: 'the-pragmatic-programmer', category: 'books', price: 42.0, sku: 'BK-5002', stock: 12, threshold: 6, description: 'Hunt & Thomas — your journey to mastery, 20th anniversary edition.' },
];

async function main() {
  console.log('Seeding categories…');
  const catId = new Map<string, string>();
  for (const c of categories) {
    const row = await db.category.upsert({
      where: { slug: c.slug },
      create: c,
      update: {},
    });
    catId.set(c.slug, row.id);
  }

  console.log('Seeding products…');
  const productId = new Map<string, string>();
  for (const p of products) {
    const row = await db.product.upsert({
      where: { slug: p.slug },
      create: {
        name: p.name,
        slug: p.slug,
        description: p.description,
        priceCents: Math.round(p.price * 100),
        sku: p.sku,
        stockQuantity: p.stock,
        lowStockThreshold: p.threshold,
        categoryId: catId.get(p.category)!,
      },
      update: {},
    });
    productId.set(p.slug, row.id);
  }

  console.log('Seeding users…');
  const admin = await db.user.upsert({
    where: { email: 'admin@stocky.dev' },
    create: {
      email: 'admin@stocky.dev',
      name: 'Store Admin',
      passwordHash: await hashPassword('admin1234'),
      role: 'ADMIN',
    },
    update: {},
  });
  await db.user.upsert({
    where: { email: 'customer@stocky.dev' },
    create: {
      email: 'customer@stocky.dev',
      name: 'Demo Customer',
      passwordHash: await hashPassword('customer123'),
      role: 'CUSTOMER',
    },
    update: {},
  });

  console.log('Seeding a demo order…');
  const existingOrder = await db.order.findUnique({ where: { orderNumber: 'STK-1001' } });
  if (!existingOrder) {
    const headphone = productId.get('wireless-bluetooth-headphones')!;
    const bottle = productId.get('stainless-steel-water-bottle')!;
    await db.order.create({
      data: {
        orderNumber: 'STK-1001',
        status: 'DELIVERED',
        customerName: 'Demo Customer',
        customerEmail: 'customer@stocky.dev',
        totalCents: 49.99 * 100 + 19.99 * 100,
        userId: admin.id,
        items: {
          create: [
            { productId: headphone, quantity: 1, unitPriceCents: 4999 },
            { productId: bottle, quantity: 1, unitPriceCents: 1999 },
          ],
        },
      },
    });
  }

  console.log('Seeding stock movements…');
  const moveCount = await db.stockMovement.count();
  if (moveCount === 0) {
    const targets: Array<[string, number, string, string]> = [
      ['wireless-bluetooth-headphones', 50, 'RESTOCK', 'Initial warehouse intake'],
      ['wireless-bluetooth-headphones', -8, 'ORDER', 'Order STK-1001 and earlier sales'],
      ['camping-lantern-led', 10, 'RESTOCK', 'Initial warehouse intake'],
      ['camping-lantern-led', -7, 'ORDER', 'Recent orders'],
      ['french-press-coffee-maker', 15, 'RESTOCK', 'Initial warehouse intake'],
      ['french-press-coffee-maker', -15, 'ORDER', 'Sold out — restock pending'],
      ['27-inch-ips-monitor', 11, 'RESTOCK', 'Initial warehouse intake'],
      ['27-inch-ips-monitor', -4, 'ORDER', 'Recent orders'],
    ];
    for (const [slug, change, reason, note] of targets) {
      const id = productId.get(slug);
      if (!id) continue;
      await db.stockMovement.create({
        data: { productId: id, change, reason, note, userId: admin.id },
      });
    }
  }

  const [cats, prods, users, orders] = await Promise.all([
    db.category.count(),
    db.product.count(),
    db.user.count(),
    db.order.count(),
  ]);
  console.log(`✔ Seed complete — ${cats} categories, ${prods} products, ${users} users, ${orders} orders.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
