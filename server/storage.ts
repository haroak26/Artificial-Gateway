import { and, desc, eq, gte, inArray, sql } from "drizzle-orm";
import { db } from "./db";
import { createHash, randomBytes } from "crypto";
import {
  users,
  workspaces,
  providers,
  models,
  apiKeys,
  usageLogs,
  features,
  firewallConfigs,
  firewallAuditLog,
  type User,
  type Workspace,
  type Provider,
  type Model,
  type ApiKey,
  type Feature,
  type UsageLog,
  type FirewallConfig,
  type FirewallAuditLogEntry,
} from "@shared/schema";

export interface IStorage {
  getUserById(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  getUserByGoogleId(googleId: string): Promise<User | undefined>;
  createUser(data: { username: string; email: string; password: string; displayName?: string; avatarUrl?: string; googleId?: string; emailVerified?: boolean }): Promise<User>;
  updateUser(id: string, data: Partial<any>): Promise<User>;
  deleteUser(id: string): Promise<void>;
  getUserByEmailVerificationToken(token: string): Promise<User | undefined>;
  getUserByPendingEmailToken(token: string): Promise<User | undefined>;
  getUserByPasswordResetToken(token: string): Promise<User | undefined>;

  createWorkspace(ownerId: string, name: string): Promise<Workspace>;
  listWorkspaces(ownerId: string): Promise<Workspace[]>;
  getWorkspaceById(id: string): Promise<Workspace | undefined>;

  createProvider(data: { name: string; displayName: string; baseUrl: string; apiKey: string; logoUrl?: string | null; createdById?: string }): Promise<Provider>;
  listProviders(): Promise<Provider[]>;
  getProviderById(id: string): Promise<Provider | undefined>;
  updateProvider(id: string, data: Partial<Provider>): Promise<Provider>;
  deleteProvider(id: string): Promise<void>;

  createModel(data: { providerId: string; modelId: string; displayName: string; description?: string; contextLength?: number; pricingPrompt?: number; pricingCompletion?: number; isFeatured?: boolean; createdById?: string }): Promise<Model>;
  listModels(includeDisabled?: boolean): Promise<Model[]>;
  getModelById(id: string): Promise<Model | undefined>;
  getModelByProviderModelId(providerId: string, modelId: string): Promise<Model | undefined>;
  updateModel(id: string, data: Partial<Model>): Promise<Model>;
  deleteModel(id: string): Promise<void>;

  createApiKey(workspaceId: string, name?: string): Promise<{ apiKey: ApiKey; rawKey: string }>;
  listApiKeys(workspaceId: string): Promise<ApiKey[]>;
  updateApiKey(id: string, data: Partial<ApiKey>): Promise<ApiKey>;
  deleteApiKey(workspaceId: string, keyId: string): Promise<void>;
  getWorkspaceByApiKey(rawKey: string): Promise<Workspace | undefined>;
  getFullApiKeyByHash(keyHash: string): Promise<ApiKey | undefined>;
  getMonthlySpend(workspaceId: string): Promise<number>;
  getUserMonthlyRequestCount(userId: string): Promise<number>;

  logUsage(data: {
    workspaceId: string;
    apiKeyId?: string;
    modelId?: string;
    providerId: string;
    modelName: string;
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
    costUsd: number;
    status: number;
    durationMs?: number;
    routingAttempts?: unknown;
    attemptCount?: number;
  }): Promise<void>;

  createFeature(workspaceId: string, data: { featureId: string; name: string; description?: string; color?: string }): Promise<Feature>;
  listFeatures(workspaceId: string): Promise<Feature[]>;
  getFeatureByFeatureId(workspaceId: string, featureId: string): Promise<Feature | undefined>;
  updateFeature(id: string, data: Partial<Feature>): Promise<Feature>;
  deleteFeature(id: string): Promise<void>;

  getUsageStats(workspaceId: string, days?: number): Promise<{
    totalRequests: number;
    totalTokens: number;
    totalCostUsd: number;
    requestsByDay: Array<{ date: string; requests: number; tokens: number; cost: number }>;
    requestsByModel: Array<{ modelName: string; requests: number; tokens: number; cost: number }>;
    requestsByFeature: Array<{ featureId: string; requests: number; tokens: number; cost: number }>;
  }>;

  getFirewallConfig(workspaceId: string): Promise<FirewallConfig | undefined>;
  upsertFirewallConfig(workspaceId: string, data: Record<string, unknown>): Promise<FirewallConfig>;
  logFirewallDetection(data: {
    workspaceId: string;
    apiKeyId?: string;
    modelName?: string;
    detectionType: string;
    action: string;
    matched: string;
    severity: string;
    messagePreview?: string;
  }): Promise<void>;
  listFirewallDetections(workspaceId: string, limit?: number, offset?: number): Promise<{ entries: FirewallAuditLogEntry[]; total: number }>;
}

export class DatabaseStorage implements IStorage {
  async getUserById(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user;
  }

  async getUserByGoogleId(googleId: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.googleId, googleId));
    return user;
  }

  async createUser(data: { username: string; email: string; password: string; displayName?: string; avatarUrl?: string; googleId?: string; emailVerified?: boolean }): Promise<User> {
    const [user] = await db.insert(users).values(data).returning();
    return user;
  }

  async updateUser(id: string, data: Partial<any>): Promise<User> {
    const [user] = await db.update(users).set(data).where(eq(users.id, id)).returning();
    return user;
  }

  async getUserByEmailVerificationToken(token: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.emailVerificationToken, token));
    return user;
  }

  async getUserByPendingEmailToken(token: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.pendingEmailToken, token));
    return user;
  }

  async getUserByPasswordResetToken(token: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.passwordResetToken, token));
    return user;
  }

  async deleteUser(id: string): Promise<void> {
    const userWorkspaces = await db.select().from(workspaces).where(eq(workspaces.ownerId, id));
    for (const ws of userWorkspaces) {
      await db.delete(apiKeys).where(eq(apiKeys.workspaceId, ws.id));
      await db.delete(usageLogs).where(eq(usageLogs.workspaceId, ws.id));
    }
    await db.delete(workspaces).where(eq(workspaces.ownerId, id));
    await db.delete(users).where(eq(users.id, id));
  }

  async createWorkspace(ownerId: string, name: string): Promise<Workspace> {
    const [workspace] = await db.insert(workspaces).values({ ownerId, name }).returning();
    return workspace;
  }

  async listWorkspaces(ownerId: string): Promise<Workspace[]> {
    return db.select().from(workspaces).where(eq(workspaces.ownerId, ownerId)).orderBy(desc(workspaces.createdAt));
  }

  async getWorkspaceById(id: string): Promise<Workspace | undefined> {
    const [workspace] = await db.select().from(workspaces).where(eq(workspaces.id, id));
    return workspace;
  }

  // ── Providers ──────────────────────────────────────────────────────────────
  async createProvider(data: { name: string; displayName: string; baseUrl: string; apiKey: string; logoUrl?: string | null; createdById?: string }): Promise<Provider> {
    const [provider] = await db.insert(providers).values(data).returning();
    return provider;
  }

  async listProviders(): Promise<Provider[]> {
    return db.select().from(providers).orderBy(desc(providers.createdAt));
  }

  async getProviderById(id: string): Promise<Provider | undefined> {
    const [provider] = await db.select().from(providers).where(eq(providers.id, id));
    return provider;
  }

  async updateProvider(id: string, data: Partial<Provider>): Promise<Provider> {
    const [provider] = await db.update(providers).set(data).where(eq(providers.id, id)).returning();
    return provider;
  }

  async deleteProvider(id: string): Promise<void> {
    await db.delete(models).where(eq(models.providerId, id));
    await db.delete(providers).where(eq(providers.id, id));
  }

  // ── Models ─────────────────────────────────────────────────────────────────
  async createModel(data: { providerId: string; modelId: string; displayName: string; description?: string; contextLength?: number; pricingPrompt?: number; pricingCompletion?: number; isFeatured?: boolean; createdById?: string }): Promise<Model> {
    const [model] = await db.insert(models).values(data).returning();
    return model;
  }

  async listModels(includeDisabled = false): Promise<Model[]> {
    const conditions = includeDisabled ? undefined : eq(models.isEnabled, true);
    return db.select().from(models).where(conditions).orderBy(desc(models.isFeatured), desc(models.createdAt));
  }

  async getModelById(id: string): Promise<Model | undefined> {
    const [model] = await db.select().from(models).where(eq(models.id, id));
    return model;
  }

  async getModelByProviderModelId(providerId: string, modelId: string): Promise<Model | undefined> {
    const [model] = await db
      .select()
      .from(models)
      .where(and(eq(models.providerId, providerId), eq(models.modelId, modelId)))
      .limit(1);
    return model;
  }

  async updateModel(id: string, data: Partial<Model>): Promise<Model> {
    const [model] = await db.update(models).set(data).where(eq(models.id, id)).returning();
    return model;
  }

  async deleteModel(id: string): Promise<void> {
    await db.delete(models).where(eq(models.id, id));
  }

  // ── API Keys ───────────────────────────────────────────────────────────────
  async createApiKey(workspaceId: string, name?: string): Promise<{ apiKey: ApiKey; rawKey: string }> {
    const rawKey = `ag_${randomBytes(32).toString("hex")}`;
    const keyHash = createHash("sha256").update(rawKey).digest("hex");
    const keyPrefix = rawKey.slice(0, 12);

    const [apiKey] = await db.insert(apiKeys).values({
      workspaceId,
      keyHash,
      keyPrefix,
      name: name ?? "Default",
    }).returning();

    return { apiKey, rawKey };
  }

  async listApiKeys(workspaceId: string): Promise<ApiKey[]> {
    return db.select().from(apiKeys)
      .where(eq(apiKeys.workspaceId, workspaceId))
      .orderBy(desc(apiKeys.createdAt));
  }

  async deleteApiKey(workspaceId: string, keyId: string): Promise<void> {
    await db.delete(apiKeys)
      .where(and(eq(apiKeys.workspaceId, workspaceId), eq(apiKeys.id, keyId)));
  }

  async getWorkspaceByApiKey(rawKey: string): Promise<Workspace | undefined> {
    const keyHash = createHash("sha256").update(rawKey).digest("hex");
    const [row] = await db
      .select({ workspaceId: apiKeys.workspaceId })
      .from(apiKeys)
      .where(eq(apiKeys.keyHash, keyHash))
      .limit(1);
    if (!row) return undefined;

    await db.update(apiKeys)
      .set({ lastUsedAt: new Date() })
      .where(eq(apiKeys.keyHash, keyHash));

    return this.getWorkspaceById(row.workspaceId);
  }

  async updateApiKey(id: string, data: Partial<ApiKey>): Promise<ApiKey> {
    const [key] = await db.update(apiKeys).set(data).where(eq(apiKeys.id, id)).returning();
    return key;
  }

  async getFullApiKeyByHash(keyHash: string): Promise<ApiKey | undefined> {
    const [key] = await db.select().from(apiKeys).where(eq(apiKeys.keyHash, keyHash)).limit(1);
    return key;
  }

  async getMonthlySpend(workspaceId: string): Promise<number> {
    const now = new Date();
    const firstOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const [result] = await db
      .select({
        total: sql<number>`coalesce(sum(${usageLogs.costUsd}), 0)`,
      })
      .from(usageLogs)
      .where(and(eq(usageLogs.workspaceId, workspaceId), gte(usageLogs.createdAt, firstOfMonth)));
    return Number(result?.total ?? 0);
  }

  async getUserMonthlyRequestCount(userId: string): Promise<number> {
    const now = new Date();
    const firstOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const userWorkspaces = await this.listWorkspaces(userId);
    if (userWorkspaces.length === 0) return 0;
    const workspaceIds = userWorkspaces.map((w) => w.id);
    const [result] = await db
      .select({
        total: sql<number>`count(*)::int`,
      })
      .from(usageLogs)
      .where(
        and(
          inArray(usageLogs.workspaceId, workspaceIds),
          gte(usageLogs.createdAt, firstOfMonth),
        ),
      );
    return Number(result?.total ?? 0);
  }

  // ── Features ────────────────────────────────────────────────────────────────
  async createFeature(workspaceId: string, data: { featureId: string; name: string; description?: string; color?: string }): Promise<Feature> {
    const [feature] = await db.insert(features).values({ workspaceId, ...data }).returning();
    return feature;
  }

  async listFeatures(workspaceId: string): Promise<Feature[]> {
    return db.select().from(features).where(eq(features.workspaceId, workspaceId)).orderBy(desc(features.createdAt));
  }

  async getFeatureByFeatureId(workspaceId: string, featureId: string): Promise<Feature | undefined> {
    const [f] = await db
      .select()
      .from(features)
      .where(and(eq(features.workspaceId, workspaceId), eq(features.featureId, featureId)))
      .limit(1);
    return f;
  }

  async updateFeature(id: string, data: Partial<Feature>): Promise<Feature> {
    const [f] = await db.update(features).set(data).where(eq(features.id, id)).returning();
    return f;
  }

  async deleteFeature(id: string): Promise<void> {
    await db.delete(features).where(eq(features.id, id));
  }

  async getRecentUsageLogs(workspaceId: string, limit = 10): Promise<UsageLog[]> {
    return db
      .select()
      .from(usageLogs)
      .where(eq(usageLogs.workspaceId, workspaceId))
      .orderBy(desc(usageLogs.createdAt))
      .limit(limit);
  }

  // ── Usage Logging ──────────────────────────────────────────────────────────
  async logUsage(data: {
    workspaceId: string;
    apiKeyId?: string;
    modelId?: string;
    providerId: string;
    modelName: string;
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
    costUsd: number;
    status: number;
    durationMs?: number;
    routingAttempts?: unknown;
    attemptCount?: number;
    featureId?: string;
  }): Promise<void> {
    await db.insert(usageLogs).values(data as any);
  }

  async getUsageStats(workspaceId: string, days = 30): Promise<{
    totalRequests: number;
    totalTokens: number;
    totalCostUsd: number;
    requestsByDay: Array<{ date: string; requests: number; tokens: number; cost: number }>;
    requestsByModel: Array<{ modelName: string; requests: number; tokens: number; cost: number }>;
    requestsByFeature: Array<{ featureId: string; requests: number; tokens: number; cost: number }>;
  }> {
    const from = new Date();
    from.setDate(from.getDate() - days);

    const [totals] = await db
      .select({
        totalRequests: sql<number>`count(*)::int`,
        totalTokens: sql<number>`coalesce(sum(${usageLogs.totalTokens}), 0)::int`,
        totalCostUsd: sql<number>`coalesce(sum(${usageLogs.costUsd}), 0)`,
      })
      .from(usageLogs)
      .where(and(eq(usageLogs.workspaceId, workspaceId), gte(usageLogs.createdAt, from)));

    const byDay = await db
      .select({
        date: sql<string>`to_char(date_trunc('day', ${usageLogs.createdAt}), 'Mon DD')`,
        requests: sql<number>`count(*)::int`,
        tokens: sql<number>`coalesce(sum(${usageLogs.totalTokens}), 0)::int`,
        cost: sql<number>`coalesce(sum(${usageLogs.costUsd}), 0)`,
      })
      .from(usageLogs)
      .where(and(eq(usageLogs.workspaceId, workspaceId), gte(usageLogs.createdAt, from)))
      .groupBy(sql`date_trunc('day', ${usageLogs.createdAt})`)
      .orderBy(sql`date_trunc('day', ${usageLogs.createdAt})`);

    const byModel = await db
      .select({
        modelName: usageLogs.modelName,
        requests: sql<number>`count(*)::int`,
        tokens: sql<number>`coalesce(sum(${usageLogs.totalTokens}), 0)::int`,
        cost: sql<number>`coalesce(sum(${usageLogs.costUsd}), 0)`,
      })
      .from(usageLogs)
      .where(and(eq(usageLogs.workspaceId, workspaceId), gte(usageLogs.createdAt, from)))
      .groupBy(usageLogs.modelName)
      .orderBy(desc(sql`count(*)`));

    const byFeature = await db
      .select({
        featureId: usageLogs.featureId,
        requests: sql<number>`count(*)::int`,
        tokens: sql<number>`coalesce(sum(${usageLogs.totalTokens}), 0)::int`,
        cost: sql<number>`coalesce(sum(${usageLogs.costUsd}), 0)`,
      })
      .from(usageLogs)
      .where(and(
        eq(usageLogs.workspaceId, workspaceId),
        gte(usageLogs.createdAt, from),
        sql`${usageLogs.featureId} is not null`,
      ))
      .groupBy(usageLogs.featureId)
      .orderBy(desc(sql`count(*)`));

    return {
      totalRequests: Number(totals?.totalRequests ?? 0),
      totalTokens: Number(totals?.totalTokens ?? 0),
      totalCostUsd: Number(totals?.totalCostUsd ?? 0),
      requestsByDay: byDay,
      requestsByModel: byModel,
      requestsByFeature: byFeature as Array<{ featureId: string; requests: number; tokens: number; cost: number }>,
    };
  }
  // ── Firewall ────────────────────────────────────────────────────────────────
  async getFirewallConfig(workspaceId: string): Promise<FirewallConfig | undefined> {
    const [config] = await db
      .select()
      .from(firewallConfigs)
      .where(eq(firewallConfigs.workspaceId, workspaceId))
      .limit(1);
    return config;
  }

  async upsertFirewallConfig(workspaceId: string, data: Record<string, unknown>): Promise<FirewallConfig> {
    const existing = await this.getFirewallConfig(workspaceId);
    if (existing) {
      const [updated] = await db
        .update(firewallConfigs)
        .set({ ...data, updatedAt: new Date() })
        .where(eq(firewallConfigs.workspaceId, workspaceId))
        .returning();
      return updated;
    }
    const [created] = await db
      .insert(firewallConfigs)
      .values({ workspaceId, ...data } as any)
      .returning();
    return created;
  }

  async logFirewallDetection(data: {
    workspaceId: string;
    apiKeyId?: string;
    modelName?: string;
    detectionType: string;
    action: string;
    matched: string;
    severity: string;
    messagePreview?: string;
  }): Promise<void> {
    await db.insert(firewallAuditLog).values(data as any);
  }

  async listFirewallDetections(
    workspaceId: string,
    limit = 50,
    offset = 0
  ): Promise<{ entries: FirewallAuditLogEntry[]; total: number }> {
    const [countResult] = await db
      .select({ total: sql<number>`count(*)::int` })
      .from(firewallAuditLog)
      .where(eq(firewallAuditLog.workspaceId, workspaceId));
    const entries = await db
      .select()
      .from(firewallAuditLog)
      .where(eq(firewallAuditLog.workspaceId, workspaceId))
      .orderBy(desc(firewallAuditLog.createdAt))
      .limit(limit)
      .offset(offset);
    return { entries, total: Number(countResult?.total ?? 0) };
  }
}

export const storage = new DatabaseStorage();
