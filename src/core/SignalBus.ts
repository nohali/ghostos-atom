import { GhostAtom } from '../types/atom';
import { GhostAtomImpl } from './GhostAtomImpl';
import Redis from 'ioredis';
import { logger } from './logger';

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
  private redisPub?: Redis;
  private redisSub?: Redis;

  constructor() {
    super({
      id: 'signal-bus',
      label: 'Signal Bus',
      category: 'service',
      traits: ['boot-critical', 'infra', 'distributed'],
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

    this.initRedis();
    this.activate();
    this.startBatching();
  }

  private initRedis() {
    const redisUrl = process.env.REDIS_URL;
    if (redisUrl) {
      try {
        this.redisPub = new Redis(redisUrl);
        this.redisSub = new Redis(redisUrl);

        this.redisSub.subscribe('ghost-signals', (err) => {
          if (err) {
            logger.error(err, 'Failed to subscribe to Redis channel');
          } else {
            this.appendJournal('Connected to Redis for distributed signaling');
          }
        });

        this.redisSub.on('message', (channel, message) => {
          if (channel === 'ghost-signals') {
            try {
              const signal = JSON.parse(message);
              this.localBroadcast(signal);
            } catch (e) {
              logger.error(e, 'Failed to parse Redis signal');
            }
          }
        });
      } catch (e) {
        logger.error(e, 'Redis connection failed, falling back to local-only');
      }
    }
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

    if (this.redisPub) {
      this.redisPub.publish('ghost-signals', JSON.stringify(fullSignal));
    } else {
      this.signalQueue.push(fullSignal);
    }
    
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
    if (this.timer) {
      if (typeof this.timer === 'number') clearInterval(this.timer);
      else cancelAnimationFrame(this.timer);
    }
    
    const interval = this.genome?.genes['batch_interval_ms']?.value || this.batchInterval;
    
    if (interval <= 16) {
      // Use requestAnimationFrame for high-frequency batching
      const loop = () => {
        this.processQueue();
        this.timer = requestAnimationFrame(loop);
      };
      this.timer = requestAnimationFrame(loop);
    } else {
      // Use setInterval for lower frequency
      this.timer = setInterval(() => this.processQueue(), interval);
    }
  }

  private processQueue() {
    if (this.signalQueue.length === 0) return;

    // Use a local batch to avoid holding up the queue
    const currentBatch = this.signalQueue;
    this.signalQueue = [];

    // Batch processing for better performance
    for (let i = 0; i < currentBatch.length; i++) {
      this.localBroadcast(currentBatch[i]);
    }
  }

  private localBroadcast(signal: Signal) {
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

  /**
   * Neurotransmitter Signaling (v15)
   * Translates system events into visual micro-flashes.
   */
  public neurotransmitter(type: 'DOPAMINE' | 'CORTISOL' | 'SEROTONIN', source: string) {
    const signalType = `neuro:${type.toLowerCase()}`;
    this.emit({
      type: signalType,
      source,
      payload: { 
        color: type === 'DOPAMINE' ? 'blue' : type === 'CORTISOL' ? 'red' : 'green',
        intensity: 1.0
      }
    });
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
