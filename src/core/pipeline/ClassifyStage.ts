import { GhostAtomImpl } from '../GhostAtomImpl';
import { GhostCortex } from '../subsystems/GhostCortex';
import { NormalizedInput } from './NormalizeStage';

export interface ClassificationResult {
  intent: string;
  confidence: number;
  tier: string;
}

export class ClassifyStage extends GhostAtomImpl {
  constructor() {
    super({
      id: 'pipeline:classify',
      label: 'Classify',
      category: 'reflex',
      traits: ['pipeline-stage'],
      edges: ['data-flow:pipeline:route'],
      level: 'L1',
      layer: 'ai',
      profile: 'standard'
    });
    
    // Initialize genes
    this.setGene('confidence_threshold', { 
      value: 0.7, 
      range: [0.3, 0.95], 
      mutationRate: 0.05 
    });
  }

  public async execute(input: NormalizedInput): Promise<ClassificationResult> {
    const start = Date.now();
    this.isExecuting = true;
    try {
      this.appendJournal(`[Classify] Input: "${input.normalized}"`);
      
      let intent = 'general:query';
      let confidence = 0.5;
      
      const text = input.normalized;
      let matchedKeywords: string[] = [];

      // Use cortex to get a baseline tier
      const cortex = GhostCortex.getInstance();
      const decision = cortex.analyze(text);

      if (text.includes('note') || text.includes('écris')) {
        intent = 'app:notes';
        confidence = 0.85;
        matchedKeywords = ['note', 'écris'].filter(k => text.includes(k));
      } else if (text.includes('mail') || text.includes('envoie')) {
        intent = 'app:mail';
        confidence = 0.8;
        matchedKeywords = ['mail', 'envoie'].filter(k => text.includes(k));
      } else if (text.includes('terminal') || text.includes('cmd')) {
        intent = 'app:terminal';
        confidence = 0.9;
        matchedKeywords = ['terminal', 'cmd'].filter(k => text.includes(k));
      } else if (text.includes('observatory') || text.includes('stats')) {
        intent = 'app:observatory';
        confidence = 0.95;
        matchedKeywords = ['observatory', 'stats'].filter(k => text.includes(k));
      } else if (text.includes('ouvre') || text.includes('open') || text.includes('lance')) {
        intent = 'reflex:open-app';
        confidence = 0.9;
        matchedKeywords = ['ouvre', 'open', 'lance'].filter(k => text.includes(k));
      } else if (text.includes('ferme') || text.includes('close')) {
        intent = 'reflex:close-app';
        confidence = 0.9;
        matchedKeywords = ['ferme', 'close'].filter(k => text.includes(k));
      } else if (text.includes('heure') || text.includes('time')) {
        intent = 'reflex:time';
        confidence = 0.95;
        matchedKeywords = ['heure', 'time'].filter(k => text.includes(k));
      } else if (text.includes('date') || text.includes('jour')) {
        intent = 'reflex:date';
        confidence = 0.95;
        matchedKeywords = ['date', 'jour'].filter(k => text.includes(k));
      } else if (text.includes('va à') || text.includes('go to') || text.includes('navigue')) {
        intent = 'reflex:navigate';
        confidence = 0.85;
        matchedKeywords = ['va à', 'go to', 'navigue'].filter(k => text.includes(k));
      } else if (decision.complexity > 4) {
        intent = 'ai:chat';
        confidence = 0.9;
      }

      if (matchedKeywords.length > 0) {
        this.appendJournal(`[Classify] Matched keywords: [${matchedKeywords.join(', ')}]`);
      }
      
      this.appendJournal(`[Classify] Result: ${intent} (confidence: ${confidence.toFixed(2)})`);

      const result: ClassificationResult = {
        intent,
        confidence,
        tier: decision.tier
      };

      const duration = Date.now() - start;
      this.appendJournal(`[Classify] Completed in ${duration}ms`);
      this.metrics.trackExecution(duration);
      return result;
    } catch (e: any) {
      this.metrics.trackExecution(Date.now() - start, true);
      this.appendJournal(`[Classify] Error: ${e.message}`);
      throw e;
    } finally {
      this.isExecuting = false;
    }
  }
}
