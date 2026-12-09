// GET /api/health — liveness + database connectivity probe.
// Used by CI post-deploy checks and the Azure monitoring walkthrough.
import { connection } from 'next/server';
import { db } from '@/lib/db';
import { jsonOk } from '@/lib/api';

const startedAt = Date.now();

export async function GET() {
  await connection(); // always evaluated at request time

  const checks: Record<string, { ok: boolean; detail?: string }> = {};
  try {
    await db.$queryRaw`SELECT 1`;
    checks.database = { ok: true };
  } catch (err) {
    checks.database = { ok: false, detail: err instanceof Error ? err.message : 'unknown error' };
  }

  const healthy = Object.values(checks).every((c) => c.ok);
  const body = {
    status: healthy ? ('ok' as const) : ('degraded' as const),
    version: process.env.npm_package_version ?? '0.1.0',
    environment: process.env.NODE_ENV ?? 'development',
    uptimeSeconds: Math.round((Date.now() - startedAt) / 1000),
    timestamp: new Date().toISOString(),
    checks,
  };

  return healthy ? jsonOk(body) : Response.json(body, { status: 503 });
}
