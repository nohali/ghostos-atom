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

  private patterns: { regex: RegExp; handler: (match: RegExpMatchArray, text: string) => Promise<string> }[] = [
    {
      regex: /^(?:ouvre|open|lance)\s+(.+)$/i,
      handler: async (match) => {
        const appName = match[1].trim();
        this.signalBus.emit({ type: 'ghost:app:open', source: this.id, payload: { name: appName } });
        return `Ouverture de l'application : ${appName}`;
      }
    },
    {
      regex: /^(?:ferme|close)\s+(.+)$/i,
      handler: async (match) => {
        const appName = match[1].trim();
        this.signalBus.emit({ type: 'ghost:app:close', source: this.id, payload: { name: appName } });
        return `Fermeture de l'application : ${appName}`;
      }
    },
    {
      regex: /^(?:quelle heure est-il|time|heure)$/i,
      handler: async () => `Il est ${new Date().toLocaleTimeString('fr-FR')}`
    },
    {
      regex: /^(?:quelle est la date|date|jour)$/i,
      handler: async () => `Nous sommes le ${new Date().toLocaleDateString('fr-FR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}`
    },
    {
      regex: /^(?:va à|go to)\s+(.+)$/i,
      handler: async (match) => {
        const view = match[1].trim();
        this.signalBus.emit({ type: 'ghost:view:navigate', source: this.id, payload: { view } });
        return `Navigation vers : ${view}`;
      }
    }
  ];

  public async execute(input: { intent: string; query: string }): Promise<string> {
    const { query } = input;
    const text = query.trim();

    this.appendJournal(`Executing reflex for query: ${text}`);

    for (const pattern of this.patterns) {
      const match = text.match(pattern.regex);
      if (match) {
        return await pattern.handler(match, text);
      }
    }

    return "Commande locale non reconnue.";
  }
}
