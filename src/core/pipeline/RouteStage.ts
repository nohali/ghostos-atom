import { GhostAtomImpl } from '../GhostAtomImpl';
import { NormalizedInput } from './NormalizeStage';
import { ClassificationResult } from './ClassifyStage';
import { CortexDecision } from '../subsystems/GhostCortex';

export interface RouteResult {
  target: string;
  targetTier: string;
  tier: string; // For backward compat with Spotlight for now
  model: string;
  complexity: number;
  cortexDecision: CortexDecision;
}

export class RouteStage extends GhostAtomImpl {
  constructor() {
    super({
      id: 'pipeline:route',
      label: 'Route',
      category: 'reflex',
      traits: ['pipeline-stage'],
      edges: ['data-flow:pipeline:plan'],
      level: 'L1',
      layer: 'ai',
      profile: 'full'
    });
    
    // Initialize genes
    this.setGene('local_threshold', { 
      value: 3, 
      range: [0, 5], 
      mutationRate: 0.1 
    });
    this.setGene('cloud_threshold', { 
      value: 6, 
      range: [5, 10], 
      mutationRate: 0.1 
    });
  }

  public async execute(input: { input: NormalizedInput; classification: ClassificationResult }): Promise<RouteResult> {
    const start = Date.now();
    this.isExecuting = true;
    try {
      this.appendJournal(`[Route] Input: "${input.input.normalized}" (${input.classification.intent})`);
      
      const localThreshold = this.genome?.genes['local_threshold']?.value || 3;
      const cloudThreshold = this.genome?.genes['cloud_threshold']?.value || 6;
      
      this.appendJournal(`[Route] Thresholds: Local <= ${localThreshold}, Cloud <= ${cloudThreshold}`);
      
      this.cortex?.setThresholds(localThreshold, cloudThreshold);
      
      const cortexDecision = this.cortex?.analyze(input.input.normalized) || {
        complexity: 5,
        tier: 'T3' as any,
        isManual: false,
        factors: { inputLength: 0, goalComplexity: 0, contextDepth: 0 }
      };
      
      this.appendJournal(`[Route] Cortex Decision: Complexity ${cortexDecision.complexity.toFixed(1)}/10 -> ${cortexDecision.tier}`);
      this.appendJournal(`[Route] Factors: Len=${cortexDecision.factors.inputLength.toFixed(1)}, Goal=${cortexDecision.factors.goalComplexity.toFixed(1)}, Ctx=${cortexDecision.factors.contextDepth.toFixed(1)}`);
      
      const targetTier = cortexDecision.tier as string;
      
      const route: RouteResult = {
        target: input.classification.intent,
        targetTier,
        tier: targetTier, // Compat
        model: targetTier === 'T3' ? 'mistral-small' : 'local-reflex',
        complexity: cortexDecision.complexity,
        cortexDecision
      };
      
      const duration = Date.now() - start;
      this.appendJournal(`[Route] Completed in ${duration}ms`);
      this.metrics.trackExecution(duration);
      return route;
    } catch (e: any) {
      this.metrics.trackExecution(Date.now() - start, true);
      this.appendJournal(`[Route] Error: ${e.message}`);
      throw e;
    } finally {
      this.isExecuting = false;
    }
  }
}
