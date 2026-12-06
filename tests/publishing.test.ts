import { describe, expect, it } from "vitest";
import { getAdapter } from "@/lib/publishing/adapters";

const baseRequest = {
  destinationId: "dest-1",
  contentItemId: "item-1",
  workspaceId: "ws-1",
  platform: "x" as const,
  body: "Launch day",
  title: null,
  hashtags: [],
  mediaUrls: [],
  scheduledFor: null,
  idempotencyKey: "idem-1",
};

describe("publishing adapters", () => {
  it("refuses to publish without a connected account instead of faking success", async () => {
    const outcome = await getAdapter("x").publish(baseRequest, { connected: false, reason: "no social account linked" });
    expect(outcome.status).toBe("failed");
    if (outcome.status === "failed") {
      expect(outcome.errorCode).toBe("channel_not_configured");
      expect(outcome.retryable).toBe(false);
    }
  });

  it("refuses channels whose media pipeline is not built yet", async () => {
    const outcome = await getAdapter("instagram").publish(
      { ...baseRequest, platform: "instagram", mediaUrls: ["https://cdn.example/a.jpg"] },
      { connected: true, accessToken: "token", externalAccountId: "ig-1" },
    );
    expect(outcome.status).toBe("failed");
    if (outcome.status === "failed") expect(outcome.errorMessage).toContain("media upload");
  });

  it("reports a failed publish for the email channel instead of claiming a send", async () => {
    const outcome = await getAdapter("email").publish(
      { ...baseRequest, platform: "email" },
      { connected: true, accessToken: "token", externalAccountId: "resend" },
    );
    expect(outcome.status).toBe("failed");
  });
});
