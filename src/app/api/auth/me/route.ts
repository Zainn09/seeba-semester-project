// GET /api/auth/me — current session user (401 when logged out).
import { getUserById } from '@/lib/auth-service';
import { getSession } from '@/lib/session';
import { jsonError, jsonOk } from '@/lib/api';

export async function GET() {
  const session = await getSession();
  if (!session) return jsonError(401, 'UNAUTHORIZED', 'Not logged in');
  const user = await getUserById(session.uid);
  if (!user) return jsonError(401, 'UNAUTHORIZED', 'Account no longer exists');
  return jsonOk({ user });
}
