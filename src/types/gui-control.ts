/**
 * Ghost OS v15 Atomic - GUI Control API Types
 *
 * Types for AI-driven GUI control via API/SDK.
 * Enables external AI agents to observe and control the Ghost OS desktop.
 */

// ─── Session ────────────────────────────────────────────────────────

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

export type SessionStatus = 'active' | 'paused' | 'terminated';
export type AgentMode = 'autonomous' | 'step_by_step';

export interface Viewport {
  width: number;
  height: number;
}

export interface SessionConfig {
  viewport: Viewport;
  mode: AgentMode;
  screenshotQuality: number;       // 0.1 - 1.0
  autoScreenshotAfterAction: boolean;
  maxActionsPerMinute: number;
  hitlEnabled: boolean;
  ttlMs: number;                   // session TTL
  provider?: string;               // AI provider for autonomous mode
  task?: string;                   // task description for autonomous mode
  maxSteps?: number;               // max steps for autonomous mode
}

export const DEFAULT_SESSION_CONFIG: SessionConfig = {
  viewport: { width: 1280, height: 720 },
  mode: 'step_by_step',
  screenshotQuality: 0.8,
  autoScreenshotAfterAction: true,
  maxActionsPerMinute: 60,
  hitlEnabled: true,
  ttlMs: 30 * 60 * 1000, // 30 minutes
};

// ─── Screen State ───────────────────────────────────────────────────

export interface ScreenState {
  screenshot: string;              // base64 PNG
  timestamp: number;
  viewport: Viewport;
  cursor: CursorPosition;
  activeWindow?: string;
  windows: WindowInfo[];
}

export interface CursorPosition {
  x: number;
  y: number;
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

// ─── Accessibility Tree ─────────────────────────────────────────────

export interface GUIElement {
  id: string;
  role: ElementRole;
  label: string;
  text?: string;
  value?: string;
  bounds: ElementBounds;
  state: ElementState;
  attributes: Record<string, string>;
  children?: GUIElement[];
}

export type ElementRole =
  | 'window'
  | 'titlebar'
  | 'button'
  | 'input'
  | 'textarea'
  | 'text'
  | 'icon'
  | 'menu'
  | 'menuitem'
  | 'menubar'
  | 'dock'
  | 'dock-item'
  | 'list'
  | 'listitem'
  | 'scrollarea'
  | 'toolbar'
  | 'tab'
  | 'tabpanel'
  | 'dialog'
  | 'image'
  | 'link'
  | 'checkbox'
  | 'radio'
  | 'slider'
  | 'select'
  | 'option'
  | 'group'
  | 'region'
  | 'generic';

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

// ─── Actions ────────────────────────────────────────────────────────

export type GUIAction =
  | ClickAction
  | DoubleClickAction
  | RightClickAction
  | TypeAction
  | KeypressAction
  | ScrollAction
  | DragAction
  | ScreenshotAction
  | GetElementsAction
  | OpenAppAction
  | CloseAppAction
  | WaitAction
  | MoveCursorAction
  | FocusWindowAction;

export interface ClickAction {
  type: 'click';
  x: number;
  y: number;
}

export interface DoubleClickAction {
  type: 'double_click';
  x: number;
  y: number;
}

export interface RightClickAction {
  type: 'right_click';
  x: number;
  y: number;
}

export interface TypeAction {
  type: 'type';
  text: string;
  /** Optional: clear the field before typing */
  clear?: boolean;
}

export interface KeypressAction {
  type: 'keypress';
  key: string;
  modifiers?: KeyModifier[];
}

export type KeyModifier = 'ctrl' | 'alt' | 'shift' | 'meta';

export interface ScrollAction {
  type: 'scroll';
  x: number;
  y: number;
  deltaX: number;
  deltaY: number;
}

export interface DragAction {
  type: 'drag';
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
}

export interface ScreenshotAction {
  type: 'screenshot';
}

export interface GetElementsAction {
  type: 'get_elements';
  /** Optional: only return elements within this window */
  windowId?: string;
}

export interface OpenAppAction {
  type: 'open_app';
  appId: string;
}

export interface CloseAppAction {
  type: 'close_app';
  appId: string;
}

export interface WaitAction {
  type: 'wait';
  ms: number;
}

export interface MoveCursorAction {
  type: 'move_cursor';
  x: number;
  y: number;
}

export interface FocusWindowAction {
  type: 'focus_window';
  windowId: string;
}

// ─── Action Results ─────────────────────────────────────────────────

export interface ActionResult {
  success: boolean;
  action: GUIAction;
  screenshot?: string;            // auto-captured after action (base64)
  elements?: GUIElement[];        // if get_elements or auto-included
  error?: string;
  durationMs: number;
  timestamp: number;
}

export interface BatchActionResult {
  results: ActionResult[];
  totalDurationMs: number;
}

// ─── Agent Loop ─────────────────────────────────────────────────────

export interface AgentStep {
  stepNumber: number;
  observation: ScreenState;
  reasoning?: string;
  action: GUIAction;
  result: ActionResult;
  timestamp: number;
}

export interface AgentLoopConfig {
  provider: string;
  task: string;
  maxSteps: number;
  hitlActions?: string[];         // action types requiring HITL approval
  screenshotBeforeAction: boolean;
  delayBetweenStepsMs: number;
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

// ─── WebSocket Protocol ─────────────────────────────────────────────

export type WSClientMessage =
  | { type: 'action'; payload: GUIAction; requestId?: string }
  | { type: 'subscribe'; events: WSEventType[] }
  | { type: 'unsubscribe'; events: WSEventType[] }
  | { type: 'agent_start'; config: AgentLoopConfig }
  | { type: 'agent_stop' }
  | { type: 'agent_pause' }
  | { type: 'agent_resume' }
  | { type: 'hitl_approve'; stepNumber: number }
  | { type: 'hitl_reject'; stepNumber: number; reason?: string }
  | { type: 'ping' };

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

export type WSEventType = 'screen' | 'elements' | 'signals' | 'agent' | 'hitl';

// ─── API Key ────────────────────────────────────────────────────────

export interface APIKey {
  id: string;
  key: string;                    // hashed
  userId: string;
  label: string;
  createdAt: number;
  lastUsedAt?: number;
  rateLimit: number;              // requests per minute
  permissions: APIPermission[];
}

export type APIPermission = 'gui:read' | 'gui:write' | 'gui:admin' | 'agent:run';

// ─── Bridge Messages (Server ↔ Browser) ─────────────────────────────

export type BridgeCommand =
  | { type: 'capture_screenshot'; quality: number }
  | { type: 'get_elements'; windowId?: string }
  | { type: 'inject_action'; action: GUIAction }
  | { type: 'get_window_info' };

export type BridgeResponse =
  | { type: 'screenshot'; data: string; timestamp: number }
  | { type: 'elements'; data: GUIElement[]; timestamp: number }
  | { type: 'action_complete'; action: GUIAction; success: boolean; error?: string }
  | { type: 'window_info'; windows: WindowInfo[] }
  | { type: 'error'; message: string };
