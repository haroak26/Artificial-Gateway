import type { Request, Response, NextFunction } from "express";
import { storage } from "../storage";

const rpmCounters = new Map<string, { count: number; resetAt: number }>();
const MONTHLY_COUNTERS = new Map<string, { spent: number; month: number }>();

function getClientIp(req: Request): string {
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string") return forwarded.split(",")[0].trim();
  return req.socket.remoteAddress ?? "unknown";
}

export async function checkKeyRateLimit(req: Request, res: Response, next: NextFunction): Promise<void> {
  const keyHash = (req as any).keyHash as string | undefined;
  if (!keyHash) return next();

  const key = await storage.getFullApiKeyByHash(keyHash);
  if (!key) return next();

  const limit = key.rateLimitRpm;
  if (!limit || limit <= 0) return next();

  const now = Date.now();
  const windowKey = `${keyHash}:${Math.floor(now / 60000)}`;
  const counter = rpmCounters.get(windowKey);

  if (!counter || now > counter.resetAt) {
    rpmCounters.set(windowKey, { count: 1, resetAt: now + 60000 });
    return next();
  }

  if (counter.count >= limit) {
    res.status(429).json({
      error: {
        message: `Rate limit exceeded. Max ${limit} requests per minute.`,
        type: "rate_limit_error",
      },
    });
    return;
  }

  counter.count++;
  next();
}

export async function checkSpendQuota(req: Request, res: Response, next: NextFunction): Promise<void> {
  const keyHash = (req as any).keyHash as string | undefined;
  if (!keyHash) return next();

  const key = await storage.getFullApiKeyByHash(keyHash);
  if (!key) return next();

  const limit = key.monthlySpendLimit;
  if (!limit || limit <= 0) return next();

  const now = new Date();
  const monthKey = `${keyHash}:${now.getFullYear()}-${now.getMonth()}`;
  const counter = MONTHLY_COUNTERS.get(monthKey);

  const spent = counter?.month === now.getMonth() ? counter.spent : await storage.getMonthlySpend(key.workspaceId);

  if (!counter || counter.month !== now.getMonth()) {
    MONTHLY_COUNTERS.set(monthKey, { spent, month: now.getMonth() });
  }

  if (spent >= limit) {
    res.status(429).json({
      error: {
        message: `Monthly spend limit of $${limit.toFixed(2)} exceeded. Current spend: $${spent.toFixed(2)}.`,
        type: "quota_error",
      },
    });
    return;
  }

  next();
}

export function checkIpAllowlist(req: Request, res: Response, next: NextFunction): void {
  const keyHash = (req as any).keyHash as string | undefined;
  (async () => {
    if (!keyHash) return next();
    const key = await storage.getFullApiKeyByHash(keyHash);
    if (!key) return next();
    const allowed = key.allowedIps as string[] | null;
    if (!allowed || allowed.length === 0) return next();
    const clientIp = getClientIp(req);
    if (allowed.includes(clientIp)) return next();
    res.status(403).json({
      error: {
        message: `IP ${clientIp} not allowed. Configured allowlist: ${allowed.join(", ")}`,
        type: "ip_restricted",
      },
    });
  })();
}
