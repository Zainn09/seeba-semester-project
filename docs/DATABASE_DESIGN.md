# Database Design — Stocky

**Engine:** SQLite (file-based) · **Access:** Prisma ORM with the libsql driver adapter
**Location:** `prisma/schema.prisma` (source of truth) + `prisma/migrations/*.sql` (applied DDL)

## Why SQLite

The zero-cost policy requires a permanently free database with no card, no subscription and no
inactivity suspension. SQLite satisfies all of them: the database is a single file, it is bundled
with the runtime (libsql), and there are no connection quotas (single-writer, in-process).
Trade-offs and the migration path to a managed server database are documented in
[COST_ESTIMATION.md](COST_ESTIMATION.md#scaling-path).

## Entity-relationship overview

```
User 1────* Order 1────* OrderItem *────1 Product *────1 Category
  │                        │
  │                        └── (order items snapshot price at purchase time)
  └──* StockMovement *──── Product
```

## Entities

### User
| Column | Type | Constraints |
|---|---|---|
| id | TEXT | PK (cuid) |
| email | TEXT | **UNIQUE**, required |
| name | TEXT | required, 2–80 chars (app-validated) |
| passwordHash | TEXT | required — scrypt `scrypt$N$r$p$salt$hash` |
| role | TEXT | `CUSTOMER` (default) \| `ADMIN` |
| createdAt / updatedAt | DATETIME | auto |

### Category
| Column | Type | Constraints |
|---|---|---|
| id | TEXT | PK |
| name | TEXT | **UNIQUE** |
| slug | TEXT | **UNIQUE** — used in URLs/filters |

### Product
| Column | Type | Constraints |
|---|---|---|
| id | TEXT | PK |
| name | TEXT | required, 2–120 chars |
| slug | TEXT | **UNIQUE** — `/products/<slug>` |
| description | TEXT | default `''`, max 4000 |
| priceCents | INTEGER | required — **integer cents**, never floats |
| sku | TEXT | **UNIQUE** — inventory identifier |
| imageUrl | TEXT? | nullable — http(s) or relative URL |
| stockQuantity | INTEGER | default 0, ≥ 0 (checked in app + at adjust API) |
| lowStockThreshold | INTEGER | default 10 — drives alerts |
| isActive | BOOLEAN | default true — soft delete flag |
| categoryId | TEXT | FK → Category, `ON DELETE RESTRICT` (default) |
| createdAt / updatedAt | DATETIME | auto |

**Indexes:** `(categoryId)`, `(isActive, priceCents)` — covers category browsing and the
"active products ordered by price" pattern.

### Order
| Column | Type | Constraints |
|---|---|---|
| id | TEXT | PK |
| orderNumber | TEXT | **UNIQUE** — `STK-<base36time><random>` (unguessable) |
| idempotencyKey | TEXT? | **UNIQUE** — retry-safe checkout |
| status | TEXT | `PENDING` → `PAID` → `SHIPPED` → `DELIVERED`, or `CANCELLED` |
| customerName / customerEmail | TEXT | snapshot at checkout |
| totalCents | INTEGER | computed server-side from live prices |
| userId | TEXT? | FK → User (nullable allows future guest orders) |
| createdAt / updatedAt | DATETIME | auto |

**Index:** `(status, createdAt)` — admin board filters and dashboard queries.

### OrderItem
| Column | Type | Constraints |
|---|---|---|
| id | TEXT | PK |
| quantity | INTEGER | 1–999 (validated) |
| unitPriceCents | INTEGER | **price snapshot** — later price changes don't rewrite history |
| orderId | TEXT | FK → Order, **ON DELETE CASCADE** |
| productId | TEXT | FK → Product |

**Index:** `(orderId)` — loading an order's lines.

### StockMovement (audit log)
| Column | Type | Constraints |
|---|---|---|
| id | TEXT | PK |
| change | INTEGER | positive = stock in, negative = stock out |
| reason | TEXT | `RESTOCK \| ORDER \| ADJUSTMENT \| DAMAGE \| RETURN \| PURCHASE` |
| note | TEXT | default `''`, max 500 |
| productId | TEXT | FK → Product |
| userId | TEXT? | FK → User — who did it |
| createdAt | DATETIME | auto |

**Index:** `(productId, createdAt)` — per-product history pages.

## Invariants enforced by the application layer

1. **Stock never negative** — order creation re-validates stock inside a transaction and rolls
   back on shortage; the adjust API refuses changes that would go below zero.
2. **Prices always integer cents** — no floating point anywhere.
3. **Order totals computed server-side** from live product prices — clients cannot forge totals.
4. **Every stock change writes a StockMovement** — orders, adjustments, cancellations (RETURN).
5. **Cascade** — deleting an order (if ever) removes its items; products are soft-deleted instead
   so historical order lines stay intact.

## Migrations

Hand-written, versioned SQL applied by `scripts/migrate.mjs`:

| File | Change |
|---|---|
| `0001_init.sql` | Full initial schema |
| `0002_order_idempotency.sql` | Adds `Order.idempotencyKey` unique column |

- Applied files are recorded in the `_prisma_migrations` table → **idempotent, repeatable**.
- `prisma db push` is intentionally not used (its engine download requires network access we
  don't always have); the SQL files are the portable, reviewable source of DDL.
- Order: `npm run db:migrate` (safe to run on every deploy).

## Backup & recovery

- **Development:** copy `dev.db`.
- **Azure:** the database lives on the App Service persistent filesystem (`/home/data`).
  Backups = copy the file (documented in [DEPLOYMENT.md](DEPLOYMENT.md#backup)).
- **Limitations (honest):** SQLite has no point-in-time recovery; the free tier has no automated
  backup service. For production scale, migrate to Azure SQL free tier or a managed Postgres —
  see [COST_ESTIMATION.md](COST_ESTIMATION.md#scaling-path).

## Connection management

SQLite through libsql is in-process — **no connection pool, no connection quota** to worry about
on free tiers. Prisma's client is a per-process singleton (`src/lib/db.ts`), safe under Next.js
dev hot-reload and production multi-request handling.
