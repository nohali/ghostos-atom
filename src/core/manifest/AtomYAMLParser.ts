import yaml from 'js-yaml';
import { GhostAtom, AtomProfile, AtomLevel, AtomCategory } from '../../types/atom';
import { GhostAtomImpl } from '../GhostAtomImpl';
import { AccessControl } from '../AccessControl';
import { ManifestValidator } from './Validator';

export interface AtomConfig {
  id: string;
  label: string;
  category: AtomCategory;
  profile: AtomProfile;
  layer: AtomLevel;
  traits: string[];
  edges?: string[];
  render?: {
    surface: string;
    componentType: string;
  };
  anatomy?: {
    layout: string;
    sizes?: number[];
  };
  slots?: Record<string, any>;
  children?: any[];
  genes?: Record<string, { value: any; range: [any, any]; mutationRate: number; isVisual?: boolean }>;
}

export class AtomYAMLParser {
  public static parse(yamlContent: string): AtomConfig {
    try {
      // Sanitize before parsing
      const ac = AccessControl.getInstance();
      const sanitized = ac.sanitizeManifest(yamlContent);
      
      const config = yaml.load(sanitized) as AtomConfig;

      // Validate manifest
      const validation = ManifestValidator.validate(config);
      if (!validation.valid) {
        throw new Error(`Manifest Validation Error: ${validation.errors?.join(', ')}`);
      }

      return config;
    } catch (e: any) {
      throw new Error(`YAML Parse Error: ${e.message}`);
    }
  }

  public static createAtomFromConfig(config: AtomConfig): GhostAtom {
    const atom = new GhostAtomImpl({
      id: config.id,
      label: config.label,
      category: config.category,
      profile: config.profile,
      level: config.layer,
      layer: (config as any).layer_id || 'default', // Add layer property
      traits: config.traits,
      edges: config.edges || []
    });

    // Hydrate genes
    if (config.genes) {
      Object.entries(config.genes).forEach(([id, gene]) => {
        atom.setGene(id, gene);
      });
    }

    // Store custom config for UI rendering
    (atom as any).renderConfig = config.render;
    (atom as any).anatomy = config.anatomy;
    (atom as any).slots = config.slots;

    return atom;
  }
}
