import { GhostAtomImpl } from './GhostAtomImpl';
import { ExecutionContext, ExecutionResult, DispatchPayload } from '../types/dispatch';
import { GhostAtomRegistry } from './GhostAtomRegistry';
import { SignalBus } from './SignalBus';

export class ActionDispatcher extends GhostAtomImpl {
  private static instance: ActionDispatcher;

  private constructor() {
    super({
      id: 'action-dispatcher',
      label: 'Action Dispatcher',
      category: 'service',
      profile: 'standard',
      level: 'L2',
      layer: 'core',
      traits: ['pipeline', 'router', 'dispatch'],
      edges: ['reflex-engine', 'axiom-registry', 'signal-bus'],
      genes: {
        dispatch_timeout_ms: { value: 5000, range: [1000, 30000], mutationRate: 0.03 },
        hitl_auto_approve_low_risk: { value: 1, range: [0, 1], mutationRate: 0.01 }
      }
    });
    GhostAtomRegistry.getInstance().register(this);
  }

  public static getInstance(): ActionDispatcher {
    if (!ActionDispatcher.instance) {
      ActionDispatcher.instance = new ActionDispatcher();
    }
    return ActionDispatcher.instance;
  }

  public async execute(ctx: ExecutionContext): Promise<ExecutionResult> {
    const { action, entities, risk, matchedPattern } = ctx.input as DispatchPayload;
    const start = Date.now();

    this.appendJournal(`Dispatching action: ${action} with risk: ${risk}`);

    // HITL gate for high risk
    if (risk === 'high' || risk === 'critical') {
      const approved = await this.requestHITL(action, entities, risk);
      if (!approved) {
        this.appendJournal(`Action ${action} rejected by user.`);
        return { success: false, error: 'User rejected action', durationMs: Date.now() - start };
      }
    }

    const registry = GhostAtomRegistry.getInstance();
    
    // 1. Check for declarative gene_mutation in the matched axiom/reflex
    if (matchedPattern) {
      const axiomAtom = registry.tryResolve(matchedPattern);
      if (axiomAtom && axiomAtom.metadata?.gene_mutation) {
        const mutation = axiomAtom.metadata.gene_mutation;
        const targetAtom = registry.tryResolve(mutation.atom);
        
        if (targetAtom && targetAtom.genome) {
          this.appendJournal(`Executing declarative gene mutation on ${mutation.atom}:${mutation.gene}`);
          
          let newValue: any;
          const currentGene = targetAtom.genome.genes[mutation.gene];
          
          if (mutation.toggle) {
            const [v1, v2] = mutation.toggle;
            newValue = currentGene.value === v1 ? v2 : v1;
          } else if (mutation.delta !== undefined) {
            newValue = (currentGene.value || 0) + mutation.delta;
          } else if (mutation.delta_gene) {
            // Delta comes from another gene (possibly in the same atom or axiom)
            const deltaSourceAtom = mutation.delta_source ? registry.tryResolve(mutation.delta_source) : axiomAtom;
            const deltaGene = deltaSourceAtom?.genome?.genes[mutation.delta_gene.replace('-', '')];
            const delta = deltaGene?.value || 0;
            newValue = (currentGene.value || 0) + (mutation.delta_gene.startsWith('-') ? -delta : delta);
          } else if (mutation.value === 'from_entity') {
            newValue = entities[mutation.entity_key || mutation.gene];
          } else if (mutation.value !== undefined) {
            newValue = mutation.value;
          }

          if (newValue !== undefined) {
            // Clamp to range if available
            if (currentGene.range) {
              const [min, max] = currentGene.range;
              if (typeof newValue === 'number') {
                newValue = Math.max(min, Math.min(max, newValue));
              }
            }
            targetAtom.setGene(mutation.gene, newValue);
            
            // If no other handler is needed, return success
            if (!axiomAtom.metadata?.requires_handler) {
              return { success: true, output: { mutation: true, newValue }, durationMs: Date.now() - start };
            }
          }
        }
      }
    }

    // 2. Resolve handler atom (legacy/fallback)
    const handlerAtom = registry.getAll().find(a => a.traits.includes('handler') && a.metadata?.action === action);

    if (!handlerAtom) {
      this.appendJournal(`No handler found for action: ${action}`);
      return { success: false, error: `No handler for action: ${action}`, durationMs: Date.now() - start };
    }

    // Execute handler
    try {
      const result = await handlerAtom.execute(entities);
      
      // Emit signals
      if (result && result.signals) {
        const bus = SignalBus.getInstance();
        result.signals.forEach((sig: string) => bus.emit({ type: sig, source: this.id, payload: result.data }));
      }

      // SFX
      if (result && result.sfx) {
        SignalBus.getInstance().emit({ type: 'ghost:sfx:play', source: this.id, payload: { sound: result.sfx } });
      }

      this.appendJournal(`Action ${action} executed successfully.`);
      return { success: true, output: result, durationMs: Date.now() - start };
    } catch (e: any) {
      this.appendJournal(`Error executing action ${action}: ${e.message}`);
      return { success: false, error: e.message, durationMs: Date.now() - start };
    }
  }

  private async requestHITL(action: string, _entities: any, risk: string): Promise<boolean> {
    // In a real app, this would show a modal. For now, we auto-approve if gene says so or just return true.
    if (this.genome.genes['hitl_auto_approve_low_risk'].value === 1 && risk === 'low') return true;
    
    // Simulate user approval
    this.appendJournal(`HITL requested for ${action}. Auto-approving in simulation.`);
    return true;
  }
}
