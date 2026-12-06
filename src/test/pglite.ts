import { readFileSync } from "node:fs";
import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import * as schema from "@/db/schema";

export type TestDb = ReturnType<typeof drizzle<typeof schema>>;

const MIGRATIONS = ["drizzle/0000_init.sql"];

export const createTestDb = async (): Promise<{ db: TestDb; client: PGlite }> => {
  const client = new PGlite();
  for (const file of MIGRATIONS) {
    const sql = readFileSync(join(process.cwd(), file), "utf8");
    await client.exec(sql);
  }
  const db = drizzle(client, { schema });
  return { db, client };
};
