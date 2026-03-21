/**
 * AgentLoop - Autonomous AI agent execution loop
 *
 * Implements the observe → think → act loop for autonomous AI control.
 * Supports both autonomous (full loop) and step-by-step modes.
 * Integrates with the existing Pipeline for HITL gating.
 */

import type {
  AgentLoopConfig,
  AgentLoopState,
  AgentStep,
  GUIAction,
  ScreenState,
  ActionResult,
} from '../../types/gui-control';
import { SignalBus } from '../SignalBus';

export class AgentLoop {
  private state: AgentLoopState;
  private config: AgentLoopConfig;
  private signalBus: SignalBus;
  private abortController: AbortController | null = null;

  // Callbacks injected by GUIControlAtom
  private onScreenshot: () => Promise<ScreenState>;
  private onExecuteAction: (action: GUIAction) => Promise<ActionResult>;
  private onThink: (screenshot: string, task: string, history: AgentStep[]) => Promise<{ action: GUIAction; reasoning: string }>;
  private onStepComplete: (step: AgentStep) => void;
  private onStateChange: (state: AgentLoopState) => void;

  constructor(
    sessionId: string,
    config: AgentLoopConfig,
    callbacks: {
      onScreenshot: () => Promise<ScreenState>;
      onExecuteAction: (action: GUIAction) => Promise<ActionResult>;
      onThink: (screenshot: string, task: string, history: AgentStep[]) => Promise<{ action: GUIAction; reasoning: string }>;
      onStepComplete: (step: AgentStep) => void;
      onStateChange: (state: AgentLoopState) => void;
    },
  ) {
    this.config = config;
    this.signalBus = SignalBus.getInstance();
    this.onScreenshot = callbacks.onScreenshot;
    this.onExecuteAction = callbacks.onExecuteAction;
    this.onThink = callbacks.onThink;
    this.onStepComplete = callbacks.onStepComplete;
    this.onStateChange = callbacks.onStateChange;

    this.state = {
      sessionId,
      status: 'running',
      currentStep: 0,
      steps: [],
      task: config.task,
      startedAt: Date.now(),
    };
  }

  /**
   * Start the autonomous agent loop.
   */
  async run(): Promise<AgentLoopState> {
    this.abortController = new AbortController();
    this.updateState({ status: 'running' });

    this.signalBus.emit({
      type: 'ghost:agent:started',
      source: 'agent-loop',
      payload: { sessionId: this.state.sessionId, task: this.config.task },
    });

    try {
      while (
        this.state.status === 'running' &&
        this.state.currentStep < this.config.maxSteps &&
        !this.abortController.signal.aborted
      ) {
        await this.executeStep();

        // Delay between steps
        if (this.config.delayBetweenStepsMs > 0) {
          await this.sleep(this.config.delayBetweenStepsMs);
        }
      }

      if (this.state.status === 'running') {
        this.updateState({
          status: 'completed',
          completedAt: Date.now(),
        });
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      this.updateState({
        status: 'failed',
        error: message,
        completedAt: Date.now(),
      });
    }

    this.signalBus.emit({
      type: 'ghost:agent:finished',
      source: 'agent-loop',
      payload: {
        sessionId: this.state.sessionId,
        status: this.state.status,
        steps: this.state.currentStep,
      },
    });

    return this.state;
  }

  /**
   * Execute a single step in the agent loop.
   */
  async executeStep(): Promise<AgentStep> {
    const stepNumber = this.state.currentStep + 1;

    // 1. Observe - capture current screen state
    const observation = await this.onScreenshot();

    // 2. Check HITL for current action type
    const hitlActions = this.config.hitlActions || ['close_app'];

    // 3. Think - send screenshot to LLM for decision
    const decision = await this.onThink(
      observation.screenshot,
      this.config.task,
      this.state.steps,
    );

    // 4. HITL gate - check if this action requires approval
    if (hitlActions.includes(decision.action.type)) {
      const step: AgentStep = {
        stepNumber,
        observation,
        reasoning: decision.reasoning,
        action: decision.action,
        result: { success: false, action: decision.action, durationMs: 0, timestamp: Date.now() },
        timestamp: Date.now(),
      };

      this.updateState({ status: 'awaiting_hitl' });
      this.onStepComplete(step);

      // Wait for HITL approval
      await this.waitForHITL();

      if (this.state.status !== 'running') {
        return step;
      }
    }

    // 5. Act - execute the decided action
    const result = await this.onExecuteAction(decision.action);

    const step: AgentStep = {
      stepNumber,
      observation,
      reasoning: decision.reasoning,
      action: decision.action,
      result,
      timestamp: Date.now(),
    };

    this.state.steps.push(step);
    this.state.currentStep = stepNumber;
    this.onStepComplete(step);

    // Check if the agent thinks it's done
    if (decision.reasoning?.toLowerCase().includes('[task_complete]')) {
      this.updateState({
        status: 'completed',
        completedAt: Date.now(),
      });
    }

    return step;
  }

  /**
   * Pause the agent loop.
   */
  pause(): void {
    if (this.state.status === 'running') {
      this.updateState({ status: 'paused' });
    }
  }

  /**
   * Resume the agent loop.
   */
  resume(): void {
    if (this.state.status === 'paused' || this.state.status === 'awaiting_hitl') {
      this.updateState({ status: 'running' });
    }
  }

  /**
   * Stop the agent loop.
   */
  stop(): void {
    this.abortController?.abort();
    this.updateState({
      status: 'completed',
      completedAt: Date.now(),
    });
  }

  /**
   * Approve a HITL request.
   */
  approveHITL(): void {
    if (this.state.status === 'awaiting_hitl') {
      this.resume();
    }
  }

  /**
   * Reject a HITL request.
   */
  rejectHITL(reason?: string): void {
    if (this.state.status === 'awaiting_hitl') {
      this.updateState({
        status: 'failed',
        error: `HITL rejected: ${reason || 'No reason provided'}`,
        completedAt: Date.now(),
      });
    }
  }

  getState(): AgentLoopState {
    return { ...this.state };
  }

  // ─── Private ────────────────────────────────────────────────────

  private updateState(update: Partial<AgentLoopState>): void {
    Object.assign(this.state, update);
    this.onStateChange(this.state);
  }

  private async waitForHITL(): Promise<void> {
    // Poll until status changes from 'awaiting_hitl'
    while (this.state.status === 'awaiting_hitl') {
      await this.sleep(500);
    }
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
