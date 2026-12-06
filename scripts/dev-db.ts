import { readFileSync } from "node:fs";
import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";

const port = Number(process.env.PGLITE_PORT ?? 5433);

const main = async () => {
  const db = new PGlite();
  const sql = readFileSync(join(process.cwd(), "drizzle/0000_init.sql"), "utf8");
  await db.exec(sql);

  const server = new PGLiteSocketServer({ db, port, host: "127.0.0.1", idleTimeout: 0, maxConnections: 10 });
  await server.start();
  console.log(`PGlite listening on postgres://postgres:postgres@127.0.0.1:${port}/postgres`);

  const shutdown = async () => {
    await server.stop();
    await db.close();
    process.exit(0);
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
};

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
