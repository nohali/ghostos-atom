import { GhostAtom, AtomProfile, AtomLevel, AtomCategory } from '../types/atom';
import { GhostAtomImpl } from './GhostAtomImpl';
import { AtomYAMLParser, AtomConfig } from './manifest/AtomYAMLParser';
import { GhostAtomRegistry } from './GhostAtomRegistry';

export class GhostAtomFactory {
  private static instance: GhostAtomFactory;
  private registry: GhostAtomRegistry;

  private constructor() {
    this.registry = GhostAtomRegistry.getInstance();
  }

  public static getInstance(): GhostAtomFactory {
    if (!GhostAtomFactory.instance) {
      GhostAtomFactory.instance = new GhostAtomFactory();
    }
    return GhostAtomFactory.instance;
  }

  public createAtom(config: {
    id: string;
    label: string;
    category: AtomCategory;
    profile: AtomProfile;
    level: AtomLevel;
    layer: string;
    traits: string[];
    edges: string[];
  }): GhostAtom {
    const atom = new GhostAtomImpl(config);
    this.registry.register(atom);
    return atom;
  }

  public createFromYAML(yamlContent: string): GhostAtom {
    const config = AtomYAMLParser.parse(yamlContent);
    const atom = AtomYAMLParser.createAtomFromConfig(config);
    this.registry.register(atom);
    return atom;
  }

  public createService(id: string, label: string, profile: AtomProfile = 'standard'): GhostAtom {
    return this.createAtom({
      id,
      label,
      category: 'service',
      profile,
      level: 'L1',
      layer: 'infra',
      traits: [],
      edges: []
    });
  }

  public createReflex(id: string, label: string, profile: AtomProfile = 'slim'): GhostAtom {
    return this.createAtom({
      id,
      label,
      category: 'reflex',
      profile,
      level: 'L1',
      layer: 'ai',
      traits: [],
      edges: []
    });
  }
}
