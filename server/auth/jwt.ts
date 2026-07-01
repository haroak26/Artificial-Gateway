import jwt, { type JwtPayload, type SignOptions } from "jsonwebtoken";
import { randomBytes, generateKeyPairSync, createPublicKey } from "crypto";
import { readFileSync, writeFileSync, existsSync } from "fs";
import { join } from "path";

export type ApiKeyJwtPayload = {
  sub: string;
  ws: string;
  uid?: string;
  gid?: string;
  prm?: { rpm?: number; msl?: number; ghc?: number };
  mod?: string[];
  prv?: string[];
  env?: string;
};

const JWKS_PATH = join(process.cwd(), "server/auth/jwks.json");
const JWT_ISS = "artificial-gateway";
const JWT_EXP_SECS = 7 * 24 * 60 * 60;

let cachedPrivateKey: string | null = null;
let cachedPublicKey: string | null = null;
let cachedKeyId: string | null = null;

function getKeyPair(): { privateKey: string; publicKey: string; keyId: string } {
  if (cachedPrivateKey && cachedPublicKey && cachedKeyId) {
    return { privateKey: cachedPrivateKey, publicKey: cachedPublicKey, keyId: cachedKeyId };
  }

  const envKey = process.env.JWT_PRIVATE_KEY;
  if (envKey) {
    cachedPrivateKey = envKey;
    const pair = generateKeyPairSync("rsa", {
      modulusLength: 2048,
      publicKeyEncoding: { type: "spki", format: "pem" },
      privateKeyEncoding: { type: "pkcs8", format: "pem" },
    });
    cachedPublicKey = pair.publicKey;
    cachedKeyId = "key-v1";
  } else {
    const pair = generateKeyPairSync("rsa", {
      modulusLength: 2048,
      publicKeyEncoding: { type: "spki", format: "pem" },
      privateKeyEncoding: { type: "pkcs8", format: "pem" },
    });
    cachedPrivateKey = pair.privateKey;
    cachedPublicKey = pair.publicKey;
    cachedKeyId = "key-v1";
    const jwk = pemToJWK(cachedPublicKey, cachedKeyId);
    writeFileSync(JWKS_PATH, JSON.stringify({ keys: [jwk] }, null, 2));
    console.log("[jwt] Generated RSA key pair and saved JWKS to", JWKS_PATH);
  }

  return { privateKey: cachedPrivateKey!, publicKey: cachedPublicKey!, keyId: cachedKeyId! };
}

function pemToJWK(pem: string, kid: string): any {
  const key = createPublicKey(pem);
  const jwk = key.export({ format: "jwk" }) as any;
  jwk.alg = "RS256";
  jwk.kid = kid;
  jwk.use = "sig";
  return jwk;
}

export function getJwks(): { keys: any[] } {
  if (existsSync(JWKS_PATH)) {
    return JSON.parse(readFileSync(JWKS_PATH, "utf-8"));
  }
  const { publicKey, keyId } = getKeyPair();
  const jwk = pemToJWK(publicKey, keyId);
  return { keys: [jwk] };
}

export function signApiKeyJwt(payload: ApiKeyJwtPayload): string {
  const { privateKey, keyId } = getKeyPair();
  const options: SignOptions = {
    algorithm: "RS256",
    expiresIn: JWT_EXP_SECS,
    issuer: JWT_ISS,
    keyid: keyId,
    jwtid: randomBytes(16).toString("hex"),
  };
  return jwt.sign(payload, privateKey, options);
}

export function verifyApiKeyJwt(token: string): { payload: ApiKeyJwtPayload & JwtPayload; jti: string } | null {
  try {
    const cleanToken = token.startsWith("sk-ag-") ? token.slice(6) : token;
    const { publicKey } = getKeyPair();
    const decoded = jwt.verify(cleanToken, publicKey, {
      algorithms: ["RS256"],
      issuer: JWT_ISS,
    }) as ApiKeyJwtPayload & JwtPayload;
    return { payload: decoded, jti: decoded.jti || "" };
  } catch {
    return null;
  }
}
