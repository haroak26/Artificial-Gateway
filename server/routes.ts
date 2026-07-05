import type { Express, Request, Response, NextFunction } from "express";
import type { Server } from "http";
import passport from "passport";
import rateLimit from "express-rate-limit";
import { storage } from "./storage";
import { z } from "zod";
import { hashPassword } from "./auth";
import { randomBytes, createHash } from "crypto";
import { fileURLToPath } from "url";
import { join } from "path";
import { fetchBrandLogoUrl } from "./gateway/brandfetch";
import {
  registerSchema,
  loginSchema,
  updateProfileSchema,
  changePasswordSchema,
  deleteAccountSchema,
  providerSchema,
  modelSchema,
  apiKeyCreateSchema,
  apiKeyUpdateSchema,
  apiKeyUpdateSchemaExtended,
  featureCreateSchema,
  featureUpdateSchema,
  firewallConfigUpdateSchema,
  firewallOverrideSchema,
  inviteSchema,
  updateMemberRoleSchema,
  accessTokenCreateSchema,
  keyTemplateCreateSchema,
  keyTemplateUpdateSchema,
  PLAN_LIMITS,
  type User,
  type PlanTier,
  type WorkspaceMember,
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
  userId: string;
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

type Role = "owner" | "admin" | "member";

const ROLE_HIERARCHY: Record<Role, number> = { owner: 3, admin: 2, member: 1 };

async function requireWorkspaceAccess(
  req: Request,
  res: Response,
  workspaceId: string,
  minRole: Role
): Promise<{ workspace: any; member: WorkspaceMember | null } | null> {
  const user = req.user as User;
  if (!workspaceId) {
    res.status(400).json({ message: "Invalid workspace id" });
    return null;
  }
  const workspace = await storage.getWorkspaceById(workspaceId);
  if (!workspace) {
    res.status(404).json({ message: "Workspace not found" });
    return null;
  }
  if (workspace.ownerId === user.id) {
    return { workspace, member: { id: "", workspaceId, userId: user.id, role: "owner", joinedAt: new Date() } as WorkspaceMember };
  }
  const member = await storage.getWorkspaceMember(workspaceId, user.id);
  if (!member || ROLE_HIERARCHY[member.role as Role] < ROLE_HIERARCHY[minRole]) {
    res.status(403).json({ message: "Insufficient permissions" });
    return null;
  }
  return { workspace, member };
}

function getPublicUrl(req: Request) {
  const envPublicUrl = process.env.PUBLIC_URL;
  if (envPublicUrl) return envPublicUrl.replace(/\/+$/, "");
  const proto = req.headers["x-forwarded-proto"] ?? req.protocol;
  const host = req.headers["x-forwarded-host"] ?? req.get("host");
  return `${proto}://${host}`.replace(/\/+$/, "");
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

  // ── Health check ────────────────────────────────────────────────────────
  app.get("/api/health", (_req, res) => {
    res.json({ name: "Artificial Gateway API", status: "ok" });
  });

  // Non-conflicting health endpoints — always safe (never shadow the SPA).
  app.get("/health", (_req, res) => {
    res.json({ name: "Artificial Gateway API", status: "ok" });
  });

  // Root healthcheck — ONLY when the frontend is hosted separately from this
  // server (prod split mode: Vercel frontend + Replit backend). In dev and
  // same-server prod, the root path must serve the SPA, so registering a
  // handler here would shadow the Vite middleware / static index.html.
  if (process.env.CORS_ORIGIN) {
    app.get("/", (_req, res) => {
      res.json({ status: "ok" });
    });
  }

  // ── JWKS ─────────────────────────────────────────────────────────────────
  app.get("/.well-known/jwks.json", async (_req, res) => {
    const { getJwks } = await import("./auth/jwt");
    res.json(getJwks());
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
    return res.json({
      publicUrl: getPublicUrl(req),
      artificialAnalysisKey: process.env.ARTIFICIAL_ANALYSIS_KEY ?? process.env.VITE_ARTIFICIAL_ANALYSIS_KEY ?? null,
    });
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

  // ── Team / Members ───────────────────────────────────────────────────────
  app.get("/api/workspaces/:workspaceId/members", requireAuth, async (req, res) => {
    const workspaceId = req.params.workspaceId as string;
    const access = await requireWorkspaceAccess(req, res, workspaceId, "member");
    if (!access) return;
    const members = await storage.listWorkspaceMembers(workspaceId);
    return res.json(members.map((m) => ({
      id: m.id,
      userId: m.userId,
      username: m.user.username,
      email: m.user.email,
      displayName: m.user.displayName,
      avatarUrl: m.user.avatarUrl,
      role: m.role,
      joinedAt: m.joinedAt,
    })));
  });

  app.delete("/api/workspaces/:workspaceId/members/:memberId", requireAuth, async (req, res) => {
    const workspaceId = req.params.workspaceId as string;
    const memberId = req.params.memberId as string;
    const access = await requireWorkspaceAccess(req, res, workspaceId, "admin");
    if (!access) return;
    const members = await storage.listWorkspaceMembers(workspaceId);
    const targetMember = members.find((m) => m.id === memberId);
    if (!targetMember) return res.status(404).json({ message: "Member not found" });
    if (targetMember.role === "owner") return res.status(403).json({ message: "Cannot remove the workspace owner" });
    await storage.removeWorkspaceMember(workspaceId, memberId);
    return res.json({ message: "Member removed" });
  });

  app.patch("/api/workspaces/:workspaceId/members/:memberId", requireAuth, async (req, res) => {
    try {
      const workspaceId = req.params.workspaceId as string;
      const memberId = req.params.memberId as string;
      const access = await requireWorkspaceAccess(req, res, workspaceId, "owner");
      if (!access) return;
      const { role } = updateMemberRoleSchema.parse(req.body);
      const updated = await storage.updateMemberRole(workspaceId, memberId, role);
      return res.json(updated);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0]?.message ?? "Invalid input" });
      return res.status(500).json({ message: "Failed to update member role" });
    }
  });

  // ── Invitations ───────────────────────────────────────────────────────────
  app.post("/api/workspaces/:workspaceId/invitations", requireAuth, async (req, res) => {
    try {
      const workspaceId = req.params.workspaceId as string;
      const user = req.user as User;
      const access = await requireWorkspaceAccess(req, res, workspaceId, "admin");
      if (!access) return;
      const input = inviteSchema.parse(req.body);
      const fullUser = await storage.getUserById(user.id);
      if (!fullUser) return res.status(404).json({ message: "User not found" });
      const workspace = access.workspace;

      const token = randomBytes(32).toString("hex");
      const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

      const invitation = await storage.createInvitation({
        workspaceId,
        email: input.email,
        token,
        role: input.role,
        invitedById: user.id,
        expiresAt,
      });

      const publicUrl = getPublicUrl(req);
      const acceptLink = `${publicUrl}/invitations/accept?token=${token}`;

      const { sendInvitationEmail } = await import("./email");
      await sendInvitationEmail({
        email: input.email,
        inviterName: fullUser.displayName || fullUser.username,
        workspaceName: workspace.name,
        role: input.role,
        acceptLink,
      });

      return res.status(201).json({ ...invitation, acceptLink });
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0]?.message ?? "Invalid input" });
      console.error("[invitations] create error:", err);
      return res.status(500).json({ message: "Failed to create invitation" });
    }
  });

  app.get("/api/workspaces/:workspaceId/invitations", requireAuth, async (req, res) => {
    const workspaceId = req.params.workspaceId as string;
    const access = await requireWorkspaceAccess(req, res, workspaceId, "admin");
    if (!access) return;
    const invites = await storage.listWorkspaceInvitations(workspaceId);
    return res.json(invites);
  });

  app.delete("/api/workspaces/:workspaceId/invitations/:invitationId", requireAuth, async (req, res) => {
    const workspaceId = req.params.workspaceId as string;
    const invitationId = req.params.invitationId as string;
    const access = await requireWorkspaceAccess(req, res, workspaceId, "admin");
    if (!access) return;
    await storage.cancelInvitation(invitationId);
    return res.json({ message: "Invitation cancelled" });
  });

  app.post("/api/invitations/:token/accept", requireAuth, async (req, res) => {
    try {
      const user = req.user as User;
      const token = req.params.token as string;
      const invitation = await storage.getInvitationByToken(token);
      if (!invitation) return res.status(404).json({ message: "Invitation not found" });
      if (invitation.status !== "pending") return res.status(400).json({ message: `Invitation is ${invitation.status}` });
      if (invitation.expiresAt < new Date()) return res.status(400).json({ message: "Invitation has expired" });

      const existingMember = await storage.getWorkspaceMember(invitation.workspaceId, user.id);
      if (existingMember) return res.status(400).json({ message: "You are already a member of this workspace" });

      const member = await storage.acceptInvitation(token, user.id);
      return res.json({ member, workspaceId: invitation.workspaceId });
    } catch (err) {
      if (err instanceof Error) return res.status(400).json({ message: err.message });
      return res.status(500).json({ message: "Failed to accept invitation" });
    }
  });

  app.post("/api/invitations/:token/decline", requireAuth, async (req, res) => {
    try {
      const token = req.params.token as string;
      const invitation = await storage.getInvitationByToken(token);
      if (!invitation) return res.status(404).json({ message: "Invitation not found" });
      if (invitation.status !== "pending") return res.status(400).json({ message: `Invitation is ${invitation.status}` });
      await storage.cancelInvitation(invitation.id);
      return res.json({ message: "Invitation declined" });
    } catch (err) {
      return res.status(500).json({ message: "Failed to decline invitation" });
    }
  });

  // ── Key Templates ──────────────────────────────────────────────────────────
  app.get("/api/workspaces/:workspaceId/templates", requireAuth, async (req, res) => {
    const workspaceId = req.params.workspaceId as string;
    const access = await requireWorkspaceAccess(req, res, workspaceId, "admin");
    if (!access) return;
    const templates = await storage.listKeyTemplates(workspaceId);
    return res.json(templates);
  });

  app.post("/api/workspaces/:workspaceId/templates", requireAuth, async (req, res) => {
    try {
      const workspaceId = req.params.workspaceId as string;
      const access = await requireWorkspaceAccess(req, res, workspaceId, "admin");
      if (!access) return;
      const input = keyTemplateCreateSchema.parse(req.body);
      const template = await storage.createKeyTemplate(workspaceId, input);
      return res.status(201).json(template);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0]?.message ?? "Invalid input" });
      return res.status(500).json({ message: "Failed to create template" });
    }
  });

  app.put("/api/workspaces/:workspaceId/templates/:templateId", requireAuth, async (req, res) => {
    try {
      const workspaceId = req.params.workspaceId as string;
      const templateId = req.params.templateId as string;
      const access = await requireWorkspaceAccess(req, res, workspaceId, "admin");
      if (!access) return;
      const input = keyTemplateUpdateSchema.parse(req.body);
      const template = await storage.updateKeyTemplate(templateId, input);
      return res.json(template);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0]?.message ?? "Invalid input" });
      return res.status(500).json({ message: "Failed to update template" });
    }
  });

  app.delete("/api/workspaces/:workspaceId/templates/:templateId", requireAuth, async (req, res) => {
    const workspaceId = req.params.workspaceId as string;
    const templateId = req.params.templateId as string;
    const access = await requireWorkspaceAccess(req, res, workspaceId, "admin");
    if (!access) return;
    await storage.deleteKeyTemplate(templateId);
    return res.json({ message: "Template deleted" });
  });

  // ── Manual Key Rotation Trigger ──────────────────────────────────────────
  app.post("/api/workspaces/:workspaceId/rotate-keys", requireAuth, async (req, res) => {
    const workspaceId = req.params.workspaceId as string;
    const access = await requireWorkspaceAccess(req, res, workspaceId, "admin");
    if (!access) return;
    const { checkAndRotateKeys } = await import("./jobs/key-rotation");
    const rotated = await checkAndRotateKeys();
    return res.json({ rotated, message: `${rotated} keys rotated` });
  });

  // ── Anomaly Alerts ────────────────────────────────────────────────────────
  app.get("/api/workspaces/:workspaceId/anomalies", requireAuth, async (req, res) => {
    const workspaceId = req.params.workspaceId as string;
    const access = await requireWorkspaceAccess(req, res, workspaceId, "member");
    if (!access) return;
    const limit = Math.min(Math.max(parseInt(String(req.query.limit || "50")), 1), 200);
    const offset = Math.max(parseInt(String(req.query.offset || "0")), 0);
    const alerts = await storage.listAnomalyAlerts(workspaceId, limit, offset);
    return res.json(alerts);
  });

  app.patch("/api/workspaces/:workspaceId/anomalies/:alertId/acknowledge", requireAuth, async (req, res) => {
    const workspaceId = req.params.workspaceId as string;
    const alertId = req.params.alertId as string;
    const access = await requireWorkspaceAccess(req, res, workspaceId, "admin");
    if (!access) return;
    const alert = await storage.resolveAnomalyAlert(alertId);
    return res.json(alert);
  });

  app.post("/api/workspaces/:workspaceId/anomalies/run-now", requireAuth, async (req, res) => {
    const workspaceId = req.params.workspaceId as string;
    const access = await requireWorkspaceAccess(req, res, workspaceId, "admin");
    if (!access) return;
    const { checkAnomalies } = await import("./jobs/anomaly-detection");
    const count = await checkAnomalies();
    return res.json({ checked: count });
  });

  // ── API Keys ─────────────────────────────────────────────────────────────
  app.get("/api/workspaces/:workspaceId/api-keys", requireAuth, async (req, res) => {
    const workspaceId = req.params.workspaceId as string;
    const access = await requireWorkspaceAccess(req, res, workspaceId, "member");
    if (!access) return;
    const user = req.user as User;
    const isAdmin = access.member?.role === "owner" || access.member?.role === "admin";
    const keys = isAdmin
      ? await storage.listApiKeys(workspaceId)
      : await storage.listApiKeys(workspaceId, user.id);
    return res.json(keys.map((k) => ({
      id: k.id,
      keyPrefix: k.keyPrefix,
      name: k.name,
      rateLimitRpm: k.rateLimitRpm,
      monthlySpendLimit: k.monthlySpendLimit,
      allowedIps: k.allowedIps,
      firewallOverride: k.firewallOverride,
      groupId: k.groupId,
      userId: k.userId,
      environment: k.environment,
      groupHardCap: k.groupHardCap,
      groupSoftCap: k.groupSoftCap,
      expiresAt: k.expiresAt,
      timeWindowStart: k.timeWindowStart,
      timeWindowEnd: k.timeWindowEnd,
      timeWindowDays: k.timeWindowDays,
      webhookUrl: k.webhookUrl,
      webhookSecret: k.webhookSecret,
      rotationPeriodDays: k.rotationPeriodDays,
      rotatedAt: k.rotatedAt,
      replacesKeyId: k.replacesKeyId,
      replacedByKeyId: k.replacedByKeyId,
      jwtIssuedAt: k.jwtIssuedAt,
      jwtVersion: k.jwtVersion,
      budgetMode: k.budgetMode,
      slaPolicyId: k.slaPolicyId,
      lastUsedAt: k.lastUsedAt,
      createdAt: k.createdAt,
    })));
  });

  app.post("/api/workspaces/:workspaceId/api-keys", requireAuth, async (req, res) => {
    try {
      const workspaceId = req.params.workspaceId as string;
      const access = await requireWorkspaceAccess(req, res, workspaceId, "admin");
      if (!access) return;

      const input = accessTokenCreateSchema.parse(req.body);
      const membersInput = input.members;

      if (membersInput && membersInput.length > 0) {
        // ── Access Token mode: create one key per member ──
        const workspaceMemberList = await storage.listWorkspaceMembers(workspaceId);
        const memberUsers = workspaceMemberList.filter((wm) =>
          membersInput.some((m) => m.userId === wm.userId)
        );
        if (memberUsers.length === 0) {
          return res.status(400).json({ message: "No valid members selected" });
        }

        const totalMemberCaps = memberUsers.reduce((sum, wm) => {
          const memberInput = membersInput.find((m) => m.userId === wm.userId);
          return sum + (memberInput?.hardCap ?? input.hardCap ?? 0) / (memberUsers.length || 1);
        }, 0);
        if (input.hardCap && totalMemberCaps > input.hardCap) {
          return res.status(400).json({ message: "Sum of member hard caps exceeds the access token hard cap" });
        }

        const groupId = randomBytes(16).toString("hex");
        const now = new Date();
        const createdKeys: Array<{ userId: string; memberName: string; keyPrefix: string; rawKey: string }> = [];

        for (const wm of memberUsers) {
          const memberInput = membersInput.find((m) => m.userId === wm.userId);
          const memberHardCap = memberInput?.hardCap ?? input.hardCap ?? null;
          const memberSoftCap = memberInput?.softCap ?? input.softCap ?? null;

          const { apiKey } = await storage.createApiKey(workspaceId, input.name, {
            groupId,
            userId: wm.userId,
            environment: input.environment,
            groupHardCap: input.hardCap ?? null,
            groupSoftCap: input.softCap ?? null,
            monthlySpendLimit: memberHardCap,
            rateLimitRpm: null,
            expiresAt: input.expiresAt ? new Date(input.expiresAt) : null,
            timeWindowStart: input.timeWindowStart ?? null,
            timeWindowEnd: input.timeWindowEnd ?? null,
            timeWindowDays: input.timeWindowDays ?? null,
            webhookUrl: input.webhookUrl ?? null,
            webhookSecret: input.webhookSecret ?? null,
            rotationPeriodDays: input.rotationPeriodDays ?? null,
            budgetMode: input.budgetMode ?? "allocated",
            jwtIssuedAt: now,
            jwtVersion: 1,
          });

          const { signApiKeyJwt } = await import("./auth/jwt");
          const jwtRawKey = signApiKeyJwt({
            sub: apiKey.id,
            ws: workspaceId,
            uid: apiKey.userId ?? undefined,
            gid: groupId,
            prm: {
              msl: apiKey.monthlySpendLimit ?? undefined,
              ghc: apiKey.groupHardCap ?? undefined,
            },
            env: input.environment,
          });

          createdKeys.push({
            userId: wm.userId,
            memberName: wm.user.displayName || wm.user.username,
            keyPrefix: apiKey.keyPrefix,
            rawKey: jwtRawKey,
          });
        }

        return res.status(201).json({
          groupId,
          name: input.name,
          environment: input.environment,
          hardCap: input.hardCap ?? null,
          softCap: input.softCap ?? null,
          keys: createdKeys,
        });
      } else {
        // ── Quick create mode: single key, no member ──
        const now = new Date();
        const { apiKey } = await storage.createApiKey(workspaceId, input.name, {
          environment: input.environment,
          monthlySpendLimit: input.hardCap ?? null,
          expiresAt: input.expiresAt ? new Date(input.expiresAt) : null,
          timeWindowStart: input.timeWindowStart ?? null,
          timeWindowEnd: input.timeWindowEnd ?? null,
          timeWindowDays: input.timeWindowDays ?? null,
          webhookUrl: input.webhookUrl ?? null,
          webhookSecret: input.webhookSecret ?? null,
          rotationPeriodDays: input.rotationPeriodDays ?? null,
          budgetMode: input.budgetMode ?? "allocated",
          jwtIssuedAt: now,
          jwtVersion: 1,
        });
        const { signApiKeyJwt } = await import("./auth/jwt");
        const jwtRawKey = signApiKeyJwt({
          sub: apiKey.id,
          ws: workspaceId,
          uid: apiKey.userId ?? undefined,
          gid: apiKey.groupId ?? undefined,
          prm: {
            msl: apiKey.monthlySpendLimit ?? undefined,
            ghc: apiKey.groupHardCap ?? undefined,
          },
          env: apiKey.environment ?? undefined,
        });
        return res.status(201).json({
          id: apiKey.id,
          keyPrefix: apiKey.keyPrefix,
          name: apiKey.name,
          environment: apiKey.environment,
          rawKey: jwtRawKey,
          expiresAt: apiKey.expiresAt,
          timeWindowStart: apiKey.timeWindowStart,
          timeWindowEnd: apiKey.timeWindowEnd,
          timeWindowDays: apiKey.timeWindowDays,
          rotationPeriodDays: apiKey.rotationPeriodDays,
          createdAt: apiKey.createdAt,
        });
      }
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0].message });
      console.error("[api-keys] create error:", err);
      return res.status(500).json({ message: "Failed to create API key" });
    }
  });

  app.delete("/api/workspaces/:workspaceId/api-keys/:keyId", requireAuth, async (req, res) => {
    const workspaceId = req.params.workspaceId as string;
    const keyId = req.params.keyId as string;
    if (!workspaceId || !keyId) return res.status(400).json({ message: "Invalid id" });
    const access = await requireWorkspaceAccess(req, res, workspaceId, "admin");
    if (!access) return;
    const keyToDelete = await storage.getApiKeyById(keyId);
    if (keyToDelete?.id) revokeJwt(keyToDelete.id);
    await storage.deleteApiKey(workspaceId, keyId);
    return res.json({ message: "API key deleted" });
  });

  app.patch("/api/workspaces/:workspaceId/api-keys/:keyId", requireAuth, async (req, res) => {
    try {
      const workspaceId = req.params.workspaceId as string;
      const keyId = req.params.keyId as string;
      if (!workspaceId || !keyId) return res.status(400).json({ message: "Invalid id" });
      const access = await requireWorkspaceAccess(req, res, workspaceId, "admin");
      if (!access) return;
      const input = apiKeyUpdateSchemaExtended.parse(req.body);
      const updates: Record<string, unknown> = {};
      if (input.name !== undefined) updates.name = input.name;
      if (input.rateLimitRpm !== undefined) updates.rateLimitRpm = input.rateLimitRpm;
      if (input.monthlySpendLimit !== undefined) updates.monthlySpendLimit = input.monthlySpendLimit;
      if (input.allowedIps !== undefined) updates.allowedIps = input.allowedIps;
      if (input.firewallOverride !== undefined) updates.firewallOverride = input.firewallOverride;
      if (input.expiresAt !== undefined) updates.expiresAt = input.expiresAt ? new Date(input.expiresAt) : null;
      if (input.timeWindowStart !== undefined) updates.timeWindowStart = input.timeWindowStart;
      if (input.timeWindowEnd !== undefined) updates.timeWindowEnd = input.timeWindowEnd;
      if (input.timeWindowDays !== undefined) updates.timeWindowDays = input.timeWindowDays;
      if (input.webhookUrl !== undefined) updates.webhookUrl = input.webhookUrl;
      if (input.webhookSecret !== undefined) updates.webhookSecret = input.webhookSecret;
      if (input.rotationPeriodDays !== undefined) updates.rotationPeriodDays = input.rotationPeriodDays;
      const updated = await storage.updateApiKey(keyId, updates);
      return res.json({
        id: updated.id,
        keyPrefix: updated.keyPrefix,
        name: updated.name,
        rateLimitRpm: updated.rateLimitRpm,
        monthlySpendLimit: updated.monthlySpendLimit,
        allowedIps: updated.allowedIps,
        firewallOverride: updated.firewallOverride,
        groupId: updated.groupId,
        userId: updated.userId,
        environment: updated.environment,
        groupHardCap: updated.groupHardCap,
        groupSoftCap: updated.groupSoftCap,
        expiresAt: updated.expiresAt,
        timeWindowStart: updated.timeWindowStart,
        timeWindowEnd: updated.timeWindowEnd,
        timeWindowDays: updated.timeWindowDays,
        webhookUrl: updated.webhookUrl,
        webhookSecret: updated.webhookSecret,
        rotationPeriodDays: updated.rotationPeriodDays,
        lastUsedAt: updated.lastUsedAt,
        createdAt: updated.createdAt,
      });
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0]?.message ?? "Invalid input" });
      return res.status(500).json({ message: "Failed to update API key" });
    }
  });

  // ── Features ──────────────────────────────────────────────────────────────
  app.get("/api/workspaces/:workspaceId/features", requireAuth, async (req, res) => {
    const workspaceId = req.params.workspaceId as string;
    const access = await requireWorkspaceAccess(req, res, workspaceId, "member");
    if (!access) return;
    const features = await storage.listFeatures(workspaceId);
    return res.json(features);
  });

  app.post("/api/workspaces/:workspaceId/features", requireAuth, async (req, res) => {
    try {
      const workspaceId = req.params.workspaceId as string;
      const access = await requireWorkspaceAccess(req, res, workspaceId, "admin");
      if (!access) return;
      const input = featureCreateSchema.parse(req.body);
      const existing = await storage.getFeatureByFeatureId(workspaceId, input.featureId);
      if (existing) return res.status(400).json({ message: "Feature ID already exists in this workspace" });
      const feature = await storage.createFeature(workspaceId, input);
      return res.status(201).json(feature);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0]?.message ?? "Invalid input" });
      return res.status(500).json({ message: "Failed to create feature" });
    }
  });

  app.patch("/api/workspaces/:workspaceId/features/:featureDbId", requireAuth, async (req, res) => {
    try {
      const workspaceId = req.params.workspaceId as string;
      const featureDbId = req.params.featureDbId as string;
      if (!workspaceId || !featureDbId) return res.status(400).json({ message: "Invalid id" });
      const access = await requireWorkspaceAccess(req, res, workspaceId, "admin");
      if (!access) return;
      const input = featureUpdateSchema.parse(req.body);
      const updated = await storage.updateFeature(featureDbId, input);
      return res.json(updated);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0]?.message ?? "Invalid input" });
      return res.status(500).json({ message: "Failed to update feature" });
    }
  });

  app.delete("/api/workspaces/:workspaceId/features/:featureDbId", requireAuth, async (req, res) => {
    const workspaceId = req.params.workspaceId as string;
    const featureDbId = req.params.featureDbId as string;
    if (!workspaceId || !featureDbId) return res.status(400).json({ message: "Invalid id" });
    const access = await requireWorkspaceAccess(req, res, workspaceId, "admin");
    if (!access) return;
    await storage.deleteFeature(featureDbId);
    return res.json({ message: "Feature deleted" });
  });

  // ── Firewall ──────────────────────────────────────────────────────────────
  app.get("/api/workspaces/:workspaceId/firewall", requireAuth, async (req, res) => {
    try {
      const workspaceId = req.params.workspaceId as string;
      const access = await requireWorkspaceAccess(req, res, workspaceId, "admin");
      if (!access) return;
      const config = await storage.getFirewallConfig(workspaceId);
      return res.json(config ?? { enabled: false });
    } catch (err) {
      console.error("[firewall] get error:", err);
      return res.status(500).json({ message: "Failed to get firewall config" });
    }
  });

  app.put("/api/workspaces/:workspaceId/firewall", requireAuth, async (req, res) => {
    try {
      const workspaceId = req.params.workspaceId as string;
      const access = await requireWorkspaceAccess(req, res, workspaceId, "admin");
      if (!access) return;
      const input = firewallConfigUpdateSchema.parse(req.body);
      const config = await storage.upsertFirewallConfig(workspaceId, input as Record<string, unknown>);
      return res.json(config);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0]?.message ?? "Invalid input" });
      console.error("[firewall] upsert error:", err);
      return res.status(500).json({ message: "Failed to update firewall config" });
    }
  });

  app.get("/api/workspaces/:workspaceId/firewall/logs", requireAuth, async (req, res) => {
    try {
      const workspaceId = req.params.workspaceId as string;
      const access = await requireWorkspaceAccess(req, res, workspaceId, "member");
      if (!access) return;
      const limit = Math.min(Math.max(parseInt(String(req.query.limit ?? "50"), 10) || 50, 1), 200);
      const offset = Math.max(parseInt(String(req.query.offset ?? "0"), 10) || 0, 0);
      const result = await storage.listFirewallDetections(workspaceId, limit, offset);
      return res.json(result);
    } catch (err) {
      console.error("[firewall] logs error:", err);
      return res.status(500).json({ message: "Failed to fetch firewall logs" });
    }
  });

  app.post("/api/workspaces/:workspaceId/firewall/test", requireAuth, async (req, res) => {
    try {
      const workspaceId = req.params.workspaceId as string;
      const access = await requireWorkspaceAccess(req, res, workspaceId, "admin");
      if (!access) return;
      const { messages } = req.body as { messages?: unknown[] };
      if (!Array.isArray(messages)) return res.status(400).json({ message: "messages array required" });
      const { scanPrompt } = await import("./middleware/firewall");
      const result = await scanPrompt(messages, workspaceId, null);
      return res.json({
        blocked: result.shouldBlock,
        redacted: result.shouldRedact,
        detectionCount: result.all.length,
        detections: result.all.map((d) => ({
          type: d.type,
          action: d.action,
          severity: d.severity,
          matched: d.matched,
        })),
        redactedMessages: result.redactedMessages ?? undefined,
      });
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0]?.message ?? "Invalid input" });
      console.error("[firewall] test error:", err);
      return res.status(500).json({ message: "Failed to test firewall" });
    }
  });

  // ── Providers ───────────────────────────────────────────────────────────
  app.get("/api/providers", requireAuth, async (req, res) => {
    const providers = await storage.listProviders();
    return res.json(providers.map((p) => ({
      id: p.id,
      name: p.name,
      displayName: p.displayName,
      baseUrl: p.baseUrl,
      logoUrl: p.logoUrl,
      isEnabled: p.isEnabled,
      createdAt: p.createdAt,
    })));
  });

  app.post("/api/providers", requireAuth, async (req, res) => {
    try {
      const user = req.user as User;
      const input = providerSchema.parse(req.body);
      const provider = await storage.createProvider({ ...input, createdById: user.id });
      if (!provider.logoUrl) {
        const logoUrl = await fetchBrandLogoUrl(provider.displayName || provider.name);
        if (logoUrl) {
          await storage.updateProvider(provider.id, { logoUrl });
          provider.logoUrl = logoUrl;
        }
      }
      return res.status(201).json({ id: provider.id, name: provider.name, displayName: provider.displayName, baseUrl: provider.baseUrl, logoUrl: provider.logoUrl, isEnabled: provider.isEnabled, createdAt: provider.createdAt });
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0].message });
      return res.status(500).json({ message: "Failed to create provider" });
    }
  });

  app.delete("/api/providers/:providerId", requireAuth, async (req, res) => {
    const user = req.user as User;
    const providerId = req.params.providerId as string;
    if (!providerId) return res.status(400).json({ message: "Invalid provider id" });
    const provider = await storage.getProviderById(providerId);
    if (!provider) return res.status(404).json({ message: "Provider not found" });
    if (provider.createdById && provider.createdById !== user.id) {
      return res.status(403).json({ message: "Forbidden" });
    }
    await storage.deleteProvider(providerId);
    return res.json({ message: "Provider deleted" });
  });

  app.patch("/api/providers/:providerId", requireAuth, async (req, res) => {
    try {
      const user = req.user as User;
      const providerId = req.params.providerId as string;
      if (!providerId) return res.status(400).json({ message: "Invalid provider id" });
      const provider = await storage.getProviderById(providerId);
      if (!provider) return res.status(404).json({ message: "Provider not found" });
      if (provider.createdById && provider.createdById !== user.id) {
        return res.status(403).json({ message: "Forbidden" });
      }
      const body = z.object({ isEnabled: z.boolean().optional(), logoUrl: z.string().optional().nullable() }).parse(req.body);
      const updated = await storage.updateProvider(providerId, body);
      return res.json({ id: updated.id, isEnabled: updated.isEnabled, logoUrl: updated.logoUrl });
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0].message });
      return res.status(500).json({ message: "Failed to update provider" });
    }
  });

  app.post("/api/providers/:providerId/fetch-brand", requireAuth, async (req, res) => {
    try {
      const user = req.user as User;
      const providerId = req.params.providerId as string;
      if (!providerId) return res.status(400).json({ message: "Invalid provider id" });
      const provider = await storage.getProviderById(providerId);
      if (!provider) return res.status(404).json({ message: "Provider not found" });
      if (provider.createdById && provider.createdById !== user.id) {
        return res.status(403).json({ message: "Forbidden" });
      }
      const logoUrl = await fetchBrandLogoUrl(provider.displayName || provider.name);
      if (logoUrl) {
        await storage.updateProvider(providerId, { logoUrl });
      }
      return res.json({ logoUrl });
    } catch (err) {
      return res.status(500).json({ message: "Failed to fetch brand info" });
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
      providerLogoUrl: providerMap.get(m.providerId)?.logoUrl ?? null,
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
      const user = req.user as User;
      const input = modelSchema.parse(req.body);
      const existing = await storage.getModelByProviderModelId(input.providerId, input.modelId);
      if (existing) return res.status(400).json({ message: "Model already exists for this provider" });
      const model = await storage.createModel({ ...input, createdById: user.id });
      return res.status(201).json(model);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0].message });
      return res.status(500).json({ message: "Failed to create model" });
    }
  });

  app.delete("/api/models/:modelId", requireAuth, async (req, res) => {
    const user = req.user as User;
    const modelId = req.params.modelId as string;
    if (!modelId) return res.status(400).json({ message: "Invalid model id" });
    const model = await storage.getModelById(modelId);
    if (!model) return res.status(404).json({ message: "Model not found" });
    if (model.createdById && model.createdById !== user.id) {
      return res.status(403).json({ message: "Forbidden" });
    }
    await storage.deleteModel(modelId);
    return res.json({ message: "Model deleted" });
  });

  app.patch("/api/models/:modelId", requireAuth, async (req, res) => {
    try {
      const user = req.user as User;
      const modelId = req.params.modelId as string;
      if (!modelId) return res.status(400).json({ message: "Invalid model id" });
      const model = await storage.getModelById(modelId);
      if (!model) return res.status(404).json({ message: "Model not found" });
      if (model.createdById && model.createdById !== user.id) {
        return res.status(403).json({ message: "Forbidden" });
      }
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
    const workspaceId = req.params.workspaceId as string;
    const access = await requireWorkspaceAccess(req, res, workspaceId, "member");
    if (!access) return;
    const days = Math.min(Math.max(Number(req.query.days || 30), 1), 365);
    const stats = await storage.getUsageStats(workspaceId, days);
    return res.json({ workspace: access.workspace, days, ...stats });
  });

  app.get("/api/workspaces/:workspaceId/usage/logs", requireAuth, async (req, res) => {
    const workspaceId = req.params.workspaceId as string;
    const access = await requireWorkspaceAccess(req, res, workspaceId, "member");
    if (!access) return;
    const limit = Math.min(Math.max(Number(req.query.limit || 10), 1), 100);
    const logs = await storage.getRecentUsageLogs(workspaceId, limit);
    return res.json(logs);
  });

  // ── Cache ─────────────────────────────────────────────────────────────────
  app.get("/api/workspaces/:workspaceId/cache", requireAuth, async (req, res) => {
    const workspaceId = req.params.workspaceId as string;
    const access = await requireWorkspaceAccess(req, res, workspaceId, "admin");
    if (!access) return;
    const { cacheStats } = await import("./gateway/cache/index");
    const stats = await cacheStats(workspaceId);
    return res.json(stats);
  });

  app.delete("/api/workspaces/:workspaceId/cache", requireAuth, async (req, res) => {
    const workspaceId = req.params.workspaceId as string;
    const access = await requireWorkspaceAccess(req, res, workspaceId, "admin");
    if (!access) return;
    const model = req.query.model as string | undefined;
    const { cacheDelete } = await import("./gateway/cache/index");
    await cacheDelete(workspaceId, model);
    return res.json({ message: model ? `Cache cleared for model ${model}` : "Cache cleared" });
  });

  // ── V1 OpenAI-compatible API ────────────────────────────────────────────────

  type V1Auth = { workspaceId: string; apiKeyId: string | null; keyHash: string | null };

  const revokedJwts = new Set<string>();
  const jwkRevocationTimers = new Map<string, NodeJS.Timeout>();

  function revokeJwt(keyId: string) {
    revokedJwts.add(keyId);
    const timer = setTimeout(() => revokedJwts.delete(keyId), 7 * 24 * 60 * 60 * 1000);
    timer.unref();
    const existing = jwkRevocationTimers.get(keyId);
    if (existing) clearTimeout(existing);
    jwkRevocationTimers.set(keyId, timer);
  }

  async function authV1Request(req: Request, res: Response): Promise<V1Auth | null> {
    const authHeader = req.headers.authorization;
    if (authHeader?.startsWith("Bearer ")) {
      const rawKey = authHeader.slice(7).trim();

      // Try JWT auth first (for sk-ag- keys)
      if (rawKey.startsWith("sk-ag-")) {
        const { verifyApiKeyJwt } = await import("./auth/jwt");
        const result = verifyApiKeyJwt(rawKey);
        if (result) {
          const { payload, jti } = result;
          if (revokedJwts.has(payload.sub)) {
            res.status(401).json({ error: { message: "API key has been revoked", type: "auth_error" } });
            return null;
          }
          const keyRecord = await storage.getApiKeyById(payload.sub);
          if (!keyRecord) {
            res.status(401).json({ error: { message: "API key not found", type: "auth_error" } });
            return null;
          }
          const workspace = await storage.getWorkspaceById(keyRecord.workspaceId);
          if (!workspace) {
            res.status(401).json({ error: { message: "Workspace not found", type: "auth_error" } });
            return null;
          }
          (req as any).keyHash = keyRecord.keyHash;
          (req as any).jwtPayload = payload;
          return { workspaceId: workspace.id, apiKeyId: keyRecord.id, keyHash: keyRecord.keyHash };
        }
      }

      // Fall back to DB keyHash lookup
      const workspace = await storage.getWorkspaceByApiKey(rawKey);
      if (!workspace) {
        res.status(401).json({ error: { message: "Invalid API key", type: "auth_error" } });
        return null;
      }
      const keyHash = createHash("sha256").update(rawKey).digest("hex");
      const [keyRecord] = await import("drizzle-orm").then(async ({ eq: _eq }) => {
        const { apiKeys: ak } = await import("@shared/schema");
        const { db } = await import("./db");
        return db.select({ id: ak.id }).from(ak).where(_eq(ak.keyHash, keyHash)).limit(1);
      });
      (req as any).keyHash = keyHash;
      return { workspaceId: workspace.id, apiKeyId: keyRecord?.id ?? null, keyHash };
    }
    if (req.isAuthenticated?.() && req.user) {
      const user = req.user as User;
      const workspaces = await storage.listWorkspaces(user.id);
      if (workspaces.length === 0) {
        res.status(401).json({ error: { message: "No workspace found", type: "auth_error" } });
        return null;
      }
      return { workspaceId: workspaces[0].id, apiKeyId: null, keyHash: null };
    }
    res.status(401).json({ error: { message: "Authentication required", type: "auth_error" } });
    return null;
  }

  const { checkKeyRateLimit, checkSpendQuota, checkIpAllowlist } = await import("./middleware/security");

  async function checkPlanLimit(auth: V1Auth): Promise<{ allowed: boolean; message?: string }> {
    const workspace = await storage.getWorkspaceById(auth.workspaceId);
    if (!workspace) return { allowed: false, message: "Workspace not found" };
    const user = await storage.getUserById(workspace.ownerId);
    if (!user) return { allowed: false, message: "User not found" };

    const planLimit = PLAN_LIMITS[user.plan as PlanTier];
    if (!planLimit) return { allowed: false, message: "Invalid plan" };

    const monthlyRequests = await storage.getUserMonthlyRequestCount(user.id);
    if (monthlyRequests >= planLimit.requestsPerMonth) {
      return {
        allowed: false,
        message: `Monthly request limit of ${planLimit.requestsPerMonth.toLocaleString()} reached on your ${user.plan} plan. Upgrade your plan at /settings/billing to continue.`,
      };
    }

    return { allowed: true };
  }

  async function fireWebhook(url: string, secret: string | null, event: any) {
    try {
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (secret) headers["X-Webhook-Secret"] = secret;
      const res = await fetch(url, { method: "POST", headers, body: JSON.stringify(event) });
      await storage.updateWebhookEvent(event.id, {
        status: res.ok ? "delivered" : "failed",
        responseStatus: res.status,
        deliveredAt: new Date(),
      });
    } catch (err) {
      await storage.updateWebhookEvent(event.id, { status: "failed" });
    }
  }

  async function v1Proxy(req: Request, res: Response, handler: (auth: V1Auth) => Promise<void>) {
    const auth = await authV1Request(req, res);
    if (!auth) return;
    (req as any).auth = auth;
    const planCheck = await checkPlanLimit(auth);
    if (!planCheck.allowed) {
      res.status(429).json({ error: { message: planCheck.message, type: "quota_error" } });
      return;
    }
    await checkKeyRateLimit(req, res, async () => {
      await checkSpendQuota(req, res, async () => {
        if (auth.apiKeyId) {
          const keyRecord = auth.keyHash ? await storage.getFullApiKeyByHash(auth.keyHash) : null;
          if (!keyRecord) {
            res.status(401).json({ error: { message: "Invalid API key", type: "auth_error" } });
            return;
          }

          // Check expiry
          if (keyRecord.expiresAt && new Date(keyRecord.expiresAt) < new Date()) {
            res.status(403).json({ error: { message: "API key has expired", type: "auth_error" } });
            return;
          }

          // Check time windows
          if (keyRecord.timeWindowStart && keyRecord.timeWindowEnd) {
            const now = new Date();
            const currentMinutes = now.getUTCHours() * 60 + now.getUTCMinutes();
            const [startH, startM] = keyRecord.timeWindowStart.split(":").map(Number);
            const [endH, endM] = keyRecord.timeWindowEnd.split(":").map(Number);
            const startMinutes = startH * 60 + startM;
            const endMinutes = endH * 60 + endM;
            if (currentMinutes < startMinutes || currentMinutes > endMinutes) {
              res.status(403).json({ error: { message: "API key is not active during this time", type: "auth_error" } });
              return;
            }
          }
          if (keyRecord.timeWindowDays) {
            const today = new Date().getUTCDay();
            const dayBit = 1 << ((today + 6) % 7);
            if (!(keyRecord.timeWindowDays & dayBit)) {
              res.status(403).json({ error: { message: "API key is not active on this day", type: "auth_error" } });
              return;
            }
          }

          // Budget mode: "pool" ignores individual caps, only enforces group cap
          if (keyRecord.budgetMode === "pool" && keyRecord.groupId) {
            const groupSpend = await storage.getGroupUsage(keyRecord.groupId, auth.workspaceId);
            if (keyRecord.groupHardCap && groupSpend >= keyRecord.groupHardCap) {
              res.status(429).json({ error: { message: "Shared budget pool limit reached", type: "quota_error" } });
              return;
            }
          } else if (keyRecord.groupHardCap && keyRecord.groupId) {
            const groupSpend = await storage.getGroupUsage(keyRecord.groupId, auth.workspaceId);
            if (groupSpend >= keyRecord.groupHardCap) {
              res.status(429).json({ error: { message: "Access token monthly spend limit reached", type: "quota_error" } });
              return;
            }
          }

          // Fire webhook alerts on budget thresholds
          if (keyRecord.webhookUrl && keyRecord.monthlySpendLimit) {
            const currentSpend = await storage.getMonthlySpend(auth.workspaceId);
            const pct = (currentSpend / keyRecord.monthlySpendLimit) * 100;
            const thresholds = [50, 75, 90, 100];
            for (const threshold of thresholds) {
              if (pct >= threshold && pct < threshold + 5) {
                const event = await storage.createWebhookEvent({
                  apiKeyId: keyRecord.id,
                  workspaceId: auth.workspaceId,
                  eventType: "budget_alert",
                  threshold,
                  currentSpend,
                  hardCap: keyRecord.monthlySpendLimit,
                });
                fireWebhook(keyRecord.webhookUrl, keyRecord.webhookSecret, event).catch(() => {});
              }
            }
          }
        }
        await checkIpAllowlist(req, res, async () => {
          const { handleFirewall } = await import("./middleware/firewall");
          const { blocked } = await handleFirewall(req, res, auth.workspaceId, auth.apiKeyId);
          if (blocked) return;
          try {
            await handler(auth);
          } catch (err: any) {
            console.error("[v1] error:", err);
            if (!res.headersSent) {
              res.status(500).json({ error: { message: err?.message || "Internal gateway error", type: "server_error" } });
            }
          }
        });
      });
    });
  }

  function getRawBody(req: Request): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      const chunks: Buffer[] = [];
      req.on("data", (chunk: Buffer) => chunks.push(chunk));
      req.on("end", () => resolve(Buffer.concat(chunks)));
      req.on("error", reject);
    });
  }

  app.get("/v1/models", async (req, res) => {
    const auth = await authV1Request(req, res);
    if (!auth) return;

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

    return res.json({ object: "list", data: openaiFormatted });
  });

  // ── Chat ──────────────────────────────────────────────────────────────────

  app.post("/v1/chat/completions", async (req, res) => {
    await v1Proxy(req, res, async (auth) => {
      const body = req.body as Record<string, unknown>;
      const modelName = typeof body.model === "string" ? body.model : "gpt-4o-mini";
      const featureId = typeof body.feature_id === "string" ? body.feature_id.trim() : undefined;

      const { resolveAndRoute } = await import("./gateway/router");
      await resolveAndRoute(modelName, body, res, auth.workspaceId, auth.apiKeyId, featureId);
    });
  });

  // ── Images ────────────────────────────────────────────────────────────────

  async function resolveImageProvider(model: string | undefined) {
    const modelName = model || "dall-e-3";
    const { db } = await import("./db");
    const { eq, and } = await import("drizzle-orm");
    const { models: m, providers: p } = await import("@shared/schema");
    const rows = await db
      .select({ baseUrl: p.baseUrl, apiKey: p.apiKey, providerName: p.name })
      .from(m).innerJoin(p, eq(m.providerId, p.id))
      .where(and(eq(m.modelId, modelName), eq(p.isEnabled, true), eq(m.isEnabled, true)))
      .limit(1);
    if (rows.length > 0) return { baseUrl: rows[0].baseUrl, apiKey: rows[0].apiKey, apiFormat: rows[0].providerName };
    if (modelName.startsWith("dall-e") || modelName.startsWith("gpt")) {
      const key = process.env.UPSTREAM_OPENAI_API_KEY;
      if (key) return { baseUrl: process.env.UPSTREAM_OPENAI_BASE_URL || "https://api.openai.com/v1", apiKey: key, apiFormat: "openai" };
    }
    if (modelName.startsWith("stable-") || modelName.startsWith("sd")) {
      const key = process.env.UPSTREAM_STABILITY_API_KEY;
      if (key) return { baseUrl: "https://api.stability.ai", apiKey: key, apiFormat: "stability" };
    }
    return null;
  }

  app.post("/v1/images/generations", async (req, res) => {
    await v1Proxy(req, res, async (auth) => {
      const body = req.body as Record<string, unknown>;
      const modelName = String(body.model || "dall-e-3");
      const featureId = typeof body.feature_id === "string" ? body.feature_id.trim() : undefined;
      const provider = await resolveImageProvider(modelName);
      if (!provider) {
        res.status(400).json({ error: { message: `Unsupported image model: ${modelName}`, type: "invalid_model" } });
        return;
      }
      let upRes: globalThis.Response;
      if (provider.apiFormat === "stability") {
        const { callStabilityImageGeneration, normalizeStabilityResponse } = await import("./gateway/adapters/stability-images");
        upRes = await callStabilityImageGeneration(provider.apiKey, body);
        if (upRes.ok) {
          const raw = await upRes.json();
          const normalized = normalizeStabilityResponse(raw);
          setImmediate(() => storage.logUsage({ workspaceId: auth.workspaceId, apiKeyId: auth.apiKeyId ?? undefined, providerId: "", modelName, promptTokens: 0, completionTokens: 0, totalTokens: 0, costUsd: 0.04, status: 200, featureId }).catch(() => {}));
          res.json(normalized);
          return;
        }
      } else {
        const { callOpenAIImageGeneration } = await import("./gateway/adapters/openai-images");
        upRes = await callOpenAIImageGeneration(provider.baseUrl, provider.apiKey, body);
        if (upRes.ok) {
          const raw = await upRes.json();
          setImmediate(() => storage.logUsage({ workspaceId: auth.workspaceId, apiKeyId: auth.apiKeyId ?? undefined, providerId: "", modelName, promptTokens: 0, completionTokens: 0, totalTokens: 0, costUsd: 0.04, status: 200, featureId }).catch(() => {}));
          res.json(raw);
          return;
        }
      }
      const errBody = await upRes.json().catch(() => ({}));
      res.status(upRes.status).json({ error: { message: (errBody as any)?.error?.message || "Image generation failed", type: "provider_error" } });
    });
  });

  app.post("/v1/images/edits", async (req, res) => {
    await v1Proxy(req, res, async (auth) => {
      const provider = await resolveImageProvider("dall-e-2");
      if (!provider) { res.status(400).json({ error: { message: "No image provider configured", type: "config_error" } }); return; }
      const rawBody = await getRawBody(req);
      const { callOpenAIImageEdit } = await import("./gateway/adapters/openai-images");
      const upRes = await callOpenAIImageEdit(provider.baseUrl, provider.apiKey, rawBody, req.headers["content-type"] || "");
      if (upRes.ok) { res.json(await upRes.json()); return; }
      const errBody = await upRes.json().catch(() => ({}));
      res.status(upRes.status).json({ error: { message: (errBody as any)?.error?.message || "Image edit failed", type: "provider_error" } });
    });
  });

  app.post("/v1/images/variations", async (req, res) => {
    await v1Proxy(req, res, async (auth) => {
      const provider = await resolveImageProvider("dall-e-2");
      if (!provider) { res.status(400).json({ error: { message: "No image provider configured", type: "config_error" } }); return; }
      const rawBody = await getRawBody(req);
      const { callOpenAIImageVariation } = await import("./gateway/adapters/openai-images");
      const upRes = await callOpenAIImageVariation(provider.baseUrl, provider.apiKey, rawBody, req.headers["content-type"] || "");
      if (upRes.ok) { res.json(await upRes.json()); return; }
      const errBody = await upRes.json().catch(() => ({}));
      res.status(upRes.status).json({ error: { message: (errBody as any)?.error?.message || "Image variation failed", type: "provider_error" } });
    });
  });

  // ── Audio ──────────────────────────────────────────────────────────────────

  async function resolveOpenAIProvider() {
    const key = process.env.UPSTREAM_OPENAI_API_KEY;
    if (key) return { baseUrl: process.env.UPSTREAM_OPENAI_BASE_URL || "https://api.openai.com/v1", apiKey: key };
    const { db } = await import("./db");
    const { eq } = await import("drizzle-orm");
    const { providers: p } = await import("@shared/schema");
    const [row] = await db.select({ baseUrl: p.baseUrl, apiKey: p.apiKey }).from(p).where(eq(p.name, "openai")).limit(1);
    return row || null;
  }

  app.post("/v1/audio/transcriptions", async (req, res) => {
    await v1Proxy(req, res, async (auth) => {
      const provider = await resolveOpenAIProvider();
      if (!provider) { res.status(400).json({ error: { message: "No audio provider configured", type: "config_error" } }); return; }
      const rawBody = await getRawBody(req);
      const { callOpenAIAudioTranscription } = await import("./gateway/adapters/openai-audio");
      const upRes = await callOpenAIAudioTranscription(provider.baseUrl, provider.apiKey, rawBody, req.headers["content-type"] || "");
      if (upRes.ok) { res.json(await upRes.json()); return; }
      const errBody = await upRes.json().catch(() => ({}));
      res.status(upRes.status).json({ error: { message: (errBody as any)?.error?.message || "Transcription failed", type: "provider_error" } });
    });
  });

  app.post("/v1/audio/translations", async (req, res) => {
    await v1Proxy(req, res, async (auth) => {
      const provider = await resolveOpenAIProvider();
      if (!provider) { res.status(400).json({ error: { message: "No audio provider configured", type: "config_error" } }); return; }
      const rawBody = await getRawBody(req);
      const { callOpenAIAudioTranslation } = await import("./gateway/adapters/openai-audio");
      const upRes = await callOpenAIAudioTranslation(provider.baseUrl, provider.apiKey, rawBody, req.headers["content-type"] || "");
      if (upRes.ok) { res.json(await upRes.json()); return; }
      const errBody = await upRes.json().catch(() => ({}));
      res.status(upRes.status).json({ error: { message: (errBody as any)?.error?.message || "Translation failed", type: "provider_error" } });
    });
  });

  app.post("/v1/audio/speech", async (req, res) => {
    await v1Proxy(req, res, async (auth) => {
      const body = req.body as Record<string, unknown>;
      const voice = String(body.voice || "alloy");
      const input = String(body.input || "");
      const modelName = String(body.model || "tts-1");
      const provider = await resolveOpenAIProvider();
      if (!provider) { res.status(400).json({ error: { message: "No TTS provider configured", type: "config_error" } }); return; }

      if (body.elevenlabs === true || modelName.startsWith("eleven")) {
        const key = process.env.UPSTREAM_ELEVENLABS_API_KEY;
        if (!key) { res.status(400).json({ error: { message: "ElevenLabs API key not configured", type: "config_error" } }); return; }
        const { callElevenLabsTTS } = await import("./gateway/adapters/elevenlabs-audio");
        const upRes = await callElevenLabsTTS(key, voice, input, modelName);
        if (!upRes.ok) {
          const errBody = await upRes.json().catch(() => ({}));
          res.status(upRes.status).json({ error: { message: (errBody as any)?.detail?.message || "TTS failed", type: "provider_error" } });
          return;
        }
        const audioBuffer = await upRes.arrayBuffer();
        res.setHeader("Content-Type", upRes.headers.get("Content-Type") || "audio/mpeg");
        res.send(Buffer.from(audioBuffer));
        return;
      }

      const { callOpenAIAudioSpeech } = await import("./gateway/adapters/openai-audio");
      const upRes = await callOpenAIAudioSpeech(provider.baseUrl, provider.apiKey, body);
      if (upRes.ok) {
        res.setHeader("Content-Type", upRes.headers.get("Content-Type") || "audio/mpeg");
        const audioBuffer = await upRes.arrayBuffer();
        res.send(Buffer.from(audioBuffer));
        return;
      }
      const errBody = await upRes.json().catch(() => ({}));
      res.status(upRes.status).json({ error: { message: (errBody as any)?.error?.message || "TTS failed", type: "provider_error" } });
    });
  });

  // ── Embeddings ──────────────────────────────────────────────────────────────

  app.post("/v1/embeddings", async (req, res) => {
    await v1Proxy(req, res, async (auth) => {
      const body = req.body as Record<string, unknown>;
      const modelName = String(body.model || "text-embedding-3-small");
      const featureId = typeof body.feature_id === "string" ? body.feature_id.trim() : undefined;
      const provider = await resolveOpenAIProvider();
      if (!provider) { res.status(400).json({ error: { message: "No provider configured for embeddings", type: "config_error" } }); return; }
      const { callOpenAIEmbedding } = await import("./gateway/adapters/openai-embeddings");
      const upRes = await callOpenAIEmbedding(provider.baseUrl, provider.apiKey, body);
      if (upRes.ok) {
        const raw = await upRes.json() as Record<string, unknown>;
        const usage = raw.usage as any || {};
        setImmediate(() => storage.logUsage({ workspaceId: auth.workspaceId, apiKeyId: auth.apiKeyId ?? undefined, providerId: "", modelName, promptTokens: usage.prompt_tokens || 0, completionTokens: 0, totalTokens: usage.total_tokens || 0, costUsd: (usage.prompt_tokens || 0) * 0.0000001, status: 200, featureId }).catch(() => {}));
        res.json(raw);
        return;
      }
      const errBody = await upRes.json().catch(() => ({}));
      res.status(upRes.status).json({ error: { message: (errBody as any)?.error?.message || "Embedding failed", type: "provider_error" } });
    });
  });

  // ── Moderations ────────────────────────────────────────────────────────────

  app.post("/v1/moderations", async (req, res) => {
    await v1Proxy(req, res, async (auth) => {
      const body = req.body as Record<string, unknown>;
      const provider = await resolveOpenAIProvider();
      if (!provider) { res.status(400).json({ error: { message: "Moderation requires OpenAI provider", type: "config_error" } }); return; }
      const url = `${provider.baseUrl.replace(/\/+$/, "")}/moderations`;
      const upRes = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": `Bearer ${provider.apiKey}` },
        body: JSON.stringify(body),
      });
      if (upRes.ok) { res.json(await upRes.json()); return; }
      const errBody = await upRes.json().catch(() => ({}));
      res.status(upRes.status).json({ error: { message: (errBody as any)?.error?.message || "Moderation failed", type: "provider_error" } });
    });
  });

  // ── Files ──────────────────────────────────────────────────────────────────

  app.get("/v1/files", async (req, res) => {
    await v1Proxy(req, res, async (auth) => {
      const provider = await resolveOpenAIProvider();
      if (!provider) { res.status(400).json({ error: { message: "File API requires OpenAI provider", type: "config_error" } }); return; }
      const upRes = await fetch(`${provider.baseUrl.replace(/\/+$/, "")}/files`, {
        headers: { "Authorization": `Bearer ${provider.apiKey}` },
      });
      if (upRes.ok) { res.json(await upRes.json()); return; }
      const errBody = await upRes.json().catch(() => ({}));
      res.status(upRes.status).json({ error: { message: (errBody as any)?.error?.message || "Failed to list files", type: "provider_error" } });
    });
  });

  app.post("/v1/files", async (req, res) => {
    await v1Proxy(req, res, async (auth) => {
      const provider = await resolveOpenAIProvider();
      if (!provider) { res.status(400).json({ error: { message: "File API requires OpenAI provider", type: "config_error" } }); return; }
      const rawBody = await getRawBody(req);
      const upRes = await fetch(`${provider.baseUrl.replace(/\/+$/, "")}/files`, {
        method: "POST",
        headers: { "Authorization": `Bearer ${provider.apiKey}`, "Content-Type": req.headers["content-type"] || "" },
        body: rawBody,
      });
      if (upRes.ok) { res.json(await upRes.json()); return; }
      const errBody = await upRes.json().catch(() => ({}));
      res.status(upRes.status).json({ error: { message: (errBody as any)?.error?.message || "File upload failed", type: "provider_error" } });
    });
  });

  app.get("/v1/files/:fileId", async (req, res) => {
    await v1Proxy(req, res, async (auth) => {
      const provider = await resolveOpenAIProvider();
      if (!provider) { res.status(400).json({ error: { message: "File API requires OpenAI provider", type: "config_error" } }); return; }
      const upRes = await fetch(`${provider.baseUrl.replace(/\/+$/, "")}/files/${req.params.fileId}`, {
        headers: { "Authorization": `Bearer ${provider.apiKey}` },
      });
      if (upRes.ok) { res.json(await upRes.json()); return; }
      const errBody = await upRes.json().catch(() => ({}));
      res.status(upRes.status).json({ error: { message: (errBody as any)?.error?.message || "Failed to get file", type: "provider_error" } });
    });
  });

  app.delete("/v1/files/:fileId", async (req, res) => {
    await v1Proxy(req, res, async (auth) => {
      const provider = await resolveOpenAIProvider();
      if (!provider) { res.status(400).json({ error: { message: "File API requires OpenAI provider", type: "config_error" } }); return; }
      const upRes = await fetch(`${provider.baseUrl.replace(/\/+$/, "")}/files/${req.params.fileId}`, {
        method: "DELETE",
        headers: { "Authorization": `Bearer ${provider.apiKey}` },
      });
      if (upRes.ok) { res.json(await upRes.json()); return; }
      const errBody = await upRes.json().catch(() => ({}));
      res.status(upRes.status).json({ error: { message: (errBody as any)?.error?.message || "Failed to delete file", type: "provider_error" } });
    });
  });

  app.get("/v1/files/:fileId/content", async (req, res) => {
    await v1Proxy(req, res, async (auth) => {
      const provider = await resolveOpenAIProvider();
      if (!provider) { res.status(400).json({ error: { message: "File API requires OpenAI provider", type: "config_error" } }); return; }
      const upRes = await fetch(`${provider.baseUrl.replace(/\/+$/, "")}/files/${req.params.fileId}/content`, {
        headers: { "Authorization": `Bearer ${provider.apiKey}` },
      });
      if (upRes.ok) {
        const buffer = await upRes.arrayBuffer();
        res.setHeader("Content-Type", upRes.headers.get("Content-Type") || "application/octet-stream");
        res.send(Buffer.from(buffer));
        return;
      }
      const errBody = await upRes.json().catch(() => ({}));
      res.status(upRes.status).json({ error: { message: (errBody as any)?.error?.message || "Failed to get file content", type: "provider_error" } });
    });
  });

  // ── Gateway health endpoint ────────────────────────────────────────────────
  app.get("/api/gateway/providers/health", requireAuth, async (req, res) => {
    const { getAllHealthSnapshots } = await import("./gateway/health");
    const allProviders = await storage.listProviders();
    const snapshots = getAllHealthSnapshots();

    const result = allProviders.map((p) => {
      const snap = snapshots.get(p.id);
      return {
        providerId: p.id,
        name: p.name,
        displayName: p.displayName,
        logoUrl: p.logoUrl,
        isEnabled: p.isEnabled,
        state: snap?.state ?? "closed",
        p99LatencyMs: snap?.p99LatencyMs ?? 0,
        errorRate: snap?.errorRate ?? 0,
        requestCount: snap?.requestCount ?? 0,
        errorCount: snap?.errorCount ?? 0,
      };
    });

    return res.json(result);
  });

  // ── SDK download endpoints ──────────────────────────────────────────────────
  const SDK_DIST = import.meta.url
    ? fileURLToPath(new URL("../sdk/dist", import.meta.url))
    : join(__dirname, "../sdk/dist");

  app.get("/api/sdk/download", async (_req, res) => {
    try {
      const { readFileSync, existsSync } = await import("fs");
      const tgzPath = `${SDK_DIST}/artificial-gateway-1.1.26.tgz`;
      const esmPath = `${SDK_DIST}/artificial-gateway.mjs`;
      const dtsPath = `${SDK_DIST}/artificial-gateway.d.ts`;
      return res.json({
        version: "1.1.26",
        npm: existsSync(tgzPath) ? `/api/sdk/download.tgz` : null,
        esm: existsSync(esmPath) ? `/api/sdk/download.mjs` : null,
        types: existsSync(dtsPath) ? `/api/sdk/download.d.ts` : null,
      });
    } catch (err) {
      return res.status(500).json({ message: "SDK not built yet" });
    }
  });

  app.get("/api/sdk/download.tgz", async (_req, res) => {
    const { readFileSync, existsSync } = await import("fs");
    const p = `${SDK_DIST}/artificial-gateway-1.1.26.tgz`;
    if (!existsSync(p)) return res.status(404).json({ message: "SDK package not found" });
    const buf = readFileSync(p);
    res.setHeader("Content-Type", "application/gzip");
    res.setHeader("Content-Disposition", "attachment; filename=artificial-gateway-1.1.26.tgz");
    return res.send(buf);
  });

  app.get("/api/sdk/download.mjs", async (_req, res) => {
    const { readFileSync, existsSync } = await import("fs");
    const p = `${SDK_DIST}/artificial-gateway.mjs`;
    if (!existsSync(p)) return res.status(404).json({ message: "SDK not found" });
    const buf = readFileSync(p, "utf-8");
    res.setHeader("Content-Type", "text/javascript");
    res.setHeader("Content-Disposition", "attachment; filename=artificial-gateway.mjs");
    return res.send(buf);
  });

  app.get("/api/sdk/download.d.ts", async (_req, res) => {
    const { readFileSync, existsSync } = await import("fs");
    const p = `${SDK_DIST}/artificial-gateway.d.ts`;
    if (!existsSync(p)) return res.status(404).json({ message: "Types not found" });
    const buf = readFileSync(p, "utf-8");
    res.setHeader("Content-Type", "text/plain");
    res.setHeader("Content-Disposition", "attachment; filename=artificial-gateway.d.ts");
    return res.send(buf);
  });

  // ── SDK snippet endpoint ───────────────────────────────────────────────────
  app.get("/api/workspaces/:id/sdk-snippet", requireAuth, async (req, res) => {
    const workspaceId = req.params.id as string;
    const access = await requireWorkspaceAccess(req, res, workspaceId, "member");
    if (!access) return;

    const publicUrl = getPublicUrl(req);
    const { toCodeSnippet, toMinimalCodeSnippet, toCurlSnippet } = await import("./gateway/sdk");
    return res.json({
      snippet: toCodeSnippet("YOUR_API_KEY", publicUrl),
      minimal: toMinimalCodeSnippet("YOUR_API_KEY", publicUrl),
      curl: toCurlSnippet(publicUrl, "YOUR_API_KEY"),
      baseUrl: publicUrl,
      sdkVersion: "1.1.26",
      sdkDownloadUrl: `/api/sdk/download`,
    });
  });

  // ── Playground conversations ────────────────────────────────────────────
  const { conversations, messages } = await import("@shared/models/chat");

  app.get("/api/conversations", requireAuth, async (req, res) => {
    const user = req.user as User;
    const { db } = await import("./db");
    const { desc: _desc, eq: _eq } = await import("drizzle-orm");
    const convs = await db
      .select()
      .from(conversations)
      .where(_eq(conversations.userId, user.id))
      .orderBy(_desc(conversations.createdAt));
    return res.json(convs);
  });

  app.post("/api/conversations", requireAuth, async (req, res) => {
    const user = req.user as User;
    const { db } = await import("./db");
    const body = z.object({ title: z.string().max(200).default("New conversation") }).parse(req.body);
    const [conv] = await db.insert(conversations).values({ title: body.title, userId: user.id }).returning();
    return res.status(201).json(conv);
  });

  app.get("/api/conversations/:id/messages", requireAuth, async (req, res) => {
    const user = req.user as User;
    const { db } = await import("./db");
    const { asc: _asc, eq: _eq, and: _and } = await import("drizzle-orm");
    const convId = req.params.id as string;
    if (!convId) return res.status(400).json({ message: "Invalid id" });
    const [conv] = await db
      .select({ id: conversations.id })
      .from(conversations)
      .where(_and(_eq(conversations.id, convId), _eq(conversations.userId, user.id)))
      .limit(1);
    if (!conv) return res.status(404).json({ message: "Conversation not found" });
    const msgs = await db
      .select()
      .from(messages)
      .where(_eq(messages.conversationId, convId))
      .orderBy(_asc(messages.createdAt));
    return res.json(msgs);
  });

  app.post("/api/conversations/:id/messages", requireAuth, async (req, res) => {
    const user = req.user as User;
    const { db } = await import("./db");
    const { eq: _eq, and: _and } = await import("drizzle-orm");
    const convId = req.params.id as string;
    if (!convId) return res.status(400).json({ message: "Invalid id" });
    const [conv] = await db
      .select({ id: conversations.id })
      .from(conversations)
      .where(_and(_eq(conversations.id, convId), _eq(conversations.userId, user.id)))
      .limit(1);
    if (!conv) return res.status(404).json({ message: "Conversation not found" });
    const body = z.object({ role: z.enum(["user", "assistant"]), content: z.string().min(1) }).parse(req.body);
    const [msg] = await db.insert(messages).values({ conversationId: convId, role: body.role, content: body.content }).returning();
    return res.status(201).json(msg);
  });

  app.delete("/api/conversations/:id", requireAuth, async (req, res) => {
    const user = req.user as User;
    const { db } = await import("./db");
    const { eq: _eq, and: _and } = await import("drizzle-orm");
    const convId = req.params.id as string;
    if (!convId) return res.status(400).json({ message: "Invalid id" });
    const [conv] = await db
      .select({ id: conversations.id })
      .from(conversations)
      .where(_and(_eq(conversations.id, convId), _eq(conversations.userId, user.id)))
      .limit(1);
    if (!conv) return res.status(404).json({ message: "Conversation not found" });
    await db.delete(messages).where(_eq(messages.conversationId, convId));
    await db.delete(conversations).where(_eq(conversations.id, convId));
    return res.json({ message: "Conversation deleted" });
  });

  // ── Public brand logos (no auth) ──────────────────────────────────────
  const BRAND_DOMAINS: Record<string, string> = {
    openai: "openai.com",
    anthropic: "anthropic.com",
    google: "google.com",
    deepmind: "deepmind.google",
    mistral: "mistral.ai",
    "xai": "x.ai",
    "liquid ai": "liquid.ai",
    qwen: "alibaba.com",
    moonshot: "kimi.moonshot.cn",
    elevenlabs: "elevenlabs.io",
    minimax: "minimaxi.com",
    "stability ai": "stability.ai",
    meta: "meta.com",
    deepseek: "deepseek.com",
  };

  app.get("/api/benchmarks", async (_req, res) => {
    try {
      const response = await fetch(
        "https://datasets-server.huggingface.co/rows?dataset=open-llm-leaderboard%2Fresults&config=default&split=train",
        { headers: { Accept: "application/json" } },
      );
      if (!response.ok) throw new Error(`HF API error: ${response.status}`);

      const body = await response.json();
      const rows = body?.rows ?? [];

      const benchmarks = rows
        .map((r: any) => r.row)
        .filter((r: any) => r?.model && r?.average)
        .map((r: any) => ({
          model: r.model,
          provider: r.organization ?? null,
          average: r.average ?? null,
          mmlu_pro: r.mmlu_pro ?? null,
          gpqa: r.gpqa ?? null,
          musr: r.musr ?? null,
          math: r.math ?? null,
          humaneval: r.humaneval ?? null,
          ifeval: r.ifeval ?? null,
        }))
        .sort((a: any, b: any) => (b.average ?? 0) - (a.average ?? 0));

      res.json(benchmarks);
    } catch (err) {
      res.status(502).json({ message: "Failed to fetch benchmark data" });
    }
  });

  app.get("/api/brands", async (_req, res) => {
    try {
      const providers = await storage.listProviders();
      const dbLogos = new Map<string, string>();
      for (const p of providers) {
        if (p.logoUrl) {
          dbLogos.set(p.name.toLowerCase(), p.logoUrl);
          dbLogos.set(p.displayName.toLowerCase(), p.logoUrl);
        }
      }

      const brands = Object.entries(BRAND_DOMAINS).map(([name, domain]) => {
        const key = name.toLowerCase();
        const logoUrl = dbLogos.get(key) || `https://img.brandfetch.io/${domain}?w=128&h=128&fit=crop&c=1`;
        return { name: name.charAt(0).toUpperCase() + name.slice(1), logoUrl };
      });

      return res.json(brands);
    } catch (err) {
      return res.status(500).json({ message: "Failed to fetch brands" });
    }
  });

  return httpServer;
}
