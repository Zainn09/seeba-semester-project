# Testing — Stocky

Runner: **Vitest** (free, open source). Three layers: unit, integration, and pipeline smoke tests.

## Running

```bash
npm test           # single run (used by CI)
npm run test:watch # watch mode
```

`tests/global-setup.ts` recreates a **throwaway `test.db`** (migrated from
`prisma/migrations/`) before every run, and `tests/setup.ts` points the app's `DATABASE_URL`
at it — **tests never touch your `dev.db`**.

## What is covered (21 tests, 5 files)

### Unit — `src/lib/__tests__/`

| File | Covers |
|---|---|
| `password.test.ts` | scrypt hash/verify round-trip, wrong password, unique salts, malformed hashes rejected **without throwing** |
| `session-token.test.ts` | signed token round-trip, **tampered payload rejected**, expired token rejected, garbage input |
| `money.test.ts` | cents formatting, price-string parsing (`19.99`, `$42`, `7.5`), invalid inputs (`-5`, `1.999`, `1,000`) |
| `api.test.ts` | validation helpers (length/pattern/bounds), **rate limiter** window behavior and per-key isolation |

### Integration — `tests/orders.test.ts` (real SQLite)

| Test | Asserts |
|---|---|
| Empty cart | rejected with `OrderError` |
| Duplicate line items | rejected |
| Happy path | order created, **stock decremented**, `ORDER` stock movement recorded, total computed server-side |
| Idempotency | same key → same order, **stock deducted exactly once** |
| Oversell attempt | refused with the real remaining quantity |

### Pipeline smoke tests — `.github/workflows/ci.yml`

Every push/PR additionally runs: `lint → test → build → start server → GET /api/health`.
The deploy workflow repeats lint/test/build **before** touching Azure, and polls
`APP_URL/api/health` after deploying — a broken deploy fails visibly.

## Not automated (honest list)

| Gap | How it's mitigated |
|---|---|
| Browser E2E (Playwright) | Not installed — would need browser binaries; core flows verified manually with curl + the live app; adding Playwright is the documented next step |
| Load test | Free-tier single instance; rate limiter + pagination are the design answer; noted in [WELL_ARCHITECTED.md](WELL_ARCHITECTED.md) |
| Visual regression | Out of scope for the course |

## Design rules followed

- Failing tests are **never** skipped or deleted to go green (the oversell test was fixed by
  correcting the test's premise, not by weakening the assertion).
- Tests assert **behavior** (stock numbers, statuses, tokens), not implementation details.
- The database used by tests is disposable and git-ignored (`test.db`).
