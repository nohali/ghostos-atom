import { GhostAtomImpl } from '../GhostAtomImpl';
import { SignalBus } from '../SignalBus';

export class HITLGateStage extends GhostAtomImpl {
  private signalBus: SignalBus;

  constructor() {
    super({
      id: 'pipeline:hitl',
      label: 'HITL Gate',
      category: 'reflex',
      traits: ['pipeline-stage'],
      edges: ['data-flow:pipeline:execute'],
      level: 'L1',
      layer: 'ai',
      profile: 'standard'
    });
    this.signalBus = SignalBus.getInstance();
    
    this.setGene('auto_approve_threshold', { 
      value: 0.8, 
      range: [0.5, 1.0], 
      mutationRate: 0.05 
    });
  }

  public async execute(plan: any): Promise<boolean> {
    const start = Date.now();
    this.isExecuting = true;
    try {
      this.appendJournal(`[HITL Gate] Checking plan approval for ${plan.target}...`);
      
      const threshold = this.genome?.genes['auto_approve_threshold']?.value || 0.8;
      
      // Auto-approval logic
      const isT0 = plan.tier === 'T0';
      const isSimple = plan.steps.length <= 2;
      const randomPass = Math.random() < threshold;
      
      let approved = isT0 || isSimple || randomPass;
      
      this.appendJournal(`[HITL Gate] Auto-approval check: T0=${isT0}, Simple=${isSimple}, RandomPass=${randomPass} (Threshold: ${threshold.toFixed(2)})`);
      
      if (!approved) {
        this.appendJournal(`[HITL Gate] Requesting manual approval for ${plan.target}`);
        this.signalBus.emit({ 
          type: 'ghost:hitl:request', 
          source: this.id, 
          payload: { plan, timeout: 30000 } 
        });
        
        // For now, we auto-approve after a short delay to keep the demo moving
        // In a real app, we would wait for a signal back
        await new Promise(resolve => setTimeout(resolve, 1500));
        approved = true;
        this.appendJournal(`[HITL Gate] Auto-approved after timeout for demo`);
      }
      
      this.appendJournal(`[HITL Gate] Result: ${approved ? 'Approved' : 'Rejected'}`);
      
      const duration = Date.now() - start;
      this.appendJournal(`[HITL Gate] Completed in ${duration}ms`);
      this.metrics.trackExecution(duration);
      return approved;
    } catch (e: any) {
      this.metrics.trackExecution(Date.now() - start, true);
      this.appendJournal(`[HITL Gate] Error: ${e.message}`);
      throw e;
    } finally {
      this.isExecuting = false;
    }
  }
}
