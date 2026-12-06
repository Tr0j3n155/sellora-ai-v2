import { NextResponse } from "next/server";
import { requireWorkspaceAction } from "@/lib/tenancy";
import { AppError } from "@/lib/errors";
import { publishDestination } from "@/lib/publishing/service";
import { db } from "@/db";

const fail = (error: unknown) => {
  if (error instanceof AppError) return NextResponse.json({ error: error.message }, { status: error.status });
  return NextResponse.json({ error: error instanceof Error ? error.message : "Something went wrong" }, { status: 400 });
};

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ workspaceId: string; destinationId: string }> },
) {
  const { workspaceId, destinationId } = await params;
  try {
    await requireWorkspaceAction(workspaceId, "publish.execute");
    const summary = await publishDestination(db, workspaceId, destinationId);
    return NextResponse.json(summary, { status: summary.status === "published" ? 200 : 502 });
  } catch (error) {
    return fail(error);
  }
}
