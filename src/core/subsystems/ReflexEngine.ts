import { GhostAtomImpl } from '../GhostAtomImpl';
import { SignalBus } from '../SignalBus';

export class ReflexEngine extends GhostAtomImpl {
  private static instance: ReflexEngine;
  private signalBus: SignalBus;

  constructor() {
    super({
      id: 'reflex:engine',
      label: 'Reflex Engine',
      category: 'reflex',
      traits: ['ai-domain', 'reflex-root'],
      edges: [],
      level: 'L1',
      layer: 'ai',
      profile: 'slim'
    });
    this.signalBus = SignalBus.getInstance();
  }

  public static getInstance(): ReflexEngine {
    if (!ReflexEngine.instance) {
      ReflexEngine.instance = new ReflexEngine();
    }
    return ReflexEngine.instance;
  }

  public async execute(input: { intent: string; query: string }): Promise<string> {
    const { intent, query } = input;
    const text = query.toLowerCase();

    this.appendJournal(`Executing reflex for intent: ${intent}`);

    switch (intent) {
      case 'reflex:open-app': {
        const appName = text.replace(/ouvre|open|lance/g, '').trim();
        this.signalBus.emit({ type: 'ghost:app:open', source: this.id, payload: { name: appName } });
        return `Ouverture de l'application : ${appName}`;
      }
      case 'reflex:close-app': {
        const appName = text.replace(/ferme|close/g, '').trim();
        this.signalBus.emit({ type: 'ghost:app:close', source: this.id, payload: { name: appName } });
        return `Fermeture de l'application : ${appName}`;
      }
      case 'reflex:time':
        return `Il est ${new Date().toLocaleTimeString('fr-FR')}`;
      case 'reflex:date':
        return `Nous sommes le ${new Date().toLocaleDateString('fr-FR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}`;
      case 'reflex:navigate': {
        const view = text.replace(/va à|go to/g, '').trim();
        this.signalBus.emit({ type: 'ghost:view:navigate', source: this.id, payload: { view } });
        return `Navigation vers : ${view}`;
      }
      default:
        return "Commande locale non reconnue.";
    }
  }
}
