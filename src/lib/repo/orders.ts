import { and, count, eq, inArray } from "drizzle-orm";
import type { Database } from "@/db";
import { orderItems, orders, productVariants, products } from "@/db/schema";
import { computeTotals, fromCents, toCents } from "@/lib/money";
import { notFound, validation } from "@/lib/errors";
import { orderNumber } from "@/lib/ids";
import { reserveStock } from "./inventory";

export type OrderLineInput = { variantId: string; quantity: number };

export type CreateOrderInput = {
  workspaceId: string;
  customerId?: string | null;
  currency: string;
  lines: OrderLineInput[];
  discountCents?: number;
  taxRatePercent?: number;
  shippingCents?: number;
  createdBy?: string | null;
};

/**
 * Prices are read from the database, never from the caller. The client may say what it
 * thinks a line costs; this function ignores that entirely.
 */
export const createOrder = async (db: Database, input: CreateOrderInput) => {
  if (input.lines.length === 0) throw validation("An order needs at least one line");

  const variantIds = input.lines.map((line) => line.variantId);
  const rows = await db
    .select({
      variantId: productVariants.id,
      variantPrice: productVariants.priceAmount,
      productId: products.id,
      productName: products.name,
      productPrice: products.priceAmount,
    })
    .from(productVariants)
    .innerJoin(products, eq(products.id, productVariants.productId))
    .where(and(eq(productVariants.workspaceId, input.workspaceId), inArray(productVariants.id, variantIds)));

  const byVariant = new Map(rows.map((row) => [row.variantId, row]));
  for (const line of input.lines) {
    if (!byVariant.has(line.variantId)) throw notFound("A product in this order is not in this workspace");
    if (!Number.isInteger(line.quantity) || line.quantity <= 0) throw validation("Quantities must be positive integers");
  }

  const priced = input.lines.map((line) => {
    const row = byVariant.get(line.variantId)!;
    const unitPriceCents = toCents(row.variantPrice ?? row.productPrice);
    return { ...line, unitPriceCents, row };
  });

  const totals = computeTotals({
    lines: priced.map((line) => ({ unitPriceCents: line.unitPriceCents, quantity: line.quantity })),
    discountCents: input.discountCents,
    taxRatePercent: input.taxRatePercent,
    shippingCents: input.shippingCents,
  });

  return db.transaction(async (tx) => {
    const counted = await tx
      .select({ value: count() })
      .from(orders)
      .where(eq(orders.workspaceId, input.workspaceId));
    const existing = Number(counted[0]?.value ?? 0);

    const inserted = await tx
      .insert(orders)
      .values({
        workspaceId: input.workspaceId,
        orderNumber: orderNumber(existing + 1),
        customerId: input.customerId ?? null,
        currency: input.currency,
        subtotalAmount: fromCents(totals.subtotalCents),
        discountAmount: fromCents(totals.discountCents),
        taxAmount: fromCents(totals.taxCents),
        shippingAmount: fromCents(totals.shippingCents),
        totalAmount: fromCents(totals.totalCents),
        createdBy: input.createdBy ?? null,
      })
      .returning();

    const order = inserted[0]!;

    for (const line of priced) {
      await tx.insert(orderItems).values({
        workspaceId: input.workspaceId,
        orderId: order.id,
        productId: line.row.productId,
        variantId: line.variantId,
        productNameSnapshot: line.row.productName,
        unitPriceSnapshot: fromCents(line.unitPriceCents),
        quantity: line.quantity,
        lineTotal: fromCents(line.unitPriceCents * line.quantity),
      });
      await reserveStock(tx as unknown as Database, {
        workspaceId: input.workspaceId,
        variantId: line.variantId,
        quantity: line.quantity,
      });
    }

    return order;
  });
};
