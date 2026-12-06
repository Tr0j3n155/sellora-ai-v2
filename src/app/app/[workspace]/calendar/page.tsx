import { and, asc, eq, isNotNull } from "drizzle-orm";
import { notFound } from "next/navigation";
import { CalendarDays } from "lucide-react";
import { db } from "@/db";
import { contentDestinations, contentItems } from "@/db/schema";
import { getSession } from "@/lib/auth/session-server";
import { getWorkspaceForUser } from "@/lib/repo/workspaces";
import { getDictionary, type Locale } from "@/lib/i18n/dictionaries";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { formatDateTime } from "@/lib/utils";

export default async function CalendarPage({ params }: { params: Promise<{ workspace: string }> }) {
  const { workspace: slug } = await params;
  const session = await getSession();
  if (!session) notFound();
  const workspace = await getWorkspaceForUser(db, slug, session.user.id);
  if (!workspace) notFound();

  const locale = (session.user.locale as Locale) ?? "en";
  const t = getDictionary(locale);

  const rows = await db
    .select({
      id: contentDestinations.id,
      platform: contentDestinations.platform,
      status: contentDestinations.status,
      scheduledFor: contentDestinations.scheduledFor,
      title: contentItems.title,
      body: contentItems.body,
    })
    .from(contentDestinations)
    .innerJoin(contentItems, eq(contentItems.id, contentDestinations.contentItemId))
    .where(and(eq(contentDestinations.workspaceId, workspace.id), isNotNull(contentDestinations.scheduledFor)))
    .orderBy(asc(contentDestinations.scheduledFor))
    .limit(300);

  const groups = new Map<string, typeof rows>();
  for (const row of rows) {
    const key = new Intl.DateTimeFormat(locale, {
      weekday: "short",
      day: "numeric",
      month: "short",
      timeZone: workspace.timezone,
    }).format(row.scheduledFor as Date);
    groups.set(key, [...(groups.get(key) ?? []), row]);
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold tracking-tight">{t("nav.calendar")}</h2>
        <p className="text-sm text-muted-foreground">
          {rows.length} scheduled in {workspace.timezone}
        </p>
      </div>

      {rows.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title={t("calendar.empty")}
          description={t("calendar.emptyHint")}
        />
      ) : (
        <div className="space-y-6">
          {[...groups.entries()].map(([day, items]) => (
            <section key={day} className="space-y-2">
              <h3 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{day}</h3>
              <ul className="divide-y rounded-lg border bg-card">
                {items.map((item) => (
                  <li key={item.id} className="flex items-start justify-between gap-4 px-4 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium" dir="auto">
                        {item.title ?? item.body.slice(0, 80)}
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {formatDateTime(item.scheduledFor as Date, locale, workspace.timezone)}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <Badge variant="outline">{item.platform}</Badge>
                      <Badge variant={item.status === "published" ? "success" : "secondary"}>{item.status}</Badge>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
