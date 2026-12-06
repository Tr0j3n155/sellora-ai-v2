import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { contentDestinations, contentItems, publishingResults, socialAccounts } from "@/db/schema";
import { notFound } from "@/lib/errors";
import { getAdapter } from "./adapters";
import type { AdapterCredentials, PublishPlatform } from "./types";

type Database = typeof db;

export type PublishSummary = { destinationId: string; status: string; externalPostId: string | null; error: string | null };

export async function publishDestination(database: Database, workspaceId: string, destinationId: string): Promise<PublishSummary> {
  const [row] = await database
    .select({
      destination: contentDestinations,
      item: contentItems,
    })
    .from(contentDestinations)
    .innerJoin(contentItems, eq(contentItems.id, contentDestinations.contentItemId))
    .where(and(eq(contentDestinations.id, destinationId), eq(contentDestinations.workspaceId, workspaceId)))
    .limit(1);

  if (!row) throw notFound("Destination not found in this workspace");
  if (row.destination.status === "published" && row.destination.externalPostId) {
    return {
      destinationId,
      status: "published",
      externalPostId: row.destination.externalPostId,
      error: null,
    };
  }

  const [account] = row.destination.socialAccountId
    ? await database
        .select()
        .from(socialAccounts)
        .where(eq(socialAccounts.id, row.destination.socialAccountId))
        .limit(1)
    : [];

  const credentials: AdapterCredentials =
    account?.accessTokenEncrypted && account.status === "connected"
      ? { connected: true, accessToken: account.accessTokenEncrypted, externalAccountId: account.externalAccountId }
      : { connected: false, reason: account ? `account ${account.displayName} is ${account.status}` : "no social account linked" };

  const adapter = getAdapter(row.destination.platform as PublishPlatform);
  const outcome = await adapter.publish(
    {
      destinationId,
      contentItemId: row.item.id,
      workspaceId,
      platform: row.destination.platform as PublishPlatform,
      body: row.item.body,
      title: row.item.title,
      hashtags: row.item.hashtags,
      mediaUrls: [],
      scheduledFor: row.destination.scheduledFor,
      idempotencyKey: row.destination.idempotencyKey,
    },
    credentials,
  );

  const status = outcome.status;
  await database.transaction(async (tx) => {
    await tx.insert(publishingResults).values({
      workspaceId,
      contentDestinationId: destinationId,
      status,
      providerResponse: outcome.status === "published" ? outcome.providerResponse : {},
      externalPostId: outcome.status === "published" ? outcome.externalPostId : null,
      errorCode: outcome.status === "failed" ? outcome.errorCode : null,
      errorMessage: outcome.status === "failed" ? outcome.errorMessage : null,
    });
    await tx
      .update(contentDestinations)
      .set({
        status,
        externalPostId: outcome.status === "published" ? outcome.externalPostId : null,
        lastError: outcome.status === "failed" ? outcome.errorMessage : null,
        attemptCount: row.destination.attemptCount + 1,
        updatedAt: new Date(),
      })
      .where(eq(contentDestinations.id, destinationId));
  });

  return {
    destinationId,
    status,
    externalPostId: outcome.status === "published" ? outcome.externalPostId : null,
    error: outcome.status === "failed" ? outcome.errorMessage : null,
  };
}
