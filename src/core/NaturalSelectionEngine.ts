import { GhostAtomRegistry } from './GhostAtomRegistry';
import { GhostAtom } from '../types/atom';
import { EVOLUTION } from '../constants/system';
import { logger } from './logger';

export class NaturalSelectionEngine {
  private static instance: NaturalSelectionEngine;
  private registry: GhostAtomRegistry;
  private cycleInterval: number = EVOLUTION.DEFAULT_CYCLE_INTERVAL_MS;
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
    logger.info('Natural Selection Engine started.');
  }

  public stop() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  private calculateAverageFitness(atoms: GhostAtom[]): number {
    const evolvableAtoms = atoms.filter(atom => atom.profile !== 'slim');
    if (evolvableAtoms.length === 0) return 1.0;
    const totalFitness = evolvableAtoms.reduce((sum, atom) => sum + (atom.fitness || 0), 0);
    return totalFitness / evolvableAtoms.length;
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
    logger.warn({ threshold: EVOLUTION.ROLLBACK_THRESHOLD }, `⚠️ ROLLING BACK Natural Selection cycle: Average fitness dropped too much`);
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
    
    logger.debug({ atomCount: atoms.length, avgFitness: oldAvgFitness.toFixed(2) }, 'Running Natural Selection cycle');

    for (const atom of atoms) {
      if (atom.profile === 'slim') continue; // Slim atoms don't evolve

      const fitness = atom.fitness || 0;
      const isBootCritical = atom.traits.includes('boot-critical');

      if (fitness >= EVOLUTION.PROMOTION_THRESHOLD) {
        // PROMOTE: snapshot = template de référence
        (atom as any).promote();
      } else if (fitness >= EVOLUTION.MUTATION_THRESHOLD) {
        // MUTATE: rate = base + (1 - fitness) × multiplier
        const mutationRate = EVOLUTION.BASE_MUTATION_RATE + (1 - fitness) * EVOLUTION.MUTATION_RATE_MULTIPLIER;
        if (Math.random() < mutationRate) {
          atom.mutate();
        }
      } else {
        // fitness < threshold
        if (isBootCritical) {
          // PROTECT: mutation plafonnée, JAMAIS extinct
          atom.appendJournal('PROTECT: Low fitness but boot-critical.');
          if (Math.random() < EVOLUTION.PROTECTED_MUTATION_RATE) {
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
            const highFitnessAtoms = atoms.filter(a => a.fitness >= EVOLUTION.PROMOTION_THRESHOLD && a.profile !== 'slim');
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
    logger.debug({ newAvgFitness: newAvgFitness.toFixed(2) }, 'Cycle complete');

    if (newAvgFitness < oldAvgFitness * EVOLUTION.ROLLBACK_THRESHOLD) {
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
    const highFitness = evolvable.filter(a => a.fitness >= EVOLUTION.PROMOTION_THRESHOLD).length;
    const lowFitness = evolvable.filter(a => a.fitness < EVOLUTION.MUTATION_THRESHOLD).length;
    const critical = evolvable.filter(a => a.traits.includes('boot-critical') && a.fitness < EVOLUTION.MUTATION_THRESHOLD).length;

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

