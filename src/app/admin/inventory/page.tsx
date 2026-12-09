import type { Metadata } from 'next';
import { connection } from 'next/server';
import { listLowStockProducts, listStockMovements } from '@/lib/queries';
import { db } from '@/lib/db';
import AdjustStockForm from '@/components/admin/AdjustStockForm';

export const metadata: Metadata = { title: 'Inventory' };
export const instant = false; // blocking route: renders at request time

const reasonStyles: Record<string, string> = {
  RESTOCK: 'bg-emerald-50 text-emerald-700',
  ORDER: 'bg-blue-50 text-blue-700',
  ADJUSTMENT: 'bg-slate-100 text-slate-600',
  DAMAGE: 'bg-red-50 text-red-600',
  RETURN: 'bg-amber-50 text-amber-700',
  PURCHASE: 'bg-indigo-50 text-indigo-700',
};

export default async function AdminInventoryPage() {
  await connection();
  const [lowStock, movements, products] = await Promise.all([
    listLowStockProducts(),
    listStockMovements(),
    db.product.findMany({
      select: { id: true, name: true, sku: true, stockQuantity: true },
      orderBy: { name: 'asc' },
    }),
  ]);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Inventory</h1>
        <p className="mt-1 text-sm text-slate-500">
          Adjust stock levels and audit every movement.
        </p>
      </div>

      {/* Low stock alerts */}
      <section className="rounded-xl border border-amber-200 bg-amber-50 p-5">
        <h2 className="font-bold text-amber-900">
          ⚠️ Low stock ({lowStock.length})
        </h2>
        {lowStock.length === 0 ? (
          <p className="mt-2 text-sm text-amber-800">Everything is above its threshold.</p>
        ) : (
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {lowStock.map((p) => (
              <li
                key={p.id}
                className="flex items-center justify-between rounded-lg bg-white px-4 py-2.5 text-sm"
              >
                <div>
                  <p className="font-medium text-slate-800">{p.name}</p>
                  <p className="text-xs text-slate-500">{p.sku}</p>
                </div>
                <span
                  className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                    p.stockQuantity === 0 ? 'bg-red-50 text-red-600' : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {p.stockQuantity} / {p.lowStockThreshold}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Adjustment form */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="font-bold text-slate-900">Adjust stock</h2>
        <p className="mt-1 text-sm text-slate-500">
          Every adjustment is logged with your name and a note.
        </p>
        <div className="mt-4">
          <AdjustStockForm products={products} />
        </div>
      </section>

      {/* Movement log */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="font-bold text-slate-900">Movement log</h2>
        <p className="mt-1 text-sm text-slate-500">Last {movements.length} stock movements.</p>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-3 py-2">When</th>
                <th className="px-3 py-2">Product</th>
                <th className="px-3 py-2">Change</th>
                <th className="px-3 py-2">Reason</th>
                <th className="px-3 py-2">Note</th>
                <th className="px-3 py-2">By</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {movements.map((m) => (
                <tr key={m.id}>
                  <td className="px-3 py-2.5 text-xs text-slate-500">
                    {new Date(m.createdAt).toLocaleString('en-US')}
                  </td>
                  <td className="px-3 py-2.5">
                    <p className="font-medium text-slate-800">{m.product.name}</p>
                    <p className="font-mono text-xs text-slate-500">{m.product.sku}</p>
                  </td>
                  <td
                    className={`px-3 py-2.5 font-semibold ${m.change > 0 ? 'text-emerald-600' : 'text-red-600'}`}
                  >
                    {m.change > 0 ? `+${m.change}` : m.change}
                  </td>
                  <td className="px-3 py-2.5">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-semibold ${reasonStyles[m.reason] ?? 'bg-slate-100 text-slate-600'}`}
                    >
                      {m.reason}
                    </span>
                  </td>
                  <td className="max-w-48 truncate px-3 py-2.5 text-xs text-slate-600">{m.note}</td>
                  <td className="px-3 py-2.5 text-xs text-slate-600">{m.user?.name ?? '—'}</td>
                </tr>
              ))}
              {movements.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-3 py-8 text-center text-slate-500">
                    No movements recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
