# API Documentation — Stocky

- **Interactive listing:** `GET /api/docs` (human-readable) — served by the app itself
- **Machine-readable spec:** `GET /api/openapi` — OpenAPI 3.1 JSON, importable to Postman/Insomnia
- **Base URL:** same origin as the app (no separate API host — zero extra hosting)

## Conventions

- All request/response bodies are `application/json`.
- Errors always have the same shape:
  ```json
  { "error": { "code": "INSUFFICIENT_STOCK", "message": "Only 3 left of “Yoga Mat”" } }
  ```
- **Authentication:** `POST /api/auth/login` sets an `HttpOnly; SameSite=Lax` cookie
  (`stocky_session`). Send cookie-based requests with `credentials: 'include'` from browsers.
- **Authorization:** `ADMIN` role required for product/inventory/order-management writes.
  Enforced in the route handler (and again in admin pages) — never only in the UI.
- **Rate limits** (per IP, in-memory): login/register 10/min, order placement 5/min,
  product writes 30/min, inventory 30/min. Exceeding returns `429 RATE_LIMITED`.
- Money is always **integer cents** (`priceCents`, `totalCents`).

## Endpoints

### Health

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/api/health` | — | Liveness + DB probe. `200 {status:"ok"}` or `503 {status:"degraded"}` |

### Products

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/api/products` | — | List **active** products |
| GET | `/api/products/{id}` | — | One product by id, or `?slug=` |
| POST | `/api/products` | ADMIN | Create product |
| PATCH | `/api/products/{id}` | ADMIN | Partial update |
| DELETE | `/api/products/{id}` | ADMIN | Soft delete (`isActive=false`) |

**GET /api/products** query parameters:

| Param | Type | Notes |
|---|---|---|
| `q` | string | Searches name, description, SKU (≤100 chars) |
| `category` | string | Category slug |
| `sort` | `newest \| price-asc \| price-desc \| name` | default `newest` |
| `page` | integer ≥ 1 | 12 per page |

```bash
curl "https://YOUR-APP/api/products?q=keyboard&sort=price-asc&page=1"
```
```json
{
  "items": [{ "id": "…", "name": "Mechanical Keyboard RGB", "priceCents": 7950,
              "sku": "EL-1002", "stockQuantity": 18, "inStock": true,
              "category": { "name": "Electronics", "slug": "electronics" } }],
  "total": 1, "page": 1, "totalPages": 1
}
```

**POST /api/products** body (price may be `priceCents: int` or `price: "19.99"`):

```json
{ "name": "Wireless Speaker", "slug": "wireless-speaker", "sku": "EL-1010",
  "price": "39.99", "description": "Portable Bluetooth speaker",
  "categoryId": "cat_id", "stockQuantity": 25, "lowStockThreshold": 5 }
```
Responses: `201 {product}` · `400 VALIDATION` · `401` · `403 FORBIDDEN` · `409 DUPLICATE` (slug/SKU) · `429`

### Orders

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/api/orders` | customer session | Place an order |
| GET | `/api/orders` | customer session | List own orders (≤50) |
| PATCH | `/api/orders/{orderNumber}` | ADMIN | Update status (cancel returns stock) |

**POST /api/orders** — validates live stock & prices, decrements inventory and writes
stock movements in **one transaction**. Send an `Idempotency-Key` header (UUID) so retries
return the original order instead of creating a second one.

```bash
curl -X POST https://YOUR-APP/api/orders \
  -H 'Content-Type: application/json' \
  -H 'Idempotency-Key: 8f14e45f-ceea-467f-a1d2-91b60cf1f8f3' \
  -b 'stocky_session=…' \
  -d '{"customerName":"Ali Khan","customerEmail":"ali@example.com",
       "items":[{"productId":"clx…","quantity":2}]}'
```
Responses: `201 {order}` · `400 EMPTY_CART` · `401` · `409 INSUFFICIENT_STOCK` ·
`422 PRODUCT_UNAVAILABLE` · `429`

**PATCH /api/orders/{orderNumber}** body: `{ "status": "SHIPPED" }`.
`CANCELLED` restocks every line item with `RETURN` movements (transactional).

### Inventory

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/api/inventory/adjust` | ADMIN | Change stock + record movement |

```json
{ "productId": "clx…", "change": 24, "reason": "RESTOCK", "note": "Supplier delivery #4821" }
```
`change` > 0 adds stock, < 0 removes it. `reason` ∈ `RESTOCK | ADJUSTMENT | DAMAGE | RETURN | PURCHASE`.
Responses: `200 {product}` · `400` · `403` · `404` · `409` (would go negative) · `429`

### Authentication

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/register` | — | Create customer account + session cookie (`201`) |
| POST | `/api/auth/login` | — | Verify credentials + session cookie |
| POST | `/api/auth/logout` | — | Clear session cookie |
| GET | `/api/auth/me` | session | Current user or `401` |

Register/login bodies: `{ "name", "email", "password" }` (login needs only email+password).
Passwords: 8–128 chars. Failed logins always return `401 INVALID_CREDENTIALS` with the same
message for unknown-email and wrong-password (no account enumeration).

## Status code summary

| Code | Meaning in this API |
|---|---|
| 200 / 201 | Success / created |
| 400 | Validation or malformed JSON |
| 401 | Not logged in |
| 403 | Logged in, insufficient role |
| 404 | Resource not found |
| 409 | Conflict — duplicate or insufficient stock |
| 422 | Business rule — product unavailable |
| 429 | Rate limited (retry after the window) |
| 500 | Unexpected server error (details logged, never leaked) |
