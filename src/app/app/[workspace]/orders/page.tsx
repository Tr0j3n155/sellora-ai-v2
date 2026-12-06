import { desc, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { Receipt } from "lucide-react";
import { db } from "@/db";
import { orders } from "@/db/schema";
import { getSession } from "@/lib/auth/session-server";
import { getWorkspaceForUser } from "@/lib/repo/workspaces";
import { getDictionary, type Locale } from "@/lib/i18n/dictionaries";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatDateTime, formatMoney } from "@/lib/utils";

export default async function OrdersPage({ params }: { params: Promise<{ workspace: string }> }) {
  const { workspace: slug } = await params;
  const session = await getSession();
  if (!session) notFound();
  const workspace = await getWorkspaceForUser(db, slug, session.user.id);
  if (!workspace) notFound();

  const locale = (session.user.locale as Locale) ?? "en";
  const t = getDictionary(locale);

  const rows = await db
    .select()
    .from(orders)
    .where(eq(orders.workspaceId, workspace.id))
    .orderBy(desc(orders.createdAt))
    .limit(200);

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-semibold tracking-tight">{t("nav.orders")}</h2>
        <p className="text-sm text-muted-foreground">{rows.length} total</p>
      </div>

      {rows.length === 0 ? (
        <EmptyState
          icon={Receipt}
          title={t("overview.empty")}
          description="Orders appear here once they are created, priced from the catalogue on the server."
        />
      ) : (
        <div className="rounded-lg border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Order</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-end">Total</TableHead>
                <TableHead>Created</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.id}>
                  <TableCell className="font-mono text-xs">{row.orderNumber}</TableCell>
                  <TableCell>
                    <Badge variant={row.status === "cancelled" ? "destructive" : "secondary"}>{row.status}</Badge>
                  </TableCell>
                  <TableCell className="text-end tabular-nums">
                    {formatMoney(row.totalAmount, row.currency, locale)}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {formatDateTime(row.createdAt, locale, workspace.timezone)}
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
