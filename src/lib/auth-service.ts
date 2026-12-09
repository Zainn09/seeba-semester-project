// Auth business logic shared by API routes and server actions.
import { db } from './db';
import { hashPassword, verifyPassword } from './password';

export class AuthError extends Error {
  constructor(
    public code: string,
    message: string,
    public status: 400 | 401 | 409
  ) {
    super(message);
  }
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type PublicUser = {
  id: string;
  email: string;
  name: string;
  role: 'ADMIN' | 'CUSTOMER';
};

function publicUser(u: { id: string; email: string; name: string; role: string }): PublicUser {
  return { id: u.id, email: u.email, name: u.name, role: u.role as PublicUser['role'] };
}

export async function registerUser(input: Record<string, unknown>): Promise<PublicUser> {
  const name = typeof input.name === 'string' ? input.name.trim() : '';
  const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
  const password = typeof input.password === 'string' ? input.password : '';

  if (name.length < 2 || name.length > 80) {
    throw new AuthError('VALIDATION', 'Name must be 2–80 characters', 400);
  }
  if (!EMAIL_RE.test(email) || email.length > 254) {
    throw new AuthError('VALIDATION', 'Enter a valid email address', 400);
  }
  if (password.length < 8 || password.length > 128) {
    throw new AuthError('VALIDATION', 'Password must be 8–128 characters', 400);
  }

  const existing = await db.user.findUnique({ where: { email } });
  if (existing) throw new AuthError('EMAIL_TAKEN', 'An account with this email already exists', 409);

  const user = await db.user.create({
    data: { name, email, passwordHash: await hashPassword(password), role: 'CUSTOMER' },
  });
  return publicUser(user);
}

export async function authenticate(input: Record<string, unknown>): Promise<PublicUser> {
  const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
  const password = typeof input.password === 'string' ? input.password : '';
  if (!email || !password) {
    throw new AuthError('VALIDATION', 'Email and password are required', 400);
  }

  const user = await db.user.findUnique({ where: { email } });
  // Always run a hash comparison to keep timing consistent for unknown emails.
  const stored =
    user?.passwordHash ??
    'scrypt$16384$8$1$AAAAAAAAAAAAAAAAAAAAAA==$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA';
  const ok = await verifyPassword(password, stored);
  if (!user || !ok) {
    throw new AuthError('INVALID_CREDENTIALS', 'Incorrect email or password', 401);
  }
  return publicUser(user);
}

export async function getUserById(id: string): Promise<PublicUser | null> {
  const user = await db.user.findUnique({ where: { id } });
  return user ? publicUser(user) : null;
}
