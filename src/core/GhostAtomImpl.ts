import { GhostAtom, AtomIdentity, AtomProfile } from '../types/atom';
import { AtomJournal } from './subsystems/AtomJournal';
import { AtomMetricsTracker } from './subsystems/AtomMetricsTracker';
import { LiveGenome } from './subsystems/LiveGenome';
import { AtomMailbox } from './subsystems/AtomMailbox';
import { GhostCortex } from './subsystems/GhostCortex';
import { PortRegistry } from './subsystems/PortRegistry';
import { GoalEngine } from './subsystems/GoalEngine';

export class GhostAtomImpl implements GhostAtom {
  // Identity
  id: string;
  label: string;
  category: any;
  traits: string[];
  edges: string[];
  level: any;
  layer: string;
  profile: AtomProfile;
  tenantId?: string;
  metadata?: any;

  // State
  status: 'DECLARED' | 'REGISTERED' | 'IDLE' | 'ACTIVE' | 'SUSPENDED' | 'DISPOSED' = 'DECLARED';
  
  // Observable
  journal: AtomJournal;
  metrics: AtomMetricsTracker;
  private listeners: Set<(atom: GhostAtom) => void> = new Set();

  // Evolvable (Optional)
  genome!: LiveGenome;
  fitness: number = 0.5;

  // Executable (Optional)
  cortex!: GhostCortex;
  isExecuting: boolean = false;
  lastResult?: any;

  // Renderable (Optional)
  renderConfig: any;
  private uiState: any = {};

  // Subsystems
  mailbox?: AtomMailbox;
  ports?: PortRegistry;
  goals?: GoalEngine;

  constructor(identity: AtomIdentity) {
    this.id = identity.id;
    this.label = identity.label;
    this.category = identity.category;
    this.traits = identity.traits;
    this.edges = identity.edges;
    this.level = identity.level;
    this.layer = identity.layer;
    this.profile = identity.profile;
    this.tenantId = identity.tenantId;
    this.metadata = identity.metadata;
    
    // Initialize required subsystems
    this.journal = new AtomJournal(this.profile === 'slim' ? 50 : 200);
    this.metrics = new AtomMetricsTracker();

    // Initialize optional subsystems based on profile
    if (this.profile === 'standard' || this.profile === 'full') {
      this.genome = new LiveGenome(identity.genes || {});
      this.mailbox = new AtomMailbox();
    }

    if (this.profile === 'full') {
      this.cortex = new GhostCortex();
      this.ports = new PortRegistry();
      this.goals = new GoalEngine();

      // Add default genes for full profile if missing
      if (!this.genome.genes['local_threshold']) {
        this.genome.genes['local_threshold'] = { value: 3, range: [0, 5], mutationRate: 0.05 };
      }
      if (!this.genome.genes['cloud_threshold']) {
        this.genome.genes['cloud_threshold'] = { value: 6, range: [5, 10], mutationRate: 0.05 };
      }

      // Initial sync of thresholds from genes
      const local = this.genome.genes['local_threshold']?.value ?? 3;
      const cloud = this.genome.genes['cloud_threshold']?.value ?? 6;
      this.cortex.setThresholds(local, cloud);
    }
    
    this.appendJournal(`Atom ${this.id} initialized as ${this.profile}`);
  }

  // Lifecycle
  activate() {
    this.status = 'ACTIVE';
    this.appendJournal('Activated');
    this.notify();
  }

  deactivate() {
    this.status = 'IDLE';
    this.appendJournal('Deactivated');
    this.notify();
  }

  suspend() {
    this.status = 'SUSPENDED';
    this.appendJournal('Suspended');
    this.notify();
  }

  resume() {
    this.status = 'ACTIVE';
    this.appendJournal('Resumed');
    this.notify();
  }

  dispose() {
    this.status = 'DISPOSED';
    this.appendJournal('Disposed');
    this.notify();
  }

  // Observable
  appendJournal(entry: string) {
    this.journal.append(entry);
    this.notify();
  }

  onChange(callback: (atom: GhostAtom) => void) {
    this.listeners.add(callback);
    return () => this.listeners.delete(callback);
  }

  protected notify() {
    this.listeners.forEach(l => l(this));
  }

  // Executable
  async execute(input?: any): Promise<any> {
    if (this.isExecuting) return;
    this.isExecuting = true;
    const start = Date.now();
    try {
      this.appendJournal(`Executing with input: ${JSON.stringify(input)}`);
      // Logic here
      this.metrics.trackExecution(Date.now() - start);
      return null;
    } catch (e: any) {
      this.metrics.trackExecution(Date.now() - start, true);
      this.appendJournal(`Error: ${e.message}`);
      throw e;
    } finally {
      this.isExecuting = false;
      this.notify();
    }
  }

  // Evolvable
  mutate() {
    if (this.genome) {
      this.appendJournal('Mutating genome...');
      this.genome.mutate();
      this.notify();
    }
  }

  promote() {
    this.appendJournal('PROMOTE: High fitness achieved. Genome locked as reference.');
    // In a real implementation, we could save this to a 'templates' registry
    this.notify();
  }

  setFitness(score: number) {
    if (this.genome) {
      this.genome.setFitness(score);
      this.fitness = this.genome.fitness;
      this.notify();
    } else {
      this.fitness = this.fitness * 0.9 + score * 0.1;
      this.notify();
    }
  }

  setGene(id: string, value: any) {
    if (this.genome) {
      if (typeof value === 'object' && value.range && value.mutationRate !== undefined) {
        this.genome.registerGene(id, value);
      } else {
        this.genome.setGene(id, value);
      }
      this.appendJournal(`Gene ${id} set to ${JSON.stringify(value)}`);
      
      // Sync with cortex if applicable
      if (this.cortex) {
        if (id === 'local_threshold' || id === 'cloud_threshold') {
          const local = this.genome.genes['local_threshold']?.value ?? 3;
          const cloud = this.genome.genes['cloud_threshold']?.value ?? 6;
          this.cortex.setThresholds(local, cloud);
        }
      }
      
      this.notify();
    }
  }

  registerGene(id: string, gene: any) {
    if (this.genome) {
      this.genome.registerGene(id, gene);
      this.appendJournal(`Gene ${id} registered: ${JSON.stringify(gene)}`);
      this.notify();
    }
  }

  cloneGenomeFrom(other: GhostAtom) {
    if (!this.genome || !other.genome) return;
    
    this.appendJournal(`Cloning genome from ${other.id}`);
    
    // Copy genes
    Object.keys(other.genome.genes).forEach(geneId => {
      const otherGene = other.genome.genes[geneId];
      this.genome.setGene(geneId, otherGene.value);
    });
    
    // Copy fitness
    this.fitness = other.fitness;
    this.notify();
  }

  // Renderable
  updateUIState(state: any) {
    this.uiState = { ...this.uiState, ...state };
    this.notify();
  }

  getUIState() {
    return this.uiState;
  }

  toSnapshot() {
    return {
      id: this.id,
      label: this.label,
      status: this.status,
      metrics: this.metrics.getSnapshot(),
      fitness: this.fitness,
      genes: this.genome?.genes || {},
      journal: this.journal.getAll(),
      metadata: this.metadata
    };
  }
}
