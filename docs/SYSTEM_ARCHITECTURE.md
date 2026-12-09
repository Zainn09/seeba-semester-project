# System Architecture — Stocky

## High-level diagram

```
                         ┌──────────────────────────────────────────────┐
                         │              GitHub (free)                   │
                         │  source · issues · Actions CI/CD YAML        │
                         └───────────────┬──────────────────────────────┘
                                         │ push to main
                                         ▼
                         ┌──────────────────────────────────────────────┐
                         │        GitHub Actions (free 2,000 min)       │
                         │  lint → test → build → deploy → health check │
                         └───────────────┬──────────────────────────────┘
                                         │ azure/webapps-deploy (publish profile)
                                         ▼
┌────────────────────────────────────────────────────────────────────────────────┐
│ Microsoft Azure — ONE Resource Group: rg-stocky-students ($80 budget + alerts) │
│                                                                                │
│  ┌─────────────────────────────────────────────────────────────────────────┐   │
│  │  Azure App Service — Free F1 (Linux, Node 22)                          │   │
│  │  ┌───────────────────────────────────────────────────────────────────┐  │   │
│  │  │  Next.js 16 (Node server)                                         │  │   │
│  │  │                                                                   │  │   │
│  │  │  ┌──────────────┐   ┌────────────────┐   ┌─────────────────────┐  │  │   │
│  │  │  │ Storefront   │   │ Admin console  │   │ REST API (15 routes)│  │  │   │
│  │  │  │ / /products  │   │ /admin/*       │   │ /api/* + OpenAPI    │  │  │   │
│  │  │  └──────┬───────┘   └───────┬────────┘   └──────────┬──────────┘  │  │   │
│  │  │         └───────────┬───────┴──────────────────────┘             │  │   │
│  │  │                     ▼                                            │  │   │
│  │  │         ┌───────────────────────┐   ┌──────────────────────────┐ │  │   │
│  │  │  Proxy  │  Auth (scrypt + HMAC  │   │  Prisma client           │ │  │   │
│  │  │  early  │  session cookies)     │   │  (engineType = client,   │ │  │   │
│  │  │  404 +  │  RBAC: ADMIN/CUSTOMER │   │   libsql driver adapter) │ │  │   │
│  │  │  admin  └───────────────────────┘   └────────────┬─────────────┘ │  │   │
│  │  │  gate                                             │              │  │   │
│  │  └───────────────────────────────────────────────────┼──────────────┘  │   │
│  │                                                      ▼                 │   │
│  │                              ┌──────────────────────────────────────┐  │   │
│  │                              │  SQLite database file (/home/data)  │  │   │
│  │                              │  persistent across deploys/restarts │  │   │
│  │                              └──────────────────────────────────────┘  │   │
│  └─────────────────────────────────────────────────────────────────────────┘   │
│                                                                                │
│  Observability: App Service Log Stream ← JSON logs (startup, API, errors)      │
│                  /api/health (liveness + DB probe) used by CI                  │
└────────────────────────────────────────────────────────────────────────────────┘
                                         ▲
                                         │ HTTPS
                         ┌───────────────┴──────────────────────────────┐
                         │              Browser / Client                │
                         │  cart state in localStorage (no server cost) │
                         └──────────────────────────────────────────────┘
```

## Request flow (typical page load)

1. Browser requests `GET /products?category=books`.
2. **Proxy** (Node runtime) runs first: optimistic admin gate (no-op here), then returns.
3. Next.js renders the page — `connection()` puts DB reads in the request-time phase,
   the static shell streams instantly, data follows.
4. The query layer (`src/lib/queries.ts`) runs parameterized Prisma queries through the
   **libsql driver adapter** (WASM query compiler — no native engine binaries).
5. HTML streams back with security headers attached by `next.config.ts`.

## Key architectural decisions

| Decision | Why |
|---|---|
| **Single Next.js app** (not separate frontend/backend) | One free-tier instance to host; API routes give a clean REST boundary anyway |
| **SQLite file database** | Zero cost, zero ops, ships with Node/libsql; adequate for a demo store; migration path documented to Azure SQL/Postgres |
| **Prisma `engineType = "client"`** | Rust-free query compiler (WASM) — no native binaries to build, works on any host |
| **Stateless HMAC session cookies** | No session table, no session store to scale; horizontal scaling "for free" |
| **Cart in localStorage** | Zero server load until checkout; cart survives refreshes without a DB write |
| **Proxy for early 404 + admin gate** | Correct HTTP status codes before streaming starts; cheap redirect before rendering |
| **Idempotency keys on orders** | Retry-safe checkout — a double-click or network retry cannot double-charge stock |
| **Soft deletes for products** | Order history keeps valid product references; hidden products leave the storefront |

## Azure Well-Architected Framework alignment

Full self-assessment with trade-offs: [WELL_ARCHITECTED.md](WELL_ARCHITECTED.md).
Summary of the five pillars:

- **Cost Optimization** — Free F1 hosting, $0 external services, $80 budget alerts at 50/75/90%.
- **Security** — scrypt hashing, HttpOnly/SameSite cookies, RBAC at three layers, rate limiting,
  security headers, secrets only in environment variables.
- **Reliability** — health endpoint, idempotent orders, atomic transactions, graceful error JSON.
- **Operational Excellence** — CI/CD with post-deploy health check, structured logs, migrations.
- **Performance Efficiency** — streaming renders, indexed queries, pagination, in-memory rate
  limits and caches — all on free tiers.
