import { drizzle } from "drizzle-orm/postgres-js";
import type { PgDatabase } from "drizzle-orm/pg-core";
import postgres from "postgres";
import * as schema from "./schema";

type Db = ReturnType<typeof drizzle<typeof schema>>;

const globalForDb = globalThis as unknown as { __selloraDb?: Db };

const create = (): Db => {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not set. Copy .env.example to .env and fill it in.");
  }
  // Supabase's transaction pooler rejects prepared statements, so they stay off by default.
  // Set PG_PREPARE=true only for a direct connection that supports them (local Postgres, PGlite).
  const prepare = process.env.PG_PREPARE === "true";
  const max = Number(process.env.PG_POOL_MAX ?? 10);
  return drizzle(postgres(connectionString, { max, prepare }), { schema });
};

const resolve = (): Db => {
  if (!globalForDb.__selloraDb) globalForDb.__selloraDb = create();
  return globalForDb.__selloraDb;
};

/**
 * Resolved on first use, not at import time, so a build or a health check never needs
 * a database connection. Repositories take a Database handle, which keeps them testable.
 */
export const db: Db = new Proxy({} as Db, {
  get(_target, property, receiver) {
    const real = resolve();
    const value = Reflect.get(real as object, property, receiver);
    return typeof value === "function" ? value.bind(real) : value;
  },
});

export type Database = PgDatabase<any, typeof schema>;
export type { Db };
export { schema };
