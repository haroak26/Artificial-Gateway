import type { Express, Request, Response } from "express";
import { z } from "zod";
import { storage } from "./storage";
import { slaPolicyCreateSchema, slaPolicyUpdateSchema } from "@shared/schema";
import { applySlaPolicy } from "./gateway/sla";
import type { SlaConstraintInput } from "./gateway/sla";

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

export function registerSlaRoutes(app: Express) {
  app.get("/api/workspaces/:workspaceId/sla-policies", requireAuth, async (req, res) => {
    const workspaceId = req.params.workspaceId as string;
    const access = await requireWorkspaceAccess(req, res, workspaceId, "admin");
    if (!access) return;
    const policies = await storage.listSlaPolicies(workspaceId);
    return res.json(policies);
  });

  app.post("/api/workspaces/:workspaceId/sla-policies", requireAuth, async (req, res) => {
    try {
      const workspaceId = req.params.workspaceId as string;
      const access = await requireWorkspaceAccess(req, res, workspaceId, "admin");
      if (!access) return;
      const input = slaPolicyCreateSchema.parse(req.body);
      const policy = await storage.createSlaPolicy(workspaceId, input);
      return res.status(201).json(policy);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0]?.message ?? "Invalid input" });
      return res.status(500).json({ message: "Failed to create SLA policy" });
    }
  });

  app.patch("/api/workspaces/:workspaceId/sla-policies/:policyId", requireAuth, async (req, res) => {
    try {
      const policyId = req.params.policyId as string;
      const workspaceId = req.params.workspaceId as string;
      const access = await requireWorkspaceAccess(req, res, workspaceId, "admin");
      if (!access) return;
      const input = slaPolicyUpdateSchema.parse(req.body);
      const policy = await storage.updateSlaPolicy(policyId, input);
      return res.json(policy);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0]?.message ?? "Invalid input" });
      return res.status(500).json({ message: "Failed to update SLA policy" });
    }
  });

  app.delete("/api/workspaces/:workspaceId/sla-policies/:policyId", requireAuth, async (req, res) => {
    const policyId = req.params.policyId as string;
    const workspaceId = req.params.workspaceId as string;
    const access = await requireWorkspaceAccess(req, res, workspaceId, "admin");
    if (!access) return;
    await storage.deleteSlaPolicy(policyId);
    return res.json({ message: "SLA policy deleted" });
  });

  app.post("/api/workspaces/:workspaceId/sla/simulate", requireAuth, async (req, res) => {
    try {
      const workspaceId = req.params.workspaceId as string;
      const access = await requireWorkspaceAccess(req, res, workspaceId, "admin");
      if (!access) return;

      const { policyId, modelName } = z.object({
        policyId: z.string().uuid(),
        modelName: z.string().optional(),
      }).parse(req.body);

      const policy = await storage.getSlaPolicy(policyId);
      if (!policy) return res.status(404).json({ message: "SLA policy not found" });

      const providers = await storage.listProviders();
      const models = await storage.listModels();

      const providerNames = new Map(providers.map((p) => [p.id, p.displayName]));
      const relevantModels = modelName
        ? models.filter((m) => m.modelId === modelName || m.displayName === modelName)
        : models;

      const slaInputs: SlaConstraintInput[] = providers
        .filter((p) => relevantModels.some((m) => m.providerId === p.id))
        .map((p) => {
          const m = relevantModels.find((md) => md.providerId === p.id);
          return {
            providerId: p.id,
            providerName: p.displayName,
            p50LatencyMs: 400 + Math.random() * 200,
            p99LatencyMs: 1200 + Math.random() * 800,
            errorRate: 0.001 + Math.random() * 0.01,
            costPerPromptToken: m?.pricingPrompt || 0,
            costPerCompletionToken: m?.pricingCompletion || 0,
          };
        });

      const slaConfig = {
        id: policy.id,
        priority: policy.priority as "cost" | "latency" | "reliability" | "balanced",
        constraints: policy.constraints as any,
        fallback: policy.fallback as "strict" | "relax" | "best_effort",
      };

      const result = applySlaPolicy(slaInputs, slaConfig, providerNames);
      return res.json(result);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0]?.message ?? "Invalid input" });
      return res.status(500).json({ message: "Simulation failed" });
    }
  });
}
