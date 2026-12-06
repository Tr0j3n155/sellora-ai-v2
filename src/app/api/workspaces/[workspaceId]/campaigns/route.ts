import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { adCampaigns, auditEvents } from "@/db/schema";
import { requireWorkspaceAction } from "@/lib/tenancy";
import { AppError } from "@/lib/errors";

const schema = z.object({
  name: z.string().min(2).max(160),
  objective: z.string().max(80).optional(),
  budgetAmount: z.string().regex(/^\d+(\.\d{1,2})?$/).optional(),
  budgetCurrency: z.string().length(3),
  startsAt: z.string().datetime().optional(),
  endsAt: z.string().datetime().optional(),
});

const fail = (error: unknown) => {
  if (error instanceof AppError) return NextResponse.json({ error: error.message }, { status: error.status });
  return NextResponse.json({ error: error instanceof Error ? error.message : "Something went wrong" }, { status: 400 });
};

export async function POST(request: Request, { params }: { params: Promise<{ workspaceId: string }> }) {
  const { workspaceId } = await params;
  try {
    const context = await requireWorkspaceAction(workspaceId, "content.write");
    const parsed = schema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ error: "Check the campaign name and budget" }, { status: 422 });

    const [campaign] = await db
      .insert(adCampaigns)
      .values({
        workspaceId,
        name: parsed.data.name,
        objective: parsed.data.objective ?? null,
        status: "draft",
        budgetAmount: parsed.data.budgetAmount ?? null,
        budgetCurrency: parsed.data.budgetCurrency,
        startsAt: parsed.data.startsAt ? new Date(parsed.data.startsAt) : null,
        endsAt: parsed.data.endsAt ? new Date(parsed.data.endsAt) : null,
      })
      .returning();

    await db.insert(auditEvents).values({
      workspaceId,
      actorUserId: context.session.user.id,
      action: "campaign.created",
      targetType: "ad_campaign",
      targetId: campaign!.id,
      metadata: { name: campaign!.name },
      ip: request.headers.get("x-forwarded-for") ?? "",
    });

    return NextResponse.json(
      {
        campaign,
        launched: false,
        note: "Saved as a draft in Sellora. No ad account is connected, so nothing was created on an ad platform.",
      },
      { status: 201 },
    );
  } catch (error) {
    return fail(error);
  }
}
