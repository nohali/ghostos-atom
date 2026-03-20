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
      steps.push({ id: 1, action: 'analyze_context', status: 'pending', description: `Analyse du contexte pour ${route.target}` });
      
      // Step 2: Intent-specific planning
      if (route.target.startsWith('app:')) {
        const appName = route.target.split(':')[1];
        steps.push({ id: 2, action: 'app_interaction', status: 'pending', description: `Préparation de l'interaction avec l'application ${appName}` });
      } else if (route.target.startsWith('reflex:')) {
        steps.push({ id: 2, action: 'reflex_lookup', status: 'pending', description: 'Recherche de la commande réflexe locale' });
      } else {
        steps.push({ id: 2, action: 'ai_reasoning', status: 'pending', description: `Génération du raisonnement via ${route.model}` });
      }
      
      // Step 3: Tier-specific execution prep
      if (route.tier === 'T3' || route.tier === 'T4') {
        steps.push({ id: 3, action: 'cloud_api_call', status: 'pending', description: `Appel de l'API Cloud (${route.tier})` });
      } else if (route.tier === 'T1' || route.tier === 'T2') {
        steps.push({ id: 3, action: 'local_llm_call', status: 'pending', description: `Appel du modèle local (${route.tier})` });
      }
      
      // Step 4: Formatting
      if (maxSteps >= 4) {
        steps.push({ id: 4, action: 'format_output', status: 'pending', description: 'Mise en forme de la réponse pour l\'interface' });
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
