// Recreate a throwaway test database before the suite runs.
import { execFileSync } from 'node:child_process';
import { existsSync, rmSync } from 'node:fs';
import path from 'node:path';

export default function globalSetup() {
  const root = process.cwd();
  const testDb = path.join(root, 'test.db');
  for (const f of [testDb, `${testDb}-journal`, `${testDb}-wal`, `${testDb}-shm`]) {
    if (existsSync(f)) rmSync(f);
  }
  execFileSync(process.execPath, [path.join(root, 'scripts', 'migrate.mjs')], {
    env: { ...process.env, DATABASE_URL: 'file:./test.db' },
    stdio: 'inherit',
  });
}
