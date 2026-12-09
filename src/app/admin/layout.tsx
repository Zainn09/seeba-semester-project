import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/session';

export const metadata: Metadata = { title: 'Admin' };

const nav = [
  { href: '/admin', label: 'Dashboard', emoji: '📊' },
  { href: '/admin/products', label: 'Products', emoji: '📦' },
  { href: '/admin/inventory', label: 'Inventory', emoji: '🏷️' },
  { href: '/admin/orders', label: 'Orders', emoji: '🧾' },
];

// Real authorization: the proxy gate is only an optimistic shortcut —
// every admin request is verified again here on the server.
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) redirect('/login?next=/admin');
  if (session.role !== 'ADMIN') redirect('/');

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-8 md:flex-row">
      <aside className="w-full shrink-0 md:w-56">
        <p className="px-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
          Admin console
        </p>
        <nav className="mt-2 flex gap-1 overflow-x-auto rounded-xl border border-slate-200 bg-white p-2 md:flex-col">
          {nav.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className="whitespace-nowrap rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100 hover:text-indigo-700"
            >
              {n.emoji} {n.label}
            </Link>
          ))}
        </nav>
      </aside>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
