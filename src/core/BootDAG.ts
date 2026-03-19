import { GhostAtomImpl } from './GhostAtomImpl';
import { GhostAtomRegistry } from './GhostAtomRegistry';
import { SignalBus } from './SignalBus';

export class BootDAG extends GhostAtomImpl {
  private static instance: BootDAG;
  private registry: GhostAtomRegistry;
  private signalBus: SignalBus;

  constructor() {
    super({
      id: 'boot-dag',
      label: 'Boot DAG',
      category: 'orchestrator',
      traits: ['boot-critical', 'ephemeral'],
      edges: [],
      level: 'L0',
      layer: 'boot',
      profile: 'slim'
    });
    this.registry = GhostAtomRegistry.getInstance();
    this.signalBus = SignalBus.getInstance();
  }

  public static getInstance(): BootDAG {
    if (!BootDAG.instance) {
      BootDAG.instance = new BootDAG();
    }
    return BootDAG.instance;
  }

  public async boot() {
    this.activate();
    this.appendJournal('Starting boot sequence...');

    try {
      // Stage 1: Core Infra
      this.appendJournal('Stage 1: Core Infra...');
      await this.bootStage(['signal-bus', 'cache-service', 'circuit-breaker']);

      // Stage 2: Gateways
      this.appendJournal('Stage 2: Gateways...');
      await this.bootStage(['auth-gateway', 'ai-gateway', 'data-gateway']);

      // Stage 3: Kernel
      this.appendJournal('Stage 3: Kernel...');
      await this.bootStage(['kernel-core']);

      // Stage 4: Facades
      this.appendJournal('Stage 4: Facades...');
      // In a real app, this would be many parallel boots
      await this.bootStage(['auth-facade', 'ai-services-facade']);

      this.appendJournal('Boot sequence completed successfully.');
      this.signalBus.emit({ type: 'boot:completed', source: this.id });
      
      // Self-dispose after boot
      setTimeout(() => this.dispose(), 5000);
    } catch (e: any) {
      this.appendJournal(`Boot failed: ${e.message}`);
      this.signalBus.emit({ type: 'boot:failed', source: this.id, payload: e.message });
    }
  }

  private async bootStage(atomIds: string[]) {
    const promises = atomIds.map(async id => {
      const atom = this.registry.tryResolve(id);
      if (atom) {
        atom.activate();
        this.appendJournal(`Activated ${id}`);
      } else {
        this.appendJournal(`Warning: Atom ${id} not found during boot.`);
      }
    });
    await Promise.all(promises);
  }
}
