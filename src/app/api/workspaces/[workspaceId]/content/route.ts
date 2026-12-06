import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { contentItems } from "@/db/schema";
import { requireWorkspaceAction } from "@/lib/tenancy";
import { AppError } from "@/lib/errors";

const createSchema = z.object({
  title: z.string().max(140).optional(),
  body: z.string().min(1).max(5000),
});

const fail = (error: unknown) => {
  if (error instanceof AppError) return NextResponse.json({ error: error.message }, { status: error.status });
  return NextResponse.json({ error: error instanceof Error ? error.message : "Something went wrong" }, { status: 400 });
};

export async function GET(_request: Request, { params }: { params: Promise<{ workspaceId: string }> }) {
  const { workspaceId } = await params;
  try {
    await requireWorkspaceAction(workspaceId, "workspace.read");
    const rows = await db
      .select()
      .from(contentItems)
      .where(eq(contentItems.workspaceId, workspaceId))
      .orderBy(desc(contentItems.createdAt))
      .limit(100);
    return NextResponse.json({ items: rows });
  } catch (error) {
    return fail(error);
  }
}

export async function POST(request: Request, { params }: { params: Promise<{ workspaceId: string }> }) {
  const { workspaceId } = await params;
  try {
    const context = await requireWorkspaceAction(workspaceId, "content.write");
    const parsed = createSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ error: "Write something first" }, { status: 422 });

    const rows = await db
      .insert(contentItems)
      .values({
        workspaceId,
        title: parsed.data.title ?? null,
        body: parsed.data.body,
        status: "draft",
        createdBy: context.session.user.id,
      })
      .returning();
    return NextResponse.json({ item: rows[0] }, { status: 201 });
  } catch (error) {
    return fail(error);
  }
}
