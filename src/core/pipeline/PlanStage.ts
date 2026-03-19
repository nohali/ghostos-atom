import { GhostAtomImpl } from '../GhostAtomImpl';

export class PlanStage extends GhostAtomImpl {
  constructor() {
    super({
      id: 'pipeline:plan',
      label: 'Plan',
      category: 'reflex',
      traits: ['pipeline-stage'],
      edges: ['data-flow:pipeline:hitl'],
      level: 'L1',
      layer: 'ai',
      profile: 'standard'
    });
    
    this.setGene('max_steps', { 
      value: 3, 
      range: [1, 8], 
      mutationRate: 0.05 
    });
  }

  public async execute(route: any): Promise<any> {
    const start = Date.now();
    this.isExecuting = true;
    try {
      this.appendJournal(`[Plan] Planning for target: ${route.target} via ${route.tier}`);
      
      const maxSteps = this.genome?.genes['max_steps']?.value || 3;
      const steps = [];
      
      this.appendJournal(`[Plan] Max steps allowed: ${maxSteps}`);
      
      // Step 1: Contextual analysis
      steps.push({ id: 1, action: 'analyze_context', status: 'pending', description: `Analyze input for ${route.target}` });
      
      // Step 2: Tier-specific processing
      if (route.tier === 'T0') {
        steps.push({ id: 2, action: 'reflex_lookup', status: 'pending', description: 'Lookup local reflex command' });
      } else if (route.tier === 'T3' || route.tier === 'T4') {
        steps.push({ id: 2, action: 'ai_generation', status: 'pending', description: `Generate response via ${route.model}` });
      } else {
        steps.push({ id: 2, action: 'local_ai_generation', status: 'pending', description: 'Generate response via local model' });
      }
      
      // Step 3: Formatting
      if (maxSteps >= 3) {
        steps.push({ id: 3, action: 'format_output', status: 'pending', description: 'Format response for UI' });
      }
      
      this.appendJournal(`[Plan] Generated plan with ${steps.length} steps.`);
      steps.forEach(s => this.appendJournal(`[Plan]  - Step ${s.id}: ${s.action} (${s.description})`));
      
      const plan = {
        target: route.target,
        tier: route.tier,
        steps,
        approved: true // Auto-approved for now, HITL Gate will check
      };
      
      const duration = Date.now() - start;
      this.appendJournal(`[Plan] Completed in ${duration}ms`);
      this.metrics.trackExecution(duration);
      return plan;
    } catch (e: any) {
      this.metrics.trackExecution(Date.now() - start, true);
      this.appendJournal(`[Plan] Error: ${e.message}`);
      throw e;
    } finally {
      this.isExecuting = false;
    }
  }
}
