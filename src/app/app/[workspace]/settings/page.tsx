import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { db } from "@/db";
import { workspaces, workspaceMembers } from "@/db/schema";
import { getSession } from "@/lib/auth/session-server";
import { getWorkspaceForUser } from "@/lib/repo/workspaces";
import { getDictionary, type Locale } from "@/lib/i18n/dictionaries";
import { Badge } from "@/components/ui/badge";

const Row = ({ label, value }: { label: string; value: string }) => (
  <div className="flex items-center justify-between gap-4 px-4 py-3">
    <span className="text-sm text-muted-foreground">{label}</span>
    <span className="text-sm font-medium" dir="auto">
      {value}
    </span>
  </div>
);

export default async function SettingsPage({ params }: { params: Promise<{ workspace: string }> }) {
  const { workspace: slug } = await params;
  const session = await getSession();
  if (!session) notFound();
  const workspace = await getWorkspaceForUser(db, slug, session.user.id);
  if (!workspace) notFound();

  const locale = (session.user.locale as Locale) ?? "en";
  const t = getDictionary(locale);

  const members = await db
    .select({ role: workspaceMembers.role })
    .from(workspaceMembers)
    .where(eq(workspaceMembers.workspaceId, workspace.id));

  const [full] = await db.select().from(workspaces).where(eq(workspaces.id, workspace.id)).limit(1);
  const modules = full?.enabledModules ?? [];
  const plan = full?.plan ?? "trial";

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h2 className="text-lg font-semibold tracking-tight">{t("nav.settings")}</h2>
        <p className="text-sm text-muted-foreground">Workspace configuration used across every module.</p>
      </div>

      <section className="divide-y rounded-lg border bg-card">
        <Row label="Workspace" value={workspace.name} />
        <Row label="Slug" value={workspace.slug} />
        <Row label="Currency" value={workspace.currency} />
        <Row label="Timezone" value={workspace.timezone} />
        <Row label="Interface language" value={locale === "ar" ? "العربية (RTL)" : "English (LTR)"} />
        <Row label="Plan" value={plan} />
        <Row label="Members" value={String(members.length)} />
      </section>

      <section className="space-y-2">
        <h3 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Enabled modules</h3>
        <div className="flex flex-wrap gap-2">
          {modules.length === 0 ? (
            <Badge variant="secondary">none selected</Badge>
          ) : (
            modules.map((module) => (
              <Badge key={module} variant="outline">
                {module}
              </Badge>
            ))
          )}
        </div>
      </section>

      <p className="text-xs text-muted-foreground">
        Your role in this workspace: {workspace.role}. Editing these values ships with the workspace update endpoint, which is
        not built yet, so this page stays read-only rather than pretending to save.
      </p>
    </div>
  );
}
