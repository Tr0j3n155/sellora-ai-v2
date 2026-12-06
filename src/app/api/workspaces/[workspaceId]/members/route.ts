import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { auditEvents, invitations, users } from "@/db/schema";
import { requireWorkspaceAction } from "@/lib/tenancy";
import { AppError } from "@/lib/errors";
import { randomToken, sha256 } from "@/lib/ids";

const inviteSchema = z.object({
  email: z.string().email().max(200),
  role: z.enum(["admin", "editor", "viewer"]),
});

const fail = (error: unknown) => {
  if (error instanceof AppError) return NextResponse.json({ error: error.message }, { status: error.status });
  return NextResponse.json({ error: error instanceof Error ? error.message : "Something went wrong" }, { status: 400 });
};

export async function POST(request: Request, { params }: { params: Promise<{ workspaceId: string }> }) {
  const { workspaceId } = await params;
  try {
    const context = await requireWorkspaceAction(workspaceId, "member.invite");
    const parsed = inviteSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ error: "Enter a valid email and role" }, { status: 422 });

    const email = parsed.data.email.toLowerCase();
    const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
    if (existing) {
      return NextResponse.json(
        { error: "That person already has an account. Add them from the member list instead." },
        { status: 409 },
      );
    }

    const [pending] = await db
      .select({ id: invitations.id })
      .from(invitations)
      .where(and(eq(invitations.workspaceId, workspaceId), eq(invitations.email, email)))
      .limit(1);
    if (pending) return NextResponse.json({ error: "An invitation is already pending for that email" }, { status: 409 });

    const token = randomToken(32);
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    const [invitation] = await db
      .insert(invitations)
      .values({
        workspaceId,
        email,
        role: parsed.data.role,
        tokenHash: sha256(token),
        invitedBy: context.session.user.id,
        expiresAt,
      })
      .returning();

    await db.insert(auditEvents).values({
      workspaceId,
      actorUserId: context.session.user.id,
      action: "member.invited",
      targetType: "invitation",
      targetId: invitation!.id,
      metadata: { email, role: parsed.data.role },
      ip: request.headers.get("x-forwarded-for") ?? "",
    });

    return NextResponse.json(
      {
        invitation: { id: invitation!.id, email, role: parsed.data.role, expiresAt },
        emailSent: false,
        note: "Invitation recorded with a hashed token. No email was sent because Resend is not configured, and the accept page is not built yet, so the invitation cannot be redeemed until both exist.",
      },
      { status: 201 },
    );
  } catch (error) {
    return fail(error);
  }
}
