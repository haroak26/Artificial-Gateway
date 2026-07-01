import jwt, { type JwtPayload } from "jsonwebtoken";
import { readFileSync, existsSync } from "fs";
import { join } from "path";

const PUBLIC_KEY_PATH = join(process.cwd(), "server/auth/license.pub.pem");

type LicensePayload = {
  customer: string;
  plan: "community" | "enterprise";
  features: string[];
  seats: number;
  exp: number;
};

let cachedLicense: LicensePayload | null = null;

function loadPublicKey(): string | null {
  if (existsSync(PUBLIC_KEY_PATH)) {
    return readFileSync(PUBLIC_KEY_PATH, "utf-8");
  }
  return null;
}

export function validateLicense(licenseKey: string): LicensePayload | null {
  try {
    const pubKey = loadPublicKey();
    if (!pubKey) return null;
    const decoded = jwt.verify(licenseKey, pubKey, {
      algorithms: ["RS256"],
      issuer: "artificial-gateway-licensing",
    }) as LicensePayload & JwtPayload;
    const payload: LicensePayload = {
      customer: decoded.customer,
      plan: decoded.plan || "community",
      features: decoded.features || [],
      seats: decoded.seats || 5,
      exp: decoded.exp || 0,
    };
    cachedLicense = payload;
    return payload;
  } catch {
    return null;
  }
}

export function getLicense(): LicensePayload | null {
  if (cachedLicense) return cachedLicense;
  const envKey = process.env.LICENSE_KEY;
  if (envKey) {
    const result = validateLicense(envKey);
    if (result) cachedLicense = result;
    return result;
  }
  return null;
}

export function isFeatureEnabled(feature: string): boolean {
  const license = getLicense();
  if (!license) return true;
  if (license.plan === "enterprise") return license.features.includes(feature);
  return true;
}

export function isEnterpriseLicense(): boolean {
  const license = getLicense();
  if (!license) return false;
  return license.plan === "enterprise";
}

export function getLicenseInfo() {
  const license = getLicense();
  if (!license) {
    return { plan: "community", features: [], seats: Infinity, expiresAt: null };
  }
  return {
    plan: license.plan,
    features: license.features,
    seats: license.seats,
    expiresAt: new Date(license.exp * 1000).toISOString(),
    customer: license.customer,
  };
}
