import { GhostAtomImpl } from './GhostAtomImpl';
import { GhostAtomRegistry } from './GhostAtomRegistry';
import { SignalBus } from './SignalBus';
import { ExecutionContext, ExecutionResult } from '../types/dispatch';

/**
 * ActionGenerator Atom
 * Detects frequent T3 (LLM) queries that could be T0 (Reflex) and creates new atoms at runtime.
 */
export class ActionGenerator extends GhostAtomImpl {
  private static instance: ActionGenerator;
  private queryHistory: Map<string, number> = new Map();

  private constructor() {
    super({
      id: 'action-generator',
      label: 'Action Generator',
      category: 'agent',
      profile: 'full',
      level: 'L2',
      layer: 'kernel',
      traits: ['meta', 'generator', 'ai', 'runtime-enrichment'],
      edges: ['reflex-engine', 'pipeline', 'ai-gateway'],
      genes: {
        gen_enabled: { value: 1, range: [0, 1], mutationRate: 0 },
        gen_auto_detect: { value: 1, range: [0, 1], mutationRate: 0 },
        gen_adoption_threshold: { value: 0.5, range: [0.3, 0.8], mutationRate: 0.04 },
        gen_trial_cycles: { value: 5, range: [3, 20], mutationRate: 0.03 },
        gen_max_generated_per_day: { value: 10, range: [1, 50], mutationRate: 0.02 },
        gen_require_hitl_approval: { value: 1, range: [0, 1], mutationRate: 0 },
        gen_sandbox_timeout_ms: { value: 2000, range: [500, 10000], mutationRate: 0.02 }
      }
    });
    GhostAtomRegistry.getInstance().register(this);
  }

  public static getInstance(): ActionGenerator {
    if (!ActionGenerator.instance) {
      ActionGenerator.instance = new ActionGenerator();
    }
    return ActionGenerator.instance;
  }

  /**
   * Observe a pipeline execution and decide if a new reflex should be generated.
   */
  public async observe(input: string, result: ExecutionResult) {
    if (this.genome.genes['gen_enabled'].value === 0) return;
    if (result.output?.tier !== 'T3' && result.output?.tier !== 'T4') return;
    if (!result.success || !result.output?.action) return;

    const normalizedInput = input.trim().toLowerCase();
    const count = (this.queryHistory.get(normalizedInput) || 0) + 1;
    this.queryHistory.set(normalizedInput, count);

    const threshold = 3; // Simplified threshold for demo
    if (count >= threshold) {
      this.appendJournal(`Frequent T3 query detected: "${input}". Attempting to generate T0 reflex.`);
      await this.generateReflex(input, result.output);
      this.queryHistory.delete(normalizedInput); // Reset after attempt
    }
  }

  private async generateReflex(input: string, output: any) {
    const registry = GhostAtomRegistry.getInstance();
    
    // Check if already exists
    const existing = registry.getAll().find(a => a.id.startsWith('reflex:gen:') && a.metadata?.original_query === input);
    if (existing) return;

    const newId = `reflex:gen:${Math.random().toString(36).substring(7)}`;
    
    // Create a simple pattern from the input
    // In a real system, this would use an LLM to generalize the pattern
    const pattern = `^${input.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`;

    const newReflex = new GhostAtomImpl({
      id: newId,
      label: `Generated Reflex: ${input}`,
      category: 'reflex',
      profile: 'slim',
      level: 'L1',
      layer: 'reflex',
      traits: ['reflex', 'pattern', 'generated'],
      edges: [],
      metadata: {
        action: output.action,
        entities: output.entities,
        risk: output.risk || 'low',
        patterns_fr: [pattern],
        original_query: input,
        generated: true,
        trial_cycles_remaining: this.genome.genes['gen_trial_cycles'].value
      }
    });

    this.appendJournal(`New reflex generated: ${newId} for action ${output.action}`);
    
    if (this.genome.genes['gen_require_hitl_approval'].value === 1) {
      SignalBus.getInstance().emit({
        type: 'ghost:hitl:request',
        source: this.id,
        payload: {
          type: 'adoption',
          atomId: newId,
          message: `Ghost OS a appris un nouveau raccourci pour : "${input}". Voulez-vous l'activer ?`
        }
      });
    } else {
      registry.register(newReflex);
    }
  }
}
