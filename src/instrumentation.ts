// Instrumentation — structured server logs for observability.
// Errors are emitted as single-line JSON so Azure App Service / Log Stream
// can grep and aggregate them. See docs/MONITORING.md.
export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    // Runs once at server startup.
    console.log(
      JSON.stringify({
        level: 'info',
        event: 'server.start',
        uptimeSeconds: Math.round(process.uptime()),
        node: process.version,
        env: process.env.NODE_ENV ?? 'development',
        ts: new Date().toISOString(),
      })
    );
  }
}

export async function onRequestError(
  error: Error,
  request: { path?: string; method?: string },
  context: { routePath?: string; routeType?: string }
) {
  console.error(
    JSON.stringify({
      level: 'error',
      event: 'request.error',
      message: error.message,
      name: error.name,
      stack: process.env.NODE_ENV === 'production' ? undefined : error.stack,
      path: request.path,
      method: request.method,
      route: context.routePath,
      routeType: context.routeType,
      ts: new Date().toISOString(),
    })
  );
}
