import { and, eq } from "drizzle-orm";
import type { Database } from "@/db";
import { workspaceMembers, workspaces } from "@/db/schema";

export const getWorkspaceForUser = async (db: Database, slug: string, userId: string) => {
  const rows = await db
    .select({
      id: workspaces.id,
      name: workspaces.name,
      slug: workspaces.slug,
      currency: workspaces.currency,
      timezone: workspaces.timezone,
      role: workspaceMembers.role,
    })
    .from(workspaces)
    .innerJoin(
      workspaceMembers,
      and(eq(workspaceMembers.workspaceId, workspaces.id), eq(workspaceMembers.userId, userId)),
    )
    .where(eq(workspaces.slug, slug))
    .limit(1);
  return rows[0] ?? null;
};
