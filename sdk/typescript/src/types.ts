/**
 * @ghostos/sdk - Type definitions
 *
 * Re-exports core types from the Ghost OS GUI Control API.
 */

export interface Viewport {
  width: number;
  height: number;
}

export type SessionStatus = 'active' | 'paused' | 'terminated';
export type AgentMode = 'autonomous' | 'step_by_step';

export interface GUISession {
  id: string;
  agentId: string;
  createdAt: number;
  lastActivityAt: number;
  viewport: Viewport;
  status: SessionStatus;
  mode: AgentMode;
  config: SessionConfig;
}

export interface SessionConfig {
  viewport?: Viewport;
  mode?: AgentMode;
  screenshotQuality?: number;
  autoScreenshotAfterAction?: boolean;
  maxActionsPerMinute?: number;
  hitlEnabled?: boolean;
  ttlMs?: number;
  provider?: string;
  task?: string;
  maxSteps?: number;
}

export interface ScreenState {
  screenshot: string;
  timestamp: number;
  viewport: Viewport;
  cursor: { x: number; y: number };
  activeWindow?: string;
  windows: WindowInfo[];
}

export interface WindowInfo {
  id: string;
  title: string;
  appId: string;
  bounds: ElementBounds;
  isMinimized: boolean;
  isMaximized: boolean;
  isFocused: boolean;
  zIndex: number;
}

export interface GUIElement {
  id: string;
  role: string;
  label: string;
  text?: string;
  value?: string;
  bounds: ElementBounds;
  state: ElementState;
  attributes: Record<string, string>;
  children?: GUIElement[];
}

export interface ElementBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ElementState {
  focused: boolean;
  disabled: boolean;
  checked?: boolean;
  selected?: boolean;
  expanded?: boolean;
  visible: boolean;
  interactive: boolean;
}

export type GUIAction =
  | { type: 'click'; x: number; y: number }
  | { type: 'double_click'; x: number; y: number }
  | { type: 'right_click'; x: number; y: number }
  | { type: 'type'; text: string; clear?: boolean }
  | { type: 'keypress'; key: string; modifiers?: ('ctrl' | 'alt' | 'shift' | 'meta')[] }
  | { type: 'scroll'; x: number; y: number; deltaX: number; deltaY: number }
  | { type: 'drag'; fromX: number; fromY: number; toX: number; toY: number }
  | { type: 'screenshot' }
  | { type: 'get_elements'; windowId?: string }
  | { type: 'open_app'; appId: string }
  | { type: 'close_app'; appId: string }
  | { type: 'focus_window'; windowId: string }
  | { type: 'move_cursor'; x: number; y: number }
  | { type: 'wait'; ms: number };

export interface ActionResult {
  success: boolean;
  action: GUIAction;
  screenshot?: string;
  elements?: GUIElement[];
  error?: string;
  durationMs: number;
  timestamp: number;
}

export interface AgentLoopConfig {
  provider: string;
  task: string;
  maxSteps?: number;
  hitlActions?: string[];
  screenshotBeforeAction?: boolean;
  delayBetweenStepsMs?: number;
}

export interface AgentStep {
  stepNumber: number;
  observation: ScreenState;
  reasoning?: string;
  action: GUIAction;
  result: ActionResult;
  timestamp: number;
}

export interface AgentLoopState {
  sessionId: string;
  status: 'running' | 'paused' | 'completed' | 'failed' | 'awaiting_hitl';
  currentStep: number;
  steps: AgentStep[];
  task: string;
  startedAt: number;
  completedAt?: number;
  error?: string;
}

export interface BridgeStatus {
  connected: boolean;
  sessions: number;
}

export type WSEventType = 'screen' | 'elements' | 'signals' | 'agent' | 'hitl';

export type WSServerMessage =
  | { type: 'screen_update'; screenshot: string; timestamp: number }
  | { type: 'action_result'; result: ActionResult; requestId?: string }
  | { type: 'element_update'; elements: GUIElement[] }
  | { type: 'signal'; signal: { type: string; source: string; payload: any } }
  | { type: 'agent_step'; step: AgentStep }
  | { type: 'agent_state'; state: AgentLoopState }
  | { type: 'hitl_request'; step: AgentStep; reason: string }
  | { type: 'session_expired'; sessionId: string }
  | { type: 'error'; message: string; code?: string }
  | { type: 'pong' };
