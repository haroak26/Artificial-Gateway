import { and, desc, eq, gte, inArray, sql } from "drizzle-orm";
import { db } from "./db";
import { createHash, randomBytes } from "crypto";
import {
  users, workspaces, providers, models, apiKeys, usageLogs, features,
  firewallConfigs, firewallAuditLog, workspaceMembers, invitations,
  keyTemplates, webhookEvents, anomalyAlerts, slaPolicies,
  type User, type Workspace, type Provider, type Model, type ApiKey,
  type Feature, type UsageLog, type FirewallConfig, type FirewallAuditLogEntry,
  type WorkspaceMember, type Invitation, type KeyTemplate, type WebhookEvent,
  type AnomalyAlert, type SlaPolicy,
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

  getWorkspaceMember(workspaceId: string, userId: string): Promise<WorkspaceMember | undefined>;
  listWorkspaceMembers(workspaceId: string): Promise<(WorkspaceMember & { user: Pick<User, "id" | "username" | "email" | "displayName" | "avatarUrl"> })[]>;
  addWorkspaceMember(workspaceId: string, userId: string, role: string): Promise<WorkspaceMember>;
  removeWorkspaceMember(workspaceId: string, memberId: string): Promise<void>;
  updateMemberRole(workspaceId: string, memberId: string, role: string): Promise<WorkspaceMember>;

  createInvitation(data: { workspaceId: string; email: string; token: string; role: string; invitedById: string; expiresAt: Date }): Promise<Invitation>;
  getInvitationByToken(token: string): Promise<Invitation | undefined>;
  listWorkspaceInvitations(workspaceId: string): Promise<(Invitation & { inviter: Pick<User, "id" | "username" | "displayName"> })[]>;
  cancelInvitation(invitationId: string): Promise<void>;
  acceptInvitation(token: string, userId: string): Promise<WorkspaceMember>;

  createKeyTemplate(workspaceId: string, data: { name: string; description?: string; config: Record<string, unknown> }): Promise<KeyTemplate>;
  listKeyTemplates(workspaceId: string): Promise<KeyTemplate[]>;
  getKeyTemplate(id: string): Promise<KeyTemplate | undefined>;
  updateKeyTemplate(id: string, data: { name?: string; description?: string; config?: Record<string, unknown> }): Promise<KeyTemplate>;
  deleteKeyTemplate(id: string): Promise<void>;

  createWebhookEvent(data: { apiKeyId: string; workspaceId: string; eventType: string; threshold?: number; currentSpend?: number; hardCap?: number }): Promise<WebhookEvent>;
  listWebhookEvents(apiKeyId: string, limit?: number): Promise<WebhookEvent[]>;
  updateWebhookEvent(id: string, data: { status: string; responseStatus?: number; deliveredAt?: Date }): Promise<WebhookEvent>;

  createAnomalyAlert(data: { workspaceId: string; apiKeyId?: string; alertType: string; severity: string; score?: number; metric?: string; currentValue?: number; expectedValue?: number; actionTaken?: string }): Promise<AnomalyAlert>;
  listAnomalyAlerts(workspaceId: string, limit?: number, offset?: number): Promise<AnomalyAlert[]>;
  resolveAnomalyAlert(id: string): Promise<AnomalyAlert>;

  createSlaPolicy(workspaceId: string, data: { name: string; priority: string; constraints: Record<string, unknown>; fallback: string; isDefault?: boolean }): Promise<SlaPolicy>;
  listSlaPolicies(workspaceId: string): Promise<SlaPolicy[]>;
  getSlaPolicy(id: string): Promise<SlaPolicy | undefined>;
  updateSlaPolicy(id: string, data: Partial<{ name: string; priority: string; constraints: Record<string, unknown>; fallback: string; isDefault: boolean }>): Promise<SlaPolicy>;
  deleteSlaPolicy(id: string): Promise<void>;
  getDefaultSlaPolicy(workspaceId: string): Promise<SlaPolicy | undefined>;

  getGroupUsage(groupId: string, workspaceId: string): Promise<number>;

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

  createApiKey(workspaceId: string, name?: string, extra?: Record<string, any>): Promise<{ apiKey: ApiKey; rawKey: string }>;
  listApiKeys(workspaceId: string, userId?: string): Promise<ApiKey[]>;
  updateApiKey(id: string, data: Partial<ApiKey>): Promise<ApiKey>;
  deleteApiKey(workspaceId: string, keyId: string): Promise<void>;
  getWorkspaceByApiKey(rawKey: string): Promise<Workspace | undefined>;
  getFullApiKeyByHash(keyHash: string): Promise<ApiKey | undefined>;
  getApiKeyById(id: string): Promise<ApiKey | undefined>;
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
    if (!user) throw new Error(`User ${id} not found for update`);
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
    await db.delete(workspaceMembers).where(eq(workspaceMembers.userId, id));
    await db.delete(invitations).where(eq(invitations.invitedById, id));
    await db.delete(users).where(eq(users.id, id));
  }

  async createWorkspace(ownerId: string, name: string): Promise<Workspace> {
    const [workspace] = await db.insert(workspaces).values({ ownerId, name }).returning();
    await db.insert(workspaceMembers).values({ workspaceId: workspace.id, userId: ownerId, role: "owner" });
    return workspace;
  }

  async listWorkspaces(userId: string): Promise<Workspace[]> {
    const owned = db.select().from(workspaces).where(eq(workspaces.ownerId, userId));
    const member = db
      .select({ id: workspaces.id, ownerId: workspaces.ownerId, name: workspaces.name, createdAt: workspaces.createdAt })
      .from(workspaceMembers)
      .innerJoin(workspaces, eq(workspaceMembers.workspaceId, workspaces.id))
      .where(eq(workspaceMembers.userId, userId));
    const results = await Promise.all([owned, member]);
    const seen = new Set<string>();
    const combined: Workspace[] = [];
    for (const w of [...results[0], ...results[1]]) {
      if (!seen.has(w.id)) {
        seen.add(w.id);
        combined.push(w);
      }
    }
    combined.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    return combined;
  }

  async getWorkspaceById(id: string): Promise<Workspace | undefined> {
    const [workspace] = await db.select().from(workspaces).where(eq(workspaces.id, id));
    return workspace;
  }

  // ── Workspace Members ─────────────────────────────────────────────────────
  async getWorkspaceMember(workspaceId: string, userId: string): Promise<WorkspaceMember | undefined> {
    const [member] = await db
      .select()
      .from(workspaceMembers)
      .where(and(eq(workspaceMembers.workspaceId, workspaceId), eq(workspaceMembers.userId, userId)))
      .limit(1);
    return member;
  }

  async listWorkspaceMembers(workspaceId: string): Promise<(WorkspaceMember & { user: Pick<User, "id" | "username" | "email" | "displayName" | "avatarUrl"> })[]> {
    return db
      .select({
        id: workspaceMembers.id,
        workspaceId: workspaceMembers.workspaceId,
        userId: workspaceMembers.userId,
        role: workspaceMembers.role,
        joinedAt: workspaceMembers.joinedAt,
        user: {
          id: users.id,
          username: users.username,
          email: users.email,
          displayName: users.displayName,
          avatarUrl: users.avatarUrl,
        },
      })
      .from(workspaceMembers)
      .innerJoin(users, eq(workspaceMembers.userId, users.id))
      .where(eq(workspaceMembers.workspaceId, workspaceId))
      .orderBy(workspaceMembers.joinedAt);
  }

  async addWorkspaceMember(workspaceId: string, userId: string, role: string): Promise<WorkspaceMember> {
    const [member] = await db
      .insert(workspaceMembers)
      .values({ workspaceId, userId, role })
      .returning();
    return member;
  }

  async removeWorkspaceMember(workspaceId: string, memberId: string): Promise<void> {
    await db
      .delete(workspaceMembers)
      .where(and(eq(workspaceMembers.id, memberId), eq(workspaceMembers.workspaceId, workspaceId)));
  }

  async updateMemberRole(workspaceId: string, memberId: string, role: string): Promise<WorkspaceMember> {
    const [member] = await db
      .update(workspaceMembers)
      .set({ role })
      .where(and(eq(workspaceMembers.id, memberId), eq(workspaceMembers.workspaceId, workspaceId)))
      .returning();
    return member;
  }

  // ── Invitations ───────────────────────────────────────────────────────────
  async createInvitation(data: { workspaceId: string; email: string; token: string; role: string; invitedById: string; expiresAt: Date }): Promise<Invitation> {
    const [invitation] = await db.insert(invitations).values(data).returning();
    return invitation;
  }

  async getInvitationByToken(token: string): Promise<Invitation | undefined> {
    const [invitation] = await db
      .select()
      .from(invitations)
      .where(eq(invitations.token, token))
      .limit(1);
    return invitation;
  }

  async listWorkspaceInvitations(workspaceId: string): Promise<(Invitation & { inviter: Pick<User, "id" | "username" | "displayName"> })[]> {
    return db
      .select({
        id: invitations.id,
        workspaceId: invitations.workspaceId,
        email: invitations.email,
        token: invitations.token,
        role: invitations.role,
        status: invitations.status,
        invitedById: invitations.invitedById,
        expiresAt: invitations.expiresAt,
        createdAt: invitations.createdAt,
        inviter: {
          id: users.id,
          username: users.username,
          displayName: users.displayName,
        },
      })
      .from(invitations)
      .innerJoin(users, eq(invitations.invitedById, users.id))
      .where(and(eq(invitations.workspaceId, workspaceId), eq(invitations.status, "pending")))
      .orderBy(desc(invitations.createdAt));
  }

  async cancelInvitation(invitationId: string): Promise<void> {
    await db
      .update(invitations)
      .set({ status: "cancelled" })
      .where(eq(invitations.id, invitationId));
  }

  async acceptInvitation(token: string, userId: string): Promise<WorkspaceMember> {
    const invitation = await this.getInvitationByToken(token);
    if (!invitation || invitation.status !== "pending") {
      throw new Error("Invalid or expired invitation");
    }
    if (invitation.expiresAt < new Date()) {
      await db.update(invitations).set({ status: "expired" }).where(eq(invitations.id, invitation.id));
      throw new Error("Invitation has expired");
    }
    const [member] = await db
      .insert(workspaceMembers)
      .values({ workspaceId: invitation.workspaceId, userId, role: invitation.role })
      .returning();
    await db.update(invitations).set({ status: "accepted" }).where(eq(invitations.id, invitation.id));
    return member;
  }

  // ── Key Templates ─────────────────────────────────────────────────────────
  async createKeyTemplate(workspaceId: string, data: { name: string; description?: string; config: Record<string, unknown> }): Promise<KeyTemplate> {
    const [template] = await db.insert(keyTemplates).values({ workspaceId, ...data }).returning();
    return template;
  }

  async listKeyTemplates(workspaceId: string): Promise<KeyTemplate[]> {
    return db.select().from(keyTemplates).where(eq(keyTemplates.workspaceId, workspaceId)).orderBy(desc(keyTemplates.createdAt));
  }

  async getKeyTemplate(id: string): Promise<KeyTemplate | undefined> {
    const [template] = await db.select().from(keyTemplates).where(eq(keyTemplates.id, id)).limit(1);
    return template;
  }

  async updateKeyTemplate(id: string, data: { name?: string; description?: string; config?: Record<string, unknown> }): Promise<KeyTemplate> {
    const [template] = await db.update(keyTemplates).set(data).where(eq(keyTemplates.id, id)).returning();
    return template;
  }

  async deleteKeyTemplate(id: string): Promise<void> {
    await db.delete(keyTemplates).where(eq(keyTemplates.id, id));
  }

  // ── Webhook Events ─────────────────────────────────────────────────────────
  async createWebhookEvent(data: { apiKeyId: string; workspaceId: string; eventType: string; threshold?: number; currentSpend?: number; hardCap?: number }): Promise<WebhookEvent> {
    const [event] = await db.insert(webhookEvents).values(data as any).returning();
    return event;
  }

  async listWebhookEvents(apiKeyId: string, limit = 20): Promise<WebhookEvent[]> {
    return db.select().from(webhookEvents).where(eq(webhookEvents.apiKeyId, apiKeyId)).orderBy(desc(webhookEvents.createdAt)).limit(limit);
  }

  async updateWebhookEvent(id: string, data: { status: string; responseStatus?: number; deliveredAt?: Date }): Promise<WebhookEvent> {
    const [event] = await db.update(webhookEvents).set(data).where(eq(webhookEvents.id, id)).returning();
    return event;
  }

  // ── Anomaly Alerts ──────────────────────────────────────────────────────
  async createAnomalyAlert(data: { workspaceId: string; apiKeyId?: string; alertType: string; severity: string; score?: number; metric?: string; currentValue?: number; expectedValue?: number; actionTaken?: string }): Promise<AnomalyAlert> {
    const [alert] = await db.insert(anomalyAlerts).values(data as any).returning();
    return alert;
  }

  async listAnomalyAlerts(workspaceId: string, limit = 50, offset = 0): Promise<AnomalyAlert[]> {
    return db.select().from(anomalyAlerts)
      .where(eq(anomalyAlerts.workspaceId, workspaceId))
      .orderBy(desc(anomalyAlerts.createdAt))
      .limit(limit).offset(offset);
  }

  async resolveAnomalyAlert(id: string): Promise<AnomalyAlert> {
    const [alert] = await db.update(anomalyAlerts).set({ resolvedAt: new Date() }).where(eq(anomalyAlerts.id, id)).returning();
    return alert;
  }

  // ── SLA Policies ──────────────────────────────────────────────────────────
  async createSlaPolicy(workspaceId: string, data: { name: string; priority: string; constraints: Record<string, unknown>; fallback: string; isDefault?: boolean }): Promise<SlaPolicy> {
    if (data.isDefault) {
      await db.update(slaPolicies).set({ isDefault: false }).where(eq(slaPolicies.workspaceId, workspaceId));
    }
    const [policy] = await db.insert(slaPolicies).values({ workspaceId, ...data }).returning();
    return policy;
  }

  async listSlaPolicies(workspaceId: string): Promise<SlaPolicy[]> {
    return db.select().from(slaPolicies).where(eq(slaPolicies.workspaceId, workspaceId)).orderBy(desc(slaPolicies.createdAt));
  }

  async getSlaPolicy(id: string): Promise<SlaPolicy | undefined> {
    const [policy] = await db.select().from(slaPolicies).where(eq(slaPolicies.id, id)).limit(1);
    return policy;
  }

  async updateSlaPolicy(id: string, data: Partial<{ name: string; priority: string; constraints: Record<string, unknown>; fallback: string; isDefault: boolean }>): Promise<SlaPolicy> {
    if (data.isDefault) {
      const policy = await this.getSlaPolicy(id);
      if (policy) {
        await db.update(slaPolicies).set({ isDefault: false }).where(eq(slaPolicies.workspaceId, policy.workspaceId));
      }
    }
    const [policy] = await db.update(slaPolicies).set({ ...data, updatedAt: new Date() }).where(eq(slaPolicies.id, id)).returning();
    return policy;
  }

  async deleteSlaPolicy(id: string): Promise<void> {
    await db.delete(slaPolicies).where(eq(slaPolicies.id, id));
  }

  async getDefaultSlaPolicy(workspaceId: string): Promise<SlaPolicy | undefined> {
    const [policy] = await db.select().from(slaPolicies)
      .where(and(eq(slaPolicies.workspaceId, workspaceId), eq(slaPolicies.isDefault, true)))
      .limit(1);
    return policy;
  }

  // ── Group Usage ────────────────────────────────────────────────────────────
  async getGroupUsage(groupId: string, workspaceId: string): Promise<number> {
    const now = new Date();
    const firstOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const [result] = await db
      .select({
        total: sql<number>`coalesce(sum(${usageLogs.costUsd}), 0)`,
      })
      .from(apiKeys)
      .innerJoin(usageLogs, eq(apiKeys.id, usageLogs.apiKeyId))
      .where(
        and(
          eq(apiKeys.groupId, groupId),
          eq(apiKeys.workspaceId, workspaceId),
          gte(usageLogs.createdAt, firstOfMonth),
        )
      );
    return Number(result?.total ?? 0);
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
  async createApiKey(workspaceId: string, name?: string, extra?: Record<string, any>): Promise<{ apiKey: ApiKey; rawKey: string }> {
    const rawKey = `sk-ag-${randomBytes(32).toString("hex")}`;
    const keyHash = createHash("sha256").update(rawKey).digest("hex");
    const keyPrefix = rawKey.slice(0, 14);

    const values: Record<string, any> = {
      workspaceId, keyHash, keyPrefix,
      name: name ?? "Default",
      environment: extra?.environment ?? "development",
    };
    for (const key of ["groupId", "userId", "groupHardCap", "groupSoftCap", "monthlySpendLimit",
      "rateLimitRpm", "expiresAt", "timeWindowStart", "timeWindowEnd", "timeWindowDays",
      "webhookUrl", "webhookSecret", "rotationPeriodDays", "jwtIssuedAt", "jwtVersion",
      "budgetMode", "slaPolicyId"]) {
      if (key in (extra ?? {})) values[key] = extra![key] ?? null;
    }
    const [apiKey] = await db.insert(apiKeys).values(values as any).returning();

    return { apiKey, rawKey };
  }

  async getApiKeyById(id: string): Promise<ApiKey | undefined> {
    const [key] = await db.select().from(apiKeys).where(eq(apiKeys.id, id)).limit(1);
    return key;
  }

  async listApiKeys(workspaceId: string, userId?: string): Promise<ApiKey[]> {
    const conditions = [eq(apiKeys.workspaceId, workspaceId)];
    if (userId) {
      conditions.push(eq(apiKeys.userId, userId));
    }
    return db.select().from(apiKeys)
      .where(and(...conditions))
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
