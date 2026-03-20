import { describe, it, expect } from 'vitest';
import { LiveGenome } from '../subsystems/LiveGenome';

describe('LiveGenome', () => {
  it('should initialize with given genes', () => {
    const genome = new LiveGenome({
      speed: { value: 5, range: [0, 10], mutationRate: 0.1 }
    });
    expect(genome.genes.speed.value).toBe(5);
  });

  it('should start with fitness 0.5', () => {
    const genome = new LiveGenome();
    expect(genome.fitness).toBe(0.5);
  });

  it('should update fitness with exponential moving average', () => {
    const genome = new LiveGenome();
    genome.setFitness(1.0);
    // 0.5 * 0.9 + 1.0 * 0.1 = 0.55
    expect(genome.fitness).toBeCloseTo(0.55);
  });

  it('should mutate a numeric gene within range', () => {
    const genome = new LiveGenome({
      speed: { value: 5, range: [0, 10], mutationRate: 1.0 }
    });
    genome.mutate();
    expect(genome.genes.speed.value).toBeGreaterThanOrEqual(0);
    expect(genome.genes.speed.value).toBeLessThanOrEqual(10);
  });

  it('should respect mutation cooldown', () => {
    const genome = new LiveGenome({
      speed: { value: 5, range: [0, 10], mutationRate: 1.0 }
    });
    genome.mutate(); // first mutation happens, sets cooldown to 5
    const valueAfterFirst = genome.genes.speed.value;
    genome.mutate(); // should be on cooldown
    expect(genome.genes.speed.value).toBe(valueAfterFirst);
  });

  it('should set gene value', () => {
    const genome = new LiveGenome({
      speed: { value: 5, range: [0, 10], mutationRate: 0.1 }
    });
    genome.setGene('speed', 8);
    expect(genome.genes.speed.value).toBe(8);
  });

  it('should register new genes', () => {
    const genome = new LiveGenome();
    genome.registerGene('agility', { value: 3, range: [0, 10], mutationRate: 0.1 });
    expect(genome.genes.agility.value).toBe(3);
  });

  it('should not mutate if no genes exist', () => {
    const genome = new LiveGenome();
    expect(() => genome.mutate()).not.toThrow();
  });
});
