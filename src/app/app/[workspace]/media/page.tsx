import { desc, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { Image as ImageIcon } from "lucide-react";
import { db } from "@/db";
import { mediaAssets } from "@/db/schema";
import { getSession } from "@/lib/auth/session-server";
import { getWorkspaceForUser } from "@/lib/repo/workspaces";
import { can, type Role } from "@/lib/authz";
import { getDictionary, type Locale } from "@/lib/i18n/dictionaries";
import { storage } from "@/lib/storage";
import { EmptyState } from "@/components/ui/empty-state";
import { MediaUpload } from "@/components/app/media-upload";
import { formatDateTime } from "@/lib/utils";

const formatBytes = (bytes: number): string => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

export default async function MediaPage({ params }: { params: Promise<{ workspace: string }> }) {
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
    .from(mediaAssets)
    .where(eq(mediaAssets.workspaceId, workspace.id))
    .orderBy(desc(mediaAssets.createdAt))
    .limit(200);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold tracking-tight">{t("nav.media")}</h2>
        <p className="text-sm text-muted-foreground">{rows.length} files</p>
      </div>

      {rows.length === 0 ? (
        <EmptyState
          icon={ImageIcon}
          title="No files yet"
          description="Uploaded images and documents appear here and can be attached to content items."
        />
      ) : (
        <ul className="divide-y rounded-lg border bg-card">
          {rows.map((asset) => (
            <li key={asset.id} className="flex items-center justify-between gap-4 px-4 py-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium" dir="auto">
                  {asset.fileName}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {asset.mimeType} · {formatBytes(asset.byteSize)}
                </p>
              </div>
              <span className="shrink-0 text-xs text-muted-foreground">
                {formatDateTime(asset.createdAt, locale, workspace.timezone)}
              </span>
            </li>
          ))}
        </ul>
      )}

      {canWrite ? (
        <MediaUpload workspaceId={workspace.id} storageConfigured={storage.configured} />
      ) : (
        <p className="text-sm text-muted-foreground">Your role cannot upload media.</p>
      )}
    </div>
  );
}
