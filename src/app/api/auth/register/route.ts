// POST /api/auth/register — create a customer account and start a session.
import { AuthError, registerUser } from '@/lib/auth-service';
import { createSessionCookie } from '@/lib/session';
import { clientKey, jsonError, jsonOk, rateLimit } from '@/lib/api';

export async function POST(request: Request) {
  const key = await clientKey(request);
  if (!rateLimit(`register:${key}`, 10)) {
    return jsonError(429, 'RATE_LIMITED', 'Too many attempts, try again in a minute');
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError(400, 'BAD_JSON', 'Request body must be valid JSON');
  }

  try {
    const user = await registerUser((body ?? {}) as Record<string, unknown>);
    await createSessionCookie(user.id, user.role);
    return jsonOk({ user }, 201);
  } catch (err) {
    if (err instanceof AuthError) return jsonError(err.status, err.code, err.message);
    console.error('[api/auth/register] failed', err);
    return jsonError(500, 'INTERNAL_ERROR', 'Registration failed');
  }
}
