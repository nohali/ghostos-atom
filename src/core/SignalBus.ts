import { GhostAtom } from '../types/atom';
import { GhostAtomImpl } from './GhostAtomImpl';

export interface Signal {
  type: string;
  source: string;
  target?: string;
  payload?: any;
  timestamp: number;
}

export class SignalBus extends GhostAtomImpl {
  private static instance: SignalBus;
  private subscribers: Map<string, Set<(signal: Signal) => void>> = new Map();
  private signalQueue: Signal[] = [];
  private batchInterval: number = 16; // 60fps batching
  private timer: any;

  constructor() {
    super({
      id: 'signal-bus',
      label: 'Signal Bus',
      category: 'service',
      traits: ['boot-critical', 'infra'],
      edges: [],
      level: 'L0',
      layer: 'infra',
      profile: 'standard'
    });
    
    // Initialize genes
    this.setGene('batch_interval_ms', { 
      value: 16, 
      range: [4, 100], 
      mutationRate: 0.05 
    });

    this.activate();
    this.startBatching();
  }

  public static getInstance(): SignalBus {
    if (!SignalBus.instance) {
      SignalBus.instance = new SignalBus();
    }
    return SignalBus.instance;
  }

  public emit(signal: Partial<Signal> & { type: string; source: string }) {
    const fullSignal: Signal = {
      ...signal,
      timestamp: Date.now()
    };
    this.signalQueue.push(fullSignal);
    this.appendJournal(`Signal emitted: ${fullSignal.type} from ${fullSignal.source}`);
  }

  public subscribe(type: string, callback: (signal: Signal) => void) {
    if (!this.subscribers.has(type)) {
      this.subscribers.set(type, new Set());
    }
    this.subscribers.get(type)!.add(callback);
    return () => this.subscribers.get(type)!.delete(callback);
  }

  private startBatching() {
    if (this.timer) clearInterval(this.timer);
    
    const interval = this.genome?.genes['batch_interval_ms']?.value || this.batchInterval;
    
    this.timer = setInterval(() => {
      if (this.signalQueue.length === 0) return;

      const currentBatch = [...this.signalQueue];
      this.signalQueue = [];

      for (const signal of currentBatch) {
        // Broadcast to specific type subscribers
        const typeSubs = this.subscribers.get(signal.type);
        if (typeSubs) {
          typeSubs.forEach(cb => cb(signal));
        }

        // Broadcast to wildcard subscribers
        const wildcardSubs = this.subscribers.get('*');
        if (wildcardSubs) {
          wildcardSubs.forEach(cb => cb(signal));
        }
      }
    }, interval);
  }

  public mutate() {
    super.mutate();
    // Restart batching if interval changed
    this.startBatching();
  }

  public setBatchInterval(ms: number) {
    this.setGene('batch_interval_ms', ms);
    this.startBatching();
    this.appendJournal(`Batch interval set to ${ms}ms`);
  }
}
