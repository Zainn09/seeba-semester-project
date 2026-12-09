// migrate.mjs — applies prisma/migrations/*.sql in order, once each.
// Keeps track of applied files in the _prisma_migrations table.
// (Hand-rolled because prisma db push requires the schema-engine binary.)
import { createClient } from '@libsql/client';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const migrationsDir = path.join(__dirname, '..', 'prisma', 'migrations');

const url = process.env.DATABASE_URL ?? 'file:./dev.db';
// Resolve relative file: URLs against the repo root so it works from any cwd
const resolved = url.startsWith('file:./')
  ? `file:${path.join(__dirname, '..', url.slice('file:'.length))}`
  : url;

const db = createClient({ url: resolved });

await db.execute(
  `CREATE TABLE IF NOT EXISTS _prisma_migrations (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     name TEXT NOT NULL UNIQUE,
     appliedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`
);

const applied = new Set(
  (await db.execute('SELECT name FROM _prisma_migrations')).rows.map((r) => r.name)
);

const files = (await readdir(migrationsDir)).filter((f) => f.endsWith('.sql')).sort();

let ran = 0;
for (const file of files) {
  if (applied.has(file)) continue;
  const sql = await readFile(path.join(migrationsDir, file), 'utf8');
  await db.executeMultiple(sql);
  await db.execute({ sql: 'INSERT INTO _prisma_migrations (name) VALUES (?)', args: [file] });
  console.log(`✔ applied ${file}`);
  ran++;
}

console.log(ran === 0 ? 'Database already up to date.' : `Applied ${ran} migration(s).`);
db.close();
