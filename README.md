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
