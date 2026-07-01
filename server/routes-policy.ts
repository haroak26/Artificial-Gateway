import type { Express, Request, Response } from "express";
import { z } from "zod";
import * as yaml from "js-yaml";
import { storage } from "./storage";
import { accessTokenCreateSchema, keyTemplateCreateSchema } from "@shared/schema";

function requireAuth(req: Request, res: Response, next: Function) {
  if (!(req as any).isAuthenticated?.() || !(req as any).user) {
    return res.status(401).json({ message: "Not authenticated" });
  }
  next();
}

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
    res.status(403).json({ message: "Insufficient permissions" });
    return null;
  }
  return { workspace };
}

const policySchema = z.object({
  yaml: z.string().min(1),
});

const policyKeySchema = z.object({
  name: z.string().min(1).max(100),
  environment: z.enum(["development", "production"]).default("development"),
  models: z.array(z.string()).optional(),
  providers: z.array(z.string()).optional(),
  budget: z.object({
    hardCap: z.number().min(0).optional(),
    softCap: z.number().min(0).optional(),
  }).optional(),
  rotation: z.object({
    periodDays: z.number().int().min(1).max(365).optional(),
    graceDays: z.number().int().min(1).max(30).optional(),
  }).optional(),
  schedule: z.object({
    timeWindowStart: z.string().optional(),
    timeWindowEnd: z.string().optional(),
    timeWindowDays: z.number().int().min(0).max(127).optional(),
  }).optional(),
  members: z.array(z.object({
    userId: z.string(),
    hardCap: z.number().min(0).optional(),
    softCap: z.number().min(0).optional(),
  })).optional(),
});

export function registerPolicyRoutes(app: Express) {
  const policyRouter = (req: Request, res: Response, next: Function) => {
    const workspaceId = String(req.params.workspaceId || req.query.workspaceId || "");
    if (!workspaceId) return res.status(400).json({ message: "workspaceId required" });
    (req as any).workspaceId = workspaceId;
    next();
  };

  app.post("/api/workspaces/:workspaceId/policies/validate", requireAuth, async (req, res) => {
    try {
      const workspaceId = req.params.workspaceId as string;
      const access = await requireWorkspaceAccess(req, res, workspaceId, "admin");
      if (!access) return;
      const { yaml: yamlStr } = policySchema.parse(req.body);
      const parsed = yaml.load(yamlStr) as any;
      if (!parsed || !parsed.name) {
        return res.status(400).json({ message: "Invalid policy: name is required", valid: false });
      }
      const validated = policyKeySchema.parse(parsed);
      return res.json({ valid: true, parsed: validated });
    } catch (err: any) {
      if (err instanceof z.ZodError) return res.status(400).json({ valid: false, message: err.errors[0]?.message ?? "Invalid policy" });
      return res.status(400).json({ valid: false, message: err.message ?? "Failed to parse YAML" });
    }
  });

  app.post("/api/workspaces/:workspaceId/policies/apply", requireAuth, async (req, res) => {
    try {
      const workspaceId = req.params.workspaceId as string;
      const access = await requireWorkspaceAccess(req, res, workspaceId, "admin");
      if (!access) return;
      const { yaml: yamlStr } = policySchema.parse(req.body);
      const parsed = yaml.load(yamlStr) as any;
      const validated = policyKeySchema.parse(parsed);

      const apiBody: any = {
        name: validated.name,
        environment: validated.environment,
        allowedProviderIds: validated.providers,
        allowedModelIds: validated.models,
        softCap: validated.budget?.softCap ?? null,
        hardCap: validated.budget?.hardCap ?? null,
        timeWindowStart: validated.schedule?.timeWindowStart ?? null,
        timeWindowEnd: validated.schedule?.timeWindowEnd ?? null,
        timeWindowDays: validated.schedule?.timeWindowDays ?? null,
        rotationPeriodDays: validated.rotation?.periodDays ?? null,
        members: validated.members?.map((m) => ({
          userId: m.userId,
          hardCap: m.hardCap,
          softCap: m.softCap,
        })) ?? undefined,
      };

      const res2 = await fetch(`http://localhost:${process.env.PORT || 5000}/api/workspaces/${workspaceId}/api-keys`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Cookie": req.headers.cookie || "",
        },
        body: JSON.stringify(apiBody),
      });

      const result = await res2.json();
      return res.status(res2.status).json(result);
    } catch (err: any) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0]?.message ?? "Invalid policy" });
      return res.status(500).json({ message: err.message ?? "Failed to apply policy" });
    }
  });

  app.post("/api/workspaces/:workspaceId/policies/diff", requireAuth, async (req, res) => {
    try {
      const workspaceId = req.params.workspaceId as string;
      const access = await requireWorkspaceAccess(req, res, workspaceId, "admin");
      if (!access) return;
      const { yaml: yamlStr } = policySchema.parse(req.body);
      const parsed = yaml.load(yamlStr) as any;
      const validated = policyKeySchema.parse(parsed);

      const existingKeys = await storage.listApiKeys(workspaceId);
      const match = existingKeys.find((k) => k.name === validated.name && k.environment === validated.environment);

      const diff: { additions: any[]; modifications: any[]; deletions: any[] } = {
        additions: match ? [] : [{ name: validated.name, type: "access_token", environment: validated.environment }],
        modifications: match ? [{ name: validated.name, environment: validated.environment, changedFields: ["budget"] }] : [],
        deletions: [],
      };

      return res.json(diff);
    } catch (err: any) {
      return res.status(400).json({ message: err.message ?? "Failed to compute diff" });
    }
  });
}
