import { GhostAtomImpl } from './GhostAtomImpl';
import { GhostAtomRegistry } from './GhostAtomRegistry';
import { SignalBus } from './SignalBus';
import { NormalizeStage } from './pipeline/NormalizeStage';
import { ClassifyStage } from './pipeline/ClassifyStage';
import { RouteStage } from './pipeline/RouteStage';
import { PlanStage } from './pipeline/PlanStage';
import { HITLGateStage } from './pipeline/HITLGateStage';
import { ExecuteStage } from './pipeline/ExecuteStage';
import { StreamStage } from './pipeline/StreamStage';
import { FeedbackStage } from './pipeline/FeedbackStage';

export enum PipelineStage {
  NORMALIZE = 'normalize',
  CLASSIFY = 'classify',
  ROUTE = 'route',
  PLAN = 'plan',
  HITL = 'hitl',
  EXECUTE = 'execute',
  STREAM = 'stream',
  FEEDBACK = 'feedback'
}

export interface PipelineContext {
  id: string;
  input: string;
  normalizedInput?: string;
  intent?: string;
  confidence?: number;
  tier?: 'local' | 'cloud' | 'hybrid';
  plan?: string[];
  result?: any;
  startTime: number;
  endTime?: number;
  stages: Record<PipelineStage, { startTime: number; endTime?: number; status: 'pending' | 'active' | 'completed' | 'failed'; error?: string }>;
}

export class PipelineOrchestrator extends GhostAtomImpl {
  private static instance: PipelineOrchestrator;
  private activeContexts: Map<string, PipelineContext> = new Map();

  constructor() {
    super({
      id: 'pipeline-orchestrator',
      label: 'Pipeline Orchestrator',
      category: 'orchestrator',
      traits: ['boot-critical', 'infra'],
      edges: [],
      level: 'L2',
      layer: 'infra',
      profile: 'full'
    });
    
    // Initialize genes
    this.setGene('auto_approve_threshold', { value: 0.85, range: [0.5, 1.0], mutationRate: 0.05 });
    this.setGene('local_threshold', { value: 0.4, range: [0.1, 0.9], mutationRate: 0.05 });
    
    this.activate();
  }

  public static getInstance(): PipelineOrchestrator {
    if (!PipelineOrchestrator.instance) {
      PipelineOrchestrator.instance = new PipelineOrchestrator();
    }
    return PipelineOrchestrator.instance;
  }

  public async process(input: string): Promise<any> {
    const context: PipelineContext = {
      id: Math.random().toString(36).substring(7),
      input,
      startTime: Date.now(),
      stages: Object.values(PipelineStage).reduce((acc, stage) => {
        acc[stage] = { startTime: 0, status: 'pending' };
        return acc;
      }, {} as any)
    };

    this.activeContexts.set(context.id, context);
    this.appendJournal(`Starting pipeline for input: ${input.substring(0, 30)}...`);
    this.updateUIState({ activeContexts: Array.from(this.activeContexts.values()) });

    try {
      await this.runStage(context, PipelineStage.NORMALIZE);
      await this.runStage(context, PipelineStage.CLASSIFY);
      await this.runStage(context, PipelineStage.ROUTE);
      await this.runStage(context, PipelineStage.PLAN);
      await this.runStage(context, PipelineStage.HITL);
      await this.runStage(context, PipelineStage.EXECUTE);
      await this.runStage(context, PipelineStage.STREAM);
      await this.runStage(context, PipelineStage.FEEDBACK);

      context.endTime = Date.now();
      this.appendJournal(`Pipeline completed in ${context.endTime - context.startTime}ms`);
      return context.result;
    } catch (error: any) {
      this.appendJournal(`Pipeline failed: ${error.message}`);
      throw error;
    } finally {
      this.activeContexts.delete(context.id);
      this.updateUIState({ activeContexts: Array.from(this.activeContexts.values()) });
    }
  }

  private async runStage(context: PipelineContext, stage: PipelineStage) {
    const stageInfo = context.stages[stage];
    stageInfo.startTime = Date.now();
    stageInfo.status = 'active';
    this.updateUIState({ activeContexts: Array.from(this.activeContexts.values()) });

    const registry = GhostAtomRegistry.getInstance();
    const stageAtomId = `pipeline:${stage}`;
    const stageAtom = registry.tryResolve(stageAtomId);

    if (!stageAtom) {
      throw new Error(`Pipeline stage atom ${stageAtomId} not found in registry.`);
    }

    try {
      this.appendJournal(`[Orchestrator] Running stage: ${stage}`);
      
      switch (stage) {
        case PipelineStage.NORMALIZE:
          context.normalizedInput = (await (stageAtom as NormalizeStage).execute(context.input)).normalized;
          break;
        case PipelineStage.CLASSIFY:
          const classification = await (stageAtom as ClassifyStage).execute({ 
            raw: context.input, 
            normalized: context.normalizedInput!, 
            tokens: context.normalizedInput!.split(' '), 
            locale: 'fr' 
          });
          context.intent = classification.intent;
          context.confidence = classification.confidence;
          break;
        case PipelineStage.ROUTE:
          const route = await (stageAtom as RouteStage).execute({ 
            input: { raw: context.input, normalized: context.normalizedInput!, tokens: [], locale: 'fr' },
            classification: { intent: context.intent!, confidence: context.confidence!, tier: 'T0' }
          });
          context.tier = route.tier as any;
          break;
        case PipelineStage.PLAN:
          context.plan = (await (stageAtom as PlanStage).execute({ 
            target: context.intent, 
            tier: context.tier, 
            complexity: 5 
          })).steps.map((s: any) => s.description);
          break;
        case PipelineStage.HITL:
          const approved = await (stageAtom as HITLGateStage).execute({ 
            target: context.intent, 
            tier: context.tier, 
            steps: context.plan,
            complexity: 5
          });
          if (!approved) throw new Error('Pipeline execution rejected by HITL Gate.');
          break;
        case PipelineStage.EXECUTE:
          context.result = await (stageAtom as ExecuteStage).execute({
            input: { raw: context.input, normalized: context.normalizedInput!, tokens: [], locale: 'fr' },
            route: { 
              target: context.intent!, 
              tier: context.tier!, 
              targetTier: context.tier!, 
              model: 'mistral', 
              complexity: 5,
              cortexDecision: { complexity: 5, tier: context.tier as any, isManual: false, factors: { inputLength: 0, goalComplexity: 0, contextDepth: 0 } }
            }
          });
          break;
        case PipelineStage.STREAM:
          await (stageAtom as StreamStage).execute(context.result);
          break;
        case PipelineStage.FEEDBACK:
          await (stageAtom as FeedbackStage).execute({ input: context.input, result: context.result });
          break;
      }

      stageInfo.endTime = Date.now();
      stageInfo.status = 'completed';
    } catch (error: any) {
      stageInfo.status = 'failed';
      stageInfo.error = error.message;
      throw error;
    } finally {
      this.updateUIState({ activeContexts: Array.from(this.activeContexts.values()) });
    }
  }
}
