import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { approveTask, executeTask } from "@/lib/ai/service";
import { requireWorkspaceAction } from "@/lib/tenancy";
import { AppError } from "@/lib/errors";

const schema = z.object({ action: z.enum(["approve", "reject", "run"]) });

export async function POST(
  request: Request,
  { params }: { params: Promise<{ workspaceId: string; taskId: string }> },
) {
  const { workspaceId, taskId } = await params;
  try {
    const parsed = schema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ error: "Unknown action" }, { status: 422 });

    if (parsed.data.action === "run") {
      const context = await requireWorkspaceAction(workspaceId, "ai.run");
      const task = await executeTask({ db, workspaceId, taskId, userId: context.session.user.id, role: context.role });
      return NextResponse.json({ task });
    }

    const context = await requireWorkspaceAction(workspaceId, "ai.approve");
    const task = await approveTask({
      db,
      workspaceId,
      taskId,
      userId: context.session.user.id,
      role: context.role,
      decision: parsed.data.action === "approve" ? "approved" : "rejected",
    });
    return NextResponse.json({ task });
  } catch (error) {
    if (error instanceof AppError) return NextResponse.json({ error: error.message }, { status: error.status });
    const message = error instanceof Error ? error.message : "Something went wrong";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
