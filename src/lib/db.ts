// Prisma client singleton with the libsql (driver adapter) — no native engine binaries.
// See docs/DATABASE_DESIGN.md
import { PrismaClient } from '@prisma/client';
import { PrismaLibSQL } from '@prisma/adapter-libsql';
import path from 'node:path';

function resolveDbUrl(): string {
  const url = process.env.DATABASE_URL ?? 'file:./dev.db';
  // Resolve relative file: URLs against the project root (works from any cwd)
  if (url.startsWith('file:./')) {
    return `file:${path.join(/* turbopackIgnore: true */ process.cwd(), url.slice('file:'.length))}`;
  }
  return url;
}

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const db =
  globalForPrisma.prisma ??
  new PrismaClient({
    adapter: new PrismaLibSQL({ url: resolveDbUrl() }),
  });

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = db;
