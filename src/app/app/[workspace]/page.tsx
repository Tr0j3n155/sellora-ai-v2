import { and, count, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { aiTasks, contentItems, orders } from "@/db/schema";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { getSession } from "@/lib/auth/session-server";
import { getWorkspaceForUser } from "@/lib/repo/workspaces";
import { getDictionary, type Locale } from "@/lib/i18n/dictionaries";
import { notFound } from "next/navigation";

export default async function OverviewPage({ params }: { params: Promise<{ workspace: string }> }) {
  const { workspace: slug } = await params;
  const session = await getSession();
  if (!session) notFound();
  const workspace = await getWorkspaceForUser(db, slug, session.user.id);
  if (!workspace) notFound();

  const t = getDictionary((session.user.locale as Locale) ?? "en");

  const [drafts, scheduled, published, openOrders, pendingTasks] = await Promise.all([
    db
      .select({ value: count() })
      .from(contentItems)
      .where(and(eq(contentItems.workspaceId, workspace.id), eq(contentItems.status, "draft"))),
    db
      .select({ value: count() })
      .from(contentItems)
      .where(and(eq(contentItems.workspaceId, workspace.id), eq(contentItems.status, "scheduled"))),
    db
      .select({ value: count() })
      .from(contentItems)
      .where(and(eq(contentItems.workspaceId, workspace.id), eq(contentItems.status, "published"))),
    db
      .select({ value: count() })
      .from(orders)
      .where(and(eq(orders.workspaceId, workspace.id), inArray(orders.status, ["pending", "confirmed"]))),
    db
      .select({ value: count() })
      .from(aiTasks)
      .where(and(eq(aiTasks.workspaceId, workspace.id), eq(aiTasks.status, "approval_required"))),
  ]);

  const cards = [
    { label: t("overview.content.draft"), value: Number(drafts[0]?.value ?? 0) },
    { label: t("overview.content.scheduled"), value: Number(scheduled[0]?.value ?? 0) },
    { label: t("overview.content.published"), value: Number(published[0]?.value ?? 0) },
    { label: t("overview.orders.open"), value: Number(openOrders[0]?.value ?? 0) },
    { label: t("overview.tasks.pending"), value: Number(pendingTasks[0]?.value ?? 0) },
  ];

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-semibold tracking-tight">{t("overview.title")}</h2>
        <p className="text-sm text-muted-foreground">{t("overview.subtitle")}</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {cards.map((card) => (
          <Card key={card.label}>
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                {card.label}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-semibold tabular-nums">{card.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>
      <Card>
        <CardHeader>
          <CardTitle>{t("overview.subtitle")}</CardTitle>
        </CardHeader>
        <CardContent className="flex items-center gap-2 text-sm text-muted-foreground">
          <Badge variant="outline">{workspace.timezone}</Badge>
          <Badge variant="outline">{workspace.currency}</Badge>
          <span>{t("overview.emptyHint")}</span>
        </CardContent>
      </Card>
    </div>
  );
}
