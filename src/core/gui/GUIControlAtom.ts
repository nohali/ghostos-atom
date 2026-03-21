/**
 * GUIControlAtom - Main orchestrator for AI GUI control
 *
 * Central atom managing AI agent sessions, screen capture, action injection,
 * and the agent loop. Integrates with SignalBus, WindowManager, and Pipeline.
 */

import { BaseOrchestrator } from '../orchestrators/BaseOrchestrator';
import { SignalBus } from '../SignalBus';
import { WindowManager } from '../WindowManager';
import { SessionManager } from './SessionManager';
import { AgentLoop } from './AgentLoop';
import type {
  GUISession,
  GUIAction,
  ActionResult,
  ScreenState,
  GUIElement,
  WindowInfo,
  SessionConfig,
  AgentLoopConfig,
  AgentLoopState,
  AgentStep,
  BridgeCommand,
  BridgeResponse,
  WSServerMessage,
} from '../../types/gui-control';

export class GUIControlAtom extends BaseOrchestrator {
  private static instance: GUIControlAtom;
  private sessionManager: SessionManager;
  private windowManager: WindowManager;
  private signalBus: SignalBus;
  private agentLoops = new Map<string, AgentLoop>();

  // Bridge communication - set by GUIBridge component
  private bridgeHandler: ((cmd: BridgeCommand) => Promise<BridgeResponse>) | null = null;

  // WebSocket clients per session
  private wsClients = new Map<string, Set<(msg: WSServerMessage) => void>>();

  constructor() {
    super('gui-control', 'GUI Control Orchestrator', [
      'gui-domain', 'agent-control', 'screen-capture',
    ]);

    this.sessionManager = SessionManager.getInstance();
    this.windowManager = WindowManager.getInstance();
    this.signalBus = SignalBus.getInstance();

    // Configure evolvable genes
    this.setGene('screenshot_quality', {
      value: 0.8,
      range: [0.1, 1.0],
      mutationRate: 0.05,
    });

    this.setGene('max_concurrent_sessions', {
      value: 5,
      range: [1, 20],
      mutationRate: 0,
    });

    this.setGene('action_delay_ms', {
      value: 100,
      range: [0, 1000],
      mutationRate: 0.03,
    });

    this.setGene('auto_screenshot_after_action', {
      value: 1,
      range: [0, 1],
      mutationRate: 0,
    });

    this.setGene('hitl_enabled', {
      value: 1,
      range: [0, 1],
      mutationRate: 0,
    });

    this.initSignalListeners();
    this.activate();
  }

  static getInstance(): GUIControlAtom {
    if (!GUIControlAtom.instance) {
      GUIControlAtom.instance = new GUIControlAtom();
    }
    return GUIControlAtom.instance;
  }

  // ─── Bridge Registration ────────────────────────────────────────

  /**
   * Register the browser-side bridge handler.
   * Called by the GUIBridge React component on mount.
   */
  registerBridge(handler: (cmd: BridgeCommand) => Promise<BridgeResponse>): void {
    this.bridgeHandler = handler;
    this.appendJournal('GUIBridge connected');
  }

  /**
   * Unregister the bridge handler.
   */
  unregisterBridge(): void {
    this.bridgeHandler = null;
    this.appendJournal('GUIBridge disconnected');
  }

  isBridgeConnected(): boolean {
    return this.bridgeHandler !== null;
  }

  // ─── Session Management ─────────────────────────────────────────

  createSession(agentId: string, config: Partial<SessionConfig> = {}): GUISession {
    const session = this.sessionManager.createSession(agentId, config);
    this.appendJournal(`Session created: ${session.id} for agent ${agentId}`);
    this.signalBus.emit({
      type: 'ghost:gui:session:created',
      source: this.id,
      payload: { sessionId: session.id, agentId },
    });
    return session;
  }

  getSession(sessionId: string): GUISession | null {
    return this.sessionManager.getSession(sessionId);
  }

  listSessions(): GUISession[] {
    return this.sessionManager.listSessions();
  }

  terminateSession(sessionId: string): void {
    // Stop any running agent loop
    const loop = this.agentLoops.get(sessionId);
    if (loop) {
      loop.stop();
      this.agentLoops.delete(sessionId);
    }

    this.sessionManager.terminateSession(sessionId);
    this.wsClients.delete(sessionId);

    this.appendJournal(`Session terminated: ${sessionId}`);
    this.signalBus.emit({
      type: 'ghost:gui:session:terminated',
      source: this.id,
      payload: { sessionId },
    });
  }

  // ─── Action Execution ──────────────────────────────────────────

  /**
   * Execute a GUI action within a session.
   */
  async executeAction(sessionId: string, action: GUIAction): Promise<ActionResult> {
    if (!this.sessionManager.isValid(sessionId)) {
      return {
        success: false,
        action,
        error: 'Invalid or expired session',
        durationMs: 0,
        timestamp: Date.now(),
      };
    }

    // Rate limit check
    const rateCheck = this.sessionManager.canPerformAction(sessionId);
    if (!rateCheck.allowed) {
      return {
        success: false,
        action,
        error: `Rate limited. Retry after ${rateCheck.retryAfterMs}ms`,
        durationMs: 0,
        timestamp: Date.now(),
      };
    }

    if (!this.bridgeHandler) {
      return {
        success: false,
        action,
        error: 'GUI bridge not connected. Is the browser running?',
        durationMs: 0,
        timestamp: Date.now(),
      };
    }

    const start = Date.now();
    let result: ActionResult;

    try {
      // Handle high-level actions
      if (action.type === 'screenshot') {
        const response = await this.bridgeHandler({ type: 'capture_screenshot', quality: this.getGeneValue('screenshot_quality', 0.8) });
        if (response.type === 'screenshot') {
          result = {
            success: true,
            action,
            screenshot: response.data,
            durationMs: Date.now() - start,
            timestamp: Date.now(),
          };
        } else {
          throw new Error(response.type === 'error' ? response.message : 'Unexpected response');
        }
      } else if (action.type === 'get_elements') {
        const response = await this.bridgeHandler({ type: 'get_elements', windowId: action.windowId });
        if (response.type === 'elements') {
          result = {
            success: true,
            action,
            elements: response.data,
            durationMs: Date.now() - start,
            timestamp: Date.now(),
          };
        } else {
          throw new Error(response.type === 'error' ? response.message : 'Unexpected response');
        }
      } else if (action.type === 'open_app') {
        this.windowManager.openApp(action.appId, action.appId);
        result = {
          success: true,
          action,
          durationMs: Date.now() - start,
          timestamp: Date.now(),
        };
      } else if (action.type === 'close_app') {
        this.windowManager.closeWindow(action.appId);
        result = {
          success: true,
          action,
          durationMs: Date.now() - start,
          timestamp: Date.now(),
        };
      } else if (action.type === 'focus_window') {
        this.windowManager.focusWindow(action.windowId);
        result = {
          success: true,
          action,
          durationMs: Date.now() - start,
          timestamp: Date.now(),
        };
      } else {
        // DOM-level actions (click, type, scroll, etc.)
        const response = await this.bridgeHandler({ type: 'inject_action', action });
        if (response.type === 'action_complete') {
          result = {
            success: response.success,
            action,
            error: response.error,
            durationMs: Date.now() - start,
            timestamp: Date.now(),
          };
        } else {
          throw new Error(response.type === 'error' ? response.message : 'Unexpected response');
        }
      }

      // Auto-screenshot after action
      const session = this.sessionManager.getSession(sessionId);
      if (session?.config.autoScreenshotAfterAction && action.type !== 'screenshot' && action.type !== 'get_elements') {
        const screenshotResponse = await this.bridgeHandler({ type: 'capture_screenshot', quality: this.getGeneValue('screenshot_quality', 0.8) });
        if (screenshotResponse.type === 'screenshot') {
          result.screenshot = screenshotResponse.data;
        }
      }

      // Action delay
      const delay = this.getGeneValue('action_delay_ms', 100);
      if (delay > 0) {
        await new Promise((r) => setTimeout(r, delay));
      }

      this.sessionManager.recordAction(sessionId);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      result = {
        success: false,
        action,
        error: message,
        durationMs: Date.now() - start,
        timestamp: Date.now(),
      };
    }

    // Notify WebSocket clients
    this.broadcastToSession(sessionId, { type: 'action_result', result });

    return result;
  }

  /**
   * Execute multiple actions in sequence.
   */
  async executeBatch(sessionId: string, actions: GUIAction[]): Promise<ActionResult[]> {
    const results: ActionResult[] = [];
    for (const action of actions) {
      const result = await this.executeAction(sessionId, action);
      results.push(result);
      if (!result.success) break; // Stop on first failure
    }
    return results;
  }

  // ─── Screen Observation ─────────────────────────────────────────

  async getScreenState(sessionId: string): Promise<ScreenState | null> {
    if (!this.sessionManager.isValid(sessionId) || !this.bridgeHandler) return null;

    this.sessionManager.touch(sessionId);

    const [screenshotRes, windowRes] = await Promise.all([
      this.bridgeHandler({ type: 'capture_screenshot', quality: this.getGeneValue('screenshot_quality', 0.8) }),
      this.bridgeHandler({ type: 'get_window_info' }),
    ]);

    if (screenshotRes.type !== 'screenshot' || windowRes.type !== 'window_info') return null;

    const session = this.sessionManager.getSession(sessionId)!;
    return {
      screenshot: screenshotRes.data,
      timestamp: screenshotRes.timestamp,
      viewport: session.viewport,
      cursor: { x: 0, y: 0 },
      windows: windowRes.windows,
    };
  }

  async getElements(sessionId: string, windowId?: string): Promise<GUIElement[]> {
    if (!this.sessionManager.isValid(sessionId) || !this.bridgeHandler) return [];

    this.sessionManager.touch(sessionId);
    const response = await this.bridgeHandler({ type: 'get_elements', windowId });
    return response.type === 'elements' ? response.data : [];
  }

  // ─── Agent Loop ─────────────────────────────────────────────────

  async startAgentLoop(sessionId: string, config: AgentLoopConfig): Promise<AgentLoopState> {
    if (!this.sessionManager.isValid(sessionId)) {
      throw new Error('Invalid or expired session');
    }

    // Stop existing loop if any
    this.stopAgentLoop(sessionId);

    const loop = new AgentLoop(sessionId, config, {
      onScreenshot: () => this.getScreenState(sessionId) as Promise<ScreenState>,
      onExecuteAction: (action) => this.executeAction(sessionId, action),
      onThink: async (screenshot, task, history) => {
        // This will be called by the agent loop to get the next action
        // Emit signal for external LLM to process
        return new Promise((resolve) => {
          this.signalBus.emit({
            type: 'ghost:agent:think',
            source: this.id,
            payload: { sessionId, screenshot, task, history, resolve },
          });

          // Fallback: if no handler responds in 30s, return a wait action
          setTimeout(() => {
            resolve({
              action: { type: 'wait', ms: 1000 } as GUIAction,
              reasoning: 'No LLM handler responded. Waiting.',
            });
          }, 30_000);
        });
      },
      onStepComplete: (step) => {
        this.broadcastToSession(sessionId, { type: 'agent_step', step });
        this.signalBus.emit({
          type: 'ghost:agent:step',
          source: this.id,
          payload: { sessionId, step },
        });
      },
      onStateChange: (state) => {
        this.broadcastToSession(sessionId, { type: 'agent_state', state });
      },
    });

    this.agentLoops.set(sessionId, loop);

    // Run in background
    loop.run().catch((err) => {
      this.appendJournal(`Agent loop error for ${sessionId}: ${err.message}`);
    });

    return loop.getState();
  }

  pauseAgentLoop(sessionId: string): void {
    this.agentLoops.get(sessionId)?.pause();
  }

  resumeAgentLoop(sessionId: string): void {
    this.agentLoops.get(sessionId)?.resume();
  }

  stopAgentLoop(sessionId: string): void {
    const loop = this.agentLoops.get(sessionId);
    if (loop) {
      loop.stop();
      this.agentLoops.delete(sessionId);
    }
  }

  approveHITL(sessionId: string): void {
    this.agentLoops.get(sessionId)?.approveHITL();
  }

  rejectHITL(sessionId: string, reason?: string): void {
    this.agentLoops.get(sessionId)?.rejectHITL(reason);
  }

  getAgentLoopState(sessionId: string): AgentLoopState | null {
    return this.agentLoops.get(sessionId)?.getState() || null;
  }

  // ─── WebSocket Client Management ───────────────────────────────

  registerWSClient(sessionId: string, sender: (msg: WSServerMessage) => void): () => void {
    if (!this.wsClients.has(sessionId)) {
      this.wsClients.set(sessionId, new Set());
    }
    this.wsClients.get(sessionId)!.add(sender);

    return () => {
      this.wsClients.get(sessionId)?.delete(sender);
    };
  }

  private broadcastToSession(sessionId: string, message: WSServerMessage): void {
    const clients = this.wsClients.get(sessionId);
    if (clients) {
      for (const send of clients) {
        try { send(message); } catch { /* client disconnected */ }
      }
    }
  }

  // ─── Signal Listeners ──────────────────────────────────────────

  private initSignalListeners(): void {
    // Forward relevant signals to WebSocket clients
    this.signalBus.subscribe('ghost:app:open', (signal) => {
      for (const [sessionId, clients] of this.wsClients) {
        for (const send of clients) {
          send({ type: 'signal', signal: { type: signal.type, source: signal.source, payload: signal.payload } });
        }
      }
    });

    this.signalBus.subscribe('ghost:app:close', (signal) => {
      for (const [sessionId, clients] of this.wsClients) {
        for (const send of clients) {
          send({ type: 'signal', signal: { type: signal.type, source: signal.source, payload: signal.payload } });
        }
      }
    });
  }
}
