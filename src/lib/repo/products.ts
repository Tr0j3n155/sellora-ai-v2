import { and, eq } from "drizzle-orm";
import type { Database } from "@/db";
import { products } from "@/db/schema";

export const listProducts = async (db: Database, workspaceId: string) =>
  db.select().from(products).where(eq(products.workspaceId, workspaceId));

export const getProduct = async (db: Database, workspaceId: string, productId: string) => {
  const rows = await db
    .select()
    .from(products)
    .where(and(eq(products.workspaceId, workspaceId), eq(products.id, productId)))
    .limit(1);
  return rows[0] ?? null;
};

export const createProduct = async (
  db: Database,
  input: {
    workspaceId: string;
    brandId?: string | null;
    name: string;
    priceAmount: string;
    currency: string;
    sku?: string | null;
    description?: string | null;
  },
) => {
  const rows = await db
    .insert(products)
    .values({
      workspaceId: input.workspaceId,
      brandId: input.brandId ?? null,
      name: input.name,
      priceAmount: input.priceAmount,
      currency: input.currency,
      sku: input.sku ?? null,
      description: input.description ?? null,
    })
    .returning();
  return rows[0]!;
};
