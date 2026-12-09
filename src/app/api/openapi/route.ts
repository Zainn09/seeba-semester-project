// GET /api/openapi — machine-readable OpenAPI 3.1 specification.
import { openApiSpec } from '@/lib/openapi';

export function GET() {
  return Response.json(openApiSpec, {
    headers: { 'Cache-Control': 'public, max-age=300' },
  });
}
