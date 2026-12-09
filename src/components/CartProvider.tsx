'use client';

// Cart state — exposed through useSyncExternalStore over a localStorage-backed
// store (see src/lib/cart-store.ts). No server round-trips until checkout.
import { createContext, useContext, useMemo, useSyncExternalStore, type ReactNode } from 'react';
import { cartStore, EMPTY_CART, type CartItem } from '@/lib/cart-store';

export type { CartItem };

type CartContextValue = {
  items: CartItem[];
  count: number;
  totalCents: number;
  addItem: (item: Omit<CartItem, 'quantity'>, quantity?: number) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  removeItem: (productId: string) => void;
  clear: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const items = useSyncExternalStore(cartStore.subscribe, cartStore.getItems, () => EMPTY_CART);

  const value = useMemo<CartContextValue>(() => {
    const count = items.reduce((n, i) => n + i.quantity, 0);
    const totalCents = items.reduce((n, i) => n + i.quantity * i.priceCents, 0);
    return {
      items,
      count,
      totalCents,
      addItem: cartStore.addItem,
      updateQuantity: cartStore.updateQuantity,
      removeItem: cartStore.removeItem,
      clear: cartStore.clear,
    };
  }, [items]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside <CartProvider>');
  return ctx;
}
