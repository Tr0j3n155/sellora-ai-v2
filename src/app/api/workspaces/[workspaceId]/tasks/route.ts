import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { aiTasks } from "@/db/schema";
import { createTask } from "@/lib/ai/service";
import { requireWorkspaceAction } from "@/lib/tenancy";
import { AppError } from "@/lib/errors";

const schema = z.object({ command: z.string().min(3).max(2000) });

const fail = (error: unknown) => {
  if (error instanceof AppError) return NextResponse.json({ error: error.message }, { status: error.status });
  const message = error instanceof Error ? error.message : "Something went wrong";
  return NextResponse.json({ error: message }, { status: 400 });
};

export async function GET(_request: Request, { params }: { params: Promise<{ workspaceId: string }> }) {
  const { workspaceId } = await params;
  try {
    await requireWorkspaceAction(workspaceId, "workspace.read");
    const rows = await db
      .select()
      .from(aiTasks)
      .where(eq(aiTasks.workspaceId, workspaceId))
      .orderBy(desc(aiTasks.createdAt))
      .limit(50);
    return NextResponse.json({ tasks: rows });
  } catch (error) {
    return fail(error);
  }
}

export async function POST(request: Request, { params }: { params: Promise<{ workspaceId: string }> }) {
  const { workspaceId } = await params;
  try {
    const context = await requireWorkspaceAction(workspaceId, "ai.run");
    const parsed = schema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ error: "Write a command first" }, { status: 422 });

    const { task, plan } = await createTask({
      db,
      workspaceId,
      userId: context.session.user.id,
      role: context.role,
      command: parsed.data.command,
    });
    return NextResponse.json({ task, plan }, { status: 201 });
  } catch (error) {
    return fail(error);
  }
}
