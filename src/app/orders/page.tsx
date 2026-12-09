import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getOrdersForUser } from '@/lib/queries';
import { getSession } from '@/lib/session';
import { formatCents } from '@/lib/money';

export const metadata: Metadata = { title: 'My Orders' };
export const instant = false; // blocking route: renders at request time

const statusStyles: Record<string, string> = {
  PENDING: 'bg-amber-50 text-amber-700',
  PAID: 'bg-blue-50 text-blue-700',
  SHIPPED: 'bg-indigo-50 text-indigo-700',
  DELIVERED: 'bg-emerald-50 text-emerald-700',
  CANCELLED: 'bg-red-50 text-red-600',
};

export default async function OrdersPage() {
  const session = await getSession();
  if (!session) redirect('/login?next=/orders');

  const orders = await getOrdersForUser(session.uid);

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="text-2xl font-bold text-slate-900">My orders</h1>

      {orders.length === 0 ? (
        <div className="mt-8 rounded-xl border border-dashed border-slate-300 p-12 text-center">
          <p className="text-4xl">📦</p>
          <p className="mt-3 font-semibold text-slate-700">No orders yet</p>
          <Link
            href="/products"
            className="mt-4 inline-block rounded-lg bg-indigo-600 px-5 py-2.5 font-semibold text-white hover:bg-indigo-700"
          >
            Start shopping
          </Link>
        </div>
      ) : (
        <ul className="mt-6 space-y-4">
          {orders.map((o) => (
            <li key={o.id} className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <Link
                    href={`/orders/${o.orderNumber}`}
                    className="font-semibold text-slate-900 hover:text-indigo-600"
                  >
                    {o.orderNumber}
                  </Link>
                  <p className="text-xs text-slate-500">
                    {new Date(o.createdAt).toLocaleString('en-US')}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusStyles[o.status] ?? 'bg-slate-100 text-slate-600'}`}
                  >
                    {o.status}
                  </span>
                  <span className="font-bold text-slate-900">{formatCents(o.totalCents)}</span>
                </div>
              </div>
              <p className="mt-2 text-sm text-slate-600">
                {o.items.map((i) => `${i.product.name} × ${i.quantity}`).join(' · ')}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
