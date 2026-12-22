import "server-only";
import { Pool } from "pg";

const databaseRuntime = globalThis as typeof globalThis & {
  kasinDatabasePool?: Pool;
};

export function getDatabase() {
  const connectionString = process.env.DATABASE_URL?.trim();
  if (!connectionString) throw new Error("DATABASE_URL is required");

  databaseRuntime.kasinDatabasePool ??= new Pool({
    connectionString,
    max: 5,
    connectionTimeoutMillis: 5_000,
    idleTimeoutMillis: 30_000,
  });
  return databaseRuntime.kasinDatabasePool;
}
