/**
 * @ghostos/sdk - Ghost OS AI GUI Control SDK
 *
 * TypeScript SDK for controlling Ghost OS programmatically via AI agents.
 *
 * @example
 * ```typescript
 * import { GhostOS } from '@ghostos/sdk';
 *
 * const ghost = new GhostOS({
 *   baseUrl: 'http://localhost:3000',
 *   apiKey: 'your-api-key',
 * });
 *
 * const session = await ghost.createSession();
 *
 * // Observe
 * const screen = await session.screenshot();
 * const elements = await session.getElements();
 *
 * // Act
 * await session.click(500, 300);
 * await session.type('Hello Ghost OS');
 * await session.openApp('notes');
 *
 * // Autonomous agent
 * const result = await session.runAgent({
 *   provider: 'claude',
 *   task: 'Open Notes and write a memo about today',
 *   maxSteps: 20,
 *   onStep: (step) => console.log(`Step ${step.stepNumber}: ${step.reasoning}`),
 * });
 *
 * await session.terminate();
 * ```
 */

import { GhostOSClient, type GhostOSClientConfig } from './client';
import { Session } from './session';
import type { SessionConfig, GUISession, BridgeStatus } from './types';

export interface GhostOSConfig {
  /** Base URL of the Ghost OS server (e.g., http://localhost:3000) */
  baseUrl: string;
  /** API key for authentication */
  apiKey: string;
  /** Request timeout in milliseconds (default: 30000) */
  timeout?: number;
}

/**
 * Main entry point for the Ghost OS SDK.
 */
export class GhostOS {
  private client: GhostOSClient;
  private config: GhostOSConfig;

  constructor(config: GhostOSConfig) {
    this.config = config;
    this.client = new GhostOSClient({
      baseUrl: config.baseUrl,
      apiKey: config.apiKey,
      timeout: config.timeout,
    });
  }

  /**
   * Create a new GUI control session.
   *
   * @param config - Session configuration (viewport, mode, etc.)
   * @param agentId - Optional agent identifier
   * @returns A Session instance for interacting with the GUI
   */
  async createSession(config?: SessionConfig, agentId?: string): Promise<Session> {
    const sessionData = await this.client.createSession(agentId, config);
    const session = new Session(this.client, sessionData);

    // Auto-connect WebSocket if available
    const wsUrl = this.config.baseUrl.replace(/^http/, 'ws') + '/ws/gui';
    session.connect(wsUrl, this.config.apiKey);

    return session;
  }

  /**
   * Reconnect to an existing session by ID.
   */
  async getSession(sessionId: string): Promise<Session> {
    const sessionData = await this.client.getSession(sessionId);
    const session = new Session(this.client, sessionData);

    const wsUrl = this.config.baseUrl.replace(/^http/, 'ws') + '/ws/gui';
    session.connect(wsUrl, this.config.apiKey);

    return session;
  }

  /**
   * List all active sessions.
   */
  async listSessions(): Promise<GUISession[]> {
    return this.client.listSessions();
  }

  /**
   * Check if the browser-side bridge is connected.
   */
  async getBridgeStatus(): Promise<BridgeStatus> {
    return this.client.getBridgeStatus();
  }

  /**
   * Health check.
   */
  async health(): Promise<{ status: string; version: string; engine: string }> {
    return this.client.health();
  }
}

// Re-export everything
export { Session } from './session';
export { GhostOSClient, GhostOSError } from './client';
export type {
  GUISession,
  SessionConfig,
  GUIAction,
  ActionResult,
  ScreenState,
  GUIElement,
  ElementBounds,
  ElementState,
  WindowInfo,
  Viewport,
  AgentLoopConfig,
  AgentLoopState,
  AgentStep,
  BridgeStatus,
  WSServerMessage,
} from './types';
