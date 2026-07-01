import { storage } from "../storage";
import { db } from "../db";
import { apiKeys } from "@shared/schema";
import { eq, and, isNull, lte, sql } from "drizzle-orm";
import { randomBytes } from "crypto";
import { sendKeyRotationEmail, sendKeyRotationWarningEmail } from "../email";

export async function checkAndRotateKeys() {
  const now = new Date();

  const keysDue = await db
    .select()
    .from(apiKeys)
    .where(
      and(
        sql`${apiKeys.rotationPeriodDays} IS NOT NULL`,
        sql`${apiKeys.replacedByKeyId} IS NULL`,
        sql`(${apiKeys.rotatedAt} IS NULL OR ${apiKeys.rotatedAt} + (${apiKeys.rotationPeriodDays} || ' days')::interval < ${now})`,
        sql`(${apiKeys.expiresAt} IS NULL OR ${apiKeys.expiresAt} > ${now})`,
      )
    );

  for (const oldKey of keysDue) {
    try {
      const rotationDays = oldKey.rotationPeriodDays!;
      const lastRotated = oldKey.rotatedAt || oldKey.createdAt;
      const daysSinceRotation = Math.floor((now.getTime() - lastRotated.getTime()) / (1000 * 60 * 60 * 24));
      const daysUntilDue = rotationDays - daysSinceRotation;

      // Send warning email 7 days before rotation
      if (daysUntilDue === 7 && oldKey.userId) {
        const user = await storage.getUserById(oldKey.userId);
        if (user) {
          await sendKeyRotationWarningEmail({
            email: user.email,
            keyName: oldKey.name,
            daysUntilRotation: 7,
          });
        }
        continue;
      }

      // Only rotate if due or past due
      if (daysUntilDue > 0) continue;

      // Create replacement key
      const { apiKey: newKey } = await storage.createApiKey(
        oldKey.workspaceId,
        oldKey.name,
        {
          groupId: oldKey.groupId ?? undefined,
          userId: oldKey.userId ?? undefined,
          environment: oldKey.environment ?? undefined,
          groupHardCap: oldKey.groupHardCap ?? undefined,
          groupSoftCap: oldKey.groupSoftCap ?? undefined,
          monthlySpendLimit: oldKey.monthlySpendLimit ?? undefined,
          rateLimitRpm: oldKey.rateLimitRpm ?? undefined,
          expiresAt: oldKey.expiresAt ?? undefined,
          timeWindowStart: oldKey.timeWindowStart ?? undefined,
          timeWindowEnd: oldKey.timeWindowEnd ?? undefined,
          timeWindowDays: oldKey.timeWindowDays ?? undefined,
          webhookUrl: oldKey.webhookUrl ?? undefined,
          webhookSecret: oldKey.webhookSecret ?? undefined,
          rotationPeriodDays: oldKey.rotationPeriodDays ?? undefined,
        },
      );

      await db.update(apiKeys)
        .set({ replacedByKeyId: newKey.id, rotatedAt: now })
        .where(eq(apiKeys.id, oldKey.id));

      // Sign JWT for new key
      const { signApiKeyJwt } = await import("../auth/jwt");
      const jwtRawKey = signApiKeyJwt({
        sub: newKey.id,
        ws: oldKey.workspaceId,
        uid: newKey.userId ?? undefined,
        gid: newKey.groupId ?? undefined,
        prm: {
          msl: newKey.monthlySpendLimit ?? undefined,
          ghc: newKey.groupHardCap ?? undefined,
        },
        env: newKey.environment ?? undefined,
      });

      if (oldKey.userId) {
        const user = await storage.getUserById(oldKey.userId);
        if (user) {
          await sendKeyRotationEmail({
            email: user.email,
            keyName: oldKey.name,
            newKeyRaw: jwtRawKey,
            graceDays: 7,
          });
        }
      }

      console.log(`[rotation] Rotated key ${oldKey.id} -> ${newKey.id} (${oldKey.name})`);
    } catch (err) {
      console.error(`[rotation] Failed to rotate key ${oldKey.id}:`, err);
    }
  }

  return keysDue.length;
}

export function startRotationScheduler(intervalMs = 60 * 60 * 1000) {
  console.log("[rotation] Scheduler started (interval:", intervalMs, "ms)");
  checkAndRotateKeys().catch(() => {});
  const timer = setInterval(() => {
    checkAndRotateKeys().catch((err) => console.error("[rotation] Scheduler error:", err));
  }, intervalMs);
  timer.unref();
  return timer;
}
