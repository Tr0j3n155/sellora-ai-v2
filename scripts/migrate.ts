import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import postgres from "postgres";

const url = process.env.DIRECT_DATABASE_URL ?? process.env.DATABASE_URL;
if (!url) {
  console.error("Set DIRECT_DATABASE_URL or DATABASE_URL before running migrations.");
  process.exit(1);
}

const directory = join(process.cwd(), "drizzle");
const files = readdirSync(directory)
  .filter((file) => file.endsWith(".sql"))
  .sort();

const sql = postgres(url, { max: 1 });

const run = async () => {
  await sql`create table if not exists __migrations (name text primary key, applied_at timestamptz not null default now())`;
  const applied = await sql<{ name: string }[]>`select name from __migrations`;
  const done = new Set(applied.map((row) => row.name));

  for (const file of files) {
    if (done.has(file)) {
      console.log(`skip ${file}`);
      continue;
    }
    const contents = readFileSync(join(directory, file), "utf8");
    await sql.begin(async (tx) => {
      await tx.unsafe(contents);
      await tx`insert into __migrations (name) values (${file})`;
    });
    console.log(`applied ${file}`);
  }
};

run()
  .then(() => sql.end())
  .catch(async (error) => {
    console.error(error instanceof Error ? error.message : error);
    await sql.end();
    process.exit(1);
  });
