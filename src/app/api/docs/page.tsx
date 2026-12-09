import type { Metadata } from 'next';
import { openApiSpec } from '@/lib/openapi';

export const metadata: Metadata = { title: 'API Docs' };

const methodColors: Record<string, string> = {
  get: 'bg-emerald-100 text-emerald-700',
  post: 'bg-blue-100 text-blue-700',
  patch: 'bg-amber-100 text-amber-700',
  delete: 'bg-red-100 text-red-700',
  put: 'bg-amber-100 text-amber-700',
};

type Spec = typeof openApiSpec;

export default function ApiDocsPage() {
  const paths = (openApiSpec as Spec).paths as Record<
    string,
    Record<string, { summary: string; description?: string; security?: unknown }>
  >;

  const entries = Object.entries(paths).flatMap(([path, methods]) =>
    Object.entries(methods).map(([method, op]) => ({ path, method, op }))
  );

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Stocky API</h1>
          <p className="mt-1 text-sm text-slate-500">
            {entries.length} endpoints · version {(openApiSpec as Spec).info.version}
          </p>
        </div>
        <a
          href="/api/openapi"
          className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          target="_blank"
          rel="noreferrer"
        >
          ⬇ OpenAPI JSON
        </a>
      </div>

      <div className="mt-4 rounded-lg bg-slate-50 px-4 py-3 text-sm text-slate-600">
        <strong>Auth:</strong> POST <code>/api/auth/login</code> sets an HttpOnly session cookie;
        send it with subsequent requests. Admin endpoints require the <code>ADMIN</code> role. The
        machine-readable spec lives at <code>/api/openapi</code>.
      </div>

      <ul className="mt-6 space-y-3">
        {entries.map(({ path, method, op }) => (
          <li key={`${method} ${path}`} className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex flex-wrap items-center gap-3">
              <span
                className={`rounded px-2 py-0.5 font-mono text-xs font-bold uppercase ${methodColors[method] ?? 'bg-slate-100 text-slate-600'}`}
              >
                {method}
              </span>
              <code className="font-mono text-sm font-semibold text-slate-800">{path}</code>
              {'security' in op && op.security ? (
                <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-600">
                  auth
                </span>
              ) : null}
            </div>
            <p className="mt-2 text-sm font-medium text-slate-700">{op.summary}</p>
            {op.description && <p className="mt-1 text-sm text-slate-500">{op.description}</p>}
          </li>
        ))}
      </ul>
    </div>
  );
}
