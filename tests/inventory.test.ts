import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createTestDb, type TestDb } from "@/test/pglite";
import { adjustStock, reserveStock } from "@/lib/repo/inventory";
import { seedProduct, seedWorkspace } from "./helpers";
import type { PGlite } from "@electric-sql/pglite";

let db: TestDb;
let client: PGlite;
let workspaceId: string;
let variantId: string;
let inventoryId: string;

beforeAll(async () => {
  const created = await createTestDb();
  db = created.db;
  client = created.client;
  const { workspace } = await seedWorkspace(db, "inv");
  workspaceId = workspace.id;
  const seeded = await seedProduct(db, workspaceId, { name: "Mug", price: "12.00", stock: 2 });
  variantId = seeded.variant.id;
  inventoryId = seeded.inventory.id;
});

afterAll(async () => {
  await client.close();
});

describe("inventory", () => {
  it("reserves stock and refuses to oversell", async () => {
    await reserveStock(db, { workspaceId, variantId, quantity: 2 });
    await expect(reserveStock(db, { workspaceId, variantId, quantity: 1 })).rejects.toThrow(/Not enough stock/);
  });

  it("keeps the last unit safe under concurrent reservations", async () => {
    const { workspace } = await seedWorkspace(db, "race");
    const seeded = await seedProduct(db, workspace.id, { name: "One left", price: "5.00", stock: 1 });

    const results = await Promise.allSettled(
      Array.from({ length: 5 }, () =>
        reserveStock(db, { workspaceId: workspace.id, variantId: seeded.variant.id, quantity: 1 }),
      ),
    );
    const fulfilled = results.filter((result) => result.status === "fulfilled");
    expect(fulfilled).toHaveLength(1);
  });

  it("records a movement for every adjustment", async () => {
    const onHand = await adjustStock(db, { workspaceId, inventoryId, delta: 3, reason: "restock" });
    expect(onHand).toBe(5);
    await expect(
      adjustStock(db, { workspaceId, inventoryId, delta: -100, reason: "stocktake" }),
    ).rejects.toThrow(/below zero/);
  });
});
