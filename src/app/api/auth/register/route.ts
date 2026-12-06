import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { brands, users, workspaceMembers, workspaces } from "@/db/schema";
import { hashPassword } from "@/lib/auth/password";
import { SESSION_COOKIE, mintSessionToken, sessionCookieOptions } from "@/lib/auth/session";
import { sessions } from "@/db/schema";

const schema = z.object({
  name: z.string().min(2).max(120),
  email: z.string().email(),
  password: z.string().min(8).max(200),
  workspaceName: z.string().min(2).max(120),
});

const slugify = (value: string): string =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .slice(0, 48) || "workspace";

export async function POST(request: Request) {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Check the form and try again" }, { status: 422 });
  }
  const { name, email, password, workspaceName } = parsed.data;

  const existing = await db.select({ id: users.id }).from(users).where(eq(users.email, email.toLowerCase())).limit(1);
  if (existing[0]) return NextResponse.json({ error: "An account with this email already exists" }, { status: 409 });

  const passwordHash = await hashPassword(password);
  const created = await db.transaction(async (tx) => {
    const [user] = await tx
      .insert(users)
      .values({ name, email: email.toLowerCase(), passwordHash })
      .returning();
    const [workspace] = await tx
      .insert(workspaces)
      .values({
        name: workspaceName,
        slug: `${slugify(workspaceName)}-${Math.random().toString(36).slice(2, 6)}`,
        createdBy: user!.id,
      })
      .returning();
    await tx.insert(workspaceMembers).values({ workspaceId: workspace!.id, userId: user!.id, role: "owner" });
    await tx.insert(brands).values({ workspaceId: workspace!.id, name: workspaceName, isDefault: true });
    return { user: user!, workspace: workspace! };
  });

  const token = mintSessionToken();
  await db.insert(sessions).values({
    userId: created.user.id,
    tokenHash: token.tokenHash,
    expiresAt: token.expiresAt,
    activeWorkspaceId: created.workspace.id,
    userAgent: request.headers.get("user-agent") ?? "",
  });

  const response = NextResponse.json({ workspaceSlug: created.workspace.slug }, { status: 201 });
  response.cookies.set(SESSION_COOKIE, token.token, sessionCookieOptions(token.expiresAt));
  return response;
}
