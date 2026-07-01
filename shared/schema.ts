import {
  pgTable,
  text,
  uuid,
  timestamp,
  integer,
  jsonb,
  varchar,
  boolean,
  doublePrecision,
  vector,
  unique,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  username: text("username").notNull().unique(),
  email: text("email").notNull().unique(),
  password: text("password").notNull(),
  displayName: text("display_name"),
  avatarUrl: text("avatar_url"),
  googleId: text("google_id").unique(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  emailVerified: boolean("email_verified").notNull().default(false),
  emailVerificationToken: text("email_verification_token"),
  emailVerificationExpiry: timestamp("email_verification_expiry"),
  pendingEmail: text("pending_email"),
  pendingEmailToken: text("pending_email_token"),
  pendingEmailExpiry: timestamp("pending_email_expiry"),
  passwordResetToken: text("password_reset_token"),
  passwordResetExpiry: timestamp("password_reset_expiry"),
  newsletterSubscribed: boolean("newsletter_subscribed").notNull().default(true),
  stripeCustomerId: text("stripe_customer_id"),
  stripeSubscriptionId: text("stripe_subscription_id"),
  plan: text("plan").notNull().default("free"),
  subscriptionStatus: text("subscription_status"),
  planRenewsAt: timestamp("plan_renews_at"),
  cancelAtPeriodEnd: boolean("cancel_at_period_end").notNull().default(false),
  emailChangeCount: integer("email_change_count").notNull().default(0),
});

export const PLAN_TIERS = ["free", "starter", "pro", "max"] as const;
export type PlanTier = (typeof PLAN_TIERS)[number];

export const PLAN_LIMITS: Record<PlanTier, { label: string; requestsPerMonth: number; price: number }> = {
  free: { label: "Free", requestsPerMonth: 10_000, price: 0 },
  starter: { label: "Starter", requestsPerMonth: 100_000, price: 10 },
  pro: { label: "Pro", requestsPerMonth: 1_000_000, price: 30 },
  max: { label: "Max", requestsPerMonth: 10_000_000, price: 100 },
};

export const workspaces = pgTable("workspaces", {
  id: uuid("id").primaryKey().defaultRandom(),
  ownerId: uuid("owner_id").notNull(),
  name: text("name").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const providers = pgTable("providers", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull().unique(),
  displayName: text("display_name").notNull(),
  baseUrl: text("base_url").notNull(),
  apiKey: text("api_key").notNull(),
  logoUrl: text("logo_url"),
  isEnabled: boolean("is_enabled").notNull().default(true),
  createdById: uuid("created_by_id"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const models = pgTable("models", {
  id: uuid("id").primaryKey().defaultRandom(),
  providerId: uuid("provider_id").notNull(),
  modelId: text("model_id").notNull(),
  displayName: text("display_name").notNull(),
  description: text("description"),
  contextLength: integer("context_length"),
  pricingPrompt: doublePrecision("pricing_prompt").notNull().default(0),
  pricingCompletion: doublePrecision("pricing_completion").notNull().default(0),
  capabilities: text("capabilities").array().notNull().default([]),
  isEnabled: boolean("is_enabled").notNull().default(true),
  isFeatured: boolean("is_featured").notNull().default(false),
  createdById: uuid("created_by_id"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const apiKeys = pgTable("api_keys", {
  id: uuid("id").primaryKey().defaultRandom(),
  workspaceId: uuid("workspace_id").notNull(),
  keyHash: text("key_hash").notNull().unique(),
  keyPrefix: text("key_prefix").notNull(),
  name: text("name").notNull().default("Default"),
  lastUsedAt: timestamp("last_used_at"),
  rateLimitRpm: integer("rate_limit_rpm"),
  monthlySpendLimit: doublePrecision("monthly_spend_limit"),
  allowedIps: text("allowed_ips").array(),
  firewallOverride: jsonb("firewall_override"),
  groupId: uuid("group_id"),
  userId: uuid("user_id"),
  environment: text("environment").default("development"),
  groupHardCap: doublePrecision("group_hard_cap"),
  groupSoftCap: doublePrecision("group_soft_cap"),
  expiresAt: timestamp("expires_at"),
  timeWindowStart: text("time_window_start"),
  timeWindowEnd: text("time_window_end"),
  timeWindowDays: integer("time_window_days"),
  webhookUrl: text("webhook_url"),
  webhookSecret: text("webhook_secret"),
  rotationPeriodDays: integer("rotation_period_days"),
  rotatedAt: timestamp("rotated_at"),
  replacesKeyId: uuid("replaces_key_id"),
  replacedByKeyId: uuid("replaced_by_key_id"),
  jwtIssuedAt: timestamp("jwt_issued_at"),
  jwtVersion: integer("jwt_version").default(1),
  budgetMode: text("budget_mode").default("allocated"),
  slaPolicyId: uuid("sla_policy_id"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const keyTemplates = pgTable("key_templates", {
  id: uuid("id").primaryKey().defaultRandom(),
  workspaceId: uuid("workspace_id").notNull(),
  name: text("name").notNull(),
  description: text("description"),
  config: jsonb("config").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const webhookEvents = pgTable("webhook_events", {
  id: uuid("id").primaryKey().defaultRandom(),
  apiKeyId: uuid("api_key_id").notNull(),
  workspaceId: uuid("workspace_id").notNull(),
  eventType: text("event_type").notNull(),
  threshold: doublePrecision("threshold"),
  currentSpend: doublePrecision("current_spend"),
  hardCap: doublePrecision("hard_cap"),
  status: text("status").notNull().default("pending"),
  responseStatus: integer("response_status"),
  deliveredAt: timestamp("delivered_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const anomalyAlerts = pgTable("anomaly_alerts", {
  id: uuid("id").primaryKey().defaultRandom(),
  workspaceId: uuid("workspace_id").notNull(),
  apiKeyId: uuid("api_key_id"),
  alertType: text("alert_type").notNull(),
  severity: text("severity").notNull(),
  score: doublePrecision("score"),
  metric: text("metric"),
  currentValue: doublePrecision("current_value"),
  expectedValue: doublePrecision("expected_value"),
  actionTaken: text("action_taken").notNull().default("none"),
  resolvedAt: timestamp("resolved_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const selfHostedInstances = pgTable("self_hosted_instances", {
  id: uuid("id").primaryKey().defaultRandom(),
  workspaceId: uuid("workspace_id").notNull(),
  name: text("name").notNull(),
  baseUrl: text("base_url").notNull(),
  version: text("version"),
  status: text("status").notNull().default("active"),
  lastHeartbeatAt: timestamp("last_heartbeat_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const slaPolicies = pgTable("sla_policies", {
  id: uuid("id").primaryKey().defaultRandom(),
  workspaceId: uuid("workspace_id").notNull(),
  name: text("name").notNull(),
  priority: text("priority").notNull().default("latency"),
  constraints: jsonb("constraints").notNull().default({}),
  fallback: text("fallback").notNull().default("best_effort"),
  splitting: jsonb("splitting"),
  isDefault: boolean("is_default").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const firewallConfigs = pgTable("firewall_configs", {
  id: uuid("id").primaryKey().defaultRandom(),
  workspaceId: uuid("workspace_id").notNull().unique(),
  enabled: boolean("enabled").notNull().default(false),
  detectionTypes: jsonb("detection_types").notNull().default({
    injection: { enabled: true, action: "block" },
    pii: { enabled: true, action: "redact" },
    codeLeakage: { enabled: false, action: "flag" },
    topicPolicy: { enabled: false, action: "block" },
  }),
  piiTypes: jsonb("pii_types").notNull().default({
    email: { enabled: true },
    ssn: { enabled: true },
    creditCard: { enabled: true },
    phone: { enabled: true },
    apiKey: { enabled: true },
    ipAddress: { enabled: false },
    awsKey: { enabled: true },
  }),
  scannerMode: text("scanner_mode").notNull().default("regex"),
  modelAccessMode: text("model_access_mode").notNull().default("allow_all"),
  allowedProviderIds: text("allowed_provider_ids").array(),
  blockedProviderIds: text("blocked_provider_ids").array(),
  allowedModelIds: text("allowed_model_ids").array(),
  blockedModelIds: text("blocked_model_ids").array(),
  customRegexRules: jsonb("custom_regex_rules").notNull().default([]),
  blocklist: jsonb("blocklist").notNull().default([]),
  mlClassifierEnabled: boolean("ml_classifier_enabled").notNull().default(false),
  llmSecondaryEnabled: boolean("llm_secondary_enabled").notNull().default(false),
  responseScanningEnabled: boolean("response_scanning_enabled").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const firewallAuditLog = pgTable("firewall_audit_log", {
  id: uuid("id").primaryKey().defaultRandom(),
  workspaceId: uuid("workspace_id").notNull(),
  apiKeyId: uuid("api_key_id"),
  modelName: text("model_name"),
  detectionType: text("detection_type").notNull(),
  action: text("action").notNull(),
  matched: text("matched").notNull(),
  severity: text("severity").notNull(),
  messagePreview: text("message_preview"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const usageLogs = pgTable("usage_logs", {
  id: uuid("id").primaryKey().defaultRandom(),
  workspaceId: uuid("workspace_id").notNull(),
  apiKeyId: uuid("api_key_id"),
  modelId: uuid("model_id"),
  providerId: uuid("provider_id").notNull(),
  modelName: text("model_name").notNull(),
  promptTokens: integer("prompt_tokens").notNull().default(0),
  completionTokens: integer("completion_tokens").notNull().default(0),
  totalTokens: integer("total_tokens").notNull().default(0),
  costUsd: doublePrecision("cost_usd").notNull().default(0),
  status: integer("status").notNull().default(200),
  durationMs: integer("duration_ms"),
  routingAttempts: jsonb("routing_attempts"),
  attemptCount: integer("attempt_count").notNull().default(1),
  featureId: text("feature_id"),
  slaPolicyId: uuid("sla_policy_id"),
  slaSatisfied: boolean("sla_satisfied"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const features = pgTable("features", {
  id: uuid("id").primaryKey().defaultRandom(),
  workspaceId: uuid("workspace_id").notNull(),
  featureId: text("feature_id").notNull(),
  name: text("name").notNull(),
  description: text("description"),
  color: text("color").default("#6366f1"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const semanticCache = pgTable("semantic_cache", {
  id: uuid("id").primaryKey().defaultRandom(),
  workspaceId: uuid("workspace_id").notNull(),
  embedding: vector("embedding", { dimensions: 1536 }).notNull(),
  inputHash: text("input_hash").notNull(),
  systemHash: text("system_hash").notNull().default(""),
  model: text("model").notNull(),
  responseBody: jsonb("response_body").notNull(),
  promptTokens: integer("prompt_tokens").notNull().default(0),
  completionTokens: integer("completion_tokens").notNull().default(0),
  hitCount: integer("hit_count").notNull().default(1),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  lastAccessedAt: timestamp("last_accessed_at").defaultNow().notNull(),
  expiresAt: timestamp("expires_at").notNull(),
});

export const workspaceMembers = pgTable("workspace_members", {
  id: uuid("id").primaryKey().defaultRandom(),
  workspaceId: uuid("workspace_id").notNull(),
  userId: uuid("user_id").notNull(),
  role: text("role").notNull().default("member"),
  joinedAt: timestamp("joined_at").defaultNow().notNull(),
}, (t) => ({
  uniq: unique().on(t.workspaceId, t.userId),
}));

export const invitations = pgTable("invitations", {
  id: uuid("id").primaryKey().defaultRandom(),
  workspaceId: uuid("workspace_id").notNull(),
  email: text("email").notNull(),
  token: text("token").notNull().unique(),
  role: text("role").notNull().default("member"),
  status: text("status").notNull().default("pending"),
  invitedById: uuid("invited_by_id").notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const conversations = pgTable("conversations", {
  id: uuid("id").primaryKey().defaultRandom(),
  workspaceId: uuid("workspace_id"),
  title: text("title").notNull().default("New conversation"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const messages = pgTable("messages", {
  id: uuid("id").primaryKey().defaultRandom(),
  conversationId: uuid("conversation_id").notNull(),
  role: text("role").notNull(),
  content: text("content").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertUserSchema = createInsertSchema(users).omit({ id: true, createdAt: true });

export const registerSchema = z.object({
  username: z.string().min(3, "Username must be at least 3 characters").max(32),
  email: z.string().email("Invalid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

export const loginSchema = z.object({
  username: z.string().min(3, "Username must be at least 3 characters").max(32),
  password: z.string().min(1, "Password is required"),
});

export const updateProfileSchema = z.object({
  displayName: z.string().max(64).optional(),
  email: z.string().email().optional(),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: z.string().min(8, "New password must be at least 8 characters"),
});

export const deleteAccountSchema = z.object({
  password: z.string().min(1, "Password is required to confirm deletion"),
});

export const forgotPasswordSchema = z.object({
  email: z.string().email("Invalid email address"),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(1),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

export const providerSchema = z.object({
  name: z.string().min(1).max(64),
  displayName: z.string().min(1).max(128),
  baseUrl: z.string().url("Must be a valid URL"),
  apiKey: z.string().min(1, "API key is required"),
  logoUrl: z.string().url().optional().nullable(),
});

export const modelSchema = z.object({
  providerId: z.string().uuid(),
  modelId: z.string().min(1),
  displayName: z.string().min(1),
  description: z.string().optional(),
  contextLength: z.number().int().positive().optional(),
  pricingPrompt: z.number().min(0).default(0),
  pricingCompletion: z.number().min(0).default(0),
  isFeatured: z.boolean().optional(),
});

export const DETECTION_TYPES = ["injection", "pii", "codeLeakage", "topicPolicy"] as const;
export type DetectionType = (typeof DETECTION_TYPES)[number];
export const FIREWALL_ACTIONS = ["block", "redact", "flag", "audit"] as const;
export type FirewallAction = (typeof FIREWALL_ACTIONS)[number];
export const SCANNER_MODES = ["regex", "ml", "hybrid"] as const;
export type ScannerMode = (typeof SCANNER_MODES)[number];
export const MODEL_ACCESS_MODES = ["allow_all", "block_all", "allow_selected", "block_selected"] as const;
export type ModelAccessMode = (typeof MODEL_ACCESS_MODES)[number];
export const PII_TYPES = ["email", "ssn", "creditCard", "phone", "apiKey", "ipAddress", "awsKey"] as const;
export type PiiType = (typeof PII_TYPES)[number];

export const detectionTypeConfigSchema = z.object({
  enabled: z.boolean(),
  action: z.enum(FIREWALL_ACTIONS),
});

export const piiTypeConfigSchema = z.object({
  enabled: z.boolean(),
});

export const firewallConfigUpdateSchema = z.object({
  enabled: z.boolean().optional(),
  detectionTypes: z.object({
    injection: detectionTypeConfigSchema.optional(),
    pii: detectionTypeConfigSchema.optional(),
    codeLeakage: detectionTypeConfigSchema.optional(),
    topicPolicy: detectionTypeConfigSchema.optional(),
  }).optional(),
  piiTypes: z.object({
    email: piiTypeConfigSchema.optional(),
    ssn: piiTypeConfigSchema.optional(),
    creditCard: piiTypeConfigSchema.optional(),
    phone: piiTypeConfigSchema.optional(),
    apiKey: piiTypeConfigSchema.optional(),
    ipAddress: piiTypeConfigSchema.optional(),
    awsKey: piiTypeConfigSchema.optional(),
  }).optional(),
  scannerMode: z.enum(SCANNER_MODES).optional(),
  modelAccessMode: z.enum(MODEL_ACCESS_MODES).optional(),
  allowedProviderIds: z.array(z.string()).nullable().optional(),
  blockedProviderIds: z.array(z.string()).nullable().optional(),
  allowedModelIds: z.array(z.string()).nullable().optional(),
  blockedModelIds: z.array(z.string()).nullable().optional(),
  customRegexRules: z.array(z.object({
    id: z.string(),
    name: z.string().min(1).max(256),
    pattern: z.string().min(1),
    detectionType: z.enum(["injection", "pii", "code", "custom"]),
    action: z.enum(FIREWALL_ACTIONS),
    enabled: z.boolean(),
  })).optional(),
  blocklist: z.array(z.object({
    id: z.string(),
    term: z.string().min(1).max(512),
    category: z.string().max(128),
    enabled: z.boolean(),
  })).optional(),
  mlClassifierEnabled: z.boolean().optional(),
  llmSecondaryEnabled: z.boolean().optional(),
  responseScanningEnabled: z.boolean().optional(),
});

export const firewallOverrideSchema = z.object({
  detectionTypes: z.object({
    injection: detectionTypeConfigSchema.partial().optional(),
    pii: detectionTypeConfigSchema.partial().optional(),
    codeLeakage: detectionTypeConfigSchema.partial().optional(),
    topicPolicy: detectionTypeConfigSchema.partial().optional(),
  }).optional(),
  enabled: z.boolean().optional(),
}).nullable().optional();

export const apiKeyCreateSchema = z.object({
  name: z.string().min(1).max(100).default("Default"),
});

export const apiKeyUpdateSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  rateLimitRpm: z.number().int().positive().max(1000000).nullable().optional(),
  monthlySpendLimit: z.number().min(0).nullable().optional(),
  allowedIps: z.array(z.string()).nullable().optional(),
  firewallOverride: firewallOverrideSchema,
});

export const featureCreateSchema = z.object({
  featureId: z.string().min(1).max(128),
  name: z.string().min(1).max(256),
  description: z.string().max(1024).optional(),
  color: z.string().max(7).optional(),
});

export const featureUpdateSchema = z.object({
  name: z.string().min(1).max(256).optional(),
  description: z.string().max(1024).optional(),
  color: z.string().max(7).optional(),
});

export const inviteSchema = z.object({
  email: z.string().email("Invalid email address"),
  role: z.enum(["admin", "member"]).default("member"),
});

export const updateMemberRoleSchema = z.object({
  role: z.enum(["admin", "member"]),
});

export const keyMemberBudgetSchema = z.object({
  userId: z.string(),
  username: z.string().optional(),
  email: z.string().optional(),
  budget: z.number().min(0).optional().nullable(),
  softCap: z.number().min(0).optional().nullable(),
  hardCap: z.number().min(0).optional().nullable(),
  allowedProviderIds: z.array(z.string()).optional(),
  allowedModelIds: z.array(z.string()).optional(),
});

export const accessTokenCreateSchema = z.object({
  name: z.string().min(1).max(100),
  environment: z.enum(["development", "production"]).default("development"),
  allowedProviderIds: z.array(z.string()).optional(),
  allowedModelIds: z.array(z.string()).optional(),
  softCap: z.number().min(0).optional().nullable(),
  hardCap: z.number().min(0).optional().nullable(),
  members: z.array(keyMemberBudgetSchema).optional(),
  budgetMode: z.enum(["allocated", "pool"]).default("allocated"),
  expiresAt: z.string().optional().nullable(),
  timeWindowStart: z.string().optional().nullable(),
  timeWindowEnd: z.string().optional().nullable(),
  timeWindowDays: z.number().int().min(0).max(127).optional().nullable(),
  webhookUrl: z.string().url().optional().nullable(),
  webhookSecret: z.string().optional().nullable(),
  rotationPeriodDays: z.number().int().min(1).max(365).optional().nullable(),
});

export const slaPolicyCreateSchema = z.object({
  name: z.string().min(1).max(100),
  priority: z.enum(["cost", "latency", "reliability", "balanced"]).default("latency"),
  constraints: z.object({
    maxP99LatencyMs: z.number().min(0).optional(),
    maxP50LatencyMs: z.number().min(0).optional(),
    maxCostPerPromptToken: z.number().min(0).optional(),
    maxCostPerCompletionToken: z.number().min(0).optional(),
    minReliability: z.number().min(0).max(1).optional(),
    preferredProviders: z.array(z.string()).optional(),
    blockedProviders: z.array(z.string()).optional(),
  }).default({}),
  fallback: z.enum(["strict", "relax", "best_effort"]).default("best_effort"),
  isDefault: z.boolean().default(false),
});

export const slaPolicyUpdateSchema = slaPolicyCreateSchema.partial();

export const keyTemplateCreateSchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().max(500).optional(),
  config: z.record(z.unknown()),
});

export const keyTemplateUpdateSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  description: z.string().max(500).optional(),
  config: z.record(z.unknown()).optional(),
});

export const apiKeyUpdateSchemaExtended = apiKeyUpdateSchema.extend({
  expiresAt: z.string().optional().nullable(),
  timeWindowStart: z.string().optional().nullable(),
  timeWindowEnd: z.string().optional().nullable(),
  timeWindowDays: z.number().int().min(0).max(127).optional().nullable(),
  webhookUrl: z.string().url().optional().nullable(),
  webhookSecret: z.string().optional().nullable(),
  rotationPeriodDays: z.number().int().min(1).max(365).optional().nullable(),
  budgetMode: z.enum(["allocated", "pool"]).optional(),
  slaPolicyId: z.string().uuid().optional().nullable(),
});

export type AnomalyAlert = typeof anomalyAlerts.$inferSelect;
export type SlaPolicy = typeof slaPolicies.$inferSelect;
export type SelfHostedInstance = typeof selfHostedInstances.$inferSelect;
export type WorkspaceMember = typeof workspaceMembers.$inferSelect;
export type Invitation = typeof invitations.$inferSelect;
export type KeyTemplate = typeof keyTemplates.$inferSelect;
export type WebhookEvent = typeof webhookEvents.$inferSelect;
export type SemanticCacheEntry = typeof semanticCache.$inferSelect;
export type User = typeof users.$inferSelect;
export type SafeUser = Omit<User, "password" | "emailVerificationToken" | "emailVerificationExpiry" | "pendingEmailToken" | "pendingEmailExpiry" | "passwordResetToken" | "passwordResetExpiry">;
export type Workspace = typeof workspaces.$inferSelect;
export type Provider = typeof providers.$inferSelect;
export type Model = typeof models.$inferSelect;
export type ApiKey = typeof apiKeys.$inferSelect;
export type Feature = typeof features.$inferSelect;
export type UsageLog = typeof usageLogs.$inferSelect;
export type FirewallConfig = typeof firewallConfigs.$inferSelect;
export type FirewallAuditLogEntry = typeof firewallAuditLog.$inferSelect;
