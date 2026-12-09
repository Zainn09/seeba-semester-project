# Stocky — E-Commerce & Inventory Management Platform

A full-stack, cloud-native web application that combines an **e-commerce storefront** with an
**inventory management system** — built as the Semester Project for **Cloud Computing (BSCS-7E/7F/7H/7J)**.

> **Category 1:** Full-Stack Cloud-Native Web Application
> **Platform:** Microsoft Azure | **Budget:** $100 Azure for Students credit (preserved, not burned)

## What it does

- 🛍️ **Storefront** — browse products, search & filter by category, view product details
- 🛒 **Cart & Checkout** — client-side cart, order placement, stock-aware checkout
- 📦 **Inventory management** — stock levels, low-stock alerts, stock movement log, adjustments
- 👤 **Auth** — register / login with secure password hashing and session cookies
- 🔧 **Admin dashboard** — product CRUD, order management, inventory controls
- 📈 **API** — documented REST API for products, orders, inventory, and health

## Tech stack (zero-cost first)

| Layer       | Choice                          | Cost            |
|-------------|---------------------------------|-----------------|
| Framework   | Next.js 16 (App Router)         | Free / OSS      |
| Language    | TypeScript                      | Free / OSS      |
| Styling     | Tailwind CSS v4                 | Free / OSS      |
| Database    | SQLite via Prisma (file-based)  | Free / $0       |
| Auth        | Custom sessions (node:crypto)   | Free / $0       |
| CI/CD       | GitHub Actions                  | Free tier       |
| Hosting     | Azure App Service Free F1       | Free tier       |
| Monitoring  | App Service logs + /api/health  | Free            |

No paid services. No credit cards. Azure student credit preserved as reserve.

## Getting started

```bash
npm install
npx prisma db push      # create the SQLite database
npm run seed            # load sample products & users
npm run dev             # http://localhost:3000
```

Default admin: `admin@stocky.dev` / `admin1234` (seeded — change in production).

## Documentation

See the `docs/` folder for architecture, database design, API reference, security,
deployment, cost register, monitoring, and testing guides.

## Project lifecycle

`Development → Architecture → CI/CD → Deployment & Monitoring` — see [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).
