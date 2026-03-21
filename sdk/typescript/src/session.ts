/**
 * @ghostos/sdk - GUISession wrapper
 *
 * High-level API for interacting with a Ghost OS GUI session.
 * Provides typed methods for all GUI actions.
 */

import { GhostOSClient } from './client';
import type {
  GUISession,
  GUIAction,
  ActionResult,
  ScreenState,
  GUIElement,
  AgentLoopConfig,
  AgentLoopState,
  AgentStep,
  WSServerMessage,
} from './types';

export class Session {
  private client: GhostOSClient;
  private sessionData: GUISession;
  private ws: WebSocket | null = null;
  private eventHandlers = new Map<string, Set<(data: any) => void>>();

  constructor(client: GhostOSClient, session: GUISession) {
    this.client = client;
    this.sessionData = session;
  }

  get id(): string { return this.sessionData.id; }
  get status(): string { return this.sessionData.status; }
  get data(): GUISession { return this.sessionData; }

  // ─── Observation ────────────────────────────────────────────────

  /** Capture a screenshot of the current desktop. */
  async screenshot(): Promise<ScreenState> {
    return this.client.getScreen(this.id);
  }

  /** Get the accessibility tree of GUI elements. */
  async getElements(windowId?: string): Promise<GUIElement[]> {
    return this.client.getElements(this.id, windowId);
  }

  // ─── Mouse Actions ──────────────────────────────────────────────

  /** Click at coordinates. */
  async click(x: number, y: number): Promise<ActionResult> {
    return this.client.executeAction(this.id, { type: 'click', x, y });
  }

  /** Double-click at coordinates. */
  async doubleClick(x: number, y: number): Promise<ActionResult> {
    return this.client.executeAction(this.id, { type: 'double_click', x, y });
  }

  /** Right-click at coordinates. */
  async rightClick(x: number, y: number): Promise<ActionResult> {
    return this.client.executeAction(this.id, { type: 'right_click', x, y });
  }

  /** Move cursor to coordinates. */
  async moveCursor(x: number, y: number): Promise<ActionResult> {
    return this.client.executeAction(this.id, { type: 'move_cursor', x, y });
  }

  /** Drag from one position to another. */
  async drag(fromX: number, fromY: number, toX: number, toY: number): Promise<ActionResult> {
    return this.client.executeAction(this.id, { type: 'drag', fromX, fromY, toX, toY });
  }

  /** Scroll at coordinates. */
  async scroll(x: number, y: number, deltaX = 0, deltaY = -100): Promise<ActionResult> {
    return this.client.executeAction(this.id, { type: 'scroll', x, y, deltaX, deltaY });
  }

  // ─── Keyboard Actions ──────────────────────────────────────────

  /** Type text into the focused element. */
  async type(text: string, clear = false): Promise<ActionResult> {
    return this.client.executeAction(this.id, { type: 'type', text, clear });
  }

  /** Press a key with optional modifiers. */
  async keypress(key: string, modifiers?: ('ctrl' | 'alt' | 'shift' | 'meta')[]): Promise<ActionResult> {
    return this.client.executeAction(this.id, { type: 'keypress', key, modifiers });
  }

  // ─── App / Window Control ──────────────────────────────────────

  /** Open an application by ID. */
  async openApp(appId: string): Promise<ActionResult> {
    return this.client.executeAction(this.id, { type: 'open_app', appId });
  }

  /** Close an application by ID. */
  async closeApp(appId: string): Promise<ActionResult> {
    return this.client.executeAction(this.id, { type: 'close_app', appId });
  }

  /** Focus a window by ID. */
  async focusWindow(windowId: string): Promise<ActionResult> {
    return this.client.executeAction(this.id, { type: 'focus_window', windowId });
  }

  // ─── Utility ────────────────────────────────────────────────────

  /** Wait for a duration (ms). */
  async wait(ms: number): Promise<ActionResult> {
    return this.client.executeAction(this.id, { type: 'wait', ms });
  }

  /** Execute a raw action. */
  async action(action: GUIAction): Promise<ActionResult> {
    return this.client.executeAction(this.id, action);
  }

  /** Execute multiple actions in sequence. */
  async batch(actions: GUIAction[]): Promise<ActionResult[]> {
    return this.client.executeBatch(this.id, actions);
  }

  // ─── Agent Loop ─────────────────────────────────────────────────

  /** Start an autonomous agent loop. */
  async startAgent(config: AgentLoopConfig): Promise<AgentLoopState> {
    return this.client.startAgent(this.id, config);
  }

  /** Stop the running agent loop. */
  async stopAgent(): Promise<void> {
    return this.client.stopAgent(this.id);
  }

  /** Pause the running agent loop. */
  async pauseAgent(): Promise<void> {
    return this.client.pauseAgent(this.id);
  }

  /** Resume a paused agent loop. */
  async resumeAgent(): Promise<void> {
    return this.client.resumeAgent(this.id);
  }

  /** Get current agent loop state. */
  async getAgentState(): Promise<AgentLoopState> {
    return this.client.getAgentState(this.id);
  }

  /** Run a full autonomous agent task and wait for completion. */
  async runAgent(config: AgentLoopConfig & {
    onStep?: (step: AgentStep) => void;
    pollIntervalMs?: number;
  }): Promise<AgentLoopState> {
    const { onStep, pollIntervalMs = 2000, ...agentConfig } = config;
    let state = await this.startAgent(agentConfig);

    while (state.status === 'running' || state.status === 'paused' || state.status === 'awaiting_hitl') {
      await new Promise((r) => setTimeout(r, pollIntervalMs));
      state = await this.getAgentState();

      if (onStep && state.steps.length > 0) {
        const lastStep = state.steps[state.steps.length - 1];
        onStep(lastStep);
      }
    }

    return state;
  }

  // ─── HITL ───────────────────────────────────────────────────────

  /** Approve a HITL gate request. */
  async approveHITL(): Promise<void> {
    return this.client.approveHITL(this.id);
  }

  /** Reject a HITL gate request. */
  async rejectHITL(reason?: string): Promise<void> {
    return this.client.rejectHITL(this.id, reason);
  }

  // ─── WebSocket Streaming ────────────────────────────────────────

  /** Connect to WebSocket for real-time updates. */
  connect(wsUrl: string, apiKey: string): void {
    const url = `${wsUrl}?sessionId=${this.id}&apiKey=${apiKey}`;
    this.ws = new WebSocket(url);

    this.ws.onmessage = (event) => {
      try {
        const msg: WSServerMessage = JSON.parse(event.data as string);
        const handlers = this.eventHandlers.get(msg.type);
        if (handlers) {
          for (const handler of handlers) {
            handler(msg);
          }
        }
        // Also emit to wildcard listeners
        const allHandlers = this.eventHandlers.get('*');
        if (allHandlers) {
          for (const handler of allHandlers) {
            handler(msg);
          }
        }
      } catch { /* ignore parse errors */ }
    };

    this.ws.onerror = (error) => {
      const handlers = this.eventHandlers.get('error');
      if (handlers) {
        for (const handler of handlers) handler(error);
      }
    };
  }

  /** Listen for specific WebSocket events. */
  on(event: string, handler: (data: any) => void): () => void {
    if (!this.eventHandlers.has(event)) {
      this.eventHandlers.set(event, new Set());
    }
    this.eventHandlers.get(event)!.add(handler);
    return () => this.eventHandlers.get(event)?.delete(handler);
  }

  /** Listen for screen updates. */
  onScreenUpdate(handler: (data: { screenshot: string; timestamp: number }) => void): () => void {
    return this.on('screen_update', handler);
  }

  /** Listen for agent steps. */
  onAgentStep(handler: (step: AgentStep) => void): () => void {
    return this.on('agent_step', (msg) => handler(msg.step));
  }

  /** Listen for HITL requests. */
  onHITLRequest(handler: (data: { step: AgentStep; reason: string }) => void): () => void {
    return this.on('hitl_request', handler);
  }

  /** Listen for signals from the SignalBus. */
  onSignal(handler: (signal: { type: string; source: string; payload: any }) => void): () => void {
    return this.on('signal', (msg) => handler(msg.signal));
  }

  // ─── Lifecycle ──────────────────────────────────────────────────

  /** Terminate the session and clean up. */
  async terminate(): Promise<void> {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.eventHandlers.clear();
    await this.client.terminateSession(this.id);
  }

  /** Refresh session data from server. */
  async refresh(): Promise<GUISession> {
    this.sessionData = await this.client.getSession(this.id);
    return this.sessionData;
  }
}
