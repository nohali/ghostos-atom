import { Hono } from "hono";
import { serve } from "@hono/node-server";
import { createServer as createViteServer } from "vite";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import chokidar from "chokidar";
import { WebSocketServer, WebSocket } from "ws";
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
import type {
  GUIAction,
  SessionConfig,
  AgentLoopConfig,
  WSClientMessage,
  WSServerMessage,
} from "./src/types/gui-control";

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

  // ─── GUI Control API ───────────────────────────────────────────
  // Lazy-loaded GUIControlAtom (initialized on first API call)
  let guiControl: any = null;
  const getGUIControl = async () => {
    if (!guiControl) {
      const { GUIControlAtom } = await import("./src/core/gui/GUIControlAtom");
      guiControl = GUIControlAtom.getInstance();
    }
    return guiControl;
  };

  // API Key auth middleware for GUI routes
  const guiAuth = async (c: any, next: any) => {
    const authHeader = c.req.header("Authorization") || "";
    const apiKey = authHeader.replace("Bearer ", "").trim();

    if (!apiKey) {
      // Fall back to session auth
      const sessionId = lucia.readSessionCookie(c.req.header("Cookie") ?? "");
      if (!sessionId) {
        return c.json({ error: "Unauthorized. Provide API key or session cookie." }, 401);
      }
      const { session } = await lucia.validateSession(sessionId);
      if (!session) {
        return c.json({ error: "Invalid session" }, 401);
      }
    }
    // API key validation: accept any non-empty key for now
    // TODO: validate against stored API keys in database
    await next();
  };

  // POST /api/gui/sessions - Create a new AI agent session
  app.post("/api/gui/sessions", guiAuth, async (c) => {
    const ctrl = await getGUIControl();
    const body = await c.req.json().catch(() => ({}));
    const agentId = body.agentId || "anonymous";
    const config: Partial<SessionConfig> = body.config || {};

    try {
      const session = ctrl.createSession(agentId, config);
      logger.info({ sessionId: session.id, agentId }, "GUI session created");
      return c.json({ session });
    } catch (e: any) {
      return c.json({ error: e.message }, 400);
    }
  });

  // GET /api/gui/sessions - List all sessions
  app.get("/api/gui/sessions", guiAuth, async (c) => {
    const ctrl = await getGUIControl();
    return c.json({ sessions: ctrl.listSessions() });
  });

  // GET /api/gui/sessions/:id - Get session details
  app.get("/api/gui/sessions/:id", guiAuth, async (c) => {
    const ctrl = await getGUIControl();
    const session = ctrl.getSession(c.req.param("id"));
    if (!session) return c.json({ error: "Session not found" }, 404);
    return c.json({ session });
  });

  // DELETE /api/gui/sessions/:id - Terminate a session
  app.delete("/api/gui/sessions/:id", guiAuth, async (c) => {
    const ctrl = await getGUIControl();
    ctrl.terminateSession(c.req.param("id"));
    return c.json({ success: true });
  });

  // POST /api/gui/sessions/:id/action - Execute a GUI action
  app.post("/api/gui/sessions/:id/action", guiAuth, async (c) => {
    const ctrl = await getGUIControl();
    const sessionId = c.req.param("id");
    const body = await c.req.json();
    const action: GUIAction = body.action || body;

    if (!action || !action.type) {
      return c.json({ error: "Missing action.type" }, 400);
    }

    const result = await ctrl.executeAction(sessionId, action);
    return c.json({ result });
  });

  // POST /api/gui/sessions/:id/batch - Execute multiple actions
  app.post("/api/gui/sessions/:id/batch", guiAuth, async (c) => {
    const ctrl = await getGUIControl();
    const sessionId = c.req.param("id");
    const { actions } = await c.req.json();

    if (!Array.isArray(actions)) {
      return c.json({ error: "actions must be an array" }, 400);
    }

    const results = await ctrl.executeBatch(sessionId, actions);
    return c.json({
      results,
      totalDurationMs: results.reduce((sum: number, r: any) => sum + r.durationMs, 0),
    });
  });

  // GET /api/gui/sessions/:id/screen - Get current screen state
  app.get("/api/gui/sessions/:id/screen", guiAuth, async (c) => {
    const ctrl = await getGUIControl();
    const sessionId = c.req.param("id");
    const screen = await ctrl.getScreenState(sessionId);

    if (!screen) {
      return c.json({ error: "Unable to capture screen. Session invalid or bridge disconnected." }, 400);
    }

    return c.json({ screen });
  });

  // GET /api/gui/sessions/:id/elements - Get accessibility tree
  app.get("/api/gui/sessions/:id/elements", guiAuth, async (c) => {
    const ctrl = await getGUIControl();
    const sessionId = c.req.param("id");
    const windowId = c.req.query("windowId");
    const elements = await ctrl.getElements(sessionId, windowId);
    return c.json({ elements });
  });

  // POST /api/gui/sessions/:id/agent/start - Start agent loop
  app.post("/api/gui/sessions/:id/agent/start", guiAuth, async (c) => {
    const ctrl = await getGUIControl();
    const sessionId = c.req.param("id");
    const config: AgentLoopConfig = await c.req.json();

    if (!config.task || !config.provider) {
      return c.json({ error: "task and provider are required" }, 400);
    }

    try {
      const state = await ctrl.startAgentLoop(sessionId, {
        maxSteps: 20,
        screenshotBeforeAction: true,
        delayBetweenStepsMs: 500,
        ...config,
      });
      return c.json({ state });
    } catch (e: any) {
      return c.json({ error: e.message }, 400);
    }
  });

  // POST /api/gui/sessions/:id/agent/stop - Stop agent loop
  app.post("/api/gui/sessions/:id/agent/stop", guiAuth, async (c) => {
    const ctrl = await getGUIControl();
    ctrl.stopAgentLoop(c.req.param("id"));
    return c.json({ success: true });
  });

  // POST /api/gui/sessions/:id/agent/pause - Pause agent loop
  app.post("/api/gui/sessions/:id/agent/pause", guiAuth, async (c) => {
    const ctrl = await getGUIControl();
    ctrl.pauseAgentLoop(c.req.param("id"));
    return c.json({ success: true });
  });

  // POST /api/gui/sessions/:id/agent/resume - Resume agent loop
  app.post("/api/gui/sessions/:id/agent/resume", guiAuth, async (c) => {
    const ctrl = await getGUIControl();
    ctrl.resumeAgentLoop(c.req.param("id"));
    return c.json({ success: true });
  });

  // GET /api/gui/sessions/:id/agent/state - Get agent loop state
  app.get("/api/gui/sessions/:id/agent/state", guiAuth, async (c) => {
    const ctrl = await getGUIControl();
    const state = ctrl.getAgentLoopState(c.req.param("id"));
    if (!state) return c.json({ error: "No agent loop running" }, 404);
    return c.json({ state });
  });

  // POST /api/gui/sessions/:id/hitl/approve - Approve HITL gate
  app.post("/api/gui/sessions/:id/hitl/approve", guiAuth, async (c) => {
    const ctrl = await getGUIControl();
    ctrl.approveHITL(c.req.param("id"));
    return c.json({ success: true });
  });

  // POST /api/gui/sessions/:id/hitl/reject - Reject HITL gate
  app.post("/api/gui/sessions/:id/hitl/reject", guiAuth, async (c) => {
    const ctrl = await getGUIControl();
    const { reason } = await c.req.json().catch(() => ({ reason: undefined }));
    ctrl.rejectHITL(c.req.param("id"), reason);
    return c.json({ success: true });
  });

  // GET /api/gui/bridge/status - Check if browser bridge is connected
  app.get("/api/gui/bridge/status", guiAuth, async (c) => {
    const ctrl = await getGUIControl();
    return c.json({
      connected: ctrl.isBridgeConnected(),
      sessions: ctrl.listSessions().length,
    });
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

  const server = serve({
    fetch: app.fetch,
    port: PORT,
    hostname: "0.0.0.0"
  }, (info) => {
    logger.info(`Ghost OS v15 Hono Server running on http://localhost:${info.port}`);
  });

  // ─── WebSocket Server for GUI streaming ───────────────────────
  const wss = new WebSocketServer({ server: server as any, path: "/ws/gui" });

  wss.on("connection", async (ws: WebSocket, req) => {
    const url = new URL(req.url || "/", `http://localhost:${PORT}`);
    const sessionId = url.searchParams.get("sessionId");
    const apiKey = url.searchParams.get("apiKey");

    if (!sessionId) {
      ws.send(JSON.stringify({ type: "error", message: "Missing sessionId parameter" }));
      ws.close();
      return;
    }

    // Basic auth check
    if (!apiKey) {
      ws.send(JSON.stringify({ type: "error", message: "Missing apiKey parameter" }));
      ws.close();
      return;
    }

    const ctrl = await getGUIControl();
    const session = ctrl.getSession(sessionId);

    if (!session) {
      ws.send(JSON.stringify({ type: "error", message: "Session not found", code: "SESSION_NOT_FOUND" }));
      ws.close();
      return;
    }

    logger.info({ sessionId }, "WebSocket GUI client connected");

    // Register this WS client for session broadcasts
    const unregister = ctrl.registerWSClient(sessionId, (msg: WSServerMessage) => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify(msg));
      }
    });

    ws.on("message", async (data: Buffer) => {
      try {
        const msg: WSClientMessage = JSON.parse(data.toString());

        switch (msg.type) {
          case "ping":
            ws.send(JSON.stringify({ type: "pong" }));
            break;

          case "action": {
            const result = await ctrl.executeAction(sessionId, msg.payload);
            const response: WSServerMessage = {
              type: "action_result",
              result,
              requestId: msg.requestId,
            };
            ws.send(JSON.stringify(response));
            break;
          }

          case "agent_start": {
            const state = await ctrl.startAgentLoop(sessionId, msg.config);
            ws.send(JSON.stringify({ type: "agent_state", state }));
            break;
          }

          case "agent_stop":
            ctrl.stopAgentLoop(sessionId);
            break;

          case "agent_pause":
            ctrl.pauseAgentLoop(sessionId);
            break;

          case "agent_resume":
            ctrl.resumeAgentLoop(sessionId);
            break;

          case "hitl_approve":
            ctrl.approveHITL(sessionId);
            break;

          case "hitl_reject":
            ctrl.rejectHITL(sessionId, msg.reason);
            break;

          default:
            ws.send(JSON.stringify({
              type: "error",
              message: `Unknown message type: ${(msg as any).type}`,
            }));
        }
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        ws.send(JSON.stringify({ type: "error", message }));
      }
    });

    ws.on("close", () => {
      unregister();
      logger.info({ sessionId }, "WebSocket GUI client disconnected");
    });
  });

  logger.info("WebSocket GUI server ready on /ws/gui");
}

startServer();
