import { BaseOrchestrator } from './BaseOrchestrator';
import { EvolvableAtom, GhostAtom } from '../../types/atom';
import { SignalBus } from '../SignalBus';
import { GhostAtomRegistry } from '../GhostAtomRegistry';

export class PersonaOrchestrator extends BaseOrchestrator {
  constructor() {
    super('persona-orchestrator', 'Persona Orchestrator', ['persona', 'cognitive']);
    
    this.setGene('persona_adaptation_rate', {
      value: 0.05,
      range: [0.01, 0.2],
      mutationRate: 0.03
    });

    this.setGene('persona_composition_max', {
      value: 3,
      range: [1, 5],
      mutationRate: 0
    });

    this.setGene('persona_selection_strategy', {
      value: 0, // 0=context-based, 1=user-preference, 2=ai-selected
      range: [0, 2],
      mutationRate: 0
    });
  }

  async composePersonas(personaIds: string[]): Promise<any> {
    this.appendJournal(`Composing personas: ${personaIds.join(', ')}`);
    
    const registry = GhostAtomRegistry.getInstance();
    const personas = personaIds.map(id => registry.tryResolve(id)).filter(p => p !== null) as GhostAtom[];

    if (personas.length === 0) {
      this.appendJournal('No valid personas found for composition.');
      return { genes: {}, sourcePersonas: [] };
    }

    const mergedGenes: Record<string, number> = {};
    let totalFitness = 0;

    personas.forEach(persona => {
      const evolvable = persona as any as EvolvableAtom;
      if (evolvable.genome && evolvable.fitness !== undefined) {
        const weight = evolvable.fitness;
        totalFitness += weight;

        const genes = evolvable.genome.genes;
        Object.entries(genes).forEach(([geneId, gene]: [string, any]) => {
          if (typeof gene.value === 'number') {
            const current = mergedGenes[geneId] ?? 0;
            mergedGenes[geneId] = current + (gene.value * weight);
          }
        });
      }
    });

    if (totalFitness > 0) {
      Object.keys(mergedGenes).forEach(geneId => {
        mergedGenes[geneId] /= totalFitness;
      });
    }

    SignalBus.getInstance().emit({
      type: 'viz:persona:composed',
      source: this.id,
      payload: {
        compositeId: `composed:${personaIds.join(':')}`,
        sourcePersonas: personaIds
      }
    });

    return { genes: mergedGenes, sourcePersonas: personaIds };
  }

  async adaptPersona(personaId: string, feedback: number) {
    this.appendJournal(`Adapting persona ${personaId} based on feedback: ${feedback}`);
    
    // Selection naturelle logic: if feedback is low, mutate genes
    // This would be handled by the NaturalSelectionEngine in a full implementation
    
    SignalBus.getInstance().emit({
      type: 'viz:persona:adapted',
      source: this.id,
      payload: {
        personaId,
        geneChanges: [{ geneId: 'tone_humor', delta: -0.05 }]
      }
    });
  }
}
