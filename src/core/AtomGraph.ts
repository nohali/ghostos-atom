import { GhostAtom, AtomLevel } from '../types/atom';
import { GhostAtomRegistry } from './GhostAtomRegistry';

export class AtomGraph {
  private static instance: AtomGraph;
  private registry: GhostAtomRegistry;

  private constructor() {
    this.registry = GhostAtomRegistry.getInstance();
  }

  public static getInstance(): AtomGraph {
    if (!AtomGraph.instance) {
      AtomGraph.instance = new AtomGraph();
    }
    return AtomGraph.instance;
  }

  /**
   * Validates layer rules:
   * L0 -> L0 only
   * L1 -> L0, L1
   * L2 -> L0, L1, L2
   * L3 -> L0, L1, L2, L3
   * L4 -> L3 only (STRICT)
   */
  public validateLayer(atom: GhostAtom): boolean {
    const edges = atom.edges || [];
    const level = atom.level;

    for (const edgeId of edges) {
      const target = this.registry.tryResolve(edgeId);
      if (!target) continue; // Lazy resolution might happen later

      const targetLevel = target.level;

      if (level === 'L0' && targetLevel !== 'L0') return false;
      if (level === 'L1' && !['L0', 'L1'].includes(targetLevel)) return false;
      if (level === 'L2' && !['L0', 'L1', 'L2'].includes(targetLevel)) return false;
      if (level === 'L3' && !['L0', 'L1', 'L2', 'L3'].includes(targetLevel)) return false;
      if (level === 'L4' && targetLevel !== 'L3') return false;
    }

    return true;
  }

  public getDependencies(id: string): GhostAtom[] {
    const atom = this.registry.resolve(id);
    return (atom.edges || [])
      .map(edgeId => this.registry.tryResolve(edgeId))
      .filter((a): a is GhostAtom => a !== null);
  }

  public getDependents(id: string): GhostAtom[] {
    return this.registry.getAll().filter(a => (a.edges || []).includes(id));
  }

  public validateAll(): string[] {
    const errors: string[] = [];
    const allAtoms = this.registry.getAll();

    for (const atom of allAtoms) {
      if (!this.validateLayer(atom)) {
        errors.push(`Layer violation: ${atom.id} (${atom.level}) depends on an invalid layer.`);
      }
    }

    return errors;
  }
}
