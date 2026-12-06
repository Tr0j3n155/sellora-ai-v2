import { desc, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { Inbox } from "lucide-react";
import { db } from "@/db";
import { conversations } from "@/db/schema";
import { getSession } from "@/lib/auth/session-server";
import { getWorkspaceForUser } from "@/lib/repo/workspaces";
import { getDictionary, type Locale } from "@/lib/i18n/dictionaries";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { formatDateTime } from "@/lib/utils";

export default async function InboxPage({ params }: { params: Promise<{ workspace: string }> }) {
  const { workspace: slug } = await params;
  const session = await getSession();
  if (!session) notFound();
  const workspace = await getWorkspaceForUser(db, slug, session.user.id);
  if (!workspace) notFound();

  const locale = (session.user.locale as Locale) ?? "en";
  const t = getDictionary(locale);

  const rows = await db
    .select()
    .from(conversations)
    .where(eq(conversations.workspaceId, workspace.id))
    .orderBy(desc(conversations.lastMessageAt))
    .limit(100);

  const unread = rows.reduce((total, row) => total + row.unreadCount, 0);

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-semibold tracking-tight">{t("nav.inbox")}</h2>
        <p className="text-sm text-muted-foreground">
          {rows.length} conversations · {unread} unread
        </p>
      </div>

      {rows.length === 0 ? (
        <EmptyState icon={Inbox} title={t("inbox.empty")} description={t("inbox.emptyHint")} />
      ) : (
        <ul className="divide-y rounded-lg border bg-card">
          {rows.map((row) => (
            <li key={row.id} className="flex items-center justify-between gap-4 px-4 py-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium" dir="auto">
                  {row.subject ?? row.externalThreadId ?? row.channel}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {row.lastMessageAt ? formatDateTime(row.lastMessageAt, locale, workspace.timezone) : "no messages yet"}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <Badge variant="outline">{row.channel}</Badge>
                <Badge variant={row.status === "open" ? "secondary" : "success"}>{row.status}</Badge>
                {row.unreadCount > 0 ? <Badge variant="warning">{row.unreadCount}</Badge> : null}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
