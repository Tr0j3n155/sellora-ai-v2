import { and, count, eq, sql } from "drizzle-orm";
import type { Database } from "@/db";
import { contentItems, inventory, orders, productVariants, products } from "@/db/schema";
import type { Action, Role } from "@/lib/authz";
import { can } from "@/lib/authz";
import { forbidden } from "@/lib/errors";

export type ToolContext = { db: Database; workspaceId: string; userId: string; role: Role };
export type ToolResult = { ok: boolean; summary: string; data?: Record<string, unknown> };

export type Tool = {
  name: string;
  description: string;
  action: Action;
  run: (ctx: ToolContext, args: Record<string, unknown>) => Promise<ToolResult>;
};

const generateContentDraft: Tool = {
  name: "generate_content_draft",
  description: "Create a draft post in the Content Studio from a short brief.",
  action: "content.write",
  run: async (ctx, args) => {
    const brief = typeof args.brief === "string" ? args.brief.trim() : "";
    if (!brief) return { ok: false, summary: "No brief was supplied, so no draft was created." };
    const rows = await ctx.db
      .insert(contentItems)
      .values({ workspaceId: ctx.workspaceId, title: brief.slice(0, 80), body: brief, status: "draft", createdBy: ctx.userId })
      .returning({ id: contentItems.id });
    return { ok: true, summary: "Draft created in Content Studio.", data: { contentId: rows[0]?.id, status: "draft" } };
  },
};

const lookupInventory: Tool = {
  name: "lookup_inventory",
  description: "Read stock levels and report what is at or below its low-stock threshold.",
  action: "workspace.read",
  run: async (ctx) => {
    const rows = await ctx.db
      .select({
        productName: products.name,
        variantName: productVariants.name,
        onHand: inventory.onHand,
        reserved: inventory.reserved,
        threshold: inventory.lowStockThreshold,
      })
      .from(inventory)
      .innerJoin(productVariants, eq(productVariants.id, inventory.variantId))
      .innerJoin(products, eq(products.id, productVariants.productId))
      .where(eq(inventory.workspaceId, ctx.workspaceId));
    const low = rows.filter((row) => row.onHand - row.reserved <= row.threshold);
    return {
      ok: true,
      summary:
        rows.length === 0
          ? "No inventory records yet."
          : `${rows.length} variants tracked, ${low.length} at or below the low-stock threshold.`,
      data: { tracked: rows.length, lowStock: low },
    };
  },
};

const summarizeOrders: Tool = {
  name: "summarize_orders",
  description: "Count open orders and total their value.",
  action: "workspace.read",
  run: async (ctx) => {
    const openRows = await ctx.db
      .select({ value: count(), total: sql<string>`coalesce(sum(${orders.totalAmount}), 0)` })
      .from(orders)
      .where(and(eq(orders.workspaceId, ctx.workspaceId), sql`${orders.status} in ('pending','confirmed')`));
    const row = openRows[0];
    return {
      ok: true,
      summary: `${Number(row?.value ?? 0)} open orders.`,
      data: { openOrders: Number(row?.value ?? 0), openValue: String(row?.total ?? "0") },
    };
  },
};

export const TOOLS: Tool[] = [generateContentDraft, lookupInventory, summarizeOrders];
export const getTool = (name: string): Tool | undefined => TOOLS.find((tool) => tool.name === name);

export const assertToolAllowed = (role: Role, toolName: string): Tool => {
  const tool = getTool(toolName);
  if (!tool) throw new Error(`Unknown tool: ${toolName}`);
  if (!can(role, tool.action)) throw forbidden(`Your role (${role}) cannot run ${toolName}`);
  return tool;
};

export const toolCatalogue = (): { name: string; description: string; action: Action }[] =>
  TOOLS.map((tool) => ({ name: tool.name, description: tool.description, action: tool.action }));
