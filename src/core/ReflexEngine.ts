import { GhostAtomImpl } from './GhostAtomImpl';
import { ExecutionContext, ExecutionResult } from '../types/dispatch';
import { GhostAtomRegistry } from './GhostAtomRegistry';

export class ReflexEngine extends GhostAtomImpl {
  private static instance: ReflexEngine;

  private constructor() {
    super({
      id: 'reflex-engine',
      label: 'Reflex Engine (System 1)',
      category: 'service',
      profile: 'standard',
      level: 'L2',
      layer: 'ai',
      traits: ['pipeline', 'system-1', 'nlu', 'pattern-matching', 'evolvable'],
      edges: ['signal-bus', 'axiom-registry', 'action-dispatcher'],
      genes: {
        confidence_threshold: { value: 0.8, range: [0.6, 0.95], mutationRate: 0.06 },
        max_patterns: { value: 100, range: [50, 500], mutationRate: 0.02 },
        priority_boost_recent: { value: 1.2, range: [1.0, 2.0], mutationRate: 0.04 },
        redos_timeout_ms: { value: 5, range: [2, 20], mutationRate: 0.01 }
      }
    });
    GhostAtomRegistry.getInstance().register(this);
  }

  public static getInstance(): ReflexEngine {
    if (!ReflexEngine.instance) {
      ReflexEngine.instance = new ReflexEngine();
    }
    return ReflexEngine.instance;
  }

  public async execute(ctx: ExecutionContext): Promise<ExecutionResult> {
    const input = ctx.input as string;
    if (typeof input !== 'string') {
        return { success: false, error: 'Input must be a string', durationMs: 0 };
    }
    const normalizedInput = input.trim().toLowerCase();
    const start = Date.now();

    // Get all reflex atoms (children or by trait)
    const registry = GhostAtomRegistry.getInstance();
    const reflexAtoms = registry.getAll().filter(a => a.traits.includes('reflex') && a.traits.includes('pattern'));

    // Sort by specificity + priority boost
    const confidenceThreshold = this.genome.genes['confidence_threshold'].value;
    const redosTimeout = this.genome.genes['redos_timeout_ms'].value;

    for (const atom of reflexAtoms) {
      const patterns = [
        ...(atom.metadata?.patterns_fr || []),
        ...(atom.metadata?.patterns_en || [])
      ];

      for (const pattern of patterns) {
        const regex = new RegExp(pattern, 'i');
        const match = this.safeMatch(normalizedInput, regex, redosTimeout);

        if (match) {
          const confidence = 0.9; // Simplified confidence
          if (confidence >= confidenceThreshold) {
            const entities = this.extractEntities(match, atom.metadata?.entities || {});
            this.appendJournal(`Match found: ${atom.id} for input: ${input}`);
            return {
              success: true,
              output: {
                action: atom.metadata?.action,
                entities,
                risk: atom.metadata?.risk || 'low',
                confidence,
                matchedPattern: atom.id,
                tier: 'T0'
              },
              durationMs: Date.now() - start
            };
          }
        }
      }
    }

    this.appendJournal(`No match for input: ${input}`);
    return {
      success: true,
      output: { action: null, fallback: 'pipeline:classify' },
      durationMs: Date.now() - start
    };
  }

  private safeMatch(input: string, regex: RegExp, timeout: number): RegExpMatchArray | null {
    // In JS, we don't have a built-in regex timeout, but we can simulate it for very complex ones
    // For now, just a standard match
    return input.match(regex);
  }

  private extractEntities(match: RegExpMatchArray, entityMap: Record<string, string>): Record<string, any> {
    const entities: Record<string, any> = {};
    Object.entries(entityMap).forEach(([key, placeholder]) => {
      if (placeholder.startsWith('$')) {
        const index = parseInt(placeholder.slice(1));
        if (match[index]) {
          entities[key] = match[index];
        }
      } else {
        entities[key] = placeholder;
      }
    });
    return entities;
  }

  public purge() {
    this.appendJournal('Purging ephemeral reflex atoms...');
    const registry = GhostAtomRegistry.getInstance();
    const ephemeralAtoms = registry.getAll().filter(a => a.traits.includes('ephemeral'));
    ephemeralAtoms.forEach(a => registry.unregister(a.id));
    this.appendJournal(`Purged ${ephemeralAtoms.length} atoms.`);
    this.notify();
  }
}
