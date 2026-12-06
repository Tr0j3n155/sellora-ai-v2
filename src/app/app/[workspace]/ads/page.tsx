import { desc, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { Megaphone } from "lucide-react";
import { db } from "@/db";
import { adCampaigns } from "@/db/schema";
import { getSession } from "@/lib/auth/session-server";
import { getWorkspaceForUser } from "@/lib/repo/workspaces";
import { can, type Role } from "@/lib/authz";
import { getDictionary, type Locale } from "@/lib/i18n/dictionaries";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { CampaignForm } from "@/components/app/campaign-form";
import { formatDateTime, formatMoney } from "@/lib/utils";

export default async function AdsPage({ params }: { params: Promise<{ workspace: string }> }) {
  const { workspace: slug } = await params;
  const session = await getSession();
  if (!session) notFound();
  const workspace = await getWorkspaceForUser(db, slug, session.user.id);
  if (!workspace) notFound();

  const locale = (session.user.locale as Locale) ?? "en";
  const t = getDictionary(locale);
  const canWrite = can(workspace.role as Role, "content.write");

  const rows = await db
    .select()
    .from(adCampaigns)
    .where(eq(adCampaigns.workspaceId, workspace.id))
    .orderBy(desc(adCampaigns.createdAt))
    .limit(100);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold tracking-tight">{t("nav.ads")}</h2>
        <p className="text-sm text-muted-foreground">
          {rows.length} campaigns. Drafts live here only; nothing is created on an ad platform without a connected ad
          account.
        </p>
      </div>

      {rows.length === 0 ? (
        <EmptyState icon={Megaphone} title="No campaigns yet" description="Save a draft campaign to plan spend before you connect an ad account." />
      ) : (
        <ul className="divide-y rounded-lg border bg-card">
          {rows.map((campaign) => (
            <li key={campaign.id} className="flex items-center justify-between gap-4 px-4 py-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium" dir="auto">
                  {campaign.name}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {campaign.objective ?? "no objective"}
                  {campaign.startsAt ? ` · starts ${formatDateTime(campaign.startsAt, locale, workspace.timezone)}` : ""}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {campaign.budgetAmount ? (
                  <span className="text-sm tabular-nums">
                    {formatMoney(campaign.budgetAmount, campaign.budgetCurrency, locale)}
                  </span>
                ) : null}
                <Badge variant={campaign.status === "active" ? "success" : "secondary"}>{campaign.status}</Badge>
                <Badge variant="outline">{campaign.metricsSyncedAt ? "metrics synced" : "no metrics"}</Badge>
              </div>
            </li>
          ))}
        </ul>
      )}

      {canWrite ? <CampaignForm workspaceId={workspace.id} currency={workspace.currency} /> : null}
    </div>
  );
}
