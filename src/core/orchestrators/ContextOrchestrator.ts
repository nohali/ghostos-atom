import { BaseOrchestrator } from './BaseOrchestrator';
import { SignalBus } from '../SignalBus';
import { AtomGraph } from '../AtomGraph';
import { GhostAtomRegistry } from '../GhostAtomRegistry';
import { SpawnOrchestrator } from './SpawnOrchestrator';

export class ContextOrchestrator extends BaseOrchestrator {
  constructor() {
    super('context-orchestrator', 'Context Orchestrator', ['kernel', 'orchestrator', 'context', 'cognitive']);
    
    this.setGene('context_max_depth', {
      value: 5,
      range: [3, 10],
      mutationRate: 0
    });

    this.setGene('context_default_ttl_ms', {
      value: 600000, // 10 min
      range: [60000, 3600000],
      mutationRate: 0.03
    });

    this.setGene('context_propagation_delay_ms', {
      value: 0,
      range: [0, 100],
      mutationRate: 0.01
    });

    this.setGene('context_merge_strategy', {
      value: 0, // 0=child-overrides-parent, 1=deep-merge, 2=parent-wins
      range: [0, 2],
      mutationRate: 0
    });
  }

  async createContext(contextId: string, type: string, parent?: string, data: any = {}) {
    this.appendJournal(`Creating context: ${contextId} (type: ${type}, parent: ${parent})`);
    
    const registry = GhostAtomRegistry.getInstance();
    const spawnOrchestrator = registry.resolve('spawn-orchestrator') as SpawnOrchestrator;

    const config = {
      id: contextId,
      label: `Context: ${type}`,
      category: 'service',
      profile: 'standard',
      layer: 'L2',
      traits: ['context', type],
      edges: parent ? [{ target: parent, type: 'dependency', metadata: { role: 'context-parent' } }] : [],
      metadata: { context_type: type, data }
    };

    await spawnOrchestrator.spawnAtom(config, this.id);
    
    SignalBus.getInstance().emit({
      type: 'viz:context:created',
      source: this.id,
      payload: {
        contextId,
        type,
        parent
      }
    });
  }

  public resolveContext(atomId: string): Record<string, any> {
    const registry = GhostAtomRegistry.getInstance();
    const graph = AtomGraph.getInstance();
    
    const contextAtom = registry.tryResolve(atomId);
    if (!contextAtom) return {};

    const dependencies = graph.getDependencies(atomId);
    const parentAtom = dependencies.find(a => 
      a.traits?.includes('context') && 
      a.metadata?.context_type
    );

    const currentData = contextAtom.metadata?.data ?? {};

    if (!parentAtom) return currentData;

    const parentData = this.resolveContext(parentAtom.id);
    
    const strategy = this.getGeneValue('context_merge_strategy', 0);

    if (strategy === 0) { // child-overrides-parent
      return { ...parentData, ...currentData };
    } else if (strategy === 2) { // parent-wins
      return { ...currentData, ...parentData };
    } else { // deep-merge (simplified)
      return { ...parentData, ...currentData };
    }
  }

  async propagateContext(contextId: string, affectedAtoms: string[]) {
    this.appendJournal(`Propagating context ${contextId} to ${affectedAtoms.length} atoms...`);
    
    // In a real implementation, this would update the context of child atoms
    
    SignalBus.getInstance().emit({
      type: 'viz:context:propagated',
      source: this.id,
      payload: {
        contextId,
        affectedAtoms
      }
    });
  }
}
