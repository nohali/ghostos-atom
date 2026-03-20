import { GhostAtomImpl } from '../GhostAtomImpl';
import { AtomCategory, AtomLevel, AtomProfile, GhostAtom } from '../../types/atom';

export abstract class BaseOrchestrator extends GhostAtomImpl {
  constructor(id: string, label: string, traits: string[] = []) {
    super({
      id,
      label,
      category: 'orchestrator',
      level: 'L2',
      layer: 'L2',
      profile: 'full',
      traits: ['kernel', 'orchestrator', ...traits],
      edges: []
    });
    this.status = 'DECLARED';
  }

  async execute(input?: any): Promise<any> {
    this.appendJournal(`Executing orchestrator ${this.label}`);
    return super.execute(input);
  }

  protected getGeneValue(id: string, defaultValue: any): any {
    if (this.genome && this.genome.genes[id]) {
      return this.genome.genes[id].value;
    }
    return defaultValue;
  }
}
