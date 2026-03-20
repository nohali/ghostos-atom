import { describe, it, expect, vi } from 'vitest';
import { GhostAtomImpl } from '../GhostAtomImpl';
import { AtomIdentity } from '../../types/atom';

function createAtom(overrides: Partial<AtomIdentity> = {}) {
  return new GhostAtomImpl({
    id: 'test-atom',
    label: 'Test Atom',
    category: 'service',
    traits: ['test'],
    edges: [],
    level: 'L0',
    layer: 'infra',
    profile: 'standard',
    ...overrides,
  } as AtomIdentity);
}

describe('GhostAtomImpl', () => {
  describe('initialization', () => {
    it('should initialize with DECLARED status', () => {
      const atom = createAtom();
      expect(atom.status).toBe('DECLARED');
    });

    it('should set identity fields', () => {
      const atom = createAtom();
      expect(atom.id).toBe('test-atom');
      expect(atom.label).toBe('Test Atom');
      expect(atom.category).toBe('service');
      expect(atom.level).toBe('L0');
    });

    it('should initialize journal and metrics for all profiles', () => {
      const slim = createAtom({ profile: 'slim' });
      expect(slim.journal).toBeDefined();
      expect(slim.metrics).toBeDefined();
    });

    it('should initialize genome and mailbox for standard profile', () => {
      const atom = createAtom({ profile: 'standard' });
      expect(atom.genome).toBeDefined();
      expect(atom.mailbox).toBeDefined();
    });

    it('should initialize cortex, ports, goals for full profile', () => {
      const atom = createAtom({ profile: 'full' });
      expect(atom.cortex).toBeDefined();
      expect(atom.ports).toBeDefined();
      expect(atom.goals).toBeDefined();
    });

    it('should not have cortex/ports/goals for slim profile', () => {
      const atom = createAtom({ profile: 'slim' });
      expect(atom.cortex).toBeUndefined();
      expect(atom.ports).toBeUndefined();
      expect(atom.goals).toBeUndefined();
    });
  });

  describe('lifecycle', () => {
    it('should transition through lifecycle states', () => {
      const atom = createAtom();
      expect(atom.status).toBe('DECLARED');
      atom.activate();
      expect(atom.status).toBe('ACTIVE');
      atom.suspend();
      expect(atom.status).toBe('SUSPENDED');
      atom.resume();
      expect(atom.status).toBe('ACTIVE');
      atom.deactivate();
      expect(atom.status).toBe('IDLE');
      atom.dispose();
      expect(atom.status).toBe('DISPOSED');
    });
  });

  describe('observable', () => {
    it('should notify listeners on state changes', () => {
      const atom = createAtom();
      const listener = vi.fn();
      atom.onChange(listener);
      atom.activate();
      expect(listener).toHaveBeenCalled();
    });

    it('should unsubscribe listeners', () => {
      const atom = createAtom();
      const listener = vi.fn();
      const unsub = atom.onChange(listener);
      unsub();
      atom.activate();
      expect(listener).not.toHaveBeenCalled();
    });

    it('should append journal entries', () => {
      const atom = createAtom();
      atom.appendJournal('custom entry');
      const entries = atom.journal.getAll();
      expect(entries.some(e => e.message === 'custom entry')).toBe(true);
    });
  });

  describe('evolvable', () => {
    it('should set and get gene values', () => {
      const atom = createAtom({ profile: 'standard' });
      atom.setGene('speed', { value: 5, range: [0, 10], mutationRate: 0.1 });
      expect(atom.genome.genes.speed.value).toBe(5);
    });

    it('should update fitness', () => {
      const atom = createAtom({ profile: 'standard' });
      atom.setFitness(1.0);
      expect(atom.fitness).toBeGreaterThan(0.5);
    });

    it('should mutate without errors', () => {
      const atom = createAtom({ profile: 'standard' });
      atom.setGene('speed', { value: 5, range: [0, 10], mutationRate: 1.0 });
      expect(() => atom.mutate()).not.toThrow();
    });
  });

  describe('snapshot', () => {
    it('should produce a valid snapshot', () => {
      const atom = createAtom({ profile: 'standard' });
      atom.activate();
      const snap = atom.toSnapshot();
      expect(snap.id).toBe('test-atom');
      expect(snap.label).toBe('Test Atom');
      expect(snap.status).toBe('ACTIVE');
      expect(snap.metrics).toBeDefined();
      expect(snap.journal).toBeInstanceOf(Array);
    });
  });
});
