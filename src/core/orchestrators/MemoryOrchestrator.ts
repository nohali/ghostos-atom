import { BaseOrchestrator } from './BaseOrchestrator';
import { SignalBus } from '../SignalBus';
import { GhostAtomRegistry } from '../GhostAtomRegistry';
import { GhostAtomFactory } from '../GhostAtomFactory';

export class MemoryOrchestrator extends BaseOrchestrator {
  private consolidationInterval: any = null;

  constructor() {
    super('memory-orchestrator', 'Memory Orchestrator', ['memory', 'cognitive']);
    
    // Consolidation (Dream Cycle) Genes
    this.setGene('memory_consolidation_enabled', {
      value: 1,
      range: [0, 1],
      mutationRate: 0
    });

    this.setGene('memory_consolidation_interval_ms', {
      value: 3600000, // 1 hour
      range: [600000, 86400000],
      mutationRate: 0.02
    });

    this.setGene('memory_promote_threshold', {
      value: 0.9,
      range: [0.7, 0.99],
      mutationRate: 0.03
    });

    this.setGene('memory_demote_after_ms', {
      value: 86400000, // 24 hours
      range: [3600000, 604800000],
      mutationRate: 0.02
    });

    this.setGene('memory_archive_after_ms', {
      value: 604800000, // 7 days
      range: [86400000, 2592000000],
      mutationRate: 0.02
    });

    this.setGene('memory_hebbian_enabled', {
      value: 1,
      range: [0, 1],
      mutationRate: 0
    });

    this.setGene('memory_hebbian_decay', {
      value: 0.95,
      range: [0.8, 0.99],
      mutationRate: 0.02
    });

    this.setGene('memory_correlation_threshold', {
      value: 0.6,
      range: [0.3, 0.9],
      mutationRate: 0.04
    });
  }

  activate() {
    super.activate();
    this.startConsolidationCycle();
  }

  deactivate() {
    super.deactivate();
    if (this.consolidationInterval) {
      clearInterval(this.consolidationInterval);
    }
  }

  private startConsolidationCycle() {
    const interval = this.getGeneValue('memory_consolidation_interval_ms', 3600000);
    this.consolidationInterval = setInterval(() => {
      if (this.getGeneValue('memory_consolidation_enabled', 1)) {
        this.consolidate();
      }
    }, interval);
  }

  private async consolidate() {
    this.appendJournal('Starting Memory Consolidation Cycle (Dream Cycle)...');
    
    const registry = GhostAtomRegistry.getInstance();
    const factory = GhostAtomFactory.getInstance();
    const memories = registry.resolveByTrait('memory');

    const stats = {
      promoted: 0,
      demoted: 0,
      archived: 0,
      reinforced: 0,
      pruned: 0
    };

    const now = Date.now();
    const promoteThreshold = this.getGeneValue('memory_promote_threshold', 0.9);
    const demoteAfter = this.getGeneValue('memory_demote_after_ms', 86400000);
    const archiveAfter = this.getGeneValue('memory_archive_after_ms', 604800000);

    memories.forEach(memory => {
      const importance = memory.genome?.genes['importance']?.value || 0;
      const tier = memory.genome?.genes['tier']?.value || 1;
      const lastAccess = memory.metrics?.lastActiveAt || now;
      const idleTime = now - lastAccess;

      // PROMOTE: L2 -> L1
      if (importance > promoteThreshold && tier === 2) {
        memory.setGene('tier', 1);
        factory.promoteAtom(memory.id, 'standard');
        stats.promoted++;
      }
      // DEMOTE: L1 -> L2
      else if (idleTime > demoteAfter && tier === 1) {
        memory.setGene('tier', 2);
        stats.demoted++;
      }
      // ARCHIVE: L2 -> L3
      else if (idleTime > archiveAfter && tier === 2) {
        memory.setGene('tier', 3);
        stats.archived++;
      }
      // PRUNE: importance < 0.1
      else if (importance < 0.1 && tier === 2) {
        registry.dispose(memory.id);
        stats.pruned++;
      }
    });

    this.appendJournal(`Consolidation complete: ${JSON.stringify(stats)}`);
    
    SignalBus.getInstance().emit({ type: 'viz:memory:consolidated', source: this.id, payload: stats });
  }
}
