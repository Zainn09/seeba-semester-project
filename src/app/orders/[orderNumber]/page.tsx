import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { db } from '@/lib/db';
import { getSession } from '@/lib/session';
import { formatCents } from '@/lib/money';

export const metadata: Metadata = { title: 'Order' };
export const instant = false; // blocking route: renders at request time

const statusStyles: Record<string, string> = {
  PENDING: 'bg-amber-50 text-amber-700',
  PAID: 'bg-blue-50 text-blue-700',
  SHIPPED: 'bg-indigo-50 text-indigo-700',
  DELIVERED: 'bg-emerald-50 text-emerald-700',
  CANCELLED: 'bg-red-50 text-red-600',
};

export default async function OrderDetailPage({
  params,
}: {
  params: Promise<{ orderNumber: string }>;
}) {
  const { orderNumber } = await params;
  const session = await getSession();
  if (!session) redirect(`/login?next=/orders/${orderNumber}`);

  const order = await db.order.findUnique({
    where: { orderNumber },
    include: { items: { include: { product: { select: { name: true, slug: true } } } } },
  });
  if (!order) notFound();
  // Only the owner (or an admin) may view the order.
  if (order.userId !== session.uid && session.role !== 'ADMIN') notFound();

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <nav className="text-sm text-slate-500">
        <Link href="/orders" className="hover:text-indigo-600">
          My Orders
        </Link>{' '}
        / <span className="text-slate-700">{order.orderNumber}</span>
      </nav>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-slate-900">{order.orderNumber}</h1>
        <span
          className={`rounded-full px-3 py-1 text-sm font-semibold ${statusStyles[order.status] ?? 'bg-slate-100 text-slate-600'}`}
        >
          {order.status}
        </span>
      </div>
      <p className="mt-1 text-sm text-slate-500">
        Placed {new Date(order.createdAt).toLocaleString('en-US')} · {order.customerName} (
        {order.customerEmail})
      </p>

      <div className="mt-6 rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="font-bold text-slate-900">Items</h2>
        <ul className="mt-3 divide-y divide-slate-100">
          {order.items.map((i) => (
            <li key={i.id} className="flex items-center justify-between py-3 text-sm">
              <div>
                <Link
                  href={`/products/${i.product.slug}`}
                  className="font-medium text-slate-800 hover:text-indigo-600"
                >
                  {i.product.name}
                </Link>
                <p className="text-slate-500">
                  {formatCents(i.unitPriceCents)} × {i.quantity}
                </p>
              </div>
              <span className="font-semibold text-slate-900">
                {formatCents(i.unitPriceCents * i.quantity)}
              </span>
            </li>
          ))}
        </ul>
        <div className="mt-4 flex justify-between border-t border-slate-200 pt-4 text-base font-bold text-slate-900">
          <span>Total</span>
          <span>{formatCents(order.totalCents)}</span>
        </div>
      </div>

      <p className="mt-4 rounded-lg bg-slate-50 px-4 py-3 text-sm text-slate-600">
        Questions about this order? Contact support with your order number.
      </p>
    </div>
  );
}
