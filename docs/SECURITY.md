# Security — Stocky

Threat model: a public e-commerce demo where customers and one admin share the app, hosted on a
free tier. Goal: no secrets leaked, no privilege escalation, no trivial injection, honest limits.

## Authentication

- **Password hashing:** scrypt (N=16384, r=8, p=1, 64-byte key, 16-byte random salt) from
  `node:crypto` — memory-hard, no external dependency. Stored as
  `scrypt$N$r$p$saltB64$hashB64`; verified with `timingSafeEqual`.
- **Sessions:** stateless HMAC-SHA256-signed tokens in an `HttpOnly`, `SameSite=Lax` cookie
  (`stocky_session`), `Secure` in production, 7-day expiry. Signature covers the payload
  (uid, role, exp) — tampering invalidates it (unit-tested).
- **No account enumeration:** unknown email and wrong password both return the same
  `401 INVALID_CREDENTIALS`, and a dummy hash comparison runs for unknown emails to keep
  response timing similar.
- **Secrets:** signing key comes from `SESSION_SECRET` (env only). Production refuses to start
  without it. No secret exists in source, the client bundle, or logs.

## Authorization (three layers)

1. **Proxy (optimistic):** `/admin/*` without a valid admin session → `307` to `/login` (or `/`
   for non-admins). Saves rendering work; *not* the real gate.
2. **Server components:** admin layout re-verifies the session and role on every page render.
3. **API route handlers:** `requireAdmin()` inside every mutating endpoint
   (`POST/PATCH/DELETE /api/products`, `/api/inventory/adjust`, `/api/orders/{n}` PATCH).

Verified by tests: customer → `403 FORBIDDEN` on admin APIs; anonymous → `307` on `/admin`.

## Input validation & injection

- **All query building goes through Prisma** — parameterized statements, no string-built SQL.
- Every request body is validated (length, pattern, integer bounds, enums) by
  `src/lib/api.ts` + `src/lib/validate-product.ts` before touching the database.
- URL/slug inputs are matched by regex; file/URL fields restricted to `http(s)://` or `/`.
- Response bodies never include `passwordHash` — a `publicUser()` serializer strips it.

## Transport & browser hardening

Set globally in `next.config.ts`:

| Header | Value | Protects against |
|---|---|---|
| `Strict-Transport-Security` | 2y, includeSubDomains | SSL stripping |
| `X-Content-Type-Options` | `nosniff` | MIME sniffing |
| `X-Frame-Options` | `DENY` | Clickjacking |
| `Referrer-Policy` | `strict-origin-when-cross-origin` | Referrer leakage |
| `Permissions-Policy` | camera/mic/geo disabled | Feature abuse |

- Cookies: `HttpOnly` (no JS access) + `SameSite=Lax` (CSRF mitigation for cross-site POSTs) +
  `Secure` in production.
- CORS: same-origin only — the app never sets permissive CORS headers, so browsers block
  cross-origin API reads by default.
- **Known gap (documented):** a full Content-Security-Policy needs per-request nonces (Next.js
  supports it) — planned as hardening, not faked with a weak policy.

## Rate limiting

In-memory sliding window per IP (`src/lib/api.ts::rateLimit`):

| Scope | Limit |
|---|---|
| Login / register | 10 / minute / IP |
| Order placement | 5 / minute / IP |
| Product writes | 30 / minute / IP |
| Inventory adjustments | 30 / minute / IP |

Limits are per-instance (correct for the single free-F1 instance). Multi-instance scale-out
would move this to a shared store — see [COST_ESTIMATION.md](COST_ESTIMATION.md).

## Business-logic protections

- **Checkout:** totals and unit prices re-read from the DB inside the transaction — clients
  cannot send prices. Stock re-validated; shortage rolls back the whole order.
- **Idempotency:** `Idempotency-Key` unique column — retries cannot double-spend stock.
- **Order numbers** are time+random (not sequential), and order detail pages check
  `order.userId == session.uid || admin` — customers can't read each other's orders.
- **Stock floors:** adjustments refuse to push inventory negative; cancellations restock via
  logged `RETURN` movements only.

## Secrets & environment

- All configuration via environment variables — see [ENVIRONMENT_VARIABLES.md](ENVIRONMENT_VARIABLES.md).
- `.env` is git-ignored; `.env.example` documents required keys without values.
- GitHub Actions uses a publish-profile secret (Azure) — never a password in YAML.

## Free-tier ≠ secure by default

Free services were reviewed individually, not assumed safe: sessions are signed by us (not a
third party), the database is a local file (not a shared multi-tenant bucket), and auth has no
external dependency that could change terms. Residual risks are listed in
[FINAL_REPORT.md](FINAL_REPORT.md#outstanding-issues).
