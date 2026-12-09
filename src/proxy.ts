// Proxy (formerly middleware) — runs before requests hit the app.
// 1. Early 404 for unknown product slugs so the response status is a real
//    404 (with Cache Components the shell streams a 200 first otherwise).
// 2. Optimistic admin gate: non-admins are redirected before rendering.
//    Real authorization still happens in every admin page (defense in depth).
import { NextResponse, type NextRequest } from 'next/server';
import { decodeSessionToken, SESSION_COOKIE } from '@/lib/session-token';
import { db } from '@/lib/db';

// Tiny cache so product-page requests don't all hit the database twice.
const existsCache = new Map<string, { value: boolean; exp: number }>();
const CACHE_TTL_MS = 30_000;

async function productExists(slug: string): Promise<boolean> {
  const hit = existsCache.get(slug);
  if (hit && hit.exp > Date.now()) return hit.value;
  const found = await db.product.findUnique({
    where: { slug },
    select: { id: true, isActive: true },
  });
  const value = !!found && found.isActive;
  existsCache.set(slug, { value, exp: Date.now() + CACHE_TTL_MS });
  if (existsCache.size > 500) {
    for (const [k, v] of existsCache) if (v.exp <= Date.now()) existsCache.delete(k);
  }
  return value;
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Structured access log for API traffic (App Service log stream greps these).
  if (pathname.startsWith('/api/')) {
    console.log(
      JSON.stringify({
        level: 'info',
        event: 'api.request',
        method: request.method,
        path: pathname,
        ts: new Date().toISOString(),
      })
    );
  }

  // --- Session gates (real 307 before any rendering; pages re-check anyway) ---
  const needsSession =
    pathname.startsWith('/admin') ||
    pathname === '/checkout' ||
    pathname.startsWith('/orders');
  if (needsSession) {
    const session = decodeSessionToken(request.cookies.get(SESSION_COOKIE)?.value);
    if (!session) {
      const login = new URL('/login', request.url);
      login.searchParams.set('next', pathname);
      return NextResponse.redirect(login);
    }
    if (pathname.startsWith('/admin') && session.role !== 'ADMIN') {
      return NextResponse.redirect(new URL('/', request.url));
    }
  }

  // --- Early product 404 ---
  const m = pathname.match(/^\/products\/([^/]+)$/);
  if (m) {
    const slug = decodeURIComponent(m[1]);
    if (!(await productExists(slug))) {
      // Rewrite to the internal not-found route: it renders the 404 UI
      // and returns a real 404 status code.
      return NextResponse.rewrite(new URL('/_not-found', request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/products/:path*', '/admin/:path*', '/checkout', '/orders/:path*', '/api/:path*'],
};
