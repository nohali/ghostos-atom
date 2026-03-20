import { describe, it, expect, beforeEach } from 'vitest';
import { GhostCortex } from '../subsystems/GhostCortex';

describe('GhostCortex', () => {
  let cortex: GhostCortex;

  beforeEach(() => {
    cortex = new GhostCortex();
  });

  it('should return T0 for very short simple input', () => {
    const decision = cortex.analyze('go');
    expect(decision.tier).toBe('T0');
    expect(decision.isManual).toBe(false);
  });

  it('should return higher tier for complex input', () => {
    const decision = cortex.analyze('analyse et compare ces deux approches en detail pour la synthèse');
    expect(decision.complexity).toBeGreaterThan(3);
    expect(['T3', 'T4']).toContain(decision.tier);
  });

  it('should give low complexity to action keywords', () => {
    const decision = cortex.analyze('ouvre');
    expect(decision.factors.goalComplexity).toBe(0);
  });

  it('should add points for question marks', () => {
    const d1 = cortex.analyze('explique');
    const d2 = cortex.analyze('explique?');
    expect(d2.factors.goalComplexity).toBeGreaterThanOrEqual(d1.factors.goalComplexity);
  });

  it('should consider context depth', () => {
    const shallow = cortex.analyze('test', {});
    const deep = cortex.analyze('test', { a: { b: { c: 1 } } });
    expect(deep.factors.contextDepth).toBeGreaterThan(shallow.factors.contextDepth);
  });

  it('should respect manual tier override', () => {
    cortex.setManualTier('T4');
    const decision = cortex.analyze('go');
    expect(decision.tier).toBe('T4');
    expect(decision.isManual).toBe(true);
  });

  it('should clear manual tier', () => {
    cortex.setManualTier('T4');
    cortex.setManualTier(null);
    const decision = cortex.analyze('go');
    expect(decision.isManual).toBe(false);
  });

  it('should handle object input for inputLength', () => {
    const decision = cortex.analyze({ a: 1, b: 2, c: 3, d: 4, e: 5, f: 6 });
    expect(decision.factors.inputLength).toBe(3);
  });

  describe('getTier', () => {
    it('should map complexity ranges to tiers', () => {
      expect(cortex.getTier(0)).toBe('T0');
      expect(cortex.getTier(1)).toBe('T0');
      expect(cortex.getTier(2)).toBe('T1');
      expect(cortex.getTier(3)).toBe('T2');
      expect(cortex.getTier(5)).toBe('T3');
      expect(cortex.getTier(7)).toBe('T4');
      expect(cortex.getTier(10)).toBe('T4');
    });
  });
});
