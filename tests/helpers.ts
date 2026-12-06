import type { TestDb } from "@/test/pglite";
import { inventory, productVariants, products, users, workspaceMembers, workspaces } from "@/db/schema";

export const seedWorkspace = async (
  db: TestDb,
  name: string,
  role: "owner" | "admin" | "editor" | "viewer" = "owner",
) => {
  const [user] = await db
    .insert(users)
    .values({ email: `${name}@example.com`, name: `${name} owner` })
    .returning();
  const [workspace] = await db
    .insert(workspaces)
    .values({ name, slug: name, currency: "USD", timezone: "UTC" })
    .returning();
  await db.insert(workspaceMembers).values({ workspaceId: workspace!.id, userId: user!.id, role });
  return { user: user!, workspace: workspace! };
};

export const seedProduct = async (
  db: TestDb,
  workspaceId: string,
  input: { name: string; price: string; stock: number },
) => {
  const [product] = await db
    .insert(products)
    .values({ workspaceId, name: input.name, priceAmount: input.price, currency: "USD" })
    .returning();
  const [variant] = await db
    .insert(productVariants)
    .values({ workspaceId, productId: product!.id, name: "Default", sku: `${input.name}-1` })
    .returning();
  const [stock] = await db
    .insert(inventory)
    .values({ workspaceId, variantId: variant!.id, onHand: input.stock })
    .returning();
  return { product: product!, variant: variant!, inventory: stock! };
};
