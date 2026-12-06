import { and, eq, sql } from "drizzle-orm";
import type { Database } from "@/db";
import { inventory, inventoryMovements } from "@/db/schema";
import { conflict, notFound } from "@/lib/errors";

export type ReserveInput = {
  workspaceId: string;
  variantId: string;
  quantity: number;
  location?: string;
};

/**
 * Reserves stock atomically. The guard lives in the WHERE clause so two concurrent
 * orders cannot both pass a read-then-write check and oversell the last unit.
 */
export const reserveStock = async (db: Database, input: ReserveInput): Promise<string> => {
  if (!Number.isInteger(input.quantity) || input.quantity <= 0) {
    throw conflict("Quantity must be a positive integer");
  }
  const location = input.location ?? "default";

  const rows = await db
    .update(inventory)
    .set({ reserved: sql`${inventory.reserved} + ${input.quantity}`, updatedAt: new Date() })
    .where(
      and(
        eq(inventory.workspaceId, input.workspaceId),
        eq(inventory.variantId, input.variantId),
        eq(inventory.location, location),
        sql`(${inventory.onHand} - ${inventory.reserved}) >= ${input.quantity}`,
      ),
    )
    .returning({ id: inventory.id });

  const row = rows[0];
  if (!row) {
    const existing = await db
      .select({ id: inventory.id, onHand: inventory.onHand, reserved: inventory.reserved })
      .from(inventory)
      .where(and(eq(inventory.workspaceId, input.workspaceId), eq(inventory.variantId, input.variantId)))
      .limit(1);
    if (!existing[0]) throw notFound("No inventory record for this variant");
    throw conflict(
      `Not enough stock: ${existing[0].onHand - existing[0].reserved} available, ${input.quantity} requested`,
    );
  }
  return row.id;
};

export const adjustStock = async (
  db: Database,
  input: { workspaceId: string; inventoryId: string; delta: number; reason: string; actorUserId?: string },
): Promise<number> => {
  return db.transaction(async (tx) => {
    const rows = await tx
      .update(inventory)
      .set({ onHand: sql`${inventory.onHand} + ${input.delta}`, updatedAt: new Date() })
      .where(and(eq(inventory.id, input.inventoryId), eq(inventory.workspaceId, input.workspaceId)))
      .returning({ onHand: inventory.onHand });

    const row = rows[0];
    if (!row) throw notFound("Inventory record not found in this workspace");
    if (row.onHand < 0) throw conflict("Adjustment would push stock below zero");

    await tx.insert(inventoryMovements).values({
      workspaceId: input.workspaceId,
      inventoryId: input.inventoryId,
      delta: input.delta,
      reason: input.reason,
      actorUserId: input.actorUserId ?? null,
    });

    return row.onHand;
  });
};
