import type { Express, Request, Response } from "express";
import { z } from "zod";
import { storage } from "./storage";
import { db } from "./db";
import { selfHostedInstances } from "@shared/schema";
import { eq, and } from "drizzle-orm";
import { randomBytes } from "crypto";
import { readFileSync } from "fs";
import { join } from "path";

let APP_VERSION = "0.0.0";
try {
  APP_VERSION = JSON.parse(readFileSync(join(process.cwd(), "package.json"), "utf-8")).version || "0.0.0";
} catch {}

type Role = "owner" | "admin" | "member";
const ROLE_HIERARCHY: Record<Role, number> = { owner: 3, admin: 2, member: 1 };

async function requireWorkspaceAccess(req: Request, res: Response, workspaceId: string, minRole: Role) {
  const user = (req as any).user as any;
  if (!workspaceId) { res.status(400).json({ message: "Invalid workspace id" }); return null; }
  const workspace = await storage.getWorkspaceById(workspaceId);
  if (!workspace) { res.status(404).json({ message: "Workspace not found" }); return null; }
  if (workspace.ownerId === user.id) return { workspace };
  const member = await storage.getWorkspaceMember(workspaceId, user.id);
  if (!member || ROLE_HIERARCHY[member.role as Role] < ROLE_HIERARCHY[minRole]) {
    res.status(403).json({ message: "Insufficient permissions" }); return null;
  }
  return { workspace };
}

function requireAuth(req: Request, res: Response, next: Function) {
  if (!(req as any).isAuthenticated?.() || !(req as any).user) {
    return res.status(401).json({ message: "Not authenticated" });
  }
  next();
}

export function registerDeploymentRoutes(app: Express) {
  // ── Provider Key Test ────────────────────────────────────────────────────
  app.post("/api/workspaces/:workspaceId/providers/:providerId/test", requireAuth, async (req, res) => {
    try {
      const workspaceId = req.params.workspaceId as string;
      const providerId = req.params.providerId as string;
      const access = await requireWorkspaceAccess(req, res, workspaceId, "admin");
      if (!access) return;

      const provider = await storage.getProviderById(providerId);
      if (!provider) return res.status(404).json({ message: "Provider not found" });

      const modelId = req.body.modelId || "gpt-4o-mini";
      const start = Date.now();

      const testRes = await fetch(`${provider.baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${provider.apiKey}`,
        },
        body: JSON.stringify({
          model: modelId,
          messages: [{ role: "user", content: "hi" }],
          max_tokens: 1,
        }),
      });

      const latencyMs = Date.now() - start;
      const body = await testRes.json().catch(() => ({}));

      return res.json({
        success: testRes.ok,
        status: testRes.status,
        latencyMs,
        model: modelId,
        error: testRes.ok ? null : (body as any)?.error?.message || (body as any)?.message || "Unknown error",
      });
    } catch (err: any) {
      return res.json({ success: false, status: 0, latencyMs: 0, error: err.message });
    }
  });

  // ── License Info ─────────────────────────────────────────────────────────
  app.get("/api/license", async (_req, res) => {
    const { getLicenseInfo } = await import("./auth/license");
    return res.json(getLicenseInfo());
  });

  // ── Self-Hosted Instances ────────────────────────────────────────────────
  app.get("/api/workspaces/:workspaceId/instances", requireAuth, async (req, res) => {
    const workspaceId = req.params.workspaceId as string;
    const access = await requireWorkspaceAccess(req, res, workspaceId, "admin");
    if (!access) return;
    const instances = await db.select().from(selfHostedInstances)
      .where(eq(selfHostedInstances.workspaceId, workspaceId))
      .orderBy(selfHostedInstances.createdAt);
    return res.json(instances);
  });

  app.post("/api/workspaces/:workspaceId/instances", requireAuth, async (req, res) => {
    try {
      const workspaceId = req.params.workspaceId as string;
      const access = await requireWorkspaceAccess(req, res, workspaceId, "admin");
      if (!access) return;
      const { name, baseUrl } = z.object({ name: z.string().min(1), baseUrl: z.string() }).parse(req.body);
      const [instance] = await db.insert(selfHostedInstances).values({ workspaceId, name, baseUrl }).returning();
      return res.status(201).json(instance);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0]?.message ?? "Invalid input" });
      return res.status(500).json({ message: "Failed to register instance" });
    }
  });

  app.delete("/api/workspaces/:workspaceId/instances/:instanceId", requireAuth, async (req, res) => {
    const workspaceId = req.params.workspaceId as string;
    const instanceId = req.params.instanceId as string;
    const access = await requireWorkspaceAccess(req, res, workspaceId, "admin");
    if (!access) return;
    await db.delete(selfHostedInstances)
      .where(and(eq(selfHostedInstances.id, instanceId), eq(selfHostedInstances.workspaceId, workspaceId)));
    return res.json({ message: "Instance removed" });
  });

  // ── Instance Info (for phone-home) ──────────────────────────────────────
  app.get("/api/instance/info", async (_req, res) => {
    return res.json({
      instanceId: process.env.INSTANCE_ID || "local",
      version: APP_VERSION,
      deploymentType: process.env.DEPLOYMENT_TYPE || "docker",
    });
  });
}
