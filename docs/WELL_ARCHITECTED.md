# Azure Well-Architected Framework — Self-Assessment

Assessment of Stocky against the five WAF pillars, with the **trade-offs actually made**
(cost ↔ performance ↔ reliability ↔ security). Evidence points to real code/artifacts.

## 1. Cost Optimization — ★★★★★

**Alignment**
- Entire system runs on **permanently free tiers**: App Service F1, GitHub Actions, SQLite.
- $0/month operating model documented in [COST_ESTIMATION.md](COST_ESTIMATION.md).
- Single resource group, $80 budget with 50/75/90% alerts, no idle paid resources.
- Every dependency cost-assessed before adoption in
  [COST_AND_DEPENDENCY_REGISTER.md](COST_AND_DEPENDENCY_REGISTER.md).

**Trade-off accepted:** free F1 has shared CPU and 60 CPU-min/day — we accept slower bursts in
exchange for zero spend, and rely on streaming/pagination to keep pages light.

## 2. Security — ★★★★☆

**Alignment** (details in [SECURITY.md](SECURITY.md))
- scrypt password hashing, HMAC-signed HttpOnly/SameSite/Secure cookies, RBAC enforced at
  **three layers** (proxy → pages → API handlers).
- Parameterized queries (Prisma), full input validation, uniform error envelope (no leaks).
- Security headers (HSTS, nosniff, DENY framing, referrer policy) on every response.
- Secrets only via environment; `.env` git-ignored; CI uses a publish-profile secret.
- Rate limiting on auth, orders, and admin writes.

**Trade-off accepted / gaps:** in-memory rate limiting is per-instance (fine for one instance);
a full nonce-based CSP is documented as future work; session revocation list is absent because
stateless cookies trade instant logout-everywhere for zero session storage.

## 3. Reliability — ★★★★☆

**Alignment**
- `/api/health` with live DB probe gates CI **and** post-deploy; Azure health check configurable.
- Orders are **transactional**: partial failures roll back completely (tested).
- **Idempotency keys** make checkout retry-safe (tested: stock deducted exactly once).
- Soft deletes keep order history intact; cascade rules documented.
- Graceful error handling: every API returns structured errors; 500s log detail, never expose it.

**Trade-off accepted:** SQLite has no automatic failover/PITR — acceptable for a demo store;
recovery = restore the file (documented). Multi-instance would need a server database first.

## 4. Operational Excellence — ★★★★☆

**Alignment**
- Automated CI/CD: push to main → lint → test → build → health check → Azure → post-deploy probe
  (`.github/workflows/`). Failures are visible; concurrency prevents racing deploys.
- Repeatable, versioned SQL migrations (idempotent, recorded in `_prisma_migrations`).
- Structured JSON logs + error telemetry (`onRequestError`) feed Azure Log Stream.
- Everything reproducible locally: `npm ci && npm run db:migrate && npm run db:seed && npm start`.

**Trade-off accepted:** no blue/green or canary on the free tier — rollback is "re-run the last
green workflow", which is adequate for a class project.

## 5. Performance Efficiency — ★★★★☆

**Alignment**
- **Streaming SSR**: static shell first, data streams behind `<Suspense>` + loading skeletons.
- **Indexed queries** on the hot paths (category, status+date, product history); pagination caps
  list sizes (12/page storefront, 100 rows admin).
- Cart lives client-side (localStorage) — zero server work until checkout.
- Rust-free Prisma client (WASM query compiler) avoids native-engine overhead; proxy caches
  product-existence checks for 30s to prevent double DB hits per page view.
- Rate limits + input size caps bound worst-case work per request.

**Trade-off accepted:** no Redis/multi-layer cache (would cost money or ops complexity) —
SQLite + in-memory micro-caches are proportionate to a demo store's traffic.

## Summary

| Pillar | Rating | One-line justification |
|---|---|---|
| Cost Optimization | 5/5 | $0 operating cost, budgeted and registered |
| Security | 4/5 | Layered RBAC + hardening; CSP/revocation honestly deferred |
| Reliability | 4/5 | Transactions, idempotency, health gates; no DB failover on free tier |
| Operational Excellence | 4/5 | Full CI/CD, migrations, structured logs; simple rollback |
| Performance Efficiency | 4/5 | Streaming, indexes, pagination; no distributed cache |

**Overall: production-quality practices demonstrated within a strict zero-cost envelope.**
