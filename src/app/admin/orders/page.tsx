import type { Metadata } from 'next';
import Link from 'next/link';
import { listOrders } from '@/lib/queries';
import { formatCents } from '@/lib/money';
import OrderStatusSelect from '@/components/admin/OrderStatusSelect';

export const metadata: Metadata = { title: 'Manage Orders' };
export const instant = false; // blocking route: renders at request time

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const sp = await searchParams;
  const status = sp.status && ['PENDING', 'PAID', 'SHIPPED', 'DELIVERED', 'CANCELLED'].includes(sp.status)
    ? sp.status
    : undefined;
  const orders = await listOrders(status);

  const filters = ['ALL', 'PENDING', 'PAID', 'SHIPPED', 'DELIVERED', 'CANCELLED'];

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900">Orders</h1>
      <p className="mt-1 text-sm text-slate-500">{orders.length} orders shown</p>

      <div className="mt-4 flex flex-wrap gap-2">
        {filters.map((f) => (
          <Link
            key={f}
            href={f === 'ALL' ? '/admin/orders' : `/admin/orders?status=${f}`}
            className={`rounded-full px-3 py-1.5 text-sm font-medium ${
              (f === 'ALL' && !status) || status === f
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            {f}
          </Link>
        ))}
      </div>

      <div className="mt-5 overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3">Order</th>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Items</th>
              <th className="px-4 py-3">Total</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {orders.map((o) => (
              <tr key={o.id}>
                <td className="px-4 py-3">
                  <Link
                    href={`/orders/${o.orderNumber}`}
                    className="font-medium text-indigo-600 hover:underline"
                  >
                    {o.orderNumber}
                  </Link>
                  <p className="text-xs text-slate-500">
                    {new Date(o.createdAt).toLocaleString('en-US')}
                  </p>
                </td>
                <td className="px-4 py-3">
                  <p className="font-medium text-slate-800">{o.customerName}</p>
                  <p className="text-xs text-slate-500">{o.customerEmail}</p>
                </td>
                <td className="px-4 py-3 text-xs text-slate-600">
                  {o.items.map((i) => `${i.product.name} ×${i.quantity}`).join(', ')}
                </td>
                <td className="px-4 py-3 font-semibold text-slate-900">
                  {formatCents(o.totalCents)}
                </td>
                <td className="px-4 py-3">
                  <OrderStatusSelect orderNumber={o.orderNumber} status={o.status} />
                </td>
              </tr>
            ))}
            {orders.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-slate-500">
                  No orders match this filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
