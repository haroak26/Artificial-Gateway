import { and, desc, eq, gte, sql } from "drizzle-orm";
import { db } from "./db";
import { createHash, randomBytes } from "crypto";
import {
  users,
  workspaces,
  providers,
  models,
  apiKeys,
  usageLogs,
  type User,
  type Workspace,
  type Provider,
  type Model,
  type ApiKey,
  type UsageLog,
} from "@shared/schema";

export interface IStorage {
  getUserById(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  getUserByGoogleId(googleId: string): Promise<User | undefined>;
  createUser(data: { username: string; email: string; password: string; displayName?: string; avatarUrl?: string; googleId?: string; emailVerified?: boolean }): Promise<User>;
  updateUser(id: number, data: Partial<any>): Promise<User>;
  deleteUser(id: number): Promise<void>;
  getUserByEmailVerificationToken(token: string): Promise<User | undefined>;
  getUserByPendingEmailToken(token: string): Promise<User | undefined>;
  getUserByPasswordResetToken(token: string): Promise<User | undefined>;

  createWorkspace(ownerId: number, name: string): Promise<Workspace>;
  listWorkspaces(ownerId: number): Promise<Workspace[]>;
  getWorkspaceById(id: number): Promise<Workspace | undefined>;

  createProvider(data: { name: string; displayName: string; baseUrl: string; apiKey: string }): Promise<Provider>;
  listProviders(): Promise<Provider[]>;
  getProviderById(id: number): Promise<Provider | undefined>;
  updateProvider(id: number, data: Partial<Provider>): Promise<Provider>;
  deleteProvider(id: number): Promise<void>;

  createModel(data: { providerId: number; modelId: string; displayName: string; description?: string; contextLength?: number; pricingPrompt?: number; pricingCompletion?: number; isFeatured?: boolean }): Promise<Model>;
  listModels(includeDisabled?: boolean): Promise<Model[]>;
  getModelById(id: number): Promise<Model | undefined>;
  getModelByProviderModelId(providerId: number, modelId: string): Promise<Model | undefined>;
  updateModel(id: number, data: Partial<Model>): Promise<Model>;
  deleteModel(id: number): Promise<void>;

  createApiKey(workspaceId: number, name?: string): Promise<{ apiKey: ApiKey; rawKey: string }>;
  listApiKeys(workspaceId: number): Promise<ApiKey[]>;
  deleteApiKey(workspaceId: number, keyId: number): Promise<void>;
  getWorkspaceByApiKey(rawKey: string): Promise<Workspace | undefined>;

  logUsage(data: {
    workspaceId: number;
    apiKeyId?: number;
    modelId?: number;
    providerId: number;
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

  getUsageStats(workspaceId: number, days?: number): Promise<{
    totalRequests: number;
    totalTokens: number;
    totalCostUsd: number;
    requestsByDay: Array<{ date: string; requests: number; tokens: number; cost: number }>;
    requestsByModel: Array<{ modelName: string; requests: number; tokens: number; cost: number }>;
  }>;
}

export class DatabaseStorage implements IStorage {
  async getUserById(id: number): Promise<User | undefined> {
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

  async updateUser(id: number, data: Partial<any>): Promise<User> {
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

  async deleteUser(id: number): Promise<void> {
    const userWorkspaces = await db.select().from(workspaces).where(eq(workspaces.ownerId, id));
    for (const ws of userWorkspaces) {
      await db.delete(apiKeys).where(eq(apiKeys.workspaceId, ws.id));
      await db.delete(usageLogs).where(eq(usageLogs.workspaceId, ws.id));
    }
    await db.delete(workspaces).where(eq(workspaces.ownerId, id));
    await db.delete(users).where(eq(users.id, id));
  }

  async createWorkspace(ownerId: number, name: string): Promise<Workspace> {
    const [workspace] = await db.insert(workspaces).values({ ownerId, name }).returning();
    return workspace;
  }

  async listWorkspaces(ownerId: number): Promise<Workspace[]> {
    return db.select().from(workspaces).where(eq(workspaces.ownerId, ownerId)).orderBy(desc(workspaces.createdAt));
  }

  async getWorkspaceById(id: number): Promise<Workspace | undefined> {
    const [workspace] = await db.select().from(workspaces).where(eq(workspaces.id, id));
    return workspace;
  }

  // ── Providers ──────────────────────────────────────────────────────────────
  async createProvider(data: { name: string; displayName: string; baseUrl: string; apiKey: string }): Promise<Provider> {
    const [provider] = await db.insert(providers).values(data).returning();
    return provider;
  }

  async listProviders(): Promise<Provider[]> {
    return db.select().from(providers).orderBy(desc(providers.createdAt));
  }

  async getProviderById(id: number): Promise<Provider | undefined> {
    const [provider] = await db.select().from(providers).where(eq(providers.id, id));
    return provider;
  }

  async updateProvider(id: number, data: Partial<Provider>): Promise<Provider> {
    const [provider] = await db.update(providers).set(data).where(eq(providers.id, id)).returning();
    return provider;
  }

  async deleteProvider(id: number): Promise<void> {
    await db.delete(models).where(eq(models.providerId, id));
    await db.delete(providers).where(eq(providers.id, id));
  }

  // ── Models ─────────────────────────────────────────────────────────────────
  async createModel(data: { providerId: number; modelId: string; displayName: string; description?: string; contextLength?: number; pricingPrompt?: number; pricingCompletion?: number; isFeatured?: boolean }): Promise<Model> {
    const [model] = await db.insert(models).values(data).returning();
    return model;
  }

  async listModels(includeDisabled = false): Promise<Model[]> {
    const conditions = includeDisabled ? undefined : eq(models.isEnabled, true);
    return db.select().from(models).where(conditions).orderBy(desc(models.isFeatured), desc(models.createdAt));
  }

  async getModelById(id: number): Promise<Model | undefined> {
    const [model] = await db.select().from(models).where(eq(models.id, id));
    return model;
  }

  async getModelByProviderModelId(providerId: number, modelId: string): Promise<Model | undefined> {
    const [model] = await db
      .select()
      .from(models)
      .where(and(eq(models.providerId, providerId), eq(models.modelId, modelId)))
      .limit(1);
    return model;
  }

  async updateModel(id: number, data: Partial<Model>): Promise<Model> {
    const [model] = await db.update(models).set(data).where(eq(models.id, id)).returning();
    return model;
  }

  async deleteModel(id: number): Promise<void> {
    await db.delete(models).where(eq(models.id, id));
  }

  // ── API Keys ───────────────────────────────────────────────────────────────
  async createApiKey(workspaceId: number, name?: string): Promise<{ apiKey: ApiKey; rawKey: string }> {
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

  async listApiKeys(workspaceId: number): Promise<ApiKey[]> {
    return db.select().from(apiKeys)
      .where(eq(apiKeys.workspaceId, workspaceId))
      .orderBy(desc(apiKeys.createdAt));
  }

  async deleteApiKey(workspaceId: number, keyId: number): Promise<void> {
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

  // ── Usage Logging ──────────────────────────────────────────────────────────
  async logUsage(data: {
    workspaceId: number;
    apiKeyId?: number;
    modelId?: number;
    providerId: number;
    modelName: string;
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
    costUsd: number;
    status: number;
    durationMs?: number;
    routingAttempts?: unknown;
    attemptCount?: number;
  }): Promise<void> {
    await db.insert(usageLogs).values(data as any);
  }

  async getUsageStats(workspaceId: number, days = 30): Promise<{
    totalRequests: number;
    totalTokens: number;
    totalCostUsd: number;
    requestsByDay: Array<{ date: string; requests: number; tokens: number; cost: number }>;
    requestsByModel: Array<{ modelName: string; requests: number; tokens: number; cost: number }>;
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

    return {
      totalRequests: Number(totals?.totalRequests ?? 0),
      totalTokens: Number(totals?.totalTokens ?? 0),
      totalCostUsd: Number(totals?.totalCostUsd ?? 0),
      requestsByDay: byDay,
      requestsByModel: byModel,
    };
  }
}

export const storage = new DatabaseStorage();
