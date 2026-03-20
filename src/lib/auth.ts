// ── Session Store Migration Guide ─────────────────────────────────────────
// Current: BetterSqlite3Adapter (single-node, local file).
//
// For horizontal scaling (multi-node deployments), migrate to one of:
//   1. Turso/LibSQL — already in dependencies (@libsql/client).
//      Replace BetterSqlite3Adapter with a LibSQL adapter and point
//      TURSO_URL/TURSO_AUTH_TOKEN to a Turso database.
//   2. Redis — use a Redis session adapter for lowest-latency session
//      validation across nodes. Requires adding @lucia-auth/adapter-redis.
//
// Steps:
//   a) Install the target adapter package
//   b) Replace `adapter` below with the new adapter instance
//   c) Ensure session affinity or shared store is configured at the load
//      balancer level during the transition period
//   d) Test with `lucia.validateSession()` across multiple server instances
// ──────────────────────────────────────────────────────────────────────────

import { Lucia } from "lucia";
import { BetterSqlite3Adapter } from "@lucia-auth/adapter-sqlite";
import { db } from "./db";

const adapter = new BetterSqlite3Adapter(db, {
  user: "user",
  session: "session"
});

export const lucia = new Lucia(adapter, {
  sessionCookie: {
    attributes: {
      secure: process.env.NODE_ENV === "production",
      sameSite: "none" // Required for cross-origin iframe
    }
  },
  getUserAttributes: (attributes) => {
    return {
      email: attributes.email,
      name: attributes.name,
      role: attributes.role
    };
  }
});

declare module "lucia" {
  interface Register {
    Lucia: typeof lucia;
    DatabaseUserAttributes: {
      email: string;
      name: string;
      role: string;
    };
  }
}
