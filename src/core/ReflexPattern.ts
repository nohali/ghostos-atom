import { GhostAtomImpl } from './GhostAtomImpl';
import { GhostAtomRegistry } from './GhostAtomRegistry';

export class ReflexPattern extends GhostAtomImpl {
  constructor(id: string, label: string, action: string, patterns_fr: string[], patterns_en: string[], entities: any = {}, risk: string = 'low') {
    super({
      id,
      label,
      category: 'reflex',
      profile: 'slim',
      level: 'L2',
      layer: 'ai',
      traits: ['reflex', 'pattern'],
      edges: [],
      metadata: {
        action,
        patterns_fr,
        patterns_en,
        entities,
        risk
      }
    });
    GhostAtomRegistry.getInstance().register(this);
  }
}
