// Session cookie access — thin wrapper around the pure token helpers,
// adding next/headers cookie read/write for Server Components & routes.
import { connection } from 'next/server';
import { cookies } from 'next/headers';
import {
  SESSION_COOKIE,
  SESSION_MAX_AGE,
  decodeSessionToken,
  encodeSession,
  type SessionPayload,
} from './session-token';

export type { SessionPayload };

export async function createSessionCookie(userId: string, role: 'ADMIN' | 'CUSTOMER') {
  const token = encodeSession({ uid: userId, role, exp: Date.now() + SESSION_MAX_AGE * 1000 });
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: SESSION_MAX_AGE,
    path: '/',
  });
}

export async function destroySessionCookie() {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
}

export async function getSession(): Promise<SessionPayload | null> {
  // Session reads are request-time work: connection() keeps token expiry
  // checks (Date.now) out of shell prerendering.
  await connection();
  const jar = await cookies();
  return decodeSessionToken(jar.get(SESSION_COOKIE)?.value);
}
