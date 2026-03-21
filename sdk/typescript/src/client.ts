/**
 * @ghostos/sdk - HTTP Client
 *
 * Low-level HTTP client for the Ghost OS GUI Control API.
 */

import type {
  GUISession,
  SessionConfig,
  GUIAction,
  ActionResult,
  ScreenState,
  GUIElement,
  AgentLoopConfig,
  AgentLoopState,
  BridgeStatus,
} from './types';

export interface GhostOSClientConfig {
  baseUrl: string;
  apiKey: string;
  timeout?: number;
}

export class GhostOSClient {
  private baseUrl: string;
  private apiKey: string;
  private timeout: number;

  constructor(config: GhostOSClientConfig) {
    this.baseUrl = config.baseUrl.replace(/\/$/, '');
    this.apiKey = config.apiKey;
    this.timeout = config.timeout || 30_000;
  }

  // ─── Sessions ───────────────────────────────────────────────────

  async createSession(agentId?: string, config?: SessionConfig): Promise<GUISession> {
    const res = await this.post('/api/gui/sessions', { agentId: agentId || 'sdk', config });
    return res.session;
  }

  async getSession(sessionId: string): Promise<GUISession> {
    const res = await this.get(`/api/gui/sessions/${sessionId}`);
    return res.session;
  }

  async listSessions(): Promise<GUISession[]> {
    const res = await this.get('/api/gui/sessions');
    return res.sessions;
  }

  async terminateSession(sessionId: string): Promise<void> {
    await this.del(`/api/gui/sessions/${sessionId}`);
  }

  // ─── Actions ────────────────────────────────────────────────────

  async executeAction(sessionId: string, action: GUIAction): Promise<ActionResult> {
    const res = await this.post(`/api/gui/sessions/${sessionId}/action`, { action });
    return res.result;
  }

  async executeBatch(sessionId: string, actions: GUIAction[]): Promise<ActionResult[]> {
    const res = await this.post(`/api/gui/sessions/${sessionId}/batch`, { actions });
    return res.results;
  }

  // ─── Observation ────────────────────────────────────────────────

  async getScreen(sessionId: string): Promise<ScreenState> {
    const res = await this.get(`/api/gui/sessions/${sessionId}/screen`);
    return res.screen;
  }

  async getElements(sessionId: string, windowId?: string): Promise<GUIElement[]> {
    const query = windowId ? `?windowId=${windowId}` : '';
    const res = await this.get(`/api/gui/sessions/${sessionId}/elements${query}`);
    return res.elements;
  }

  // ─── Agent Loop ─────────────────────────────────────────────────

  async startAgent(sessionId: string, config: AgentLoopConfig): Promise<AgentLoopState> {
    const res = await this.post(`/api/gui/sessions/${sessionId}/agent/start`, config);
    return res.state;
  }

  async stopAgent(sessionId: string): Promise<void> {
    await this.post(`/api/gui/sessions/${sessionId}/agent/stop`, {});
  }

  async pauseAgent(sessionId: string): Promise<void> {
    await this.post(`/api/gui/sessions/${sessionId}/agent/pause`, {});
  }

  async resumeAgent(sessionId: string): Promise<void> {
    await this.post(`/api/gui/sessions/${sessionId}/agent/resume`, {});
  }

  async getAgentState(sessionId: string): Promise<AgentLoopState> {
    const res = await this.get(`/api/gui/sessions/${sessionId}/agent/state`);
    return res.state;
  }

  // ─── HITL ───────────────────────────────────────────────────────

  async approveHITL(sessionId: string): Promise<void> {
    await this.post(`/api/gui/sessions/${sessionId}/hitl/approve`, {});
  }

  async rejectHITL(sessionId: string, reason?: string): Promise<void> {
    await this.post(`/api/gui/sessions/${sessionId}/hitl/reject`, { reason });
  }

  // ─── Bridge ─────────────────────────────────────────────────────

  async getBridgeStatus(): Promise<BridgeStatus> {
    return this.get('/api/gui/bridge/status');
  }

  // ─── Health ─────────────────────────────────────────────────────

  async health(): Promise<{ status: string; version: string; engine: string }> {
    return this.get('/api/health');
  }

  // ─── HTTP Helpers ───────────────────────────────────────────────

  private async get(path: string): Promise<any> {
    const res = await fetch(`${this.baseUrl}${path}`, {
      method: 'GET',
      headers: this.headers(),
      signal: AbortSignal.timeout(this.timeout),
    });
    return this.handleResponse(res);
  }

  private async post(path: string, body: any): Promise<any> {
    const res = await fetch(`${this.baseUrl}${path}`, {
      method: 'POST',
      headers: { ...this.headers(), 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(this.timeout),
    });
    return this.handleResponse(res);
  }

  private async del(path: string): Promise<any> {
    const res = await fetch(`${this.baseUrl}${path}`, {
      method: 'DELETE',
      headers: this.headers(),
      signal: AbortSignal.timeout(this.timeout),
    });
    return this.handleResponse(res);
  }

  private headers(): Record<string, string> {
    return {
      'Authorization': `Bearer ${this.apiKey}`,
    };
  }

  private async handleResponse(res: Response): Promise<any> {
    const data = await res.json();
    if (!res.ok) {
      throw new GhostOSError(data.error || data.message || 'Request failed', res.status);
    }
    return data;
  }
}

export class GhostOSError extends Error {
  constructor(message: string, public statusCode: number) {
    super(message);
    this.name = 'GhostOSError';
  }
}
