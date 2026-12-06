import { notFound, redirect } from "next/navigation";
import { db } from "@/db";
import { getWorkspaceForUser } from "@/lib/repo/workspaces";
import { getSession } from "@/lib/auth/session-server";
import { direction, getDictionary, type Locale } from "@/lib/i18n/dictionaries";
import { Sidebar } from "@/components/app/sidebar";
import { Topbar } from "@/components/app/topbar";

export default async function WorkspaceLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ workspace: string }>;
}) {
  const { workspace: slug } = await params;
  const session = await getSession();
  if (!session) redirect("/login");

  const workspace = await getWorkspaceForUser(db, slug, session.user.id);
  if (!workspace) notFound();

  const locale = (session.user.locale as Locale) ?? "en";
  const t = getDictionary(locale);
  const labels: Record<string, string> = {
    "app.name": t("app.name"),
    "nav.overview": t("nav.overview"),
    "nav.command": t("nav.command"),
    "nav.content": t("nav.content"),
    "nav.products": t("nav.products"),
    "nav.orders": t("nav.orders"),
    "nav.calendar": t("nav.calendar"),
    "nav.inbox": t("nav.inbox"),
    "nav.team": t("nav.team"),
    "nav.brands": t("nav.brands"),
    "nav.media": t("nav.media"),
    "nav.ads": t("nav.ads"),
    "nav.settings": t("nav.settings"),
  };

  return (
    <div className="flex h-dvh overflow-hidden" dir={direction(locale)} lang={locale}>
      <Sidebar workspaceSlug={workspace.slug} labels={labels} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar
          title={workspace.name}
          workspaceName={`${workspace.role} · ${workspace.currency}`}
          userName={session.user.name}
          locale={locale}
        />
        <main className="flex-1 overflow-y-auto bg-secondary/30 p-5">{children}</main>
      </div>
    </div>
  );
}
