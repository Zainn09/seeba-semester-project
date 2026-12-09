import type { Metadata } from 'next';
import Link from 'next/link';
import { getAdminStats } from '@/lib/queries';
import { formatCents } from '@/lib/money';

export const metadata: Metadata = { title: 'Admin Dashboard' };
export const instant = false; // blocking route: stats render at request time

export default async function AdminDashboardPage() {
  const stats = await getAdminStats();

  const cards = [
    { label: 'Products', value: String(stats.productCount), href: '/admin/products', emoji: '📦' },
    { label: 'Low stock', value: String(stats.lowStockCount), href: '/admin/inventory', emoji: '⚠️' },
    { label: 'Pending orders', value: String(stats.pendingOrders), href: '/admin/orders', emoji: '🧾' },
    { label: 'Revenue', value: formatCents(stats.totalRevenueCents), href: '/admin/orders', emoji: '💰' },
  ];

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
      <p className="mt-1 text-sm text-slate-500">Store overview — live numbers from the database.</p>

      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {cards.map((c) => (
          <Link
            key={c.label}
            href={c.href}
            className="rounded-xl border border-slate-200 bg-white p-5 transition hover:border-indigo-300 hover:shadow-sm"
          >
            <p className="text-2xl">{c.emoji}</p>
            <p className="mt-2 text-2xl font-bold text-slate-900">{c.value}</p>
            <p className="text-sm text-slate-500">{c.label}</p>
          </Link>
        ))}
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-slate-900">Low stock alerts</h2>
            <Link href="/admin/inventory" className="text-sm font-medium text-indigo-600 hover:underline">
              Manage →
            </Link>
          </div>
          {stats.lowStock.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">All products are above their thresholds. 🎉</p>
          ) : (
            <ul className="mt-3 divide-y divide-slate-100 text-sm">
              {stats.lowStock.map((p) => (
                <li key={p.id} className="flex items-center justify-between py-2.5">
                  <div>
                    <p className="font-medium text-slate-800">{p.name}</p>
                    <p className="text-xs text-slate-500">{p.sku}</p>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                      p.stockQuantity === 0
                        ? 'bg-red-50 text-red-600'
                        : 'bg-amber-50 text-amber-700'
                    }`}
                  >
                    {p.stockQuantity} / {p.lowStockThreshold}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-slate-900">Recent orders</h2>
            <Link href="/admin/orders" className="text-sm font-medium text-indigo-600 hover:underline">
              All orders →
            </Link>
          </div>
          {stats.recentOrders.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">No orders yet.</p>
          ) : (
            <ul className="mt-3 divide-y divide-slate-100 text-sm">
              {stats.recentOrders.map((o) => (
                <li key={o.id} className="flex items-center justify-between py-2.5">
                  <div>
                    <p className="font-medium text-slate-800">{o.orderNumber}</p>
                    <p className="text-xs text-slate-500">{o.customerName}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-slate-800">{formatCents(o.totalCents)}</p>
                    <p className="text-xs text-slate-500">{o.status}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
