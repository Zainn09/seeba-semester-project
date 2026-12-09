# Environment Variables — Stocky

Every runtime knob the app reads. Nothing else is configurable via environment.

## Application

| Variable | Required | Default | Where | Description |
|---|---|---|---|---|
| `DATABASE_URL` | ✅ (has default) | `file:./dev.db` | `.env` locally · App Service **Application Settings** in Azure | SQLite location. Relative `file:./x` resolves against the project root; use an **absolute** path in Azure so deploys don't overwrite data, e.g. `file:/home/data/stocky.db` |
| `SESSION_SECRET` | ✅ in production | dev-only fallback | `.env` locally · App Service Application Settings | HMAC key for session cookies. ≥ 16 chars; the app **throws at startup** in production if missing. Generate with:<br>`node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"` |
| `NODE_ENV` | set by Next.js | `development` | — | `production` under `next start`; controls `Secure` cookies and error detail |

## Build / CI only

| Variable | Where | Description |
|---|---|---|
| `SESSION_SECRET` (dummy) | GitHub Actions deploy build step | Satisfies build-time env checks — never used at runtime (Azure has its own) |
| `DATABASE_URL=file:./build.db` | GitHub Actions deploy build step | Keeps CI builds off the developer database |

## Not used (intentionally)

| Variable | Why absent |
|---|---|
| `REDIS_URL`, `DATABASE_CONNECTION_STRING`… | No external services — everything is free/self-hosted |
| `NEXT_PUBLIC_*` secrets | Nothing secret is ever shipped to the browser bundle |

## Where values live

| Environment | File / place |
|---|---|
| Local dev | `.env` (copy from `.env.example`, git-ignored) |
| GitHub Actions | Repository **Secrets** (`AZURE_WEBAPP_PUBLISH_PROFILE`) and **Variables** (`AZURE_WEBAPP_NAME`, `APP_URL`) |
| Azure App Service | Portal → App → Settings → **Configuration → Application settings** (app settings become env vars at runtime) |

## Security notes

- `.env` is ignored by git (` .env*` with an explicit `!.env.example` exception).
- `.env.example` contains placeholders only.
- Rotating `SESSION_SECRET` immediately invalidates all sessions (acceptable — it's a demo
  store; document the rotation if performed).
