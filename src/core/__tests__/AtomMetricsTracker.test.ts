import { describe, it, expect } from 'vitest';
import { AtomMetricsTracker } from '../subsystems/AtomMetricsTracker';

describe('AtomMetricsTracker', () => {
  it('should start with zero counts', () => {
    const tracker = new AtomMetricsTracker();
    expect(tracker.execCount).toBe(0);
    expect(tracker.avgDurationMs).toBe(0);
    expect(tracker.errorRate).toBe(0);
  });

  it('should track successful executions', () => {
    const tracker = new AtomMetricsTracker();
    tracker.trackExecution(100);
    expect(tracker.execCount).toBe(1);
    expect(tracker.avgDurationMs).toBe(100);
    expect(tracker.errorRate).toBe(0);
  });

  it('should compute running average duration', () => {
    const tracker = new AtomMetricsTracker();
    tracker.trackExecution(100);
    tracker.trackExecution(200);
    expect(tracker.execCount).toBe(2);
    expect(tracker.avgDurationMs).toBe(150);
  });

  it('should track errors', () => {
    const tracker = new AtomMetricsTracker();
    tracker.trackExecution(50, true);
    expect(tracker.errorRate).toBe(1);
    tracker.trackExecution(50, true);
    expect(tracker.errorRate).toBe(2);
  });

  it('should return a snapshot', () => {
    const tracker = new AtomMetricsTracker();
    tracker.trackExecution(100);
    const snap = tracker.getSnapshot();
    expect(snap.execCount).toBe(1);
    expect(snap.avgDurationMs).toBe(100);
    expect(snap.errorRate).toBe(0);
    expect(snap.lastActiveAt).toBeTypeOf('number');
  });
});
