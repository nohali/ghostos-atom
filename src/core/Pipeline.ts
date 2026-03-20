import { GhostAtomImpl } from './GhostAtomImpl';
import { GhostAtomRegistry } from './GhostAtomRegistry';
import { SignalBus } from './SignalBus';
import { AIGateway } from './AIGateway';
import { NormalizeStage } from './pipeline/NormalizeStage';
import { ClassifyStage } from './pipeline/ClassifyStage';
import { RouteStage } from './pipeline/RouteStage';
import { PlanStage } from './pipeline/PlanStage';
import { HITLGateStage } from './pipeline/HITLGateStage';
import { ExecuteStage } from './pipeline/ExecuteStage';
import { StreamStage } from './pipeline/StreamStage';
import { FeedbackStage } from './pipeline/FeedbackStage';

import { ActionGenerator } from './ActionGenerator';

export class Pipeline extends GhostAtomImpl {
  private static instance: Pipeline;
  private registry: GhostAtomRegistry;
  private signalBus: SignalBus;
  private aiGateway: AIGateway;
  private actionGenerator: ActionGenerator;

  constructor() {
    super({
      id: 'pipeline:orchestrator',
      label: 'Pipeline Orchestrator',
      category: 'orchestrator',
      traits: ['ai-domain', 'pipeline-root'],
      edges: [],
      level: 'L2',
      layer: 'ai',
      profile: 'full'
    });
    this.registry = GhostAtomRegistry.getInstance();
    this.signalBus = SignalBus.getInstance();
    this.aiGateway = AIGateway.getInstance();
    this.actionGenerator = ActionGenerator.getInstance();
    this.initStages();
  }

  public static getInstance(): Pipeline {
    if (!Pipeline.instance) {
      Pipeline.instance = new Pipeline();
    }
    return Pipeline.instance;
  }

  private initStages() {
    const stages = [
      { id: 'pipeline:normalize', class: NormalizeStage },
      { id: 'pipeline:classify', class: ClassifyStage },
      { id: 'pipeline:route', class: RouteStage },
      { id: 'pipeline:plan', class: PlanStage },
      { id: 'pipeline:hitl', class: HITLGateStage },
      { id: 'pipeline:execute', class: ExecuteStage },
      { id: 'pipeline:stream', class: StreamStage },
      { id: 'pipeline:feedback', class: FeedbackStage }
    ];

    for (const s of stages) {
      if (!this.registry.tryResolve(s.id)) {
        this.registry.register(new s.class());
      }
    }
  }

  public async process(input: string): Promise<any> {
    this.appendJournal(`Processing input: ${input}`);
    this.signalBus.emit({ type: 'pipeline:start', source: this.id, payload: input });

    try {
      // 1. Normalize
      const normalizeStage = this.registry.resolve('pipeline:normalize') as NormalizeStage;
      const normalized = await normalizeStage.execute(input);
      this.signalBus.emit({ type: 'pipeline:normalize', source: this.id, payload: normalized });
      
      // 2. Classify
      const classifyStage = this.registry.resolve('pipeline:classify') as ClassifyStage;
      const classification = await classifyStage.execute(normalized);
      this.signalBus.emit({ type: 'pipeline:classify', source: this.id, payload: classification });
      
      // 3. Route
      const routeStage = this.registry.resolve('pipeline:route') as RouteStage;
      const route = await routeStage.execute({ input: normalized, classification });
      this.signalBus.emit({ type: 'pipeline:route', source: this.id, payload: route });

      // 4. Plan
      const planStage = this.registry.resolve('pipeline:plan') as PlanStage;
      const plan = await planStage.execute(route);
      this.signalBus.emit({ type: 'pipeline:plan', source: this.id, payload: plan });

      // 5. HITL Gate
      const hitlStage = this.registry.resolve('pipeline:hitl') as HITLGateStage;
      const approved = await hitlStage.execute(plan);
      this.signalBus.emit({ type: 'pipeline:hitl', source: this.id, payload: approved });
      
      if (!approved) {
        throw new Error('Plan rejected by HITL Gate');
      }

      // 6. Execute
      const executeStage = this.registry.resolve('pipeline:execute') as ExecuteStage;
      const execution = await executeStage.execute({ input: normalized, route });
      this.signalBus.emit({ type: 'pipeline:execute', source: this.id, payload: execution });

      // 7. Stream
      const streamStage = this.registry.resolve('pipeline:stream') as StreamStage;
      const stream = await streamStage.execute(execution);
      this.signalBus.emit({ type: 'pipeline:stream', source: this.id, payload: stream });

      // 8. Feedback
      const feedbackStage = this.registry.resolve('pipeline:feedback') as FeedbackStage;
      await feedbackStage.execute({ input, result: stream });
      this.signalBus.emit({ type: 'pipeline:feedback', source: this.id, payload: true });

      this.appendJournal(`Pipeline completed: ${JSON.stringify(route)}`);
      this.signalBus.emit({ type: 'pipeline:completed', source: this.id, payload: stream });
      
      // Observe for runtime enrichment
      this.actionGenerator.observe(input, { success: true, output: { ...route, result: stream }, durationMs: 0 });

      return { ...route, result: stream };
    } catch (e: any) {
      this.appendJournal(`Pipeline error: ${e.message}`);
      this.signalBus.emit({ type: 'pipeline:error', source: this.id, payload: e.message });
      throw e;
    }
  }
}
