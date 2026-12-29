import prisma, { DB_SCHEMA } from './prisma.js';

const s = `"${DB_SCHEMA}"`;

const createEnum = (name, values) => `
DO $$ BEGIN
  CREATE TYPE ${s}."${name}" AS ENUM (${values.map((v) => `'${v}'`).join(', ')});
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;`;

// Mirrors prisma/schema.prisma. Every statement is idempotent.
const statements = [
  `CREATE SCHEMA IF NOT EXISTS ${s}`,
  createEnum('Role', ['ADMIN', 'MANAGER', 'SALES_EXECUTIVE']),
  createEnum('ActivityType', ['NOTE', 'CALL', 'MEETING', 'STATUS_CHANGE', 'EMAIL']),
  createEnum('LeadStatus', ['NEW', 'CONTACTED', 'QUALIFIED', 'LOST', 'WON']),
  `CREATE TABLE IF NOT EXISTS ${s}."users" (
    "id" SERIAL PRIMARY KEY,
    "email" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "role" ${s}."Role" NOT NULL DEFAULT 'SALES_EXECUTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "resetPasswordToken" TEXT,
    "resetPasswordExpires" TIMESTAMP(3)
  )`,
  `CREATE TABLE IF NOT EXISTS ${s}."leads" (
    "id" SERIAL PRIMARY KEY,
    "firstName" TEXT NOT NULL,
    "lastName" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT,
    "organization" TEXT,
    "status" ${s}."LeadStatus" NOT NULL DEFAULT 'NEW',
    "ownerId" INTEGER NOT NULL REFERENCES ${s}."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS ${s}."activities" (
    "id" SERIAL PRIMARY KEY,
    "type" ${s}."ActivityType" NOT NULL,
    "content" TEXT NOT NULL,
    "leadId" INTEGER NOT NULL REFERENCES ${s}."leads"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    "userId" INTEGER NOT NULL REFERENCES ${s}."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "users_email_key" ON ${s}."users"("email")`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "leads_email_key" ON ${s}."leads"("email")`,
  `CREATE INDEX IF NOT EXISTS "leads_ownerId_idx" ON ${s}."leads"("ownerId")`,
  `CREATE INDEX IF NOT EXISTS "activities_leadId_createdAt_idx" ON ${s}."activities"("leadId", "createdAt" DESC)`,
];

export const ensureDatabaseSchema = async () => {
  await prisma.$transaction(async (tx) => {
    await tx.$executeRawUnsafe('SELECT pg_advisory_xact_lock(7421903)');
    for (const statement of statements) {
      await tx.$executeRawUnsafe(statement);
    }
  }, { timeout: 30000 });
};
