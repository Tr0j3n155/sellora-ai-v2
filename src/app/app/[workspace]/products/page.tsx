import { desc, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { Package } from "lucide-react";
import { db } from "@/db";
import { products } from "@/db/schema";
import { getSession } from "@/lib/auth/session-server";
import { getWorkspaceForUser } from "@/lib/repo/workspaces";
import { getDictionary, type Locale } from "@/lib/i18n/dictionaries";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatMoney } from "@/lib/utils";

export default async function ProductsPage({ params }: { params: Promise<{ workspace: string }> }) {
  const { workspace: slug } = await params;
  const session = await getSession();
  if (!session) notFound();
  const workspace = await getWorkspaceForUser(db, slug, session.user.id);
  if (!workspace) notFound();

  const locale = (session.user.locale as Locale) ?? "en";
  const t = getDictionary(locale);

  const rows = await db
    .select()
    .from(products)
    .where(eq(products.workspaceId, workspace.id))
    .orderBy(desc(products.createdAt))
    .limit(200);

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-semibold tracking-tight">{t("nav.products")}</h2>
        <p className="text-sm text-muted-foreground">{rows.length} in the catalogue</p>
      </div>

      {rows.length === 0 ? (
        <EmptyState icon={Package} title={t("overview.empty")} description={t("overview.emptyHint")} />
      ) : (
        <div className="rounded-lg border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>SKU</TableHead>
                <TableHead className="text-end">Price</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.id}>
                  <TableCell className="font-medium" dir="auto">
                    {row.name}
                  </TableCell>
                  <TableCell className="text-muted-foreground">{row.sku ?? "—"}</TableCell>
                  <TableCell className="text-end tabular-nums">
                    {formatMoney(row.priceAmount, row.currency, locale)}
                  </TableCell>
                  <TableCell>
                    <Badge variant={row.status === "active" ? "success" : "secondary"}>{row.status}</Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
