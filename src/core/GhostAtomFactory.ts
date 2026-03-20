import { GhostAtom, AtomProfile, AtomLevel, AtomCategory } from '../types/atom';
import { GhostAtomImpl } from './GhostAtomImpl';
import { AtomYAMLParser, AtomConfig } from './manifest/AtomYAMLParser';
import { GhostAtomRegistry } from './GhostAtomRegistry';
import { LiveGenome } from './subsystems/LiveGenome';
import { AtomMailbox } from './subsystems/AtomMailbox';
import { GhostCortex } from './subsystems/GhostCortex';
import { PortRegistry } from './subsystems/PortRegistry';
import { GoalEngine } from './subsystems/GoalEngine';

export class GhostAtomFactory {
  private static instance: GhostAtomFactory;
  private static readonly MAX_NESTING_DEPTH = 10;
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

  public createAtom(config: any, depth: number = 0): GhostAtom {
    if (depth > GhostAtomFactory.MAX_NESTING_DEPTH) {
      throw new Error(
        `Maximum atom nesting depth (${GhostAtomFactory.MAX_NESTING_DEPTH}) exceeded. ` +
        `Check manifest for circular or excessively deep children definitions.`
      );
    }

    const atom = new GhostAtomImpl(config);
    this.registry.register(atom);

    // Fractal Composition (parent-child edges)
    if (config.children && Array.from(config.children).length > 0) {
      config.children.forEach((childConfig: any) => {
        const child = this.createAtom({ ...childConfig, parentId: atom.id }, depth + 1);
        atom.edges.push(child.id); // Parent -> Child edge
      });
    }

    return atom;
  }

  public promoteAtom(id: string, newProfile: AtomProfile): GhostAtom {
    const atom = this.registry.resolve(id);
    if (atom.profile === newProfile) return atom;
    
    // Profile Promotion: slim -> standard -> full (irréversible, journalisé)
    if (atom.profile === 'slim' && (newProfile === 'standard' || newProfile === 'full')) {
      this.upgradeAtom(atom, newProfile);
    } else if (atom.profile === 'standard' && newProfile === 'full') {
      this.upgradeAtom(atom, newProfile);
    } else {
      throw new Error(`Invalid profile promotion from ${atom.profile} to ${newProfile}`);
    }
    
    return atom;
  }

  private upgradeAtom(atom: GhostAtom, newProfile: AtomProfile) {
    const oldProfile = atom.profile;
    (atom as any).profile = newProfile;
    atom.appendJournal(`PROMOTE: Profile upgraded from ${oldProfile} to ${newProfile}`);
    
    // Re-initialize subsystems based on new profile
    // This is a simplified version, in a real impl we'd need to carefully add subsystems
    if (newProfile === 'standard' || newProfile === 'full') {
      if (!atom.genome) (atom as any).genome = new LiveGenome(atom.genes || {});
      if (!atom.mailbox) (atom as any).mailbox = new AtomMailbox();
    }
    if (newProfile === 'full') {
      if (!atom.cortex) (atom as any).cortex = new GhostCortex();
      if (!atom.ports) (atom as any).ports = new PortRegistry();
      if (!atom.goals) (atom as any).goals = new GoalEngine();
    }
    
    this.registry.notify();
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
