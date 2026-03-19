import { GhostAtom } from '../types/atom';
import { GhostAtomImpl } from './GhostAtomImpl';

export class GhostAtomRegistry {
  private static instance: GhostAtomRegistry;
  private atoms: Map<string, GhostAtom> = new Map();
  private listeners: Set<(atoms: GhostAtom[]) => void> = new Set();

  private constructor() {}

  public static getInstance(): GhostAtomRegistry {
    if (!GhostAtomRegistry.instance) {
      GhostAtomRegistry.instance = new GhostAtomRegistry();
    }
    return GhostAtomRegistry.instance;
  }

  public register(atom: GhostAtom) {
    this.atoms.set(atom.id, atom);
    this.notify();
  }

  public resolve(id: string): GhostAtom {
    const atom = this.atoms.get(id);
    if (!atom) throw new Error(`Atom ${id} not found in registry`);
    return atom;
  }

  public tryResolve(id: string): GhostAtom | null {
    return this.atoms.get(id) || null;
  }

  public resolveByTrait(trait: string): GhostAtom[] {
    return Array.from(this.atoms.values()).filter(a => a.traits.includes(trait));
  }

  public resolveByCategory(category: string): GhostAtom[] {
    return Array.from(this.atoms.values()).filter(a => a.category === category);
  }

  public getAll(): GhostAtom[] {
    return Array.from(this.atoms.values());
  }

  public loadSnapshot(snapshots: any[]) {
    snapshots.forEach(snapshot => {
      let atom = this.tryResolve(snapshot.id);
      if (atom) {
        // Update existing atom
        if (snapshot.genes) {
          Object.entries(snapshot.genes).forEach(([id, gene]: [string, any]) => {
            atom!.setGene(id, gene.value);
          });
        }
        if (snapshot.fitness !== undefined) {
          atom.setFitness(snapshot.fitness);
        }
        // Restore metrics
        if (snapshot.metrics) {
          Object.assign(atom.metrics, snapshot.metrics);
        }
        // Restore status
        if (snapshot.status) {
          atom.status = snapshot.status;
        }
      } else {
        // Create new atom from snapshot
        // We use GhostAtomImpl as the base class for restored atoms
        const newAtom = new GhostAtomImpl({
          id: snapshot.id,
          label: snapshot.label || snapshot.id,
          category: snapshot.category || 'service',
          profile: snapshot.profile || 'standard',
          level: snapshot.level || 'L1',
          layer: snapshot.layer || 'default',
          traits: snapshot.traits || [],
          edges: snapshot.edges || [],
          genes: snapshot.genes
        });
        
        if (snapshot.fitness !== undefined) {
          newAtom.setFitness(snapshot.fitness);
        }
        if (snapshot.metrics) {
          Object.assign(newAtom.metrics, snapshot.metrics);
        }
        if (snapshot.status) {
          newAtom.status = snapshot.status;
        }
        
        this.register(newAtom);
      }
    });
    this.notify();
    console.log(`Registry hydrated from snapshot: ${snapshots.length} atoms restored.`);
  }

  public unregister(id: string) {
    this.atoms.delete(id);
    this.notify();
  }

  public subscribe(callback: (atoms: GhostAtom[]) => void) {
    this.listeners.add(callback);
    return () => this.listeners.delete(callback);
  }

  private notify() {
    const allAtoms = this.getAll();
    this.listeners.forEach(l => l(allAtoms));
  }
}
