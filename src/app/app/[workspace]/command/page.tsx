import { desc, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { db } from "@/db";
import { aiTasks } from "@/db/schema";
import { getSession } from "@/lib/auth/session-server";
import { getWorkspaceForUser } from "@/lib/repo/workspaces";
import { getDictionary, type Locale } from "@/lib/i18n/dictionaries";
import { CommandClient } from "./command-client";

export default async function CommandPage({ params }: { params: Promise<{ workspace: string }> }) {
  const { workspace: slug } = await params;
  const session = await getSession();
  if (!session) notFound();
  const workspace = await getWorkspaceForUser(db, slug, session.user.id);
  if (!workspace) notFound();

  const t = getDictionary((session.user.locale as Locale) ?? "en");
  const labels: Record<string, string> = {
    "command.title": t("command.title"),
    "command.placeholder": t("command.placeholder"),
    "command.plan": t("command.plan"),
    "command.approve": t("command.approve"),
    "command.run": t("command.run"),
    "command.approvalNote": t("command.approvalNote"),
    "overview.emptyHint": t("overview.emptyHint"),
    "common.cancel": t("common.cancel"),
  };

  const rows = await db
    .select({
      id: aiTasks.id,
      command: aiTasks.command,
      status: aiTasks.status,
      plan: aiTasks.plan,
      resultSummary: aiTasks.resultSummary,
    })
    .from(aiTasks)
    .where(eq(aiTasks.workspaceId, workspace.id))
    .orderBy(desc(aiTasks.createdAt))
    .limit(25);

  const tasks = rows.map((row) => ({
    id: row.id,
    command: row.command,
    status: row.status,
    plan: (row.plan ?? []) as { tool: string; args: Record<string, unknown> }[],
    resultSummary: row.resultSummary,
  }));

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div>
        <h2 className="text-lg font-semibold tracking-tight">{t("command.title")}</h2>
        <p className="text-sm text-muted-foreground">{t("command.approvalNote")}</p>
      </div>
      <CommandClient workspaceId={workspace.id} initialTasks={tasks} labels={labels} />
    </div>
  );
}
