import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/session';
import { getUserById } from '@/lib/auth-service';
import CheckoutForm from '@/components/CheckoutForm';

export const metadata: Metadata = { title: 'Checkout' };
export const instant = false; // blocking route: session check at request time

export default async function CheckoutPage() {
  const session = await getSession();
  if (!session) redirect('/login?next=/checkout');
  const user = await getUserById(session.uid);
  if (!user) redirect('/login?next=/checkout');

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-2xl font-bold text-slate-900">Checkout</h1>
      <CheckoutForm defaultName={user.name} defaultEmail={user.email} />
    </div>
  );
}
