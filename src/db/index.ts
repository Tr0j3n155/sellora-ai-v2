import { drizzle } from "drizzle-orm/postgres-js";
import type { PgDatabase } from "drizzle-orm/pg-core";
import postgres from "postgres";
import * as schema from "./schema";

type Db = ReturnType<typeof drizzle<typeof schema>>;

const globalForDb = globalThis as unknown as { __selloraSql?: ReturnType<typeof postgres>; __selloraDb?: Db };

const create = (): Db => {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not set. Copy .env.example to .env and fill it in.");
  }
  const sql = postgres(connectionString, { max: 10, prepare: false });
  globalForDb.__selloraSql = sql;
  return drizzle(sql, { schema });
};

export const db: Db = globalForDb.__selloraDb ?? create();
if (process.env.NODE_ENV !== "production") globalForDb.__selloraDb = db;

// Driver-agnostic handle so repositories work against both the production driver
// (postgres-js) and the in-process Postgres used by tests (PGlite).
export type Database = PgDatabase<any, typeof schema>;
export type { Db };
export { schema };
