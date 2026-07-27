import { config } from "dotenv";
import { defineConfig } from "prisma/config";

config({ path: ".env.local" });
config();

export default defineConfig({
  schema: "prisma/schema",
  migrations: {
    path: "prisma/schema/migrations",
  },
  datasource: {
    // `prisma generate` runs during Vercel's dependency installation and does
    // not connect to the database. Keep generation available before deployment
    // secrets are injected; migrate commands still use the real URL locally.
    url:
      process.env.DIRECT_URL ??
      process.env.DATABASE_URL ??
      "postgresql://build:build@localhost:5432/build",
  },
});
