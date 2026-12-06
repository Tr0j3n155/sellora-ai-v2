import { and, eq, isNull } from "drizzle-orm";
import { notFound } from "next/navigation";
import { db } from "@/db";
import { invitations, users, workspaceMembers } from "@/db/schema";
import { getSession } from "@/lib/auth/session-server";
import { getWorkspaceForUser } from "@/lib/repo/workspaces";
import { can, type Role } from "@/lib/authz";
import { getDictionary, type Locale } from "@/lib/i18n/dictionaries";
import { Badge } from "@/components/ui/badge";
import { InviteForm } from "@/components/app/invite-form";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatDateTime } from "@/lib/utils";

export default async function TeamPage({ params }: { params: Promise<{ workspace: string }> }) {
  const { workspace: slug } = await params;
  const session = await getSession();
  if (!session) notFound();
  const workspace = await getWorkspaceForUser(db, slug, session.user.id);
  if (!workspace) notFound();

  const locale = (session.user.locale as Locale) ?? "en";
  const t = getDictionary(locale);
  const canInvite = can(workspace.role as Role, "member.invite");

  const members = await db
    .select({ name: users.name, email: users.email, role: workspaceMembers.role, joinedAt: workspaceMembers.joinedAt })
    .from(workspaceMembers)
    .innerJoin(users, eq(users.id, workspaceMembers.userId))
    .where(eq(workspaceMembers.workspaceId, workspace.id));

  const pending = await db
    .select({ email: invitations.email, role: invitations.role, expiresAt: invitations.expiresAt })
    .from(invitations)
    .where(and(eq(invitations.workspaceId, workspace.id), isNull(invitations.acceptedAt)));

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold tracking-tight">{t("nav.team")}</h2>
        <p className="text-sm text-muted-foreground">
          {members.length} members · {pending.length} pending invitations
        </p>
      </div>

      <div className="rounded-lg border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Member</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Joined</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {members.map((member) => (
              <TableRow key={member.email}>
                <TableCell>
                  <span className="block font-medium" dir="auto">
                    {member.name}
                  </span>
                  <span className="block text-xs text-muted-foreground">{member.email}</span>
                </TableCell>
                <TableCell>
                  <Badge variant={member.role === "owner" ? "default" : "secondary"}>{member.role}</Badge>
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {member.joinedAt ? formatDateTime(member.joinedAt, locale, workspace.timezone) : "—"}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {pending.length > 0 ? (
        <div className="space-y-2">
          <h3 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Pending invitations</h3>
          <ul className="divide-y rounded-lg border bg-card">
            {pending.map((invitation) => (
              <li key={invitation.email} className="flex items-center justify-between gap-4 px-4 py-3 text-sm">
                <span dir="auto">{invitation.email}</span>
                <span className="flex items-center gap-2">
                  <Badge variant="outline">{invitation.role}</Badge>
                  <span className="text-xs text-muted-foreground">
                    expires {formatDateTime(invitation.expiresAt, locale, workspace.timezone)}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {canInvite ? (
        <InviteForm workspaceId={workspace.id} />
      ) : (
        <p className="text-sm text-muted-foreground">Only an owner or admin can invite people to this workspace.</p>
      )}
    </div>
  );
}
