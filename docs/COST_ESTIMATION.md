# Cost Estimation — Stocky

**Monthly operating cost of the deployed system: $0.00.**
The architecture was built under the zero-cost-first policy; the $100 Azure student credit is a
*reserve*, not a budget to spend.

## Monthly cost model (as deployed)

| Component | Plan | Monthly cost |
|---|---|---|
| Azure App Service (Linux, Node 22) | **Free F1** | **$0.00** (60 CPU-min/day quota is plenty for a demo) |
| Azure SQLite storage (`/home/data`) | Included in App Service | $0.00 |
| GitHub repo + Actions CI (lint/test/build) | Free plan | $0.00 (≈3–5 min per run, far below 2,000 min/month) |
| Database | SQLite file, self-hosted | $0.00 |
| Authentication | node:crypto, self-hosted | $0.00 |
| Monitoring | App Service Log Stream + `/api/health` | $0.00 |
| DNS/HTTPS | `*.azurewebsites.net` certificate | $0.00 |
| **Total** | | **$0.00 / month** |

## Azure student credit plan ($100)

| Item | Budgeted | Notes |
|---|---|---|
| App Service Free F1 | $0 | Doesn't consume credit |
| Contingency (e.g., B1 hours for a live defense if F1 throttles) | ≤ $15 | Only with team lead approval; deallocate immediately after |
| **Self-imposed hard budget** | **$80** | Required by guidelines |
| Remaining reserve | ≥ $20 | Untouched cushion |

Controls in place:
- Budget **$80** with email alerts at **50% / 75% / 90%** (all team members).
- Everything in **one resource group** → single-click cleanup at term end.
- No always-on paid resources exist to accidentally forget.

> Azure budgets send **notifications**, not hard stops. The team treats every alert as a stop-work
> trigger — documented in the guidelines and followed here.

## What would cost money (and how we avoid it)

| Tempting feature | Paid path | What we do instead |
|---|---|---|
| Managed SQL | Azure SQL ~$4.99+/mo | SQLite file (free) |
| Object storage for images | Blob Storage | Category emoji/placeholder art; optional `imageUrl` field ready for a free bucket later |
| APM/monitoring | Application Insights pay-after-free | Log Stream + structured JSON logs (free) |
| Container registry/deploy | ACR + Container Apps | Node on App Service F1 (free) |
| Auth provider | Entra ID paid / Auth0 | Self-hosted scrypt sessions (free) |

## Scaling path (`id="scaling-path"`)

When the demo outgrows free tiers — documented honestly, not prematurely bought:

| Growth step | Trigger | Free/cheap option | Cost |
|---|---|---|---|
| More traffic than F1's 60 CPU-min/day | Sustained demo load | Azure App Service **B1** for defense day(s), then back to F1 | ~$0.013/hour |
| SQLite write contention | Multi-instance scale-out | Azure SQL free 100k DTU-free sample, or Supabase/Neon free Postgres | $0 |
| Shared rate-limit state | >1 instance | In-memory limiter → database-backed or Upstash free tier | $0 |
| Real image assets | Catalog grows | Azure Blob free-tier allowance or Cloudflare R2 free | $0 |
| Real orders/payments | Post-grade | Payment provider (per-transaction fee), proper PITR backups | Usage-based |

The code is structured for this: one data layer (`src/lib/db.ts`), one config file for env vars,
and no vendor-specific APIs outside Prisma — swapping SQLite for Postgres is a datasource URL
plus a driver adapter change.

## Actual consumption

_To be filled after the live defense: Azure Portal → Cost Management → Actual cost.
Expected: **$0.00** (only free-tier resources deployed)._
