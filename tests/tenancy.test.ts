import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createTestDb, type TestDb } from "@/test/pglite";
import { getProduct, listProducts } from "@/lib/repo/products";
import { seedProduct, seedWorkspace } from "./helpers";
import type { PGlite } from "@electric-sql/pglite";

let db: TestDb;
let client: PGlite;
let alpha: { workspace: { id: string } };
let beta: { workspace: { id: string } };
let alphaProductId: string;

beforeAll(async () => {
  const created = await createTestDb();
  db = created.db;
  client = created.client;
  alpha = await seedWorkspace(db, "alpha");
  beta = await seedWorkspace(db, "beta");
  const seeded = await seedProduct(db, alpha.workspace.id, { name: "Lamp", price: "40.00", stock: 5 });
  alphaProductId = seeded.product.id;
  await seedProduct(db, beta.workspace.id, { name: "Chair", price: "90.00", stock: 2 });
});

afterAll(async () => {
  await client.close();
});

describe("tenant isolation", () => {
  it("lists only the workspace's own products", async () => {
    const alphaRows = await listProducts(db, alpha.workspace.id);
    const betaRows = await listProducts(db, beta.workspace.id);
    expect(alphaRows.map((row) => row.name)).toEqual(["Lamp"]);
    expect(betaRows.map((row) => row.name)).toEqual(["Chair"]);
  });

  it("refuses to read another workspace's product by id", async () => {
    expect(await getProduct(db, alpha.workspace.id, alphaProductId)).not.toBeNull();
    expect(await getProduct(db, beta.workspace.id, alphaProductId)).toBeNull();
  });
});
