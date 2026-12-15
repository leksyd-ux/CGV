import { existsSync } from "node:fs";

// The Next.js app reads .env.local, but Vitest and the Prisma CLI do not.
// Load a test env first, then the local dev env, so integration tests can run.
for (const file of [".env.test", ".env.local"]) {
  if (existsSync(file)) {
    process.loadEnvFile(file);
  }
}

// Integration tests talk to the same database directly instead of through the
// transaction pooler. This avoids pgbouncer overhead and transaction limits.
// DIRECT_URL is the direct/session connection to the same database.
if (process.env.DIRECT_URL) {
  process.env.DATABASE_URL = process.env.DIRECT_URL;
}
