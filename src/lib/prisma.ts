import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function createPrismaClient() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL is not configured");
  const caPath =
    process.env.DATABASE_SSL_CA_PATH || "cert/supabase-ca.crt";
  const ca = readFileSync(resolve(process.cwd(), caPath), "utf8");
  const databaseUrl = new URL(connectionString);

  // node-postgres lets SSL query parameters override the explicit `ssl`
  // object. Remove them so the pinned Supabase CA below is actually used.
  for (const parameter of [
    "sslmode",
    "sslcert",
    "sslkey",
    "sslrootcert",
  ]) {
    databaseUrl.searchParams.delete(parameter);
  }

  const adapter = new PrismaPg({
    connectionString: databaseUrl.toString(),
    ssl: { ca, rejectUnauthorized: true },
    max: 5,
    connectionTimeoutMillis: 10_000,
    idleTimeoutMillis: 30_000,
  });
  return new PrismaClient({ adapter });
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
