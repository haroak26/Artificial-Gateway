import { scrypt, randomBytes, timingSafeEqual } from "crypto";
import { promisify } from "util";
import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import { Strategy as OAuth2Strategy } from "passport-oauth2";
import { storage } from "./storage";
import type { User } from "@shared/schema";
import type { Request } from "express";

const scryptAsync = promisify(scrypt);

type GitHubProfile = {
  id: number;
  login: string;
  avatar_url?: string;
  name?: string;
  email?: string | null;
};

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  const buf = (await scryptAsync(password, salt, 64)) as Buffer;
  return `${buf.toString("hex")}.${salt}`;
}

export async function comparePasswords(supplied: string, stored: string): Promise<boolean> {
  if (!stored || !stored.includes(".")) return false;
  const [hashedPart, salt] = stored.split(".");
  if (!hashedPart || !salt) return false;
  const hashedBuf = Buffer.from(hashedPart, "hex");
  const suppliedBuf = (await scryptAsync(supplied, salt, 64)) as Buffer;
  return timingSafeEqual(hashedBuf, suppliedBuf);
}

export function setupAuth() {
  passport.use(
    new LocalStrategy(async (username, password, done) => {
      try {
        const normalized = username.trim().toLowerCase();
        const user =
          (await storage.getUserByEmail(normalized)) ??
          (await storage.getUserByUsername(username.trim()));
        if (!user) {
          return done(null, false, { message: "Invalid email/username or password" });
        }
        const valid = await comparePasswords(password, user.password);
        if (!valid) {
          return done(null, false, { message: "Invalid email/username or password" });
        }
        return done(null, user);
      } catch (err) {
        return done(err);
      }
    })
  );

  const githubClientId = process.env.GITHUB_CLIENT_ID;
  const githubClientSecret = process.env.GITHUB_CLIENT_SECRET;
  const replitDomain =
    process.env.REPLIT_DOMAINS?.split(",")[0]?.trim() ||
    process.env.REPLIT_DEV_DOMAIN?.trim() ||
    null;
  const githubCallbackUrl =
    process.env.GITHUB_CALLBACK_URL ||
    (replitDomain ? `https://${replitDomain}/auth/callback` : "/auth/callback");

  if (githubClientId && githubClientSecret) {
    passport.use(
      "github",
      new OAuth2Strategy(
        {
          authorizationURL: "https://github.com/login/oauth/authorize",
          tokenURL: "https://github.com/login/oauth/access_token",
          clientID: githubClientId,
          clientSecret: githubClientSecret,
          callbackURL: githubCallbackUrl,
          scope: ["read:user", "user:email"],
          passReqToCallback: true,
        },
        async (req: Request, accessToken, _refreshToken, _params, _profile, done) => {
          try {
            const profileRes = await fetch("https://api.github.com/user", {
              headers: {
                Authorization: `Bearer ${accessToken}`,
                Accept: "application/vnd.github+json",
                "User-Agent": "statfolio-auth",
              },
            });
            if (!profileRes.ok) {
              return done(new Error("Failed to fetch GitHub profile"));
            }
            const profile = (await profileRes.json()) as GitHubProfile;

            const email = profile.email ?? null;
            if (!email) {
              const emailRes = await fetch("https://api.github.com/user/emails", {
                headers: {
                  Authorization: `Bearer ${accessToken}`,
                  Accept: "application/vnd.github+json",
    "User-Agent": "artificial-gateway-auth",
                },
              });
              if (emailRes.ok) {
                const emails = (await emailRes.json()) as Array<{ email: string; primary: boolean; verified: boolean }>;
                const primary = emails.find((item) => item.primary && item.verified) ?? emails.find((item) => item.verified);
                if (primary?.email) {
                  profile.email = primary.email;
                }
              }
            }

            const oauthId = `github_${profile.id}`;
            let user = await storage.getUserByGoogleId(oauthId);
            if (user) {
              req.session.oauthFlow = { isNewUser: false, provider: "github" };
              return done(null, user);
            }

            const resolvedEmail = profile.email ?? `${profile.login}_${profile.id}@github.oauth`;
            user = await storage.getUserByEmail(resolvedEmail);
            if (user) {
              user = await storage.updateUser(user.id, {
                googleId: oauthId,
                avatarUrl: profile.avatar_url,
                displayName: profile.name ?? profile.login,
                emailVerified: true,
              });
              req.session.oauthFlow = { isNewUser: false, provider: "github" };
              return done(null, user);
            }

            const baseUsername = (profile.login || `github_${profile.id}`).replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 24) || `github_${profile.id}`;
            let username = baseUsername;
            let counter = 1;
            while (await storage.getUserByUsername(username)) {
              username = `${baseUsername}_${counter}`.slice(0, 32);
              counter += 1;
            }
            const unusablePassword = `oauth_${randomBytes(32).toString("hex")}`;
            const newUser = await storage.createUser({
              username,
              email: resolvedEmail,
              password: unusablePassword,
              displayName: profile.name ?? profile.login,
              avatarUrl: profile.avatar_url,
              googleId: oauthId,
              emailVerified: true,
            });
            req.session.oauthFlow = { isNewUser: true, provider: "github" };
            return done(null, newUser);
          } catch (err) {
            return done(err as Error);
          }
        }
      )
    );
  }

  passport.serializeUser((user: Express.User, done) => {
    done(null, (user as User).id);
  });

  passport.deserializeUser(async (id: number, done) => {
    try {
      const user = await storage.getUserById(id);
      done(null, user ?? false);
    } catch (err) {
      done(err);
    }
  });
}
