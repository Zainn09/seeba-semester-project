// External cart store — localStorage-backed, read via useSyncExternalStore
// so hydration stays consistent between server and client.

export type CartItem = {
  productId: string;
  slug: string;
  name: string;
  priceCents: number;
  imageUrl: string | null;
  quantity: number;
  stockQuantity: number;
};

const STORAGE_KEY = 'stocky_cart_v1';
export const EMPTY_CART: CartItem[] = [];

function readStored(): CartItem[] {
  if (typeof window === 'undefined') return EMPTY_CART;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_CART;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as CartItem[]) : EMPTY_CART;
  } catch {
    return EMPTY_CART;
  }
}

let items: CartItem[] = typeof window === 'undefined' ? EMPTY_CART : readStored();
const listeners = new Set<() => void>();

function commit(next: CartItem[]) {
  items = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // storage full or unavailable — cart stays in memory
  }
  for (const l of listeners) l();
}

export const cartStore = {
  getItems(): CartItem[] {
    return items;
  },
  subscribe(cb: () => void): () => void {
    listeners.add(cb);
    // Re-read in case another tab changed the cart before we subscribed.
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY || e.key === null) {
        items = readStored();
        cb();
      }
    };
    window.addEventListener('storage', onStorage);
    return () => {
      listeners.delete(cb);
      window.removeEventListener('storage', onStorage);
    };
  },
  addItem(item: Omit<CartItem, 'quantity'>, quantity = 1) {
    const existing = items.find((i) => i.productId === item.productId);
    if (existing) {
      commit(
        items.map((i) =>
          i.productId === item.productId
            ? { ...i, quantity: Math.min(i.quantity + quantity, item.stockQuantity) }
            : i
        )
      );
      return;
    }
    commit([
      ...items,
      { ...item, quantity: Math.min(quantity, item.stockQuantity) },
    ]);
  },
  updateQuantity(productId: string, quantity: number) {
    commit(
      items
        .map((i) =>
          i.productId === productId
            ? { ...i, quantity: Math.max(0, Math.min(quantity, i.stockQuantity)) }
            : i
        )
        .filter((i) => i.quantity > 0)
    );
  },
  removeItem(productId: string) {
    commit(items.filter((i) => i.productId !== productId));
  },
  clear() {
    commit(EMPTY_CART);
  },
};
