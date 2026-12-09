// Shared product input validation for admin API routes.
import { ValidationError, optionalInt, requireInt, requireString } from '@/lib/api';
import { parsePriceToCents } from '@/lib/money';

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const SKU_RE = /^[A-Za-z0-9][A-Za-z0-9_-]{1,31}$/;

export type ProductInput = {
  name: string;
  slug: string;
  description: string;
  priceCents: number;
  sku: string;
  imageUrl: string | null;
  stockQuantity: number;
  lowStockThreshold: number;
  isActive: boolean;
  categoryId: string;
};

export function validateProductInput(body: Record<string, unknown>): ProductInput {
  const name = requireString(body.name, 'name', { min: 2, max: 120 });
  const slug = requireString(body.slug, 'slug', { min: 2, max: 140, pattern: SLUG_RE });
  const description = typeof body.description === 'string' ? body.description.trim().slice(0, 4000) : '';
  const sku = requireString(body.sku, 'sku', { min: 2, max: 32, pattern: SKU_RE });

  let priceCents: number;
  if (typeof body.priceCents === 'number' || /^\d+(\.\d{1,2})?$/.test(String(body.priceCents ?? ''))) {
    priceCents = requireInt(body.priceCents, 'priceCents', 0, 100_000_000);
  } else {
    const parsed = parsePriceToCents(String(body.price ?? ''));
    if (parsed === null) throw new ValidationError('price', 'price must be a valid amount like 19.99');
    priceCents = parsed;
  }

  const imageUrl =
    typeof body.imageUrl === 'string' && body.imageUrl.trim()
      ? (() => {
          const u = body.imageUrl.trim();
          if (u.length > 2048 || !/^(https?:\/\/|\/)/.test(u)) {
            throw new ValidationError('imageUrl', 'imageUrl must be an http(s) or relative URL');
          }
          return u;
        })()
      : null;

  const stockQuantity = optionalInt(body.stockQuantity, 'stockQuantity', 0, 1_000_000) ?? 0;
  const lowStockThreshold = optionalInt(body.lowStockThreshold, 'lowStockThreshold', 0, 1_000_000) ?? 10;
  const isActive = typeof body.isActive === 'boolean' ? body.isActive : true;
  const categoryId = requireString(body.categoryId, 'categoryId', { min: 1, max: 64 });

  return {
    name,
    slug,
    description,
    priceCents,
    sku,
    imageUrl,
    stockQuantity,
    lowStockThreshold,
    isActive,
    categoryId,
  };
}
