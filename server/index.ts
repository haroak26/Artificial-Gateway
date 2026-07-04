import express, { type Request, Response, NextFunction } from "express";
import session from "express-session";
import passport from "passport";
import MemoryStore from "memorystore";
import connectPgSimple from "connect-pg-simple";
import { registerRoutes } from "./routes";
import { serveStatic } from "./static";
import { createServer } from "http";
import { setupAuth } from "./auth";
import { pool, db } from "./db";
import { lt } from "drizzle-orm";
import { semanticCache } from "@shared/schema";

const app = express();
const httpServer = createServer(app);

const trustProxySetting = process.env.TRUST_PROXY ?? "1";
app.set("trust proxy", trustProxySetting);

app.use((_req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "SAMEORIGIN");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "geolocation=()");
  next();
});

const corsOrigin = process.env.CORS_ORIGIN;

if (corsOrigin) {
  app.use((req, res, next) => {
    res.setHeader("Access-Control-Allow-Origin", corsOrigin);
    res.setHeader("Access-Control-Allow-Credentials", "true");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
    if (req.method === "OPTIONS") {
      return res.sendStatus(204);
    }
    next();
  });
}

declare module "http" {
  interface IncomingMessage {
    rawBody: unknown;
  }
}

const MemStore = MemoryStore(session);

const sessionStore = process.env.NODE_ENV === "production"
  ? new (connectPgSimple(session))({ pool, createTableIfMissing: true })
  : new MemStore({ checkPeriod: 86400000 });

app.use(express.json({
  verify: (req, _res, buf) => {
    req.rawBody = buf;
  },
}));

app.use(express.urlencoded({ extended: false }));

const sessionSecret = process.env.SESSION_SECRET;
if (!sessionSecret && process.env.NODE_ENV === "production") {
  throw new Error("SESSION_SECRET environment variable must be set in production");
}
app.use(
  session({
    secret: sessionSecret || "dev-secret-change-in-production",
    resave: false,
    saveUninitialized: false,
    cookie: {
      secure: process.env.NODE_ENV === "production",
      httpOnly: true,
      sameSite: corsOrigin ? "none" : "lax",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    },
    store: sessionStore,
  })
);

setupAuth();
app.use(passport.initialize());
app.use(passport.session());

export function log(message: string, source = "express") {
  const formattedTime = new Date().toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });
  console.log(`${formattedTime} [${source}] ${message}`);
}

app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;

  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path.startsWith("/api")) {
      log(`${req.method} ${path} ${res.statusCode} in ${duration}ms`);
    }
  });

  next();
});

(async () => {
  await registerRoutes(httpServer, app);

  // Mount policy-as-code routes
  const { registerPolicyRoutes } = await import("./routes-policy");
  registerPolicyRoutes(app);

  // Mount SLA routes
  const { registerSlaRoutes } = await import("./routes-sla");
  registerSlaRoutes(app);

  // Mount deployment routes
  const { registerDeploymentRoutes } = await import("./routes-deployment");
  registerDeploymentRoutes(app);

  // Start key rotation scheduler
  const { startRotationScheduler } = await import("./jobs/key-rotation");
  startRotationScheduler();

  // Start anomaly detection scheduler
  const { startAnomalyDetectionScheduler } = await import("./jobs/anomaly-detection");
  startAnomalyDetectionScheduler();

  pool.query("CREATE EXTENSION IF NOT EXISTS vector").catch((err: Error) => {
    console.error("[startup] Failed to create vector extension (pgvector may not be installed):", err.message);
  });
  setInterval(async () => {
    try {
      await db.delete(semanticCache).where(lt(semanticCache.expiresAt, new Date()));
    } catch (err) {
      console.error("[cache] cleanup error:", err);
    }
  }, 5 * 60 * 1000).unref();

  app.use((err: any, _req: Request, res: Response, next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";
    console.error("Internal Server Error:", err);
    if (res.headersSent) return next(err);
    return res.status(status).json({ message });
  });

  if (process.env.NODE_ENV === "production") {
    if (!corsOrigin) {
      serveStatic(app);
    }
  } else {
    const { setupVite } = await import("./vite");
    await setupVite(httpServer, app);
  }

  const port = parseInt(process.env.PORT || "5000", 10);
  httpServer.on("error", (err: NodeJS.ErrnoException) => {
    if (err.code === "EADDRINUSE") {
      console.error(`[startup] Port ${port} already in use`);
    } else {
      console.error("[startup] Server error:", err);
    }
    process.exit(1);
  });
  httpServer.listen(
    {
      port,
      host: "0.0.0.0",
      reusePort: true,
    },
    () => {
      log(`serving on port ${port}`);
    },
  );
})().catch((err) => {
  console.error("[startup] Fatal startup error:", err);
  process.exit(1);
});
