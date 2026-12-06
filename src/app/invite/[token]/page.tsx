import Link from "next/link";
import { and, eq, gt, isNull } from "drizzle-orm";
import { db } from "@/db";
import { invitations, workspaces } from "@/db/schema";
import { sha256 } from "@/lib/ids";
import { InviteAcceptForm } from "@/components/auth/invite-accept-form";

export default async function InvitePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;

  const [row] = await db
    .select({
      email: invitations.email,
      role: invitations.role,
      expiresAt: invitations.expiresAt,
      workspaceName: workspaces.name,
      workspaceSlug: workspaces.slug,
    })
    .from(invitations)
    .innerJoin(workspaces, eq(workspaces.id, invitations.workspaceId))
    .where(
      and(eq(invitations.tokenHash, sha256(token)), isNull(invitations.acceptedAt), gt(invitations.expiresAt, new Date())),
    )
    .limit(1);

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center gap-6 px-6 py-10">
      <header className="space-y-1">
        <h1 className="text-xl font-semibold tracking-tight">
          {row ? `Join ${row.workspaceName}` : "Invitation unavailable"}
        </h1>
        <p className="text-sm text-muted-foreground">
          {row
            ? `You were invited as ${row.role} for ${row.email}. Set a password to accept.`
            : "This invitation is invalid, already used or expired. Ask a workspace owner for a new one."}
        </p>
      </header>
      {row ? (
        <InviteAcceptForm token={token} email={row.email} workspaceSlug={row.workspaceSlug} />
      ) : (
        <Link href="/login" className="text-sm text-primary underline-offset-4 hover:underline">
          Go to sign in
        </Link>
      )}
    </main>
  );
}
