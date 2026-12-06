import { randomBytes } from "node:crypto";
import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import { brands, products, users, workspaceMembers, workspaces } from "../src/db/schema";
import { hashPassword } from "../src/lib/auth/password";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("Set DATABASE_URL before seeding.");
  process.exit(1);
}

const email = process.env.SEED_EMAIL ?? "owner@example.com";
const password = process.env.SEED_PASSWORD ?? randomBytes(9).toString("base64url");

const client = postgres(url, { max: 1 });
const db = drizzle(client);

const run = async () => {
  const [user] = await db
    .insert(users)
    .values({ name: "Demo Owner", email, passwordHash: await hashPassword(password) })
    .onConflictDoNothing()
    .returning();

  if (!user) {
    console.log(`Seed skipped: ${email} already exists.`);
    return;
  }

  const [workspace] = await db
    .insert(workspaces)
    .values({
      name: "Demo Workspace",
      slug: `demo-${randomBytes(3).toString("hex")}`,
      currency: "USD",
      timezone: "UTC",
      enabledModules: ["marketing", "sales", "crm", "ai"],
      createdBy: user.id,
    })
    .returning();

  await db.insert(workspaceMembers).values({ workspaceId: workspace!.id, userId: user.id, role: "owner" });
  await db.insert(brands).values({ workspaceId: workspace!.id, name: "Demo Workspace", isDefault: true });
  await db.insert(products).values([
    { workspaceId: workspace!.id, name: "Sample tee", sku: "TEE-001", priceAmount: "29.00", currency: "USD", status: "active" },
    { workspaceId: workspace!.id, name: "Sample mug", sku: "MUG-001", priceAmount: "14.50", currency: "USD", status: "active" },
  ]);

  console.log(`Seeded workspace ${workspace!.slug} for ${email}`);
  console.log(`Password: ${password}`);
};

run()
  .then(() => client.end())
  .catch(async (error) => {
    console.error(error instanceof Error ? error.message : error);
    await client.end();
    process.exit(1);
  });
