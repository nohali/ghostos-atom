/**
 * Ghost OS v15 Atomic - Core Types
 */

import { AtomJournal } from '../core/subsystems/AtomJournal';
import { AtomMetricsTracker } from '../core/subsystems/AtomMetricsTracker';
import { LiveGenome } from '../core/subsystems/LiveGenome';
import { AtomMailbox } from '../core/subsystems/AtomMailbox';
import { GhostCortex } from '../core/subsystems/GhostCortex';
import { PortRegistry } from '../core/subsystems/PortRegistry';
import { GoalEngine } from '../core/subsystems/GoalEngine';

export type AtomLevel = 'L0' | 'L1' | 'L2' | 'L3' | 'L4';
export type AtomCategory = 'service' | 'gateway' | 'orchestrator' | 'facade' | 'app' | 'agent' | 'reflex';
export type AtomProfile = 'slim' | 'standard' | 'full';

export interface AtomIdentity {
  id: string;
  label: string;
  category: AtomCategory;
  traits: string[];
  edges: string[];
  level: AtomLevel;
  layer: string;
  profile: AtomProfile;
  genes?: Record<string, Gene>;
  tenantId?: string;
  metadata?: any;
}

export interface ExecutableAtom {
  execute: (input?: any) => Promise<any>;
  cortex: GhostCortex;
  isExecuting: boolean;
  lastResult?: any;
}

export interface RenderableAtom {
  renderConfig: any;
  updateUIState: (state: any) => void;
  getUIState: () => any;
}

export interface EvolvableAtom {
  genome: LiveGenome;
  fitness: number;
  mutate: () => void;
  setFitness: (score: number) => void;
  setGene: (id: string, value: any) => void;
  registerGene: (id: string, gene: Gene) => void;
}

export interface Gene {
  value: any;
  range: [any, any];
  mutationRate: number;
  isVisual?: boolean;
}

export interface ObservableAtom {
  journal: AtomJournal;
  metrics: AtomMetricsTracker;
  appendJournal: (entry: string) => void;
  onChange: (callback: (atom: GhostAtom) => void) => () => void;
}

export interface SearchResult {
  id: string;
  title: string;
  excerpt: string;
  category: string;
  score: number;
  metadata?: any;
}

export interface SearchableAtom {
  search: (query: string) => Promise<SearchResult[]>;
}

export interface AtomMetrics {
  execCount: number;
  avgDurationMs: number;
  errorRate: number;
  lastActiveAt: number;
}

export type GhostAtom = AtomIdentity & 
  Partial<ExecutableAtom> & 
  Partial<RenderableAtom> & 
  Partial<EvolvableAtom> & 
  Partial<SearchableAtom> & 
  ObservableAtom & {
    status: 'DECLARED' | 'REGISTERED' | 'IDLE' | 'ACTIVE' | 'SUSPENDED' | 'DISPOSED';
    mailbox?: AtomMailbox;
    ports?: PortRegistry;
    goals?: GoalEngine;
    activate: () => void;
    deactivate: () => void;
    suspend: () => void;
    resume: () => void;
    dispose: () => void;
    toSnapshot: () => any;
  };
