import 'dotenv/config';
import { PrismaClient } from '@prisma/client';

/**
 * PowerX keeps its tables in a dedicated Postgres schema so they never collide
 * with older or unrelated tables that may already exist in the same database.
 */
export const DB_SCHEMA = process.env.DB_SCHEMA || 'powerx';

if (!/^[a-z_][a-z0-9_]*$/.test(DB_SCHEMA)) {
  throw new Error('DB_SCHEMA must be a lowercase identifier.');
}

const buildDatabaseUrl = () => {
  const raw = process.env.DATABASE_URL;
  if (!raw) {
    throw new Error('DATABASE_URL is not defined in environment variables.');
  }
  const url = raw.trim();
  const queryStart = url.indexOf('?');
  const base = queryStart === -1 ? url : url.slice(0, queryStart);
  const params = queryStart === -1
    ? []
    : url.slice(queryStart + 1).split('&').filter((p) => p && !p.startsWith('schema='));
  return `${base}?${[...params, `schema=${DB_SCHEMA}`].join('&')}`;
};

const prisma =
  globalThis.prisma ||
  new PrismaClient({ datasources: { db: { url: buildDatabaseUrl() } } });

if (process.env.NODE_ENV !== 'production') {
  globalThis.prisma = prisma;
}

export default prisma;
