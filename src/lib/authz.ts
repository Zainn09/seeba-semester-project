// Authorization helpers for server actions and API routes.
import { getSession } from './session';

export class AuthError extends Error {
  constructor(
    public status: 401 | 403,
    message: string
  ) {
    super(message);
  }
}

export async function requireUser() {
  const session = await getSession();
  if (!session) throw new AuthError(401, 'You must be logged in');
  return session;
}

export async function requireAdmin() {
  const session = await getSession();
  if (!session) throw new AuthError(401, 'You must be logged in');
  if (session.role !== 'ADMIN') throw new AuthError(403, 'Admin access required');
  return session;
}
