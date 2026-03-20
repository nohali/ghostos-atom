import { GhostAtomImpl } from '../GhostAtomImpl';
import { GhostAtomRegistry } from '../GhostAtomRegistry';

export abstract class BaseHandler extends GhostAtomImpl {
  constructor(id: string, label: string, domain: string, action: string) {
    super({
      id,
      label,
      category: 'reflex',
      profile: 'slim',
      level: 'L1',
      layer: 'core',
      traits: ['handler', 'action', `domain:${domain}`],
      edges: ['axiom-registry', 'signal-bus'],
      metadata: { action }
    });
    GhostAtomRegistry.getInstance().register(this);
  }
}
