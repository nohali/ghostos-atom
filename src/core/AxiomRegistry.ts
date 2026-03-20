import { GhostAtomImpl } from './GhostAtomImpl';
import { Axiom } from '../types/dispatch';
import { GhostAtomRegistry } from './GhostAtomRegistry';

export class AxiomRegistry extends GhostAtomImpl {
  private static instance: AxiomRegistry;
  private axioms: Map<string, Axiom> = new Map();

  private constructor() {
    super({
      id: 'axiom-registry',
      label: 'Axiom Registry',
      category: 'service',
      profile: 'slim',
      level: 'L0',
      layer: 'core',
      traits: ['core', 'registry', 'boot-critical', 'immutable-post-boot'],
      edges: []
    });
    GhostAtomRegistry.getInstance().register(this);
  }

  public static getInstance(): AxiomRegistry {
    if (!AxiomRegistry.instance) {
      AxiomRegistry.instance = new AxiomRegistry();
    }
    return AxiomRegistry.instance;
  }

  public registerAxiom(axiom: Axiom) {
    if (this.status === 'ACTIVE' && this.traits.includes('immutable-post-boot')) {
      this.appendJournal(`Attempted to register axiom ${axiom.id} after boot. Blocked.`);
      return;
    }
    this.axioms.set(axiom.id, Object.freeze(axiom));
    this.appendJournal(`Registered axiom: ${axiom.id}`);
  }

  public getAxiom(id: string): Axiom | undefined {
    return this.axioms.get(id);
  }

  public getAllAxioms(): Axiom[] {
    return Array.from(this.axioms.values());
  }
}
