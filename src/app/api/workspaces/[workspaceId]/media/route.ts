import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { auditEvents, mediaAssets } from "@/db/schema";
import { requireWorkspaceAction } from "@/lib/tenancy";
import { AppError } from "@/lib/errors";
import { storage } from "@/lib/storage";
import { newId } from "@/lib/ids";

const MAX_BYTES = 20 * 1024 * 1024;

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
      .from(mediaAssets)
      .where(eq(mediaAssets.workspaceId, workspaceId))
      .orderBy(desc(mediaAssets.createdAt))
      .limit(200);
    return NextResponse.json({ assets: rows, storageConfigured: storage.configured });
  } catch (error) {
    return fail(error);
  }
}

export async function POST(request: Request, { params }: { params: Promise<{ workspaceId: string }> }) {
  const { workspaceId } = await params;
  try {
    const context = await requireWorkspaceAction(workspaceId, "content.write");

    if (!storage.configured) {
      return NextResponse.json(
        {
          error:
            "Media storage is not configured. Set NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY and SUPABASE_STORAGE_BUCKET to enable uploads.",
          storageConfigured: false,
        },
        { status: 503 },
      );
    }

    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) return NextResponse.json({ error: "Choose a file to upload" }, { status: 422 });
    if (file.size > MAX_BYTES) return NextResponse.json({ error: "Files are limited to 20 MB" }, { status: 413 });

    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "-").slice(-80);
    const path = `${workspaceId}/${newId()}-${safeName}`;
    const uploaded = await storage.upload({
      path,
      contentType: file.type || "application/octet-stream",
      body: await file.arrayBuffer(),
    });

    const [asset] = await db
      .insert(mediaAssets)
      .values({
        workspaceId,
        fileName: safeName,
        mimeType: file.type || "application/octet-stream",
        byteSize: file.size,
        storagePath: uploaded.path,
        uploadedBy: context.session.user.id,
      })
      .returning();

    await db.insert(auditEvents).values({
      workspaceId,
      actorUserId: context.session.user.id,
      action: "media.uploaded",
      targetType: "media_asset",
      targetId: asset!.id,
      metadata: { fileName: safeName, byteSize: file.size },
      ip: request.headers.get("x-forwarded-for") ?? "",
    });

    return NextResponse.json({ asset }, { status: 201 });
  } catch (error) {
    return fail(error);
  }
}
