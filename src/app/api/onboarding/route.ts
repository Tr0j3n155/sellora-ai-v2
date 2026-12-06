import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { brands, sessions, users, workspaceMembers, workspaces } from "@/db/schema";
import { getSession } from "@/lib/auth/session-server";
import { AppError } from "@/lib/errors";

const MODULES = ["marketing", "sales", "crm", "ai", "automation"] as const;

const schema = z.object({
  workspaceName: z.string().min(2).max(120),
  currency: z.string().length(3).regex(/^[A-Z]{3}$/),
  timezone: z.string().min(3).max(64),
  modules: z.array(z.enum(MODULES)).min(1),
});

const slugify = (value: string): string =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .slice(0, 48) || "workspace";

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Sign in to continue" }, { status: 401 });

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Pick a currency, a timezone and at least one module" }, { status: 422 });
  }

  try {
    new Intl.DateTimeFormat("en", { timeZone: parsed.data.timezone });
  } catch {
    return NextResponse.json({ error: "That timezone is not recognised" }, { status: 422 });
  }

  const { workspaceName, currency, timezone, modules } = parsed.data;

  const membership = await db
    .select({ workspaceId: workspaceMembers.workspaceId, role: workspaceMembers.role })
    .from(workspaceMembers)
    .where(eq(workspaceMembers.userId, session.user.id))
    .limit(1);

  const slug = await db.transaction(async (tx) => {
    const existing = membership[0];
    if (existing) {
      if (existing.role !== "owner" && existing.role !== "admin") {
        throw new AppError("Only an owner or admin can change workspace settings", "forbidden", 403);
      }
      await tx
        .update(workspaces)
        .set({ name: workspaceName, currency, timezone, enabledModules: [...modules], updatedAt: new Date() })
        .where(eq(workspaces.id, existing.workspaceId));
      await tx
        .update(brands)
        .set({ name: workspaceName })
        .where(and(eq(brands.workspaceId, existing.workspaceId), eq(brands.isDefault, true)));
      await tx.update(sessions).set({ activeWorkspaceId: existing.workspaceId }).where(eq(sessions.id, session.sessionId));
      const [row] = await tx.select({ slug: workspaces.slug }).from(workspaces).where(eq(workspaces.id, existing.workspaceId));
      return row!.slug;
    }

    const [workspace] = await tx
      .insert(workspaces)
      .values({
        name: workspaceName,
        slug: `${slugify(workspaceName)}-${Math.random().toString(36).slice(2, 6)}`,
        currency,
        timezone,
        enabledModules: [...modules],
        createdBy: session.user.id,
      })
      .returning();
    await tx.insert(workspaceMembers).values({ workspaceId: workspace!.id, userId: session.user.id, role: "owner" });
    await tx.insert(brands).values({ workspaceId: workspace!.id, name: workspaceName, isDefault: true });
    await tx.update(sessions).set({ activeWorkspaceId: workspace!.id }).where(eq(sessions.id, session.sessionId));
    await tx.update(users).set({ updatedAt: new Date() }).where(eq(users.id, session.user.id));
    return workspace!.slug;
  });

  return NextResponse.json({ workspaceSlug: slug });
}
