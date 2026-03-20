import { GhostAtomImpl } from './GhostAtomImpl';
import { GhostAtomRegistry } from './GhostAtomRegistry';

export class SettingsEngine extends GhostAtomImpl {
  private static instance: SettingsEngine;

  private constructor() {
    super({
      id: 'settings-engine',
      label: 'Settings Engine',
      category: 'service',
      profile: 'standard',
      level: 'L2',
      layer: 'core',
      traits: ['settings', 'configuration', 'genome-editor'],
      edges: ['signal-bus'],
      genes: {
        auto_save_delay_ms: { value: 500, range: [100, 5000], mutationRate: 0.02 }
      }
    });
    GhostAtomRegistry.getInstance().register(this);
  }

  public static getInstance(): SettingsEngine {
    if (!SettingsEngine.instance) {
      SettingsEngine.instance = new SettingsEngine();
    }
    return SettingsEngine.instance;
  }

  public setAtomGene(atomId: string, geneId: string, value: any) {
    const registry = GhostAtomRegistry.getInstance();
    const atom = registry.tryResolve(atomId);
    if (atom && atom.setGene) {
      atom.setGene(geneId, value);
      this.appendJournal(`Updated gene ${geneId} of atom ${atomId} to ${value}`);
      return true;
    }
    return false;
  }

  public getAtomGenes(atomId: string) {
    const registry = GhostAtomRegistry.getInstance();
    const atom = registry.tryResolve(atomId);
    return atom?.genome?.genes || {};
  }
}
