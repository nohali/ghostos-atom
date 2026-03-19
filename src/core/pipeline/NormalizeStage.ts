import { GhostAtomImpl } from '../GhostAtomImpl';

export interface NormalizedInput {
  raw: string;
  normalized: string;
  tokens: string[];
  locale: string;
}

export class NormalizeStage extends GhostAtomImpl {
  constructor() {
    super({
      id: 'pipeline:normalize',
      label: 'Normalize',
      category: 'reflex',
      traits: ['pipeline-stage'],
      edges: ['data-flow:pipeline:classify'],
      level: 'L1',
      layer: 'ai',
      profile: 'slim'
    });
  }

  public async execute(input: string): Promise<NormalizedInput> {
    const start = Date.now();
    this.isExecuting = true;
    try {
      this.appendJournal(`[Normalize] Input: "${input}"`);
      
      const normalized = input.trim().toLowerCase();
      const tokens = normalized.split(/\s+/).filter(t => t.length > 0);
      
      this.appendJournal(`[Normalize] Tokens: [${tokens.join(', ')}]`);
      
      // Simple locale detection
      let locale = 'en';
      const frKeywords = ['le', 'la', 'les', 'un', 'une', 'des', 'est', 'sont', 'dans', 'pour', 'avec', 'ouvre', 'ferme', 'va'];
      if (tokens.some(t => frKeywords.includes(t))) {
        locale = 'fr';
      }
      this.appendJournal(`[Normalize] Detected locale: ${locale}`);

      const result: NormalizedInput = {
        raw: input,
        normalized,
        tokens,
        locale
      };

      const duration = Date.now() - start;
      this.appendJournal(`[Normalize] Completed in ${duration}ms`);
      this.metrics.trackExecution(duration);
      return result;
    } catch (e: any) {
      this.metrics.trackExecution(Date.now() - start, true);
      this.appendJournal(`[Normalize] Error: ${e.message}`);
      throw e;
    } finally {
      this.isExecuting = false;
    }
  }
}
