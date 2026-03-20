import { BaseOrchestrator } from './BaseOrchestrator';
import { SignalBus } from '../SignalBus';
import { GhostAtom } from '../../types/atom';
import { GhostAtomFactory } from '../GhostAtomFactory';

export class SpawnOrchestrator extends BaseOrchestrator {
  constructor() {
    super('spawn-orchestrator', 'Spawn Orchestrator', ['kernel', 'orchestrator', 'factory', 'spawn']);
    
    this.setGene('spawn_max_atoms_per_minute', {
      value: 50,
      range: [10, 200],
      mutationRate: 0.02
    });

    this.setGene('spawn_default_profile', {
      value: 0, // 0=slim, 1=standard, 2=full
      range: [0, 2],
      mutationRate: 0
    });

    this.setGene('spawn_ephemeral_ttl_ms', {
      value: 300000, // 5 min
      range: [30000, 1800000],
      mutationRate: 0.03
    });

    this.setGene('spawn_template_cache_enabled', {
      value: 1,
      range: [0, 1],
      mutationRate: 0
    });
  }

  private spawnCountLastMinute: number = 0;
  private lastMinuteTimestamp: number = Date.now();

  async spawnAtom(config: any, source: string): Promise<GhostAtom | null> {
    const now = Date.now();
    if (now - this.lastMinuteTimestamp > 60000) {
      this.spawnCountLastMinute = 0;
      this.lastMinuteTimestamp = now;
    }

    const maxPerMinute = this.getGeneValue('spawn_max_atoms_per_minute', 50);
    if (this.spawnCountLastMinute >= maxPerMinute) {
      this.appendJournal(`Spawn rejected: Rate limit exceeded (${maxPerMinute}/min)`);
      return null;
    }

    this.appendJournal(`Spawning atom: ${config.id} (profile: ${config.profile || 'default'}, source: ${source})`);
    
    const factory = GhostAtomFactory.getInstance();
    const atom = factory.createAtom({
      ...config,
      profile: config.profile || this.getGeneValue('spawn_default_profile_label', 'standard'),
      tenantId: this.tenantId
    });

    this.spawnCountLastMinute++;
    
    SignalBus.getInstance().emit({
      type: 'viz:spawn:atom-created',
      source: this.id,
      payload: {
        atomId: atom.id,
        profile: atom.profile,
        source
      }
    });

    return atom;
  }
}
