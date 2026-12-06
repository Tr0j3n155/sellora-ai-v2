import { NextResponse } from "next/server";
import { and, eq, gt, isNull } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { auditEvents, invitations, sessions, users, workspaceMembers } from "@/db/schema";
import { hashPassword } from "@/lib/auth/password";
import { SESSION_COOKIE, mintSessionToken, sessionCookieOptions } from "@/lib/auth/session";
import { sha256 } from "@/lib/ids";

const schema = z.object({
  name: z.string().min(2).max(120),
  password: z.string().min(8).max(200),
});

export async function POST(request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Check your name and password" }, { status: 422 });

  const [invitation] = await db
    .select()
    .from(invitations)
    .where(
      and(eq(invitations.tokenHash, sha256(token)), isNull(invitations.acceptedAt), gt(invitations.expiresAt, new Date())),
    )
    .limit(1);

  if (!invitation) return NextResponse.json({ error: "This invitation is invalid or has expired" }, { status: 410 });

  const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, invitation.email)).limit(1);
  if (existing) return NextResponse.json({ error: "That email already has an account. Sign in instead." }, { status: 409 });

  const passwordHash = await hashPassword(parsed.data.password);

  const created = await db.transaction(async (tx) => {
    const [user] = await tx
      .insert(users)
      .values({ name: parsed.data.name, email: invitation.email, passwordHash })
      .returning();
    await tx.insert(workspaceMembers).values({
      workspaceId: invitation.workspaceId,
      userId: user!.id,
      role: invitation.role,
      invitedBy: invitation.invitedBy,
    });
    await tx.update(invitations).set({ acceptedAt: new Date() }).where(eq(invitations.id, invitation.id));
    await tx.insert(auditEvents).values({
      workspaceId: invitation.workspaceId,
      actorUserId: user!.id,
      action: "member.joined",
      targetType: "user",
      targetId: user!.id,
      metadata: { email: invitation.email, role: invitation.role },
      ip: request.headers.get("x-forwarded-for") ?? "",
    });
    return user!;
  });

  const session = mintSessionToken();
  await db.insert(sessions).values({
    userId: created.id,
    tokenHash: session.tokenHash,
    expiresAt: session.expiresAt,
    activeWorkspaceId: invitation.workspaceId,
    userAgent: request.headers.get("user-agent") ?? "",
  });

  const response = NextResponse.json({ ok: true }, { status: 201 });
  response.cookies.set(SESSION_COOKIE, session.token, sessionCookieOptions(session.expiresAt));
  return response;
}
