import { Hono } from "hono";
import { serve } from "@hono/node-server";
import { createServer as createViteServer } from "vite";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import chokidar from "chokidar";
import { lucia } from "./src/lib/auth";
import { db } from "./src/lib/db";
import { env } from "./src/core/env";
import { logger } from "./src/core/logger";
import { generateId } from "lucia";
import { Argon2id } from "oslo/password";
import { ManifestValidator } from "./src/core/manifest/Validator";
import { ManifestIntegrity } from "./src/core/manifest/Integrity";
import { ManifestPaths } from "./src/core/manifest/ManifestPaths";
import yaml from "js-yaml";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = new Hono();
  const PORT = env.PORT;

  // Logger Middleware
  app.use("*", async (c, next) => {
    const start = Date.now();
    await next();
    const ms = Date.now() - start;
    logger.info({
      method: c.req.method,
      url: c.req.url,
      status: c.res.status,
      duration: `${ms}ms`,
    });
  });

  // Manifest Watcher (Quick Win #2)
  if (process.env.NODE_ENV !== "production") {
    const watcher = chokidar.watch(ManifestPaths.CONFIG_DIR, {
      ignored: /(^|[\/\\])\../,
      persistent: true
    });

    watcher.on("change", (filePath) => {
      if (filePath.endsWith(".yaml") || filePath.endsWith(".yml")) {
        logger.debug(`[Manifest Watcher] File changed: ${filePath}`);
        try {
          const content = fs.readFileSync(filePath, "utf8");
          
          // Verify lock (Phase 1: Manifest Lock System)
          if (!ManifestIntegrity.verifyLock(filePath, content)) {
            logger.error({ filePath }, "❌ Manifest integrity check failed. Unauthorized change detected.");
            return;
          }

          const manifest = yaml.load(content);
          const result = ManifestValidator.validate(manifest);
          if (!result.valid) {
            logger.error({ filePath, errors: result.errors }, "❌ Validation failed for manifest");
          } else {
            logger.info(`✅ Validation passed for ${filePath}`);
          }
        } catch (e) {
          logger.error({ filePath, error: e }, "❌ Error reading/parsing manifest");
        }
      }
    });
  }

  // Rate Limiter for Auth (Phase 1)
  const authRateLimit = new Map<string, { count: number; reset: number }>();
  const AUTH_LIMIT = 10; // 10 requests
  const AUTH_WINDOW = 60 * 1000; // per 1 minute

  const rateLimiter = async (c: any, next: any) => {
    const ip = c.req.header("x-forwarded-for") || "unknown";
    const now = Date.now();
    const record = authRateLimit.get(ip);

    if (record && now < record.reset) {
      if (record.count >= AUTH_LIMIT) {
        return c.json({ message: "Trop de tentatives. Veuillez patienter." }, 429);
      }
      record.count++;
    } else {
      authRateLimit.set(ip, { count: 1, reset: now + AUTH_WINDOW });
    }
    await next();
  };

  // API Routes
  app.get("/api/health", (c) => {
    return c.json({ status: "ok", version: "15.0-atomic", engine: "hono" });
  });

  // Authentication Routes
  app.post("/api/auth/signup", rateLimiter, async (c) => {
    const { email, password, name } = await c.req.json();
    if (!email || !password || !name) {
      return c.json({ message: "Champs manquants" }, 400);
    }

    const passwordHash = await new Argon2id().hash(password);
    const userId = generateId(15);

    try {
      await db.execute({
        sql: "INSERT INTO user (id, email, password_hash, name, role) VALUES (?, ?, ?, ?, ?)",
        args: [userId, email, passwordHash, name, "user"]
      });

      const session = await lucia.createSession(userId, {});
      const sessionCookie = lucia.createSessionCookie(session.id);
      c.header("Set-Cookie", sessionCookie.serialize(), { append: true });
      
      return c.json({ 
        success: true, 
        user: { id: userId, email, name, role: "user" } 
      });
    } catch (e) {
      logger.error(e, "Signup error");
      return c.json({ message: "Email déjà utilisé" }, 400);
    }
  });

  app.post("/api/auth/login", rateLimiter, async (c) => {
    const { email, password } = await c.req.json();
    if (!email || !password) {
      return c.json({ message: "Champs manquants" }, 400);
    }

    const userResult = await db.execute({
      sql: "SELECT * FROM user WHERE email = ?",
      args: [email]
    });
    const user = userResult.rows[0] as any;
    
    if (!user) {
      return c.json({ message: "Identifiants invalides" }, 400);
    }

    const validPassword = await new Argon2id().verify(user.password_hash, password);
    if (!validPassword) {
      return c.json({ message: "Identifiants invalides" }, 400);
    }

    const session = await lucia.createSession(user.id, {});
    const sessionCookie = lucia.createSessionCookie(session.id);
    c.header("Set-Cookie", sessionCookie.serialize(), { append: true });

    return c.json({ 
      success: true, 
      user: { 
        id: user.id, 
        email: user.email, 
        name: user.name,
        role: user.role 
      }
    });
  });

  app.post("/api/auth/logout", async (c) => {
    const sessionId = lucia.readSessionCookie(c.req.header("Cookie") ?? "");
    if (sessionId) {
      await lucia.invalidateSession(sessionId);
    }
    const sessionCookie = lucia.createBlankSessionCookie();
    c.header("Set-Cookie", sessionCookie.serialize(), { append: true });
    return c.json({ success: true });
  });

  app.get("/api/auth/me", async (c) => {
    const sessionId = lucia.readSessionCookie(c.req.header("Cookie") ?? "");
    if (!sessionId) {
      return c.json({ user: null }, 401);
    }

    const { session, user } = await lucia.validateSession(sessionId);
    if (!session) {
      const sessionCookie = lucia.createBlankSessionCookie();
      c.header("Set-Cookie", sessionCookie.serialize(), { append: true });
      return c.json({ user: null }, 401);
    }

    if (session.fresh) {
      const sessionCookie = lucia.createSessionCookie(session.id);
      c.header("Set-Cookie", sessionCookie.serialize(), { append: true });
    }

    return c.json({ user });
  });

  // Sync Endpoints (cr-sqlite simulation)
  app.post("/api/sync/push", async (c) => {
    const sessionId = lucia.readSessionCookie(c.req.header("Cookie") ?? "");
    if (!sessionId) return c.json({ message: "Unauthorized" }, 401);
    
    const { changes } = await c.req.json();
    // Simulate processing changes
    logger.info(`Sync push received: ${changes.length} changes`);
    return c.json({ success: true, timestamp: Date.now() });
  });

  app.get("/api/sync/pull", async (c) => {
    const sessionId = lucia.readSessionCookie(c.req.header("Cookie") ?? "");
    if (!sessionId) return c.json({ message: "Unauthorized" }, 401);
    
    const lastTimestamp = c.req.query("since") || "0";
    // Simulate pulling changes
    return c.json({ changes: [], timestamp: Date.now() });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    
    // Use Hono's middleware to wrap Vite's middleware
    app.all("*", async (c) => {
      const env = c.env as any;
      if (!env || !env.incoming || !env.outgoing) {
        return c.notFound();
      }
      await new Promise<void>((resolve) => {
        vite.middlewares(env.incoming, env.outgoing, () => {
          resolve();
        });
      });
      return c.notFound();
    });
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    // In production, serve static files
    // Hono serveStatic can be used here
  }

  serve({
    fetch: app.fetch,
    port: PORT,
    hostname: "0.0.0.0"
  }, (info) => {
    logger.info(`Ghost OS v15 Hono Server running on http://localhost:${info.port}`);
  });
}

startServer();
