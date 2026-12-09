// POST /api/auth/logout — clear the session cookie.
import { destroySessionCookie } from '@/lib/session';
import { jsonOk } from '@/lib/api';

export async function POST() {
  await destroySessionCookie();
  return jsonOk({ ok: true });
}
