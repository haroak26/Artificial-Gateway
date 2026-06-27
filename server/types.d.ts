import type { User } from "@shared/schema";

declare global {
  namespace Express {
    interface User extends Omit<import("@shared/schema").User, never> {}
  }
}

declare module "express-session" {
  interface SessionData {
    oauthFlow?: {
      isNewUser: boolean;
      provider: "github";
    };
  }
}
