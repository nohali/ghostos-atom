import { GhostAtomRegistry } from './GhostAtomRegistry';
import { GhostAtom } from '../types/atom';

export class NaturalSelectionEngine {
  private static instance: NaturalSelectionEngine;
  private registry: GhostAtomRegistry;
  private cycleInterval: number = 60000; // 60s
  private timer: any;

  private constructor() {
    this.registry = GhostAtomRegistry.getInstance();
  }

  public static getInstance(): NaturalSelectionEngine {
    if (!NaturalSelectionEngine.instance) {
      NaturalSelectionEngine.instance = new NaturalSelectionEngine();
    }
    return NaturalSelectionEngine.instance;
  }

  public start() {
    if (this.timer) return;
    this.timer = setInterval(() => this.runCycle(), this.cycleInterval);
    console.log('Natural Selection Engine started.');
  }

  public stop() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  private calculateAverageFitness(atoms: GhostAtom[]): number {
    const evolvable = atoms.filter(a => a.profile !== 'slim');
    if (evolvable.length === 0) return 1.0;
    const sum = evolvable.reduce((acc, a) => acc + (a.fitness || 0), 0);
    return sum / evolvable.length;
  }

  private takeSnapshot(atoms: GhostAtom[]): Map<string, { fitness: number; genes: any }> {
    const snapshot = new Map();
    for (const atom of atoms) {
      if (atom.profile !== 'slim') {
        snapshot.set(atom.id, {
          fitness: atom.fitness,
          genes: JSON.parse(JSON.stringify(atom.genome?.genes || {}))
        });
      }
    }
    return snapshot;
  }

  private rollback(snapshot: Map<string, { fitness: number; genes: any }>) {
    console.warn('⚠️ ROLLING BACK Natural Selection cycle: Average fitness dropped > 20%');
    for (const [id, data] of snapshot.entries()) {
      const atom = this.registry.tryResolve(id);
      if (atom) {
        atom.fitness = data.fitness;
        if (atom.genome) {
          Object.entries(data.genes).forEach(([geneId, gene]: [string, any]) => {
            atom.setGene(geneId, gene.value);
          });
        }
        atom.appendJournal('ROLLBACK: Population fitness drop detected. Reverted to previous state.');
      }
    }
  }

  private runCycle() {
    const atoms = this.registry.getAll();
    const oldAvgFitness = this.calculateAverageFitness(atoms);
    const snapshot = this.takeSnapshot(atoms);
    
    console.log(`Running Natural Selection cycle for ${atoms.length} atoms... (Avg Fitness: ${oldAvgFitness.toFixed(2)})`);

    for (const atom of atoms) {
      if (atom.profile === 'slim') continue; // Slim atoms don't evolve

      const fitness = atom.fitness || 0;
      const isBootCritical = atom.traits.includes('boot-critical');

      if (fitness >= 0.9) {
        // PROMOTE: snapshot = template de référence
        (atom as any).promote();
      } else if (fitness >= 0.3) {
        // MUTATE: rate = 0.1 + (1 - fitness) × 0.5
        const mutationRate = 0.1 + (1 - fitness) * 0.5;
        if (Math.random() < mutationRate) {
          atom.mutate();
        }
      } else {
        // fitness < 0.3
        if (isBootCritical) {
          // PROTECT: mutation plafonnée 0.2, JAMAIS extinct
          atom.appendJournal('PROTECT: Low fitness but boot-critical.');
          if (Math.random() < 0.2) {
            atom.mutate();
          }
        } else {
          // EXTINCT: remplacé par clone du meilleur
          atom.appendJournal('EXTINCT: Low fitness, scheduled for replacement.');
          
          // Find best of category
          const categoryAtoms = this.registry.resolveByCategory(atom.category);
          const bestAtom = categoryAtoms
            .filter(a => a.id !== atom.id && a.profile !== 'slim')
            .sort((a, b) => (b.fitness || 0) - (a.fitness || 0))[0];

          if (bestAtom && bestAtom.fitness > fitness) {
            atom.appendJournal(`Replacing genome with clone from ${bestAtom.id} (fitness: ${bestAtom.fitness.toFixed(2)})`);
            (atom as any).cloneGenomeFrom(bestAtom);
          } else {
            // If no better atom in category, try to find ANY high-fitness atom
            const highFitnessAtoms = atoms.filter(a => a.fitness >= 0.9 && a.profile !== 'slim');
            if (highFitnessAtoms.length > 0) {
              const template = highFitnessAtoms[Math.floor(Math.random() * highFitnessAtoms.length)];
              atom.appendJournal(`No better peer found. Cloning from high-fitness template: ${template.id}`);
              (atom as any).cloneGenomeFrom(template);
            }
          }
        }
      }
    }

    // Post-cycle validation
    const newAvgFitness = this.calculateAverageFitness(atoms);
    console.log(`Cycle complete. New Avg Fitness: ${newAvgFitness.toFixed(2)}`);

    if (newAvgFitness < oldAvgFitness * 0.8) {
      this.rollback(snapshot);
    }
  }

  public setCycleInterval(ms: number) {
    this.cycleInterval = ms;
    this.stop();
    this.start();
  }

  public getStatus() {
    const atoms = this.registry.getAll();
    const avgFitness = this.calculateAverageFitness(atoms);
    const evolvable = atoms.filter(a => a.profile !== 'slim');
    const highFitness = evolvable.filter(a => a.fitness >= 0.9).length;
    const lowFitness = evolvable.filter(a => a.fitness < 0.3).length;
    const critical = evolvable.filter(a => a.traits.includes('boot-critical') && a.fitness < 0.3).length;

    return {
      avgFitness,
      totalEvolvable: evolvable.length,
      highFitness,
      lowFitness,
      critical,
      isStable: avgFitness >= 0.7
    };
  }
}
