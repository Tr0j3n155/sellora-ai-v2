import type { AdapterCredentials, ChannelAdapter, PublishOutcome, PublishPlatform, PublishRequest } from "./types";

const notConfigured = (platform: PublishPlatform, reason: string): PublishOutcome => ({
  status: "failed",
  errorCode: "channel_not_configured",
  errorMessage: `${platform}: ${reason}`,
  retryable: false,
});

const missingCredentials = (platform: PublishPlatform, credentials: AdapterCredentials): PublishOutcome | null =>
  credentials.connected ? null : notConfigured(platform, credentials.reason);

const httpAdapter = (platform: PublishPlatform, endpoint: string): ChannelAdapter => ({
  platform,
  requiresCredentials: true,
  async publish(request: PublishRequest, credentials: AdapterCredentials): Promise<PublishOutcome> {
    const blocked = missingCredentials(platform, credentials);
    if (blocked) return blocked;
    if (!credentials.connected) return notConfigured(platform, "no credentials");
    if (request.mediaUrls.length > 0) {
      return notConfigured(platform, "media upload is not implemented for this channel yet");
    }

    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        authorization: `Bearer ${credentials.accessToken}`,
        "content-type": "application/json",
        "idempotency-key": request.idempotencyKey,
      },
      body: JSON.stringify({ text: request.body }),
    });

    const payload = (await response.json().catch(() => ({}))) as Record<string, unknown>;
    if (!response.ok) {
      return {
        status: "failed",
        errorCode: `http_${response.status}`,
        errorMessage: typeof payload.message === "string" ? payload.message : `provider returned ${response.status}`,
        retryable: response.status >= 500 || response.status === 429,
      };
    }

    const externalPostId = typeof payload.id === "string" ? payload.id : null;
    if (!externalPostId) {
      return {
        status: "failed",
        errorCode: "missing_external_id",
        errorMessage: "provider accepted the request but returned no post id",
        retryable: true,
      };
    }
    return { status: "published", externalPostId, providerResponse: payload };
  },
});

export const adapters: Record<PublishPlatform, ChannelAdapter> = {
  x: httpAdapter("x", "https://api.x.com/2/tweets"),
  linkedin: httpAdapter("linkedin", "https://api.linkedin.com/rest/posts"),
  facebook: httpAdapter("facebook", "https://graph.facebook.com/v21.0/me/feed"),
  instagram: httpAdapter("instagram", "https://graph.facebook.com/v21.0/me/media_publish"),
  tiktok: httpAdapter("tiktok", "https://open.tiktokapis.com/v2/post/publish/content/init/"),
  youtube: httpAdapter("youtube", "https://www.googleapis.com/upload/youtube/v3/videos"),
  email: {
    platform: "email",
    requiresCredentials: true,
    async publish(_request, credentials) {
      return missingCredentials("email", credentials) ?? notConfigured("email", "email sending is wired through Resend config only");
    },
  },
};

export const getAdapter = (platform: PublishPlatform): ChannelAdapter => adapters[platform];
