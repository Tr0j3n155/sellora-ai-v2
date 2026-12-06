export type PublishPlatform = "instagram" | "facebook" | "x" | "linkedin" | "tiktok" | "youtube" | "email";

export type PublishRequest = {
  destinationId: string;
  contentItemId: string;
  workspaceId: string;
  platform: PublishPlatform;
  body: string;
  title: string | null;
  hashtags: string[];
  mediaUrls: string[];
  scheduledFor: Date | null;
  idempotencyKey: string;
};

export type PublishOutcome =
  | { status: "published"; externalPostId: string; providerResponse: Record<string, unknown> }
  | { status: "failed"; errorCode: string; errorMessage: string; retryable: boolean };

export type ChannelAdapter = {
  platform: PublishPlatform;
  requiresCredentials: boolean;
  publish(request: PublishRequest, credentials: AdapterCredentials): Promise<PublishOutcome>;
};

export type AdapterCredentials =
  | { connected: true; accessToken: string; externalAccountId: string }
  | { connected: false; reason: string };
