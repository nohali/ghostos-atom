import { GhostAtomImpl } from './GhostAtomImpl';

export type CircuitState = 'CLOSED' | 'OPEN' | 'HALF_OPEN';

export class CircuitBreaker extends GhostAtomImpl {
  private state: CircuitState = 'CLOSED';
  private failureCount: number = 0;
  private lastFailureTime: number = 0;
  private successCount: number = 0;

  constructor(id: string, label: string) {
    super({
      id,
      label,
      category: 'service',
      traits: ['boot-critical', 'infra', 'resilience'],
      edges: [],
      level: 'L0',
      layer: 'infra',
      profile: 'standard',
      genes: {
        failure_threshold: { value: 5, range: [1, 20], mutationRate: 0.05 },
        timeout_ms: { value: 10000, range: [1000, 60000], mutationRate: 0.05 },
        half_open_probes: { value: 3, range: [1, 10], mutationRate: 0.05 }
      }
    });
  }

  public async call<T>(fn: () => Promise<T>): Promise<T> {
    const failureThreshold = this.genome.genes['failure_threshold'].value;
    const timeout = this.genome.genes['timeout_ms'].value;
    const halfOpenProbes = this.genome.genes['half_open_probes'].value;

    if (this.state === 'OPEN') {
      if (Date.now() - this.lastFailureTime > timeout) {
        this.transitionTo('HALF_OPEN');
      } else {
        throw new Error(`Circuit Breaker ${this.id} is OPEN`);
      }
    }

    try {
      const result = await fn();
      this.onSuccess(halfOpenProbes);
      return result;
    } catch (error) {
      this.onFailure(failureThreshold);
      throw error;
    }
  }

  private onSuccess(halfOpenProbes: number) {
    if (this.state === 'HALF_OPEN') {
      this.successCount++;
      if (this.successCount >= halfOpenProbes) {
        this.transitionTo('CLOSED');
      }
    } else if (this.state === 'CLOSED') {
      this.failureCount = 0;
    }
    this.appendJournal(`Success in state ${this.state}`);
  }

  private onFailure(failureThreshold: number) {
    this.failureCount++;
    this.lastFailureTime = Date.now();
    
    if (this.state === 'CLOSED' && this.failureCount >= failureThreshold) {
      this.transitionTo('OPEN');
    } else if (this.state === 'HALF_OPEN') {
      this.transitionTo('OPEN');
    }
    
    this.appendJournal(`Failure in state ${this.state} (count: ${this.failureCount})`);
  }

  private transitionTo(newState: CircuitState) {
    this.state = newState;
    this.failureCount = 0;
    this.successCount = 0;
    this.appendJournal(`Transitioned to ${newState}`);
    this.updateUIState({ circuitState: newState });
    this.notify();
  }

  public getState(): CircuitState {
    return this.state;
  }
}
