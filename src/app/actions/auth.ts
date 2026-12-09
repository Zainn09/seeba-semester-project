'use server';

import { destroySessionCookie } from '@/lib/session';

export async function logoutAction() {
  await destroySessionCookie();
}
