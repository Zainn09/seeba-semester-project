// prisma.mjs — cross-platform wrapper around the Prisma CLI.
// In restricted/offline environments binaries.prisma.sh is unreachable, so we
// point the engine env vars at harmless existing files. `prisma generate` with
// engineType = "client" (Rust-free) never actually executes them, and on
// machines with open network the vars are simply ignored overrides that keep
// the CLI from attempting a download. CI runs with network access and works
// either way.
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

const env = { ...process.env };
const dummy = process.execPath; // node itself — exists and is executable everywhere
if (existsSync(dummy)) {
  env.PRISMA_SCHEMA_ENGINE_BINARY ??= dummy;
  env.PRISMA_QUERY_ENGINE_LIBRARY ??= dummy;
  env.PRISMA_QUERY_ENGINE_BINARY ??= dummy;
}

const prismaBin = path.join(root, 'node_modules', 'prisma', 'build', 'index.js');
const result = spawnSync(process.execPath, [prismaBin, ...process.argv.slice(2)], {
  stdio: 'inherit',
  env,
  cwd: root,
});
process.exit(result.status ?? 1);
