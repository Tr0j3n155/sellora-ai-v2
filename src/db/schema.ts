import {
  boolean, index, integer, jsonb, numeric, pgEnum, pgTable, primaryKey, text, timestamp, uniqueIndex, uuid,
} from "drizzle-orm/pg-core";

const id = () => uuid("id").primaryKey().defaultRandom();
const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const updatedAt = () => timestamp("updated_at", { withTimezone: true }).notNull().defaultNow();

export const workspaceRole = pgEnum("workspace_role", ["owner", "admin", "editor", "viewer"]);
export const taskStatus = pgEnum("task_status", ["planned","approval_required","queued","running","completed","partially_completed","failed","cancelled"]);
export const publishStatus = pgEnum("publish_status", ["draft","pending_approval","approved","scheduled","publishing","published","failed","cancelled"]);
export const orderStatus = pgEnum("order_status", ["pending","confirmed","fulfilled","cancelled","refunded"]);
export const channelKind = pgEnum("channel_kind", ["facebook","instagram","tiktok","whatsapp","messenger"]);
export const automationRunStatus = pgEnum("automation_run_status", ["queued","running","completed","failed","cancelled"]);

export const users = pgTable("users", {
  id: id(),
  email: text("email").notNull(),
  name: text("name").notNull(),
  passwordHash: text("password_hash"),
  emailVerifiedAt: timestamp("email_verified_at", { withTimezone: true }),
  locale: text("locale").notNull().default("en"),
  timezone: text("timezone"),
  avatarUrl: text("avatar_url"),
  isPlatformAdmin: boolean("is_platform_admin").notNull().default(false),
  lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [uniqueIndex("users_email_key").on(t.email)]);

export const sessions = pgTable("sessions", {
  id: id(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  tokenHash: text("token_hash").notNull(),
  userAgent: text("user_agent").notNull().default(""),
  ip: text("ip").notNull().default(""),
  activeWorkspaceId: uuid("active_workspace_id"),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  revokedAt: timestamp("revoked_at", { withTimezone: true }),
  createdAt: createdAt(),
}, (t) => [uniqueIndex("sessions_token_key").on(t.tokenHash), index("sessions_user_idx").on(t.userId)]);

export const workspaces = pgTable("workspaces", {
  id: id(),
  name: text("name").notNull(),
  slug: text("slug").notNull(),
  currency: text("currency").notNull().default("USD"),
  timezone: text("timezone").notNull().default("UTC"),
  country: text("country"),
  plan: text("plan").notNull().default("trial"),
  enabledModules: jsonb("enabled_modules").$type<string[]>().notNull().default([]),
  createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [uniqueIndex("workspaces_slug_key").on(t.slug)]);

export const workspaceMembers = pgTable("workspace_members", {
  workspaceId: uuid("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  role: workspaceRole("role").notNull().default("viewer"),
  invitedBy: uuid("invited_by").references(() => users.id, { onDelete: "set null" }),
  joinedAt: createdAt(),
}, (t) => [primaryKey({ columns: [t.workspaceId, t.userId] }), index("workspace_members_user_idx").on(t.userId)]);

export const invitations = pgTable("invitations", {
  id: id(),
  workspaceId: uuid("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
  email: text("email").notNull(),
  role: workspaceRole("role").notNull().default("viewer"),
  tokenHash: text("token_hash").notNull(),
  invitedBy: uuid("invited_by").references(() => users.id, { onDelete: "set null" }),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  acceptedAt: timestamp("accepted_at", { withTimezone: true }),
  createdAt: createdAt(),
}, (t) => [uniqueIndex("invitations_token_key").on(t.tokenHash), index("invitations_ws_idx").on(t.workspaceId)]);

export const auditEvents = pgTable("audit_events", {
  id: id(),
  workspaceId: uuid("workspace_id").references(() => workspaces.id, { onDelete: "cascade" }),
  actorUserId: uuid("actor_user_id").references(() => users.id, { onDelete: "set null" }),
  action: text("action").notNull(),
  targetType: text("target_type"),
  targetId: text("target_id"),
  metadata: jsonb("metadata").$type<Record<string, unknown>>().notNull().default({}),
  ip: text("ip").notNull().default(""),
  createdAt: createdAt(),
}, (t) => [index("audit_ws_created_idx").on(t.workspaceId, t.createdAt)]);

export const brands = pgTable("brands", {
  id: id(),
  workspaceId: uuid("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  logoUrl: text("logo_url"),
  voice: jsonb("voice").$type<Record<string, unknown>>().notNull().default({}),
  audience: text("audience"),
  contentPreferences: jsonb("content_preferences").$type<Record<string, unknown>>().notNull().default({}),
  isDefault: boolean("is_default").notNull().default(false),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [index("brands_ws_idx").on(t.workspaceId)]);

export const businessProfiles = pgTable("business_profiles", {
  workspaceId: uuid("workspace_id").primaryKey().references(() => workspaces.id, { onDelete: "cascade" }),
  legalName: text("legal_name"),
  website: text("website"),
  supportEmail: text("support_email"),
  supportPhone: text("support_phone"),
  shippingPolicy: text("shipping_policy"),
  returnPolicy: text("return_policy"),
  aiPreferences: jsonb("ai_preferences").$type<Record<string, unknown>>().notNull().default({}),
  updatedAt: updatedAt(),
});

export const socialAccounts = pgTable("social_accounts", {
  id: id(),
  workspaceId: uuid("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
  brandId: uuid("brand_id").references(() => brands.id, { onDelete: "set null" }),
  platform: channelKind("platform").notNull(),
  externalAccountId: text("external_account_id").notNull(),
  displayName: text("display_name").notNull(),
  scopes: jsonb("scopes").$type<string[]>().notNull().default([]),
  accessTokenEncrypted: text("access_token_encrypted"),
  refreshTokenEncrypted: text("refresh_token_encrypted"),
  tokenExpiresAt: timestamp("token_expires_at", { withTimezone: true }),
  status: text("status").notNull().default("disconnected"),
  lastVerifiedAt: timestamp("last_verified_at", { withTimezone: true }),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [uniqueIndex("social_accounts_unique").on(t.workspaceId, t.platform, t.externalAccountId)]);

export const adAccounts = pgTable("ad_accounts", {
  id: id(),
  workspaceId: uuid("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
  platform: channelKind("platform").notNull(),
  externalAccountId: text("external_account_id").notNull(),
  displayName: text("display_name").notNull(),
  currency: text("currency").notNull().default("USD"),
  status: text("status").notNull().default("unavailable"),
  createdAt: createdAt(),
});

export const adCampaigns = pgTable("ad_campaigns", {
  id: id(),
  workspaceId: uuid("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
  adAccountId: uuid("ad_account_id").references(() => adAccounts.id, { onDelete: "cascade" }),
  externalId: text("external_id"),
  name: text("name").notNull(),
  objective: text("objective"),
  status: text("status").notNull().default("draft"),
  budgetAmount: numeric("budget_amount", { precision: 14, scale: 2 }),
  budgetCurrency: text("budget_currency").notNull().default("USD"),
  startsAt: timestamp("starts_at", { withTimezone: true }),
  endsAt: timestamp("ends_at", { withTimezone: true }),
  metrics: jsonb("metrics").$type<Record<string, number>>().notNull().default({}),
  metricsSyncedAt: timestamp("metrics_synced_at", { withTimezone: true }),
  createdAt: createdAt(),
}, (t) => [index("ad_campaigns_ws_idx").on(t.workspaceId)]);

export const mediaAssets = pgTable("media_assets", {
  id: id(),
  workspaceId: uuid("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
  brandId: uuid("brand_id").references(() => brands.id, { onDelete: "set null" }),
  folder: text("folder").notNull().default("/"),
  fileName: text("file_name").notNull(),
  mimeType: text("mime_type").notNull(),
  byteSize: integer("byte_size").notNull().default(0),
  storagePath: text("storage_path").notNull(),
  width: integer("width"),
  height: integer("height"),
  altText: text("alt_text"),
  uploadedBy: uuid("uploaded_by").references(() => users.id, { onDelete: "set null" }),
  createdAt: createdAt(),
}, (t) => [index("media_assets_ws_idx").on(t.workspaceId, t.createdAt)]);

export const contentItems = pgTable("content_items", {
  id: id(),
  workspaceId: uuid("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
  brandId: uuid("brand_id").references(() => brands.id, { onDelete: "set null" }),
  title: text("title"),
  body: text("body").notNull().default(""),
  hashtags: jsonb("hashtags").$type<string[]>().notNull().default([]),
  mediaIds: jsonb("media_ids").$type<string[]>().notNull().default([]),
  status: publishStatus("status").notNull().default("draft"),
  createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),
  approvedBy: uuid("approved_by").references(() => users.id, { onDelete: "set null" }),
  approvedAt: timestamp("approved_at", { withTimezone: true }),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [index("content_ws_status_idx").on(t.workspaceId, t.status)]);

export const contentDestinations = pgTable("content_destinations", {
  id: id(),
  workspaceId: uuid("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
  contentItemId: uuid("content_item_id").notNull().references(() => contentItems.id, { onDelete: "cascade" }),
  socialAccountId: uuid("social_account_id").references(() => socialAccounts.id, { onDelete: "set null" }),
  platform: channelKind("platform").notNull(),
  scheduledFor: timestamp("scheduled_for", { withTimezone: true }),
  status: publishStatus("status").notNull().default("draft"),
  externalPostId: text("external_post_id"),
  lastError: text("last_error"),
  attemptCount: integer("attempt_count").notNull().default(0),
  idempotencyKey: text("idempotency_key").notNull(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [uniqueIndex("content_dest_idem_key").on(t.idempotencyKey), index("content_dest_ws_idx").on(t.workspaceId, t.status)]);

export const publishingResults = pgTable("publishing_results", {
  id: id(),
  workspaceId: uuid("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
  contentDestinationId: uuid("content_destination_id").notNull().references(() => contentDestinations.id, { onDelete: "cascade" }),
  status: publishStatus("status").notNull(),
  providerResponse: jsonb("provider_response").$type<Record<string, unknown>>().notNull().default({}),
  externalPostId: text("external_post_id"),
  errorCode: text("error_code"),
  errorMessage: text("error_message"),
  recordedAt: createdAt(),
}, (t) => [index("pub_results_dest_idx").on(t.contentDestinationId)]);

export const webhookEvents = pgTable("webhook_events", {
  id: id(),
  provider: text("provider").notNull(),
  externalEventId: text("external_event_id").notNull(),
  signatureValid: boolean("signature_valid").notNull().default(false),
  payload: jsonb("payload").$type<Record<string, unknown>>().notNull(),
  processedAt: timestamp("processed_at", { withTimezone: true }),
  failureReason: text("failure_reason"),
  createdAt: createdAt(),
}, (t) => [uniqueIndex("webhook_events_unique").on(t.provider, t.externalEventId)]);

export const customers = pgTable("customers", {
  id: id(),
  workspaceId: uuid("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
  brandId: uuid("brand_id").references(() => brands.id, { onDelete: "set null" }),
  name: text("name").notNull(),
  email: text("email"),
  phone: text("phone"),
  tags: jsonb("tags").$type<string[]>().notNull().default([]),
  notes: text("notes"),
  marketingConsent: boolean("marketing_consent").notNull().default(false),
  consentSource: text("consent_source"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [index("customers_ws_idx").on(t.workspaceId, t.createdAt)]);

export const conversations = pgTable("conversations", {
  id: id(),
  workspaceId: uuid("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
  brandId: uuid("brand_id").references(() => brands.id, { onDelete: "set null" }),
  channel: channelKind("channel").notNull(),
  socialAccountId: uuid("social_account_id").references(() => socialAccounts.id, { onDelete: "set null" }),
  customerId: uuid("customer_id").references(() => customers.id, { onDelete: "set null" }),
  externalThreadId: text("external_thread_id"),
  subject: text("subject"),
  status: text("status").notNull().default("open"),
  assigneeUserId: uuid("assignee_user_id").references(() => users.id, { onDelete: "set null" }),
  lastMessageAt: timestamp("last_message_at", { withTimezone: true }),
  unreadCount: integer("unread_count").notNull().default(0),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [index("conversations_ws_idx").on(t.workspaceId, t.lastMessageAt)]);

export const messages = pgTable("messages", {
  id: id(),
  workspaceId: uuid("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
  conversationId: uuid("conversation_id").notNull().references(() => conversations.id, { onDelete: "cascade" }),
  direction: text("direction").notNull(),
  externalMessageId: text("external_message_id"),
  body: text("body").notNull().default(""),
  attachments: jsonb("attachments").$type<unknown[]>().notNull().default([]),
  deliveryStatus: text("delivery_status").notNull().default("recorded"),
  authorUserId: uuid("author_user_id").references(() => users.id, { onDelete: "set null" }),
  sentAt: timestamp("sent_at", { withTimezone: true }).notNull().defaultNow(),
  createdAt: createdAt(),
}, (t) => [index("messages_conv_idx").on(t.conversationId, t.sentAt)]);

export const products = pgTable("products", {
  id: id(),
  workspaceId: uuid("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
  brandId: uuid("brand_id").references(() => brands.id, { onDelete: "set null" }),
  name: text("name").notNull(),
  description: text("description"),
  sku: text("sku"),
  priceAmount: numeric("price_amount", { precision: 14, scale: 2 }).notNull(),
  currency: text("currency").notNull().default("USD"),
  costAmount: numeric("cost_amount", { precision: 14, scale: 2 }),
  status: text("status").notNull().default("active"),
  imageUrls: jsonb("image_urls").$type<string[]>().notNull().default([]),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [index("products_ws_idx").on(t.workspaceId, t.status)]);

export const productVariants = pgTable("product_variants", {
  id: id(),
  workspaceId: uuid("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
  productId: uuid("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  sku: text("sku"),
  priceAmount: numeric("price_amount", { precision: 14, scale: 2 }),
  createdAt: createdAt(),
}, (t) => [index("variants_product_idx").on(t.productId)]);

export const inventory = pgTable("inventory", {
  id: id(),
  workspaceId: uuid("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
  variantId: uuid("variant_id").notNull().references(() => productVariants.id, { onDelete: "cascade" }),
  location: text("location").notNull().default("default"),
  onHand: integer("on_hand").notNull().default(0),
  reserved: integer("reserved").notNull().default(0),
  lowStockThreshold: integer("low_stock_threshold").notNull().default(0),
  updatedAt: updatedAt(),
}, (t) => [uniqueIndex("inventory_unique").on(t.variantId, t.location)]);

export const inventoryMovements = pgTable("inventory_movements", {
  id: id(),
  workspaceId: uuid("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
  inventoryId: uuid("inventory_id").notNull().references(() => inventory.id, { onDelete: "cascade" }),
  delta: integer("delta").notNull(),
  reason: text("reason").notNull(),
  orderId: uuid("order_id"),
  actorUserId: uuid("actor_user_id").references(() => users.id, { onDelete: "set null" }),
  createdAt: createdAt(),
}, (t) => [index("inv_moves_ws_idx").on(t.workspaceId, t.createdAt)]);

export const orders = pgTable("orders", {
  id: id(),
  workspaceId: uuid("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
  orderNumber: text("order_number").notNull(),
  customerId: uuid("customer_id").references(() => customers.id, { onDelete: "set null" }),
  status: orderStatus("status").notNull().default("pending"),
  paymentStatus: text("payment_status").notNull().default("unpaid"),
  fulfillmentStatus: text("fulfillment_status").notNull().default("unfulfilled"),
  currency: text("currency").notNull().default("USD"),
  subtotalAmount: numeric("subtotal_amount", { precision: 14, scale: 2 }).notNull(),
  discountAmount: numeric("discount_amount", { precision: 14, scale: 2 }).notNull().default("0"),
  taxAmount: numeric("tax_amount", { precision: 14, scale: 2 }).notNull().default("0"),
  shippingAmount: numeric("shipping_amount", { precision: 14, scale: 2 }).notNull().default("0"),
  totalAmount: numeric("total_amount", { precision: 14, scale: 2 }).notNull(),
  shippingAddress: jsonb("shipping_address").$type<Record<string, string>>().notNull().default({}),
  createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [uniqueIndex("orders_number_key").on(t.workspaceId, t.orderNumber), index("orders_ws_created_idx").on(t.workspaceId, t.createdAt)]);

export const orderItems = pgTable("order_items", {
  id: id(),
  workspaceId: uuid("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
  orderId: uuid("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
  productId: uuid("product_id").references(() => products.id, { onDelete: "set null" }),
  variantId: uuid("variant_id").references(() => productVariants.id, { onDelete: "set null" }),
  productNameSnapshot: text("product_name_snapshot").notNull(),
  unitPriceSnapshot: numeric("unit_price_snapshot", { precision: 14, scale: 2 }).notNull(),
  quantity: integer("quantity").notNull(),
  lineTotal: numeric("line_total", { precision: 14, scale: 2 }).notNull(),
}, (t) => [index("order_items_order_idx").on(t.orderId)]);

export const deals = pgTable("deals", {
  id: id(),
  workspaceId: uuid("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
  customerId: uuid("customer_id").references(() => customers.id, { onDelete: "set null" }),
  title: text("title").notNull(),
  stage: text("stage").notNull().default("new"),
  valueAmount: numeric("value_amount", { precision: 14, scale: 2 }).notNull().default("0"),
  currency: text("currency").notNull().default("USD"),
  ownerUserId: uuid("owner_user_id").references(() => users.id, { onDelete: "set null" }),
  source: text("source"),
  nextFollowUpAt: timestamp("next_follow_up_at", { withTimezone: true }),
  notes: text("notes"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [index("deals_ws_idx").on(t.workspaceId, t.stage)]);

export const automations = pgTable("automations", {
  id: id(),
  workspaceId: uuid("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  triggerType: text("trigger_type").notNull(),
  triggerConfig: jsonb("trigger_config").$type<Record<string, unknown>>().notNull().default({}),
  steps: jsonb("steps").$type<unknown[]>().notNull().default([]),
  isActive: boolean("is_active").notNull().default(false),
  createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [index("automations_ws_idx").on(t.workspaceId, t.isActive)]);

export const automationRuns = pgTable("automation_runs", {
  id: id(),
  workspaceId: uuid("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
  automationId: uuid("automation_id").notNull().references(() => automations.id, { onDelete: "cascade" }),
  status: automationRunStatus("status").notNull().default("queued"),
  triggerPayload: jsonb("trigger_payload").$type<Record<string, unknown>>().notNull().default({}),
  currentStep: integer("current_step").notNull().default(0),
  log: jsonb("log").$type<unknown[]>().notNull().default([]),
  idempotencyKey: text("idempotency_key"),
  startedAt: timestamp("started_at", { withTimezone: true }),
  finishedAt: timestamp("finished_at", { withTimezone: true }),
  createdAt: createdAt(),
}, (t) => [index("automation_runs_ws_idx").on(t.workspaceId, t.status)]);

export const aiTasks = pgTable("ai_tasks", {
  id: id(),
  workspaceId: uuid("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
  brandId: uuid("brand_id").references(() => brands.id, { onDelete: "set null" }),
  requestedBy: uuid("requested_by").references(() => users.id, { onDelete: "set null" }),
  command: text("command").notNull(),
  plan: jsonb("plan").$type<unknown[]>().notNull().default([]),
  status: taskStatus("status").notNull().default("planned"),
  requiresApproval: boolean("requires_approval").notNull().default(true),
  approvedBy: uuid("approved_by").references(() => users.id, { onDelete: "set null" }),
  approvedAt: timestamp("approved_at", { withTimezone: true }),
  idempotencyKey: text("idempotency_key").notNull(),
  resultSummary: text("result_summary"),
  errorMessage: text("error_message"),
  startedAt: timestamp("started_at", { withTimezone: true }),
  finishedAt: timestamp("finished_at", { withTimezone: true }),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [uniqueIndex("ai_tasks_idem_key").on(t.idempotencyKey), index("ai_tasks_ws_idx").on(t.workspaceId, t.status)]);

export const aiTaskSteps = pgTable("ai_task_steps", {
  id: id(),
  workspaceId: uuid("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
  taskId: uuid("task_id").notNull().references(() => aiTasks.id, { onDelete: "cascade" }),
  stepIndex: integer("step_index").notNull(),
  toolName: text("tool_name").notNull(),
  input: jsonb("input").$type<Record<string, unknown>>().notNull().default({}),
  output: jsonb("output").$type<Record<string, unknown>>().notNull().default({}),
  status: text("status").notNull().default("pending"),
  errorMessage: text("error_message"),
  startedAt: timestamp("started_at", { withTimezone: true }),
  finishedAt: timestamp("finished_at", { withTimezone: true }),
  createdAt: createdAt(),
}, (t) => [uniqueIndex("ai_task_steps_unique").on(t.taskId, t.stepIndex)]);

export const aiUsage = pgTable("ai_usage", {
  id: id(),
  workspaceId: uuid("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
  taskId: uuid("task_id").references(() => aiTasks.id, { onDelete: "set null" }),
  provider: text("provider").notNull(),
  model: text("model").notNull(),
  promptTokens: integer("prompt_tokens").notNull().default(0),
  completionTokens: integer("completion_tokens").notNull().default(0),
  costUsd: numeric("cost_usd", { precision: 12, scale: 6 }).notNull().default("0"),
  latencyMs: integer("latency_ms").notNull().default(0),
  createdAt: createdAt(),
}, (t) => [index("ai_usage_ws_idx").on(t.workspaceId, t.createdAt)]);

export const approvals = pgTable("approvals", {
  id: id(),
  workspaceId: uuid("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
  subjectType: text("subject_type").notNull(),
  subjectId: uuid("subject_id").notNull(),
  requestedBy: uuid("requested_by").references(() => users.id, { onDelete: "set null" }),
  decidedBy: uuid("decided_by").references(() => users.id, { onDelete: "set null" }),
  decision: text("decision").notNull().default("pending"),
  note: text("note"),
  decidedAt: timestamp("decided_at", { withTimezone: true }),
  createdAt: createdAt(),
}, (t) => [index("approvals_ws_idx").on(t.workspaceId, t.decision)]);

export const notifications = pgTable("notifications", {
  id: id(),
  workspaceId: uuid("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  body: text("body").notNull().default(""),
  level: text("level").notNull().default("info"),
  readAt: timestamp("read_at", { withTimezone: true }),
  createdAt: createdAt(),
}, (t) => [index("notifications_user_idx").on(t.userId, t.readAt)]);

export const jobs = pgTable("jobs", {
  id: id(),
  workspaceId: uuid("workspace_id").references(() => workspaces.id, { onDelete: "cascade" }),
  kind: text("kind").notNull(),
  payload: jsonb("payload").$type<Record<string, unknown>>().notNull().default({}),
  status: text("status").notNull().default("queued"),
  attempts: integer("attempts").notNull().default(0),
  maxAttempts: integer("max_attempts").notNull().default(5),
  runAt: timestamp("run_at", { withTimezone: true }).notNull().defaultNow(),
  lockedAt: timestamp("locked_at", { withTimezone: true }),
  lastError: text("last_error"),
  idempotencyKey: text("idempotency_key"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [index("jobs_status_runat_idx").on(t.status, t.runAt), uniqueIndex("jobs_idem_key").on(t.idempotencyKey)]);

export const metricDaily = pgTable("metric_daily", {
  id: id(),
  workspaceId: uuid("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
  brandId: uuid("brand_id").references(() => brands.id, { onDelete: "set null" }),
  metricKey: text("metric_key").notNull(),
  day: timestamp("day", { withTimezone: false }).notNull(),
  value: numeric("value", { precision: 18, scale: 4 }).notNull().default("0"),
  source: text("source").notNull().default("internal"),
  computedAt: createdAt(),
}, (t) => [uniqueIndex("metric_daily_unique").on(t.workspaceId, t.brandId, t.metricKey, t.day)]);

export const subscriptions = pgTable("subscriptions", {
  id: id(),
  workspaceId: uuid("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
  stripeCustomerId: text("stripe_customer_id"),
  stripeSubscriptionId: text("stripe_subscription_id"),
  plan: text("plan").notNull().default("trial"),
  status: text("status").notNull().default("trialing"),
  currentPeriodEnd: timestamp("current_period_end", { withTimezone: true }),
  entitlements: jsonb("entitlements").$type<Record<string, unknown>>().notNull().default({}),
  updatedAt: updatedAt(),
}, (t) => [uniqueIndex("subscriptions_ws_key").on(t.workspaceId)]);
