import type { Express, Request, Response, NextFunction } from "express";
import type { Server } from "http";
import passport from "passport";
import rateLimit from "express-rate-limit";
import { storage } from "./storage";
import { z } from "zod";
import { hashPassword } from "./auth";
import { randomBytes, createHash } from "crypto";
import {
  registerSchema,
  loginSchema,
  updateProfileSchema,
  changePasswordSchema,
  deleteAccountSchema,
  providerSchema,
  modelSchema,
  apiKeyCreateSchema,
  type User,
  type PlanTier,
} from "@shared/schema";

function safeUserPayload(u: User) {
  const {
    password: _p,
    emailVerificationToken: _t,
    emailVerificationExpiry: _e,
    pendingEmailToken: _pt,
    pendingEmailExpiry: _pe,
    passwordResetToken: _prt,
    passwordResetExpiry: _pre,
    ...rest
  } = u;
  return { ...rest, hasPassword: !u.password.startsWith("oauth_") };
}

type LoginChallenge = {
  id: string;
  userId: number;
  email: string;
  code: string;
  token: string;
  expiresAt: number;
  verifiedAt?: number;
};

const loginChallenges = new Map<string, LoginChallenge>();

function createLoginChallenge(user: User): LoginChallenge {
  const id = randomBytes(16).toString("hex");
  const token = randomBytes(24).toString("hex");
  const code = String(Math.floor(100000 + Math.random() * 900000));
  const challenge: LoginChallenge = {
    id,
    userId: user.id,
    email: user.email,
    code,
    token,
    expiresAt: Date.now() + 10 * 60 * 1000,
  };
  loginChallenges.set(id, challenge);
  return challenge;
}

function getActiveChallenge(challengeId: string): LoginChallenge | null {
  const challenge = loginChallenges.get(challengeId);
  if (!challenge) return null;
  if (challenge.expiresAt < Date.now()) {
    loginChallenges.delete(challengeId);
    return null;
  }
  return challenge;
}

setInterval(() => {
  const now = Date.now();
  loginChallenges.forEach((challenge, id) => {
    if (challenge.expiresAt < now) loginChallenges.delete(id);
  });
}, 60_000).unref();

function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (!req.isAuthenticated() || !req.user) {
    return res.status(401).json({ message: "Not authenticated" });
  }
  next();
}

function getPublicUrl(req: Request) {
  const envPublicUrl = process.env.PUBLIC_URL;
  if (envPublicUrl) return envPublicUrl.replace(/\/+$/, "");
  const proto = req.headers["x-forwarded-proto"] ?? req.protocol;
  const host = req.headers["x-forwarded-host"] ?? req.get("host");
  return `${proto}://${host}`.replace(/\/+$/, "");
}

const SUPPORTED_OPENAI_MODELS = new Set([
  "gpt-4o", "gpt-4o-mini", "gpt-4-turbo", "gpt-4", "gpt-3.5-turbo",
  "claude-sonnet-4-20250514", "claude-sonnet-4", "claude-3.5-sonnet",
  "claude-3-haiku", "claude-opus-4",
  "gemini-2.5-pro", "gemini-2.0-flash", "gemini-1.5-pro",
  "deepseek-chat", "deepseek-reasoner",
  "llama-3.3-70b", "llama-3.1-8b", "mixtral-8x7b",
]);

const LEGACY_PROVIDER_MAP: Record<string, { baseUrl: string; apiKeyEnv: string }> = {
  "gpt-4o": { baseUrl: "https://api.openai.com/v1", apiKeyEnv: "UPSTREAM_OPENAI_API_KEY" },
  "gpt-4o-mini": { baseUrl: "https://api.openai.com/v1", apiKeyEnv: "UPSTREAM_OPENAI_API_KEY" },
  "gpt-4-turbo": { baseUrl: "https://api.openai.com/v1", apiKeyEnv: "UPSTREAM_OPENAI_API_KEY" },
  "gpt-4": { baseUrl: "https://api.openai.com/v1", apiKeyEnv: "UPSTREAM_OPENAI_API_KEY" },
  "gpt-3.5-turbo": { baseUrl: "https://api.openai.com/v1", apiKeyEnv: "UPSTREAM_OPENAI_API_KEY" },
  "claude-sonnet-4-20250514": { baseUrl: "https://api.anthropic.com/v1", apiKeyEnv: "UPSTREAM_ANTHROPIC_API_KEY" },
  "claude-sonnet-4": { baseUrl: "https://api.anthropic.com/v1", apiKeyEnv: "UPSTREAM_ANTHROPIC_API_KEY" },
  "claude-3.5-sonnet": { baseUrl: "https://api.anthropic.com/v1", apiKeyEnv: "UPSTREAM_ANTHROPIC_API_KEY" },
  "claude-3-haiku": { baseUrl: "https://api.anthropic.com/v1", apiKeyEnv: "UPSTREAM_ANTHROPIC_API_KEY" },
  "claude-opus-4": { baseUrl: "https://api.anthropic.com/v1", apiKeyEnv: "UPSTREAM_ANTHROPIC_API_KEY" },
  "gemini-2.5-pro": { baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai", apiKeyEnv: "UPSTREAM_GEMINI_API_KEY" },
  "gemini-2.0-flash": { baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai", apiKeyEnv: "UPSTREAM_GEMINI_API_KEY" },
  "gemini-1.5-pro": { baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai", apiKeyEnv: "UPSTREAM_GEMINI_API_KEY" },
  "deepseek-chat": { baseUrl: "https://api.deepseek.com/v1", apiKeyEnv: "UPSTREAM_DEEPSEEK_API_KEY" },
  "deepseek-reasoner": { baseUrl: "https://api.deepseek.com/v1", apiKeyEnv: "UPSTREAM_DEEPSEEK_API_KEY" },
  "llama-3.3-70b": { baseUrl: "https://api.groq.com/openai/v1", apiKeyEnv: "UPSTREAM_GROQ_API_KEY" },
  "llama-3.1-8b": { baseUrl: "https://api.groq.com/openai/v1", apiKeyEnv: "UPSTREAM_GROQ_API_KEY" },
  "mixtral-8x7b": { baseUrl: "https://api.groq.com/openai/v1", apiKeyEnv: "UPSTREAM_GROQ_API_KEY" },
};

const LEGACY_DEFAULT_BASE_URL = "https://api.openai.com/v1";

type ApiFormat = "openai" | "anthropic";

type ProviderConfig = {
  providerId: number;
  baseUrl: string;
  apiKey: string;
  apiFormat: ApiFormat;
  modelName: string;
  pricingPrompt: number;
  pricingCompletion: number;
};

async function resolveProviderForModel(modelName: string): Promise<ProviderConfig | null> {
  // 1. Try database — models joined with providers
  try {
    const { db } = await import("./db");
    const { eq, and } = await import("drizzle-orm");
    const { models: m, providers: p } = await import("@shared/schema");

    const [row] = await db
      .select({
        providerId: m.providerId,
        baseUrl: p.baseUrl,
        apiKey: p.apiKey,
        providerName: p.name,
        modelId: m.modelId,
        pricingPrompt: m.pricingPrompt,
        pricingCompletion: m.pricingCompletion,
      })
      .from(m)
      .innerJoin(p, eq(m.providerId, p.id))
      .where(and(eq(m.modelId, modelName), eq(p.isEnabled, true), eq(m.isEnabled, true)))
      .limit(1);

    if (row) {
      return {
        providerId: row.providerId,
        baseUrl: row.baseUrl,
        apiKey: row.apiKey,
        apiFormat: row.providerName.toLowerCase().includes("anthropic") ? "anthropic" : "openai",
        modelName: row.modelId,
        pricingPrompt: row.pricingPrompt ?? 0,
        pricingCompletion: row.pricingCompletion ?? 0,
      };
    }
  } catch (err) {
    console.error("[resolveProviderForModel] DB lookup failed:", err);
  }

  // 2. Fallback to legacy env-var-based mapping
  const legacy = LEGACY_PROVIDER_MAP[modelName];
  if (legacy) {
    const apiKey = process.env[legacy.apiKeyEnv];
    if (apiKey) {
      return {
        providerId: 0,
        baseUrl: legacy.baseUrl,
        apiKey,
        apiFormat: modelName.startsWith("claude") ? "anthropic" : "openai",
        modelName,
        pricingPrompt: 0.000003,
        pricingCompletion: 0.000012,
      };
    }
  }

  // 3. Last resort — default OpenAI base if key is set
  const defaultKey = process.env.UPSTREAM_OPENAI_API_KEY;
  if (defaultKey) {
    const defaultBase = process.env.UPSTREAM_OPENAI_BASE_URL || LEGACY_DEFAULT_BASE_URL;
    return {
      providerId: 0,
      baseUrl: defaultBase,
      apiKey: defaultKey,
      apiFormat: "openai",
      modelName,
      pricingPrompt: 0.000003,
      pricingCompletion: 0.000012,
    };
  }

  return null;
}

export async function registerRoutes(httpServer: Server, app: Express): Promise<Server> {
  const authRateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 20,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: "Too many requests, please try again later." },
  });

  const apiRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 60,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: "Too many requests, please try again later." },
  });

  // ── Auth routes ──────────────────────────────────────────────────────────
  app.post("/api/register", authRateLimiter, async (req, res) => {
    try {
      const input = registerSchema.parse(req.body);
      const existingByUsername = await storage.getUserByUsername(input.username);
      if (existingByUsername) return res.status(400).json({ message: "Username already taken" });

      const existingByEmail = await storage.getUserByEmail(input.email);
      if (existingByEmail) return res.status(400).json({ message: "Email already in use" });

      const verificationToken = randomBytes(32).toString("hex");
      const verificationExpiry = new Date(Date.now() + 24 * 60 * 60 * 1000);

      const user = await storage.createUser({
        username: input.username,
        email: input.email,
        password: await hashPassword(input.password),
      });

      await storage.updateUser(user.id, {
        emailVerificationToken: verificationToken,
        emailVerificationExpiry: verificationExpiry,
        emailVerified: false,
      });

      // Create default workspace
      const workspace = await storage.createWorkspace(user.id, "Default");
      // Create default API key
      await storage.createApiKey(workspace.id, "Default Key");

      req.login(user, (err) => {
        if (err) return res.status(500).json({ message: "Login after register failed" });
        const { password: _, ...safeUser } = { ...user, emailVerified: false };
        return res.status(201).json({ ...safeUser, hasPassword: true });
      });
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: err.issues[0]?.message ?? "Invalid registration data" });
      console.error("[register]", err);
      return res.status(500).json({ message: "Internal server error" });
    }
  });

  app.post("/api/login", authRateLimiter, (req, res, next) => {
    try {
      loginSchema.parse(req.body);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0].message });
    }

    passport.authenticate("local", (err: unknown, user: User | false, info: { message?: string }) => {
      if (err) return next(err);
      if (!user) return res.status(401).json({ message: info?.message ?? "Invalid credentials" });

      if (user.emailVerified) {
        req.login(user, (loginErr) => {
          if (loginErr) return next(loginErr);
          return res.status(200).json(safeUserPayload(user));
        });
        return;
      }

      const challenge = createLoginChallenge(user);
      return res.status(202).json({
        requiresTwoFactor: true,
        challengeId: challenge.id,
        expiresInSeconds: 600,
      });
    })(req, res, next);
  });

  app.post("/api/login/2fa/verify", authRateLimiter, async (req, res) => {
    const body = z.object({ challengeId: z.string().min(1), code: z.string().length(6) }).safeParse(req.body);
    if (!body.success) return res.status(400).json({ message: "Invalid code" });
    const challenge = getActiveChallenge(body.data.challengeId);
    if (!challenge) return res.status(400).json({ message: "Verification session expired" });
    if (challenge.code !== body.data.code) return res.status(400).json({ message: "Incorrect code" });
    challenge.verifiedAt = Date.now();
    loginChallenges.set(challenge.id, challenge);
    return res.status(200).json({ verified: true });
  });

  app.get("/api/login/2fa/status", authRateLimiter, async (req, res, next) => {
    const challengeId = String(req.query.challengeId ?? "");
    const challenge = getActiveChallenge(challengeId);
    if (!challenge) return res.status(400).json({ message: "Verification session expired" });
    if (!challenge.verifiedAt) return res.status(200).json({ verified: false });

    const user = await storage.getUserById(challenge.userId);
    if (!user) return res.status(404).json({ message: "User not found" });

    let loginUser = user;
    if (!user.emailVerified) {
      loginUser = await storage.updateUser(user.id, {
        emailVerified: true,
        emailVerificationToken: null,
        emailVerificationExpiry: null,
      });
    }

    req.login(loginUser, (loginErr) => {
      if (loginErr) return next(loginErr);
      loginChallenges.delete(challenge.id);
      return res.status(200).json({ verified: true, user: safeUserPayload(loginUser) });
    });
  });

  app.post("/api/logout", (req, res) => {
    req.logout((err) => {
      if (err) return res.status(500).json({ message: "Logout failed" });
      req.session.destroy(() => {
        res.clearCookie("connect.sid");
        return res.status(200).json({ message: "Logged out" });
      });
    });
  });

  app.post("/api/forgot-password", authRateLimiter, async (req, res) => {
    try {
      const { email } = req.body as { email?: string };
      if (!email || typeof email !== "string") {
        return res.status(400).json({ message: "Email is required" });
      }
      const user = await storage.getUserByEmail(email.toLowerCase().trim());
      if (user) {
        const token = randomBytes(32).toString("hex");
        const expiry = new Date(Date.now() + 60 * 60 * 1000);
        await storage.updateUser(user.id, { passwordResetToken: token, passwordResetExpiry: expiry });
      }
      return res.status(200).json({ message: "If that email exists, a reset link has been sent." });
    } catch (err) {
      console.error("[forgot-password]", err);
      return res.status(500).json({ message: "Internal error" });
    }
  });

  app.post("/api/reset-password", authRateLimiter, async (req, res) => {
    try {
      const { token, password } = req.body as { token?: string; password?: string };
      if (!token || !password) return res.status(400).json({ message: "Token and new password are required" });
      if (password.length < 8) return res.status(400).json({ message: "Password must be at least 8 characters" });
      const user = await storage.getUserByPasswordResetToken(token);
      if (!user || !user.passwordResetExpiry || user.passwordResetExpiry < new Date()) {
        return res.status(400).json({ message: "This reset link is invalid or has expired." });
      }
      const hashed = await hashPassword(password);
      await storage.updateUser(user.id, { password: hashed, passwordResetToken: null, passwordResetExpiry: null });
      return res.status(200).json({ message: "Password updated successfully." });
    } catch (err) {
      console.error("[reset-password]", err);
      return res.status(500).json({ message: "Internal error" });
    }
  });

  app.get("/api/me", authRateLimiter, async (req, res) => {
    if (!req.isAuthenticated() || !req.user) return res.status(401).json({ message: "Not authenticated" });
    const user = req.user as User;
    const fullUser = await storage.getUserById(user.id);
    if (!fullUser) return res.status(401).json({ message: "Not authenticated" });
    return res.status(200).json(safeUserPayload(fullUser));
  });

  app.put("/api/me", requireAuth, async (req, res) => {
    try {
      const user = req.user as User;
      const input = updateProfileSchema.parse(req.body);
      const updated = await storage.updateUser(user.id, input);
      return res.json(safeUserPayload(updated));
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0].message });
      return res.status(500).json({ message: "Failed to update profile" });
    }
  });

  app.put("/api/me/password", requireAuth, async (req, res) => {
    try {
      const user = req.user as User;
      const fullUser = await storage.getUserById(user.id);
      if (!fullUser) return res.status(404).json({ message: "User not found" });
      const { currentPassword, newPassword } = changePasswordSchema.parse(req.body);
      const { comparePasswords } = await import("./auth");
      const valid = await comparePasswords(currentPassword, fullUser.password);
      if (!valid) return res.status(400).json({ message: "Current password is incorrect" });
      const hashed = await hashPassword(newPassword);
      await storage.updateUser(user.id, { password: hashed });
      return res.json({ message: "Password updated" });
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0].message });
      return res.status(500).json({ message: "Failed to update password" });
    }
  });

  app.get("/api/me/plan", requireAuth, async (req, res) => {
    const user = req.user as User;
    const fullUser = await storage.getUserById(user.id);
    if (!fullUser) return res.status(404).json({ message: "User not found" });
    return res.json({ plan: fullUser.plan, status: fullUser.subscriptionStatus });
  });

  app.get("/api/config", (req, res) => {
    return res.json({ publicUrl: getPublicUrl(req) });
  });

  // ── Workspace routes ────────────────────────────────────────────────────
  app.get("/api/workspaces", requireAuth, async (req, res) => {
    const user = req.user as User;
    const workspaces = await storage.listWorkspaces(user.id);
    return res.json(workspaces);
  });

  app.post("/api/workspaces", requireAuth, async (req, res) => {
    try {
      const user = req.user as User;
      const { name } = z.object({ name: z.string().min(1).max(80) }).parse(req.body);
      const workspace = await storage.createWorkspace(user.id, name);
      // Create default API key for new workspace
      const { rawKey } = await storage.createApiKey(workspace.id, "Default Key");
      return res.status(201).json({ workspace, apiKey: rawKey });
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0].message });
      return res.status(500).json({ message: "Failed to create workspace" });
    }
  });

  // ── API Keys ─────────────────────────────────────────────────────────────
  app.get("/api/workspaces/:workspaceId/api-keys", requireAuth, async (req, res) => {
    const user = req.user as User;
    const workspaceId = Number(req.params.workspaceId);
    if (!Number.isFinite(workspaceId)) return res.status(400).json({ message: "Invalid workspace id" });
    const workspace = await storage.getWorkspaceById(workspaceId);
    if (!workspace || workspace.ownerId !== user.id) return res.status(404).json({ message: "Workspace not found" });
    const keys = await storage.listApiKeys(workspaceId);
    return res.json(keys.map((k) => ({ id: k.id, keyPrefix: k.keyPrefix, name: k.name, lastUsedAt: k.lastUsedAt, createdAt: k.createdAt })));
  });

  app.post("/api/workspaces/:workspaceId/api-keys", requireAuth, async (req, res) => {
    try {
      const user = req.user as User;
      const workspaceId = Number(req.params.workspaceId);
      if (!Number.isFinite(workspaceId)) return res.status(400).json({ message: "Invalid workspace id" });
      const workspace = await storage.getWorkspaceById(workspaceId);
      if (!workspace || workspace.ownerId !== user.id) return res.status(404).json({ message: "Workspace not found" });
      const { name } = apiKeyCreateSchema.parse(req.body);
      const { apiKey, rawKey } = await storage.createApiKey(workspaceId, name);
      return res.status(201).json({ id: apiKey.id, keyPrefix: apiKey.keyPrefix, name: apiKey.name, rawKey, createdAt: apiKey.createdAt });
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0].message });
      return res.status(500).json({ message: "Failed to create API key" });
    }
  });

  app.delete("/api/workspaces/:workspaceId/api-keys/:keyId", requireAuth, async (req, res) => {
    const user = req.user as User;
    const workspaceId = Number(req.params.workspaceId);
    const keyId = Number(req.params.keyId);
    if (!Number.isFinite(workspaceId) || !Number.isFinite(keyId)) return res.status(400).json({ message: "Invalid id" });
    const workspace = await storage.getWorkspaceById(workspaceId);
    if (!workspace || workspace.ownerId !== user.id) return res.status(404).json({ message: "Workspace not found" });
    await storage.deleteApiKey(workspaceId, keyId);
    return res.json({ message: "API key deleted" });
  });

  // ── Providers ───────────────────────────────────────────────────────────
  app.get("/api/providers", requireAuth, async (req, res) => {
    const providers = await storage.listProviders();
    return res.json(providers.map((p) => ({
      id: p.id,
      name: p.name,
      displayName: p.displayName,
      baseUrl: p.baseUrl,
      isEnabled: p.isEnabled,
      createdAt: p.createdAt,
    })));
  });

  app.post("/api/providers", requireAuth, async (req, res) => {
    try {
      const input = providerSchema.parse(req.body);
      const provider = await storage.createProvider(input);
      return res.status(201).json({ id: provider.id, name: provider.name, displayName: provider.displayName, baseUrl: provider.baseUrl, isEnabled: provider.isEnabled, createdAt: provider.createdAt });
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0].message });
      return res.status(500).json({ message: "Failed to create provider" });
    }
  });

  app.delete("/api/providers/:providerId", requireAuth, async (req, res) => {
    const providerId = Number(req.params.providerId);
    if (!Number.isFinite(providerId)) return res.status(400).json({ message: "Invalid provider id" });
    await storage.deleteProvider(providerId);
    return res.json({ message: "Provider deleted" });
  });

  app.patch("/api/providers/:providerId", requireAuth, async (req, res) => {
    try {
      const providerId = Number(req.params.providerId);
      if (!Number.isFinite(providerId)) return res.status(400).json({ message: "Invalid provider id" });
      const provider = await storage.getProviderById(providerId);
      if (!provider) return res.status(404).json({ message: "Provider not found" });
      const { isEnabled } = z.object({ isEnabled: z.boolean() }).parse(req.body);
      const updated = await storage.updateProvider(providerId, { isEnabled });
      return res.json({ id: updated.id, isEnabled: updated.isEnabled });
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0].message });
      return res.status(500).json({ message: "Failed to update provider" });
    }
  });

  // ── Models ──────────────────────────────────────────────────────────────
  app.get("/api/models", async (req, res) => {
    const allModels = await storage.listModels(true);
    const allProviders = await storage.listProviders();
    const providerMap = new Map(allProviders.map((p) => [p.id, p]));

    return res.json(allModels.map((m) => ({
      id: m.id,
      providerId: m.providerId,
      providerName: providerMap.get(m.providerId)?.displayName ?? "Unknown",
      modelId: m.modelId,
      displayName: m.displayName,
      description: m.description,
      contextLength: m.contextLength,
      pricingPrompt: m.pricingPrompt,
      pricingCompletion: m.pricingCompletion,
      isEnabled: m.isEnabled,
      isFeatured: m.isFeatured,
    })));
  });

  app.post("/api/models", requireAuth, async (req, res) => {
    try {
      const input = modelSchema.parse(req.body);
      const existing = await storage.getModelByProviderModelId(input.providerId, input.modelId);
      if (existing) return res.status(400).json({ message: "Model already exists for this provider" });
      const model = await storage.createModel(input);
      return res.status(201).json(model);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0].message });
      return res.status(500).json({ message: "Failed to create model" });
    }
  });

  app.delete("/api/models/:modelId", requireAuth, async (req, res) => {
    const modelId = Number(req.params.modelId);
    if (!Number.isFinite(modelId)) return res.status(400).json({ message: "Invalid model id" });
    await storage.deleteModel(modelId);
    return res.json({ message: "Model deleted" });
  });

  app.patch("/api/models/:modelId", requireAuth, async (req, res) => {
    try {
      const modelId = Number(req.params.modelId);
      if (!Number.isFinite(modelId)) return res.status(400).json({ message: "Invalid model id" });
      const { isEnabled, isFeatured } = z.object({ isEnabled: z.boolean().optional(), isFeatured: z.boolean().optional() }).parse(req.body);
      const updates: Partial<any> = {};
      if (isEnabled !== undefined) updates.isEnabled = isEnabled;
      if (isFeatured !== undefined) updates.isFeatured = isFeatured;
      await storage.updateModel(modelId, updates);
      return res.json({ message: "Model updated" });
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0].message });
      return res.status(500).json({ message: "Failed to update model" });
    }
  });

  // ── Usage / Dashboard ──────────────────────────────────────────────────
  app.get("/api/workspaces/:workspaceId/usage", requireAuth, async (req, res) => {
    const user = req.user as User;
    const workspaceId = Number(req.params.workspaceId);
    if (!Number.isFinite(workspaceId)) return res.status(400).json({ message: "Invalid workspace id" });
    const workspace = await storage.getWorkspaceById(workspaceId);
    if (!workspace || workspace.ownerId !== user.id) return res.status(404).json({ message: "Workspace not found" });
    const days = Math.min(Math.max(Number(req.query.days || 30), 1), 365);
    const stats = await storage.getUsageStats(workspaceId, days);
    return res.json({ workspace, days, ...stats });
  });

  // ── V1 OpenAI-compatible API ────────────────────────────────────────────
  app.get("/v1/models", async (req, res) => {
    // API-key auth or session auth
    const authHeader = req.headers.authorization;
    let workspaceId: number | null = null;

    if (authHeader?.startsWith("Bearer ")) {
      const rawKey = authHeader.slice(7).trim();
      const workspace = await storage.getWorkspaceByApiKey(rawKey);
      if (!workspace) return res.status(401).json({ error: { message: "Invalid API key", type: "auth_error" } });
      workspaceId = workspace.id;
    }

    const allModels = await storage.listModels(false);
    const allProviders = await storage.listProviders();
    const enabledProviderIds = new Set(allProviders.filter((p) => p.isEnabled).map((p) => p.id));
    const enabledModels = allModels.filter((m) => enabledProviderIds.has(m.providerId));

    const openaiFormatted = enabledModels.map((m) => ({
      id: m.modelId,
      object: "model",
      created: Math.floor(m.createdAt.getTime() / 1000),
      owned_by: "artificial-gateway",
      permission: [],
      pricing: { prompt: m.pricingPrompt, completion: m.pricingCompletion },
      context_length: m.contextLength,
    }));

    // Also include supported built-in models
    for (const modelId of Array.from(SUPPORTED_OPENAI_MODELS)) {
      if (!openaiFormatted.find((m) => m.id === modelId)) {
        openaiFormatted.push({
          id: modelId,
          object: "model",
          created: Math.floor(Date.now() / 1000),
          owned_by: "artificial-gateway",
          permission: [],
          pricing: { prompt: 0, completion: 0 },
          context_length: 128000,
        });
      }
    }

    return res.json({
      object: "list",
      data: openaiFormatted,
    });
  });

  app.post("/v1/chat/completions", async (req, res) => {
    // Authenticate via API key
    const authHeader = req.headers.authorization;
    let workspaceId: number | null = null;
    let apiKeyId: number | null = null;

    if (authHeader?.startsWith("Bearer ")) {
      const rawKey = authHeader.slice(7).trim();
      const workspace = await storage.getWorkspaceByApiKey(rawKey);
      if (!workspace) return res.status(401).json({ error: { message: "Invalid API key", type: "auth_error" } });
      workspaceId = workspace.id;
      // get apiKey record
      const keyHash = createHash("sha256").update(rawKey).digest("hex");
      const [keyRecord] = await import("drizzle-orm").then(async ({ eq: _eq }) => {
        const { apiKeys: ak } = await import("@shared/schema");
        const { db } = await import("./db");
        return db.select({ id: ak.id }).from(ak).where(_eq(ak.keyHash, keyHash)).limit(1);
      });
      apiKeyId = keyRecord?.id ?? null;
    } else if (req.isAuthenticated?.() && req.user) {
      // Allow session-authenticated requests too (from playground UI)
      const user = req.user as User;
      const workspaces = await storage.listWorkspaces(user.id);
      workspaceId = workspaces[0]?.id ?? null;
    }

    if (!workspaceId) {
      return res.status(401).json({ error: { message: "Authentication required", type: "auth_error" } });
    }

    try {
      const body = req.body as {
        model?: string;
        messages?: Array<{ role: string; content: string }>;
        stream?: boolean;
        max_tokens?: number;
        temperature?: number;
        [key: string]: unknown;
      };

      const modelName = typeof body.model === "string" ? body.model : "gpt-4o-mini";
      const isStream = body.stream === true;

      const providerConfig = await resolveProviderForModel(modelName);
      if (!providerConfig) {
        return res.status(400).json({ error: { message: `Unsupported model: ${modelName}`, type: "invalid_model" } });
      }

      const startTime = Date.now();

      // Build the upstream request based on the provider's API format
      const isAnthropic = providerConfig.apiFormat === "anthropic";
      const upstreamPath = isAnthropic ? "/messages" : "/chat/completions";
      const upstreamUrl = `${providerConfig.baseUrl.replace(/\/+$/, "")}${upstreamPath}`;

      let upstreamHeaders: Record<string, string>;
      let upstreamBody: Record<string, unknown>;

      if (isAnthropic) {
        // Extract system prompt from messages for Anthropic format
        const msgs = body.messages || [];
        const systemMsg = msgs.find((m: any) => m.role === "system");
        const chatMsgs = systemMsg ? msgs.filter((m: any) => m.role !== "system") : msgs;

        upstreamHeaders = {
          "Content-Type": "application/json",
          "x-api-key": providerConfig.apiKey,
          "anthropic-version": "2023-06-01",
        };

        upstreamBody = {
          model: providerConfig.modelName,
          messages: chatMsgs.length > 0 ? chatMsgs : [{ role: "user", content: "..." }],
          max_tokens: body.max_tokens ?? 1024,
          stream: isStream,
        };
        if (systemMsg) {
          upstreamBody.system = systemMsg.content;
        }
        if (body.temperature !== undefined) {
          upstreamBody.temperature = body.temperature;
        }
      } else {
        upstreamHeaders = {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${providerConfig.apiKey}`,
        };

        upstreamBody = {
          model: providerConfig.modelName,
          messages: body.messages,
          stream: isStream,
          max_tokens: body.max_tokens,
          temperature: body.temperature,
        };
      }

      const response = await fetch(upstreamUrl, {
        method: "POST",
        headers: upstreamHeaders,
        body: JSON.stringify(upstreamBody),
      });

      // ── Streaming ──────────────────────────────────────────────────────
      if (isStream) {
        res.setHeader("Content-Type", "text/event-stream");
        res.setHeader("Cache-Control", "no-cache");
        res.setHeader("Connection", "keep-alive");

        let promptTokens = 0;
        let completionTokens = 0;
        let streamId = "";
        let streamCreated = Math.floor(Date.now() / 1000);
        let streamModel = providerConfig.modelName;

        const reader = response.body?.getReader();
        if (!reader) {
          return res.status(502).json({ error: { message: "Failed to read upstream response" } });
        }

        const decoder = new TextDecoder();
        let buffer = "";

        if (isAnthropic) {
          // Anthropic SSE format: event + data lines
          let currentEvent = "";

          while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split("\n");
            buffer = lines.pop() || "";

            for (const line of lines) {
              if (line.startsWith("event: ")) {
                currentEvent = line.slice(7).trim();
              } else if (line.startsWith("data: ")) {
                const raw = line.slice(6).trim();
                if (!raw) continue;

                try {
                  const parsed = JSON.parse(raw);

                  if (currentEvent === "message_start" && parsed.message) {
                    streamId = parsed.message.id || streamId;
                    streamModel = parsed.message.model || streamModel;
                    if (parsed.message.usage) {
                      promptTokens = parsed.message.usage.input_tokens || 0;
                    }
                    // Emit opening chunk with role
                    const chunk = {
                      id: streamId,
                      object: "chat.completion.chunk",
                      created: streamCreated,
                      model: streamModel,
                      choices: [{ index: 0, delta: { role: "assistant" } }],
                    };
                    res.write(`data: ${JSON.stringify(chunk)}\n\n`);
                  } else if (currentEvent === "content_block_delta" && parsed.delta?.type === "text_delta") {
                    const chunk = {
                      id: streamId,
                      object: "chat.completion.chunk",
                      created: streamCreated,
                      model: streamModel,
                      choices: [{ index: 0, delta: { content: parsed.delta.text } }],
                    };
                    res.write(`data: ${JSON.stringify(chunk)}\n\n`);
                  } else if (currentEvent === "message_delta") {
                    completionTokens = parsed.usage?.output_tokens || 0;
                    const total = promptTokens + completionTokens;
                    const chunk = {
                      id: streamId,
                      object: "chat.completion.chunk",
                      created: streamCreated,
                      model: streamModel,
                      choices: [{ index: 0, delta: {} }],
                      usage: { prompt_tokens: promptTokens, completion_tokens: completionTokens, total_tokens: total },
                    };
                    res.write(`data: ${JSON.stringify(chunk)}\n\n`);
                  } else if (currentEvent === "message_stop") {
                    res.write("data: [DONE]\n\n");
                  }
                } catch {}
              }
            }
          }
        } else {
          // OpenAI SSE format
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split("\n");
            buffer = lines.pop() || "";

            for (const line of lines) {
              if (line.startsWith("data: ")) {
                const data = line.slice(6).trim();
                if (data === "[DONE]") {
                  res.write("data: [DONE]\n\n");
                  continue;
                }
                try {
                  const parsed = JSON.parse(data);
                  if (parsed.usage) {
                    promptTokens = parsed.usage.prompt_tokens || 0;
                    completionTokens = parsed.usage.completion_tokens || 0;
                  }
                  if (parsed.choices?.[0]?.delta) {
                    if (parsed.usage) {
                      promptTokens = parsed.usage.prompt_tokens || 0;
                      completionTokens = parsed.usage.completion_tokens || 0;
                    }
                  }
                } catch {}
                res.write(`data: ${data}\n\n`);
              }
            }
          }
        }

        if (!response.ok) {
          res.write(`data: {"error":"Upstream request failed"}\n\n`);
        }

        res.write("data: [DONE]\n\n");
        res.end();

        const totalTokens = promptTokens + completionTokens;
        const costUsd = (promptTokens * providerConfig.pricingPrompt) + (completionTokens * providerConfig.pricingCompletion);
        storage.logUsage({
          workspaceId,
          apiKeyId: apiKeyId ?? undefined,
          providerId: providerConfig.providerId,
          modelName,
          promptTokens,
          completionTokens,
          totalTokens,
          costUsd,
          status: response.ok ? 200 : response.status,
          durationMs: Date.now() - startTime,
        }).catch(() => {});

        return;
      }

      // ── Non-streaming ─────────────────────────────────────────────────
      const raw = await response.json() as Record<string, unknown>;

      if (!response.ok) {
        const errMsg = (raw.error as any)?.message || (raw.error as any)?.error?.message || "Upstream provider error";
        storage.logUsage({
          workspaceId,
          apiKeyId: apiKeyId ?? undefined,
          providerId: providerConfig.providerId,
          modelName,
          promptTokens: 0,
          completionTokens: 0,
          totalTokens: 0,
          costUsd: 0,
          status: response.status,
          durationMs: Date.now() - startTime,
        }).catch(() => {});
        return res.status(response.status).json({ error: { message: errMsg, type: "provider_error" } });
      }

      // Normalize response to OpenAI format
      let responseBody: Record<string, unknown>;
      let promptTokens = 0;
      let completionTokens = 0;

      if (isAnthropic) {
        const anthropic = raw as any;
        // Extract text from content blocks
        let content = "";
        if (Array.isArray(anthropic.content)) {
          content = anthropic.content
            .filter((b: any) => b.type === "text")
            .map((b: any) => b.text)
            .join("");
        } else if (typeof anthropic.content === "string") {
          content = anthropic.content;
        }

        promptTokens = anthropic.usage?.input_tokens || 0;
        completionTokens = anthropic.usage?.output_tokens || 0;

        const stopMap: Record<string, string> = { end_turn: "stop", max_tokens: "length", stop_sequence: "stop" };

        responseBody = {
          id: anthropic.id || `msg_${randomBytes(8).toString("hex")}`,
          object: "chat.completion",
          created: Math.floor(Date.now() / 1000),
          model: anthropic.model || providerConfig.modelName,
          choices: [
            {
              index: 0,
              message: {
                role: "assistant",
                content,
              },
              finish_reason: stopMap[anthropic.stop_reason] || anthropic.stop_reason || "stop",
            },
          ],
          usage: {
            prompt_tokens: promptTokens,
            completion_tokens: completionTokens,
            total_tokens: promptTokens + completionTokens,
          },
        };
      } else {
        responseBody = raw;
        const usage = raw.usage as any;
        promptTokens = usage?.prompt_tokens || 0;
        completionTokens = usage?.completion_tokens || 0;
      }

      const totalTokens = promptTokens + completionTokens;
      const costUsd = (promptTokens * providerConfig.pricingPrompt) + (completionTokens * providerConfig.pricingCompletion);

      storage.logUsage({
        workspaceId,
        apiKeyId: apiKeyId ?? undefined,
        providerId: providerConfig.providerId,
        modelName,
        promptTokens,
        completionTokens,
        totalTokens,
        costUsd,
        status: 200,
        durationMs: Date.now() - startTime,
      }).catch(() => {});

      return res.json(responseBody);
    } catch (err) {
      console.error("[v1/chat/completions] error:", err);
      return res.status(500).json({ error: { message: "Internal gateway error", type: "server_error" } });
    }
  });

  // ── Playground conversations ────────────────────────────────────────────
  const { conversations, messages } = await import("@shared/models/chat");

  app.get("/api/conversations", requireAuth, async (req, res) => {
    const { db } = await import("./db");
    const { desc: _desc } = await import("drizzle-orm");
    const convs = await db.select().from(conversations).orderBy(_desc(conversations.createdAt));
    return res.json(convs);
  });

  app.post("/api/conversations", requireAuth, async (req, res) => {
    const { db } = await import("./db");
    const body = z.object({ title: z.string().max(200).default("New conversation") }).parse(req.body);
    const [conv] = await db.insert(conversations).values({ title: body.title }).returning();
    return res.status(201).json(conv);
  });

  app.get("/api/conversations/:id/messages", requireAuth, async (req, res) => {
    const { db } = await import("./db");
    const { asc: _asc, eq: _eq } = await import("drizzle-orm");
    const convId = Number(req.params.id);
    if (!Number.isFinite(convId)) return res.status(400).json({ message: "Invalid id" });
    const msgs = await db.select().from(messages).where(_eq(messages.conversationId, convId)).orderBy(_asc(messages.createdAt));
    return res.json(msgs);
  });

  app.post("/api/conversations/:id/messages", requireAuth, async (req, res) => {
    const { db } = await import("./db");
    const { eq: _eq } = await import("drizzle-orm");
    const convId = Number(req.params.id);
    if (!Number.isFinite(convId)) return res.status(400).json({ message: "Invalid id" });
    const body = z.object({ role: z.enum(["user", "assistant"]), content: z.string().min(1) }).parse(req.body);
    const [msg] = await db.insert(messages).values({ conversationId: convId, role: body.role, content: body.content }).returning();
    return res.status(201).json(msg);
  });

  app.delete("/api/conversations/:id", requireAuth, async (req, res) => {
    const { db } = await import("./db");
    const { eq: _eq } = await import("drizzle-orm");
    const convId = Number(req.params.id);
    if (!Number.isFinite(convId)) return res.status(400).json({ message: "Invalid id" });
    await db.delete(messages).where(_eq(messages.conversationId, convId));
    await db.delete(conversations).where(_eq(conversations.id, convId));
    return res.json({ message: "Conversation deleted" });
  });

  return httpServer;
}
