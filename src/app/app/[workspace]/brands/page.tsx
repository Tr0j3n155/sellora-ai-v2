import { desc, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { db } from "@/db";
import { brands } from "@/db/schema";
import { getSession } from "@/lib/auth/session-server";
import { getWorkspaceForUser } from "@/lib/repo/workspaces";
import { can, type Role } from "@/lib/authz";
import { getDictionary, type Locale } from "@/lib/i18n/dictionaries";
import { Badge } from "@/components/ui/badge";
import { BrandForm } from "@/components/app/brand-form";

export default async function BrandsPage({ params }: { params: Promise<{ workspace: string }> }) {
  const { workspace: slug } = await params;
  const session = await getSession();
  if (!session) notFound();
  const workspace = await getWorkspaceForUser(db, slug, session.user.id);
  if (!workspace) notFound();

  const locale = (session.user.locale as Locale) ?? "en";
  const t = getDictionary(locale);
  const canManage = can(workspace.role as Role, "brand.manage");

  const rows = await db
    .select()
    .from(brands)
    .where(eq(brands.workspaceId, workspace.id))
    .orderBy(desc(brands.isDefault), desc(brands.createdAt));

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold tracking-tight">{t("nav.brands")}</h2>
        <p className="text-sm text-muted-foreground">
          Every brand keeps its own voice, audience and content preferences.
        </p>
      </div>

      <ul className="divide-y rounded-lg border bg-card">
        {rows.map((brand) => (
          <li key={brand.id} className="flex items-center justify-between gap-4 px-4 py-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium" dir="auto">
                {brand.name}
              </p>
              <p className="mt-0.5 truncate text-xs text-muted-foreground" dir="auto">
                {brand.audience ?? "No audience set"}
              </p>
            </div>
            {brand.isDefault ? <Badge variant="default">default</Badge> : <Badge variant="outline">secondary</Badge>}
          </li>
        ))}
      </ul>

      {canManage ? (
        <BrandForm workspaceId={workspace.id} />
      ) : (
        <p className="text-sm text-muted-foreground">Your role cannot add brands.</p>
      )}
    </div>
  );
}
