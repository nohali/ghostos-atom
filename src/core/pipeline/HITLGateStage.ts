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

  private async waitForApproval(planId: string): Promise<boolean> {
    return new Promise((resolve) => {
      const timeout = setTimeout(() => {
        this.appendJournal(`[HITL Gate] Timeout waiting for approval for ${planId}. Auto-approving for demo.`);
        unsubscribe();
        resolve(true);
      }, 5000);

      const unsubscribe = this.signalBus.subscribe('ghost:hitl:response', (signal) => {
        if (signal.payload.planId === planId || signal.payload.planId === 'current-plan') {
          this.appendJournal(`[HITL Gate] Received manual response: ${signal.payload.approved ? 'Approved' : 'Rejected'}`);
          clearTimeout(timeout);
          unsubscribe();
          resolve(signal.payload.approved);
        }
      });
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
      
      // Get confidence from classification (we need to pass it through the pipeline)
      // For now we'll simulate it based on complexity
      const confidence = 1 - (plan.complexity / 10);
      
      let approved = isT0 || (isSimple && confidence > threshold);
      
      this.appendJournal(`[HITL Gate] Auto-approval check: T0=${isT0}, Simple=${isSimple}, Confidence=${confidence.toFixed(2)} (Threshold: ${threshold.toFixed(2)})`);
      
      if (!approved) {
        this.appendJournal(`[HITL Gate] Requesting manual approval for ${plan.target}`);
        this.signalBus.emit({ 
          type: 'ghost:hitl:request', 
          source: this.id, 
          payload: { plan, timeout: 30000 } 
        });
        
        // Wait for approval signal
        approved = await this.waitForApproval(plan.id || 'current-plan');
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
