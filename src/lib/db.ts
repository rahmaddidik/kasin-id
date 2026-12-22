import "server-only";
import { Pool } from "pg";

const databaseRuntime = globalThis as typeof globalThis & {
  kasinDatabasePool?: Pool;
};

function parsePoolNumber(
  raw: string | undefined,
  fallback: number,
  min: number,
  max: number,
) {
  const parsed = Number(raw);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, Math.trunc(parsed)));
}

export function getDatabase() {
  const connectionString = process.env.DATABASE_URL?.trim();
  if (!connectionString) throw new Error("DATABASE_URL is required");

  if (!databaseRuntime.kasinDatabasePool) {
    const pool = new Pool({
      connectionString,
      max: parsePoolNumber(process.env.DB_POOL_MAX, 5, 1, 10),
      connectionTimeoutMillis: parsePoolNumber(
        process.env.DB_CONNECTION_TIMEOUT_MS,
        15_000,
        5_000,
        30_000,
      ),
      idleTimeoutMillis: 20_000,
    });
    pool.on("error", () => undefined);
    databaseRuntime.kasinDatabasePool = pool;
  }

  return databaseRuntime.kasinDatabasePool;
}
