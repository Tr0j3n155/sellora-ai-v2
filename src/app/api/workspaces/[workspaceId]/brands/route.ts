import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { auditEvents, brands } from "@/db/schema";
import { requireWorkspaceAction } from "@/lib/tenancy";
import { AppError } from "@/lib/errors";

const schema = z.object({
  name: z.string().min(1).max(120),
  audience: z.string().max(500).optional(),
});

const fail = (error: unknown) => {
  if (error instanceof AppError) return NextResponse.json({ error: error.message }, { status: error.status });
  return NextResponse.json({ error: error instanceof Error ? error.message : "Something went wrong" }, { status: 400 });
};

export async function POST(request: Request, { params }: { params: Promise<{ workspaceId: string }> }) {
  const { workspaceId } = await params;
  try {
    const context = await requireWorkspaceAction(workspaceId, "brand.manage");
    const parsed = schema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ error: "Give the brand a name" }, { status: 422 });

    const [brand] = await db
      .insert(brands)
      .values({
        workspaceId,
        name: parsed.data.name,
        audience: parsed.data.audience ?? null,
        isDefault: false,
      })
      .returning();

    await db.insert(auditEvents).values({
      workspaceId,
      actorUserId: context.session.user.id,
      action: "brand.created",
      targetType: "brand",
      targetId: brand!.id,
      metadata: { name: brand!.name },
      ip: request.headers.get("x-forwarded-for") ?? "",
    });

    return NextResponse.json({ brand }, { status: 201 });
  } catch (error) {
    return fail(error);
  }
}
