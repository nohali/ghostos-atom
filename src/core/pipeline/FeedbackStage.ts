import { GhostAtomImpl } from '../GhostAtomImpl';
import { GhostAtomRegistry } from '../GhostAtomRegistry';

export class FeedbackStage extends GhostAtomImpl {
  constructor() {
    super({
      id: 'pipeline:feedback',
      label: 'Feedback',
      category: 'reflex',
      traits: ['pipeline-stage'],
      edges: [],
      level: 'L1',
      layer: 'ai',
      profile: 'standard'
    });
    
    this.setGene('decay_rate', { 
      value: 0.9, 
      range: [0.5, 0.99], 
      mutationRate: 0.05 
    });
  }

  public async execute(input: { input: string; result: string }): Promise<void> {
    const start = Date.now();
    this.isExecuting = true;
    try {
      const safeResult = input.result || '';
      this.appendJournal(`[Feedback] Processing feedback for result: ${safeResult.substring(0, 20)}...`);
      
      // Mock feedback logic: if result is long enough, it's a success
      const success = safeResult.length > 5;
      const score = success ? 1.0 : 0.2;
      
      this.appendJournal(`[Feedback] Result: ${success ? 'Success' : 'Failure'} (Score: ${score})`);
      
      // Update fitness of all pipeline stages
      const registry = GhostAtomRegistry.getInstance();
      const stages = [
        'pipeline:normalize', 'pipeline:classify', 'pipeline:route', 
        'pipeline:plan', 'pipeline:hitl', 'pipeline:execute', 'pipeline:stream'
      ];
      
      this.appendJournal(`[Feedback] Updating fitness for ${stages.length} stages...`);
      
      for (const stageId of stages) {
        const stage = registry.tryResolve(stageId);
        if (stage) {
          const oldFitness = stage.fitness;
          stage.setFitness(stage.fitness * 0.9 + score * 0.1);
          this.appendJournal(`[Feedback]  - ${stageId}: ${oldFitness.toFixed(2)} -> ${stage.fitness.toFixed(2)}`);
        }
      }

      const duration = Date.now() - start;
      this.appendJournal(`[Feedback] Completed in ${duration}ms`);
      this.metrics.trackExecution(duration);
    } catch (e: any) {
      this.metrics.trackExecution(Date.now() - start, true);
      this.appendJournal(`[Feedback] Error: ${e.message}`);
      throw e;
    } finally {
      this.isExecuting = false;
    }
  }
}
