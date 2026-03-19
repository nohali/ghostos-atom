import { AtomMetrics } from '../../types/atom';

export class AtomMetricsTracker implements AtomMetrics {
  public execCount: number = 0;
  public avgDurationMs: number = 0;
  public errorRate: number = 0;
  public lastActiveAt: number = Date.now();

  public trackExecution(durationMs: number, error: boolean = false) {
    this.execCount++;
    this.lastActiveAt = Date.now();
    if (error) {
      this.errorRate++;
    }
    this.avgDurationMs = (this.avgDurationMs * (this.execCount - 1) + durationMs) / this.execCount;
  }

  public getSnapshot(): AtomMetrics {
    return {
      execCount: this.execCount,
      avgDurationMs: this.avgDurationMs,
      errorRate: this.errorRate,
      lastActiveAt: this.lastActiveAt
    };
  }
}
