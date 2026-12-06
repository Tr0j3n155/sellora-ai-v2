import { desc, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { Boxes } from "lucide-react";
import { db } from "@/db";
import { contentItems } from "@/db/schema";
import { getSession } from "@/lib/auth/session-server";
import { getWorkspaceForUser } from "@/lib/repo/workspaces";
import { getDictionary, type Locale } from "@/lib/i18n/dictionaries";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { formatDateTime } from "@/lib/utils";
import { ContentComposer } from "./content-client";

export default async function ContentPage({ params }: { params: Promise<{ workspace: string }> }) {
  const { workspace: slug } = await params;
  const session = await getSession();
  if (!session) notFound();
  const workspace = await getWorkspaceForUser(db, slug, session.user.id);
  if (!workspace) notFound();

  const locale = (session.user.locale as Locale) ?? "en";
  const t = getDictionary(locale);

  const rows = await db
    .select()
    .from(contentItems)
    .where(eq(contentItems.workspaceId, workspace.id))
    .orderBy(desc(contentItems.createdAt))
    .limit(100);

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-semibold tracking-tight">{t("content.title")}</h2>
        <p className="text-sm text-muted-foreground">
          {rows.length} {rows.length === 1 ? "item" : "items"}
        </p>
      </div>

      <ContentComposer workspaceId={workspace.id} label={t("content.new")} />

      {rows.length === 0 ? (
        <EmptyState icon={Boxes} title={t("overview.empty")} description={t("overview.emptyHint")} />
      ) : (
        <div className="space-y-2">
          {rows.map((item) => (
            <Card key={item.id}>
              <CardContent className="flex items-start justify-between gap-4 py-4">
                <div className="min-w-0 space-y-1">
                  <p className="truncate text-sm font-medium" dir="auto">
                    {item.title ?? item.body.slice(0, 60)}
                  </p>
                  <p className="line-clamp-2 text-sm text-muted-foreground" dir="auto">
                    {item.body}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {formatDateTime(item.createdAt, locale, workspace.timezone)}
                  </p>
                </div>
                <Badge variant={item.status === "published" ? "success" : "secondary"}>{item.status}</Badge>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
