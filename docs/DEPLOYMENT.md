# Deployment — Stocky

Pipeline: **GitHub Actions** (free) → **Azure App Service Free F1** (student credit reserve).

```
push to main ──▶ CI job (lint → test → build → health check)
                     │
                     ▼
              deploy job (skipped until AZURE_WEBAPP_NAME is set)
                     │  azure/webapps-deploy@v3 (publish profile)
                     ▼
              Azure App Service (Oryx builds Node app)
                     │  startup: migrate → seed → start
                     ▼
              post-deploy health check (/api/health)
```

Workflows: [`.github/workflows/ci.yml`](../.github/workflows/ci.yml) and
[`.github/workflows/deploy.yml`](../.github/workflows/deploy.yml).

## One-time Azure setup (per group)

1. **Subscription owner:** the group member with the $100 Azure for Students credit.
2. **Resource group:** create ONE resource group, e.g. `rg-stocky-students` (West Europe or any
   free-tier-eligible region).
3. **Grant the team access (no password sharing):**
   Resource group → **Access control (IAM) → Add role assignment → Contributor** → add every
   group member's account.
4. **Budget alerts (mandatory):** Cost Management + Billing → **Budgets → Add**
   - Amount: **$80 USD**, scope: the resource group
   - Alerts at **50% / 75% / 90%** → email all members
   (Budgets notify; they are not hard caps — treat alerts as hard stops.)
5. **App Service plan:** Web App → create with:
   - Pricing tier: **Free F1** (no cost while credits are reserved for what F1 can't do)
   - Runtime: **Node 22 LTS**
6. **App Service configuration:**
   - **Configuration → Application settings:**
     | Name | Value |
     |---|---|
     | `SESSION_SECRET` | (generated, keep private) |
     | `DATABASE_URL` | `file:/home/data/stocky.db` — `/home` persists across deploys |
   - **Startup command:** `npm run db:migrate && npm run db:seed && npm start`
     (both scripts are idempotent — safe on every restart)
7. **GitHub repository settings:**
   - Secret `AZURE_WEBAPP_PUBLISH_PROFILE` — from App Service → Get publish profile (downloads a XML containing the username/password; paste the whole XML).
   - Variable `AZURE_WEBAPP_NAME` — e.g. `stocky-students`
   - Variable `APP_URL` — e.g. `https://stocky-students.azurewebsites.net`

Until `AZURE_WEBAPP_NAME` exists, the deploy job is skipped and CI stays green — the pipeline
never goes red just because Azure isn't provisioned yet.

## What happens on each push to main

1. Checkout → Node 22 → `npm ci`
2. `npm run lint` — ESLint (fails the build on errors)
3. `npm test` — Vitest unit + integration tests (throwaway `test.db`)
4. `npm run build` — Next.js production build
5. Health check against a locally started server (`/api/health`)
6. *(deploy job)* rebuild, publish to Azure, then poll `APP_URL/api/health` for up to 2.5 min

Deployment failures are visible: any failed step fails the workflow (no silent skip), and
`concurrency: production` prevents two deploys racing each other.

## Local production run (mirrors Azure)

```bash
npm ci
npm run db:migrate && npm run db:seed
npm run build
SESSION_SECRET=$(node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))") npm start
curl -s localhost:3000/api/health
```

## Data persistence & backup

- Azure database path `file:/home/data/stocky.db` lives **outside** `wwwroot`, so Oryx
  deployments never overwrite data.
- **Backup:** Kudu/SSH → `cp /home/data/stocky.db /home/data/backups/stocky-$(date +%F).db`,
  or download via the App Service console. There is no automated PITR on the free tier —
  acceptable for a demo; documented as a limitation.
- **Restore:** stop the app, replace the file, start.

## Rollback

GitHub → Actions → the last green run → **Re-run jobs** redeploys that commit; or locally:
`git checkout <good-sha> && git push origin main`. Database migrations are forward-only —
reverting code is safe because migrations are additive.

## Cost controls on Azure

- Everything in **one resource group** → one clean delete when the term ends
  (resource group → Delete removes every cost).
- Free F1 App Service, no VMs, no clusters, no gateways.
- Full cost model: [COST_ESTIMATION.md](COST_ESTIMATION.md).
