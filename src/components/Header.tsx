import Link from 'next/link';
import { getSession } from '@/lib/session';
import { logoutAction } from '@/app/actions/auth';
import CartBadge from './CartBadge';

export default async function Header() {
  const session = await getSession();

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
        <Link href="/" className="text-xl font-bold tracking-tight text-slate-900">
          <span className="text-indigo-600">Stock</span>y
        </Link>

        <nav className="flex items-center gap-1 sm:gap-2">
          <Link
            href="/products"
            className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
          >
            Products
          </Link>
          {session?.role === 'ADMIN' && (
            <Link
              href="/admin"
              className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Admin
            </Link>
          )}
          {session ? (
            <>
              <Link
                href="/orders"
                className="hidden rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 sm:block"
              >
                My Orders
              </Link>
              <form action={logoutAction} className="inline">
                <button
                  type="submit"
                  className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
                >
                  Log out
                </button>
              </form>
            </>
          ) : (
            <Link
              href="/login"
              className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Log in
            </Link>
          )}
          <CartBadge />
        </nav>
      </div>
    </header>
  );
}
