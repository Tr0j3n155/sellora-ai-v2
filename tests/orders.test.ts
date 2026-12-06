import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import type { PGlite } from "@electric-sql/pglite";
import { createTestDb, type TestDb } from "@/test/pglite";
import { createOrder } from "@/lib/repo/orders";
import { inventory, orderItems } from "@/db/schema";
import { seedProduct, seedWorkspace } from "./helpers";

let db: TestDb;
let client: PGlite;
let workspaceId: string;
let otherWorkspaceId: string;
let variantId: string;

beforeAll(async () => {
  const created = await createTestDb();
  db = created.db;
  client = created.client;
  const { workspace } = await seedWorkspace(db, "shop");
  workspaceId = workspace.id;
  const other = await seedWorkspace(db, "other");
  otherWorkspaceId = other.workspace.id;
  const seeded = await seedProduct(db, workspaceId, { name: "Cable", price: "25.50", stock: 10 });
  variantId = seeded.variant.id;
});

afterAll(async () => {
  await client.close();
});

describe("orders", () => {
  it("prices from the database and computes totals server-side", async () => {
    const order = await createOrder(db, {
      workspaceId,
      currency: "USD",
      lines: [{ variantId, quantity: 2 }],
      taxRatePercent: 14,
      shippingCents: 300,
    });
    expect(order.subtotalAmount).toBe("51.00");
    expect(order.taxAmount).toBe("7.14");
    expect(order.totalAmount).toBe("61.14");
    expect(order.orderNumber).toBe("SO-2026-00001");

    const items = await db.select().from(orderItems).where(eq(orderItems.orderId, order.id));
    expect(items[0]!.unitPriceSnapshot).toBe("25.50");
  });

  it("reserves the ordered stock", async () => {
    const rows = await db.select().from(inventory).where(eq(inventory.workspaceId, workspaceId));
    expect(rows[0]!.reserved).toBe(2);
  });

  it("rejects a variant from another workspace", async () => {
    const other = await seedProduct(db, otherWorkspaceId, { name: "Lamp", price: "10.00", stock: 1 });
    await expect(
      createOrder(db, { workspaceId, currency: "USD", lines: [{ variantId: other.variant.id, quantity: 1 }] }),
    ).rejects.toThrow(/not in this workspace/);
  });

  it("rejects an empty order and a bad quantity", async () => {
    await expect(createOrder(db, { workspaceId, currency: "USD", lines: [] })).rejects.toThrow(/at least one line/);
    await expect(
      createOrder(db, { workspaceId, currency: "USD", lines: [{ variantId, quantity: 0 }] }),
    ).rejects.toThrow(/positive integers/);
  });
});
