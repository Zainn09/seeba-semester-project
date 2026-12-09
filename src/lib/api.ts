// Shared API helpers: consistent JSON errors, validation, rate limiting.

export type ApiErrorBody = {
  error: { code: string; message: string };
};

export function jsonError(status: number, code: string, message: string): Response {
  return Response.json({ error: { code, message } }, { status });
}

export function jsonOk<T>(data: T, status = 200): Response {
  return Response.json(data, { status });
}

export class ValidationError extends Error {
  constructor(
    public field: string,
    message: string
  ) {
    super(message);
  }
}

export function requireString(
  value: unknown,
  field: string,
  opts: { min?: number; max?: number; pattern?: RegExp } = {}
): string {
  if (typeof value !== 'string') throw new ValidationError(field, `${field} is required`);
  const v = value.trim();
  const min = opts.min ?? 1;
  const max = opts.max ?? 500;
  if (v.length < min) throw new ValidationError(field, `${field} must be at least ${min} characters`);
  if (v.length > max) throw new ValidationError(field, `${field} must be at most ${max} characters`);
  if (opts.pattern && !opts.pattern.test(v)) {
    throw new ValidationError(field, `${field} is invalid`);
  }
  return v;
}

export function requireInt(value: unknown, field: string, min = 0, max = Number.MAX_SAFE_INTEGER): number {
  const n = typeof value === 'string' ? Number(value) : value;
  if (typeof n !== 'number' || !Number.isInteger(n)) {
    throw new ValidationError(field, `${field} must be an integer`);
  }
  if (n < min || n > max) {
    throw new ValidationError(field, `${field} must be between ${min} and ${max}`);
  }
  return n;
}

export function optionalInt(value: unknown, field: string, min = 0, max = Number.MAX_SAFE_INTEGER): number | undefined {
  if (value === undefined || value === null || value === '') return undefined;
  return requireInt(value, field, min, max);
}

// ---------- Rate limiting (in-memory, per instance) ----------
// Good enough for a single free-tier instance; documented in SECURITY.md.

type Bucket = { hits: number[] };

const buckets = new Map<string, Bucket>();
const WINDOW_MS = 60_000;

export function rateLimit(key: string, max: number, windowMs = WINDOW_MS): boolean {
  const now = Date.now();
  const bucket = buckets.get(key) ?? { hits: [] };
  bucket.hits = bucket.hits.filter((t) => now - t < windowMs);
  if (bucket.hits.length >= max) {
    buckets.set(key, bucket);
    return false;
  }
  bucket.hits.push(now);
  buckets.set(key, bucket);
  if (buckets.size > 10_000) {
    // crude cleanup to avoid unbounded growth
    for (const [k, b] of buckets) {
      if (b.hits.every((t) => now - t >= windowMs)) buckets.delete(k);
    }
  }
  return true;
}

export async function clientKey(request: Request): Promise<string> {
  const fwd = request.headers.get('x-forwarded-for');
  return fwd?.split(',')[0]?.trim() || 'unknown';
}
