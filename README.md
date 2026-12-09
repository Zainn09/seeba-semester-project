[![CI](https://github.com/Zainn09/seeba-semester-project/actions/workflows/ci.yml/badge.svg)](https://github.com/Zainn09/seeba-semester-project/actions/workflows/ci.yml)

# Stocky — E-Commerce & Inventory Management Platform

A full-stack, cloud-native web application that combines an **e-commerce storefront** with an
**inventory management system** — built as the Semester Project for **Cloud Computing (BSCS-7E/7F/7H/7J)**.

> **Category 1:** Full-Stack Cloud-Native Web Application
> **Platform:** Microsoft Azure | **Budget:** $100 Azure for Students credit (preserved, not burned)
> **Operating model:** zero-cost by default — every dependency is free/open-source

## What it does

- 🛍️ **Storefront** — browse 15 seeded products, search & filter by category, sort, paginate
- 🛒 **Cart & Checkout** — persistent cart (localStorage), stock-aware, idempotent order placement
- 📦 **Inventory management** — stock adjustments with reasons, movement audit log, low-stock alerts
- 👤 **Auth** — register / login with scrypt password hashing and signed HttpOnly session cookies
- 🔧 **Admin console** — dashboard KPIs, product CRUD, order status workflow, stock controls
- 📡 **REST API** — 15 documented endpoints with an OpenAPI 3.1 spec at `/api/openapi`
- 🩺 **Observability** — `/api/health` with DB probe, structured JSON logs, error telemetry
- 🔒 **Security** — RBAC enforced server-side, rate limiting, security headers, early 404s via proxy

## Tech stack (zero-cost first)

| Layer | Choice | Cost |
|---|---|---|
| Framework | Next.js 16 (App Router, Cache Components) | Free / OSS |
| Language | TypeScript (strict) | Free / OSS |
| Styling | Tailwind CSS v4 | Free / OSS |
| Database | SQLite via Prisma 6 + libsql driver adapter | Free / $0 |
| Auth | node:crypto scrypt + HMAC session cookies | Free / $0 |
| Tests | Vitest (unit + integration) | Free / OSS |
| CI/CD | GitHub Actions | Free tier |
| Hosting | Azure App Service Free F1 (student credit reserve) | Free tier |
| Monitoring | App Service log stream + `/api/health` + JSON logs | Free |

No paid services. No credit cards. Azure student credit preserved as reserve.

## Quick start

```bash
npm install            # also generates the Prisma client
cp .env.example .env   # then set a real SESSION_SECRET
npm run db:migrate     # create the SQLite database
npm run db:seed        # load demo catalog, users and orders
npm run dev            # http://localhost:3000
```

Demo accounts (seeded — change before any real deployment):

| Role | Email | Password |
|---|---|---|
| Admin | `admin@stocky.dev` | `admin1234` |
| Customer | `customer@stocky.dev` | `customer123` |

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build / serve |
| `npm run lint` | ESLint |
| `npm test` | Vitest unit + integration tests |
| `npm run db:generate` | Regenerate Prisma client (offline-safe wrapper) |
| `npm run db:migrate` | Apply SQL migrations (idempotent) |
| `npm run db:seed` | Seed demo data (idempotent) |

## Deployment

Three supported paths — pick by where you're hosting. **A** is the course target, **B** is the
zero-dependency default, **C** is for serverless hosts like Vercel.

### Option A — Azure App Service (course target · SQLite · $0)

Uses the pre-built GitHub Actions pipeline (`.github/workflows/deploy.yml`).

1. **One-time Azure setup** (group member with the $100 student credit):
   ```bash
   az group create --name rg-stocky-students --location westeurope
   ```
   or in the portal: **Resource groups → Create**.
2. **Grant teammates access** (no password sharing):
   Resource group → **Access control (IAM) → Add role assignment → Contributor** → add each
   member's account.
3. **Budget alerts (mandatory):** **Cost Management → Budgets → Add** →
   amount **$80 USD**, alerts at **50% / 75% / 90%**, email all members.
4. **Create the Web App:**
   - Pricing tier: **Free F1** · Runtime: **Node 22 LTS** · Region: any free-tier region
5. **App Service configuration** (Portal → App → Settings → **Configuration**):
   | Setting | Value |
   |---|---|
   | Application setting `SESSION_SECRET` | `node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"` |
   | Application setting `DATABASE_URL` | `file:/home/data/stocky.db` (persists across deploys) |
   | **Startup command** | `npm run db:migrate && npm run db:seed && npm start` |
6. **Wire up GitHub** (repo → Settings → Secrets and variables):
   - Secret `AZURE_WEBAPP_PUBLISH_PROFILE` ← App Service → **Get publish profile** (paste XML)
   - Variable `AZURE_WEBAPP_NAME` ← e.g. `stocky-students`
   - Variable `APP_URL` ← e.g. `https://stocky-students.azurewebsites.net`
7. **Push to `main`** → CI runs lint → typecheck → test → build → health, then the deploy job
   publishes to Azure and curls `APP_URL/api/health`.
   *(Until `AZURE_WEBAPP_NAME` exists the deploy job skips cleanly — CI stays green.)*
8. **Verify:** open `APP_URL` — seeded catalog, log in as `admin@stocky.dev / admin1234`.

Full detail: [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

### Option B — SQLite anywhere (local / VPS / Azure · $0)

SQLite needs a **writable, persistent disk** — works locally and on Azure App Service
(`/home/data`), *not* on read-only serverless filesystems (Vercel, Netlify functions).

```bash
npm ci
cp .env.example .env                    # set SESSION_SECRET (see Quick start)
npm run db:migrate && npm run db:seed   # create + populate dev.db
npm run build
SESSION_SECRET=<your-secret> npm start   # http://localhost:3000
```

Back up by copying `dev.db`; restore by putting it back. No external services.

### Option C — Vercel + Neon (or Supabase) Postgres ($0)

Serverless hosts can't host SQLite, so point the app at a **free-tier hosted Postgres**.
Neon and Supabase both have always-free plans — no credit card.

1. **Create the database:**
   - [neon.tech](https://neon.tech) → New project → copy the **pooled** connection string
     (PostgreSQL URL), *or*
   - [supabase.com](https://supabase.com) → New project → **Connect → URI** (use the pooler URI,
     port `6543`)
2. **Switch Prisma to Postgres** (two files):
   ```prisma
   // prisma/schema.prisma — first line
   datasource db { provider = "postgresql" … }
   ```
   ```bash
   npm i @prisma/adapter-pg pg && npm i -D @types/pg
   ```
   and in `src/lib/db.ts`, construct `PrismaPg({ connectionString })` when
   `DATABASE_URL` starts with `postgres` (keep the libsql branch for SQLite).
3. **Migrate:** `npx prisma migrate deploy` (CI-safe, no engine downloads at runtime) — add it
   to the build command so Vercel runs it before `next build`.
4. **Vercel project settings → Environment Variables:**
   | Name | Value |
   |---|---|
   | `DATABASE_URL` | the Neon/Supabase connection string |
   | `SESSION_SECRET` | same generator as Option A |
5. **Deploy:** import the GitHub repo in Vercel → Deploy. Seed once with
   `npm run db:seed` (Vercel → Terminal, or run locally against the same URL).
6. **Verify:** `https://<app>.vercel.app/api/health` → `"status":"ok"` with
   `"database":{"ok":true}`.

> The committed pipeline and docs are SQLite-first (Options A/B). Option C needs the adapter
> swap in step 2 — that's the only code change; everything else (APIs, auth, CI) is identical.

## Documentation

All project documentation lives in [`docs/`](docs/):

| Doc | Contents |
|---|---|
| [SYSTEM_ARCHITECTURE.md](docs/SYSTEM_ARCHITECTURE.md) | Architecture diagram, Well-Architected alignment |
| [DATABASE_DESIGN.md](docs/DATABASE_DESIGN.md) | Entities, relationships, indexes, migrations |
| [API_DOCUMENTATION.md](docs/API_DOCUMENTATION.md) | Endpoint contracts + OpenAPI reference |
| [SECURITY.md](docs/SECURITY.md) | AuthN/AuthZ, headers, rate limits, threat notes |
| [DEPLOYMENT.md](docs/DEPLOYMENT.md) | CI/CD, Azure setup, startup commands |
| [ENVIRONMENT_VARIABLES.md](docs/ENVIRONMENT_VARIABLES.md) | Every env var and where it's set |
| [COST_ESTIMATION.md](docs/COST_ESTIMATION.md) | Monthly cost model, Azure credit plan |
| [COST_AND_DEPENDENCY_REGISTER.md](docs/COST_AND_DEPENDENCY_REGISTER.md) | Every dependency cost-assessed |
| [MONITORING.md](docs/MONITORING.md) | Health checks, logs, telemetry walkthrough |
| [TESTING.md](docs/TESTING.md) | Test strategy and how to run it |
| [WELL_ARCHITECTED.md](docs/WELL_ARCHITECTED.md) | WAF self-assessment with trade-offs |
| [FINAL_REPORT.md](docs/FINAL_REPORT.md) | Completion status of every requirement |

## Project lifecycle

`Development → Architecture & Governance → CI/CD → Deployment & Monitoring` —
each stage is implemented and documented; see [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).
