import { describe, it, expect } from 'vitest';
import { CircuitBreaker } from '../CircuitBreaker';

describe('CircuitBreaker', () => {
  it('should start in CLOSED state', () => {
    const cb = new CircuitBreaker('cb-test', 'Test CB');
    expect(cb.getState()).toBe('CLOSED');
  });

  it('should pass through successful calls', async () => {
    const cb = new CircuitBreaker('cb-test', 'Test CB');
    const result = await cb.call(async () => 42);
    expect(result).toBe(42);
    expect(cb.getState()).toBe('CLOSED');
  });

  it('should open after reaching failure threshold', async () => {
    const cb = new CircuitBreaker('cb-test', 'Test CB');
    // Default threshold is 5
    for (let i = 0; i < 5; i++) {
      try {
        await cb.call(async () => { throw new Error('fail'); });
      } catch {}
    }
    expect(cb.getState()).toBe('OPEN');
  });

  it('should reject calls when OPEN', async () => {
    const cb = new CircuitBreaker('cb-test', 'Test CB');
    // Force open by failing 5 times
    for (let i = 0; i < 5; i++) {
      try {
        await cb.call(async () => { throw new Error('fail'); });
      } catch {}
    }
    await expect(cb.call(async () => 'ok')).rejects.toThrow('Circuit Breaker cb-test is OPEN');
  });

  it('should propagate errors from the wrapped function', async () => {
    const cb = new CircuitBreaker('cb-test', 'Test CB');
    await expect(
      cb.call(async () => { throw new Error('custom error'); })
    ).rejects.toThrow('custom error');
  });
});
