# Cost & Dependency Register — Stocky

Every external dependency and service, assessed before adoption. Pricing verified against
official provider docs on **2026-12-09**; re-verify before final deployment.

## Runtime services & hosting

| # | Technology | Purpose | Category | License | Pricing model | Free-tier status | Usage limits | Overage behavior | Card required? | Best free alternative | Decision |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | **Azure App Service Free F1** | Host the Next.js app | Hosting | Proprietary (Azure terms) | Free tier | Permanent while available | 60 CPU min/day, 1 GB RAM, shared hardware | App pauses/stays up depending on usage; no auto-upgrade to paid | No (student credit program) | Cloudflare Workers / Vercel Hobby (rejected: course requires Azure demonstration) | **Selected** |
| 2 | **Azure Student $100 credit** | Reserve for services F1 can't cover | Cloud budget | Azure for Students | One-time student credit | Expires with student eligibility | $100 total, $80 self-imposed budget, alerts 50/75/90% | Credits exhausted → resources stop; budgets notify only | No | Use only free-tier services (our default) | **Reserve — not consumed by design** |
| 3 | **GitHub Actions** | CI/CD | CI/CD | GitHub Terms | Free tier | Permanent for public/limited private usage | 2,000 min/month (personal free) | Pipelines queue/fail beyond quota; no auto-paid upgrade | No | Azure DevOps free tier (rejected: Actions already integrated) | **Selected** |
| 4 | **GitHub (repo, issues, PRs)** | Source control | SCM | GitHub Terms | Free | Permanent | Standard free-plan quotas | Hard limits, never charges | No | GitLab.com free tier | **Selected** |
| 5 | **SQLite (via libsql)** | Primary database | Database | Public domain (SQLite) / MIT (libsql) | Free, self-hosted file | Permanent | 281 TB theoretical; practical disk quota only | File grows; no automatic billing anywhere | No | PostgreSQL self-hosted (rejected: needs a server process to host it) | **Selected** |
| 6 | **Node.js 22 LTS** | Runtime | Runtime | MIT | Free | Permanent | — | — | No | — | **Selected** |

## npm packages (dependencies)

| # | Package | Purpose | Category | License | Pricing | Free status | Limits / notes | Overage | Card | Alternative | Decision |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 7 | `next` | Web framework (App Router, API routes, proxy) | Framework | MIT | Free OSS | Permanent | — | — | No | SvelteKit/Remix (rejected: team stack is React) | **Selected** |
| 8 | `react`, `react-dom` | UI library | UI | MIT | Free OSS | Permanent | — | — | No | — | **Selected** |
| 9 | `typescript` | Type safety | Language | Apache-2.0 | Free OSS | Permanent | — | — | No | — | **Selected** |
| 10 | `tailwindcss` (+ `@tailwindcss/turbopack`) | Styling | UI | MIT | Free OSS | Permanent | — | — | No | Plain CSS / Bootstrap (rejected: slower to build UI) | **Selected** |
| 11 | `prisma` (dev) + `@prisma/client` | ORM / typed client | Database | Apache-2.0 | Free OSS | Permanent | `engineType="client"` — no hosted Prisma Accelerate used | N/A (no cloud component) | No | Drizzle (rejected: Prisma schema is clearer for the report) | **Selected** |
| 12 | `@prisma/adapter-libsql` + `@libsql/client` | Driver adapter (WASM engine — no native binaries) | Database driver | MIT | Free OSS | Permanent | In-process SQLite | — | No | better-sqlite3 (rejected: native build needs network) | **Selected** |
| 13 | `vitest` | Test runner | Testing | MIT | Free OSS | Permanent | — | — | No | Jest (rejected: slower ESM/TS setup) | **Selected** |
| 14 | `eslint` + `eslint-config-next` | Linting | Quality | MIT / MIT | Free OSS | Permanent | — | — | No | — | **Selected** |
| 15 | `@types/*` | Type definitions | Types | MIT | Free OSS | Permanent | — | — | No | — | **Selected** |
| 16 | *node:crypto (built-in)* | Password hashing (scrypt), HMAC sessions | Auth | Node.js license | Free, built-in | Permanent | — | — | No | bcrypt (rejected: native build) · Auth0/Cognito (rejected: paid/limited free) | **Selected** |
| 17 | *node:sqlite / libsql file* | — (see #5) | — | — | — | — | — | — | — | — | — |

## Rejected technologies (and why)

| Technology | Category | Why rejected |
|---|---|---|
| Prisma schema-engine binaries | DB tooling | Downloads from `binaries.prisma.sh` — offline/restricted environments can't fetch them; replaced with hand-written SQL migrations + offline-safe generate wrapper |
| `better-sqlite3` | DB driver | Requires node-gyp native build (downloads Node headers) — fails in restricted networks; libsql ships prebuilt via npm |
| Azure SQL Database | Database | Serverless tier still costs after free allowance; SQLite meets demo needs at $0 (documented scaling path instead) |
| Azure Cosmos DB | Database | Request-unit billing — burns credit; no free permanent tier for this workload |
| Auth0 / Firebase Auth paid tiers | Auth | Paid beyond small free quotas; custom scrypt+cookie auth is $0 and fully under our control |
| Vercel/Cloudflare/Netlify hosting | Hosting | Genuinely free, **but** the course requires demonstrating Azure services — used only as documented fallback |
| Next.js Google Fonts (`next/font/google`) | Assets | Build-time download from Google — removed for offline-reproducible builds; system font stack instead |
| Zod / premium UI kits | Validation/UI | Hand-rolled validators cover the needs; no paid components anywhere |

## Azure resources actually deployed

| Resource | Tier | Expected cost | Justification |
|---|---|---|---|
| App Service Plan (Linux, Node 22) | **Free F1** | **$0** | Course requirement: host on Azure; F1 is permanently free |
| Resource Group `rg-stocky-students` | — | $0 itself | Organizational boundary + single delete at term end |
| Budget ($80, alerts 50/75/90%) | — | $0 | Required by guidelines; protects remaining credit |

**Nothing else is deployed.** No VMs, no ACR, no Key Vault, no databases, no gateways — each
was evaluated and rejected under the zero-cost policy.
