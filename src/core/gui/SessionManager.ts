/**
 * SessionManager - AI agent session management with isolation
 *
 * Manages concurrent AI agent sessions, each with its own state context.
 * Provides rate limiting, TTL, and action queueing per session.
 */

import type {
  GUISession,
  SessionConfig,
  SessionStatus,
  AgentMode,
  Viewport,
  GUIAction,
  DEFAULT_SESSION_CONFIG,
} from '../../types/gui-control';

export class SessionManager {
  private static instance: SessionManager;
  private sessions = new Map<string, ManagedSession>();
  private maxConcurrentSessions = 10;
  private cleanupInterval: ReturnType<typeof setInterval> | null = null;

  static getInstance(): SessionManager {
    if (!SessionManager.instance) {
      SessionManager.instance = new SessionManager();
    }
    return SessionManager.instance;
  }

  constructor() {
    // Cleanup expired sessions every 60s
    this.cleanupInterval = setInterval(() => this.cleanup(), 60_000);
  }

  /**
   * Create a new AI agent session.
   */
  createSession(agentId: string, config: Partial<SessionConfig> = {}): GUISession {
    if (this.sessions.size >= this.maxConcurrentSessions) {
      throw new Error(`Maximum concurrent sessions reached (${this.maxConcurrentSessions})`);
    }

    const sessionId = this.generateSessionId();
    const now = Date.now();

    const fullConfig: SessionConfig = {
      viewport: config.viewport || { width: 1280, height: 720 },
      mode: config.mode || 'step_by_step',
      screenshotQuality: config.screenshotQuality ?? 0.8,
      autoScreenshotAfterAction: config.autoScreenshotAfterAction ?? true,
      maxActionsPerMinute: config.maxActionsPerMinute ?? 60,
      hitlEnabled: config.hitlEnabled ?? true,
      ttlMs: config.ttlMs ?? 30 * 60 * 1000,
      provider: config.provider,
      task: config.task,
      maxSteps: config.maxSteps,
    };

    const session: GUISession = {
      id: sessionId,
      agentId,
      createdAt: now,
      lastActivityAt: now,
      viewport: fullConfig.viewport,
      status: 'active',
      mode: fullConfig.mode,
      config: fullConfig,
    };

    this.sessions.set(sessionId, {
      session,
      actionQueue: [],
      actionTimestamps: [],
      isProcessing: false,
    });

    return session;
  }

  /**
   * Get session by ID.
   */
  getSession(sessionId: string): GUISession | null {
    const managed = this.sessions.get(sessionId);
    return managed?.session || null;
  }

  /**
   * List all active sessions.
   */
  listSessions(): GUISession[] {
    return Array.from(this.sessions.values()).map((m) => m.session);
  }

  /**
   * Update session status.
   */
  updateStatus(sessionId: string, status: SessionStatus): void {
    const managed = this.sessions.get(sessionId);
    if (!managed) throw new Error(`Session not found: ${sessionId}`);
    managed.session.status = status;
    managed.session.lastActivityAt = Date.now();
  }

  /**
   * Terminate and remove a session.
   */
  terminateSession(sessionId: string): void {
    const managed = this.sessions.get(sessionId);
    if (managed) {
      managed.session.status = 'terminated';
      managed.actionQueue = [];
      this.sessions.delete(sessionId);
    }
  }

  /**
   * Check if an action is allowed (rate limiting).
   */
  canPerformAction(sessionId: string): { allowed: boolean; retryAfterMs?: number } {
    const managed = this.sessions.get(sessionId);
    if (!managed) return { allowed: false };

    const { session, actionTimestamps } = managed;
    if (session.status !== 'active') return { allowed: false };

    const now = Date.now();
    const windowMs = 60_000;
    const maxActions = session.config.maxActionsPerMinute;

    // Remove timestamps older than 1 minute
    managed.actionTimestamps = actionTimestamps.filter((t) => now - t < windowMs);

    if (managed.actionTimestamps.length >= maxActions) {
      const oldestInWindow = managed.actionTimestamps[0];
      const retryAfterMs = windowMs - (now - oldestInWindow);
      return { allowed: false, retryAfterMs };
    }

    return { allowed: true };
  }

  /**
   * Record an action execution.
   */
  recordAction(sessionId: string): void {
    const managed = this.sessions.get(sessionId);
    if (managed) {
      managed.actionTimestamps.push(Date.now());
      managed.session.lastActivityAt = Date.now();
    }
  }

  /**
   * Touch a session to keep it alive.
   */
  touch(sessionId: string): void {
    const managed = this.sessions.get(sessionId);
    if (managed) {
      managed.session.lastActivityAt = Date.now();
    }
  }

  /**
   * Check if a session is valid and active.
   */
  isValid(sessionId: string): boolean {
    const managed = this.sessions.get(sessionId);
    if (!managed) return false;
    if (managed.session.status !== 'active') return false;

    const now = Date.now();
    const elapsed = now - managed.session.lastActivityAt;
    if (elapsed > managed.session.config.ttlMs) {
      this.terminateSession(sessionId);
      return false;
    }

    return true;
  }

  /**
   * Clean up expired sessions.
   */
  private cleanup(): void {
    const now = Date.now();
    for (const [id, managed] of this.sessions) {
      const elapsed = now - managed.session.lastActivityAt;
      if (elapsed > managed.session.config.ttlMs) {
        this.terminateSession(id);
      }
    }
  }

  private generateSessionId(): string {
    const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
    let result = 'gs_';
    for (let i = 0; i < 16; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  }

  dispose(): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
    }
    this.sessions.clear();
  }
}

interface ManagedSession {
  session: GUISession;
  actionQueue: GUIAction[];
  actionTimestamps: number[];
  isProcessing: boolean;
}
