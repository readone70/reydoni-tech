import "server-only";
import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { attachDatabasePool } from "@vercel/functions";
import { PrismaClient } from "@/generated/prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function createClient() {
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 5, // small pool per serverless instance; Neon's pooler handles the rest
    idleTimeoutMillis: 5_000,
  });
  // On Vercel, closes idle connections before a function instance is suspended.
  attachDatabasePool(pool);
  return new PrismaClient({ adapter: new PrismaPg(pool) });
}

// Reuse one client per server instance (and across hot reloads in dev).
export const db = globalForPrisma.prisma ?? createClient();
globalForPrisma.prisma = db;
