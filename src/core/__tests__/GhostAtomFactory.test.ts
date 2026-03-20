import { describe, it, expect, beforeEach } from 'vitest';
import { GhostAtomFactory } from '../GhostAtomFactory';
import { GhostAtomRegistry } from '../GhostAtomRegistry';

// Reset singletons between tests
function resetSingletons() {
  (GhostAtomFactory as any).instance = undefined;
  (GhostAtomRegistry as any).instance = undefined;
}

describe('GhostAtomFactory', () => {
  let factory: GhostAtomFactory;
  let registry: GhostAtomRegistry;

  beforeEach(() => {
    resetSingletons();
    factory = GhostAtomFactory.getInstance();
    registry = GhostAtomRegistry.getInstance();
  });

  it('should return a singleton instance', () => {
    const instance1 = GhostAtomFactory.getInstance();
    const instance2 = GhostAtomFactory.getInstance();
    expect(instance1).toBe(instance2);
  });

  it('should create an atom and register it', () => {
    const atom = factory.createAtom({
      id: 'test-atom',
      label: 'Test Atom',
      category: 'service',
      profile: 'slim',
      level: 'L1',
      layer: 'infra',
      traits: ['test'],
      edges: [],
    });

    expect(atom.id).toBe('test-atom');
    expect(atom.label).toBe('Test Atom');
    expect(atom.category).toBe('service');
    expect(atom.profile).toBe('slim');
    expect(registry.resolve('test-atom')).toBe(atom);
  });

  it('should create atoms with children (fractal composition)', () => {
    const atom = factory.createAtom({
      id: 'parent',
      label: 'Parent',
      category: 'service',
      profile: 'slim',
      level: 'L1',
      layer: 'infra',
      traits: [],
      edges: [],
      children: [
        {
          id: 'child-1',
          label: 'Child 1',
          category: 'service',
          profile: 'slim',
          level: 'L1',
          layer: 'infra',
          traits: [],
          edges: [],
        },
      ],
    });

    expect(atom.edges).toContain('child-1');
    expect(registry.resolve('child-1')).toBeDefined();
  });

  it('should enforce maximum nesting depth', () => {
    // Build a config with depth > 10
    let config: any = {
      id: 'leaf',
      label: 'Leaf',
      category: 'service',
      profile: 'slim',
      level: 'L1',
      layer: 'infra',
      traits: [],
      edges: [],
    };

    for (let i = 11; i >= 0; i--) {
      config = {
        id: `level-${i}`,
        label: `Level ${i}`,
        category: 'service',
        profile: 'slim',
        level: 'L1',
        layer: 'infra',
        traits: [],
        edges: [],
        children: [config],
      };
    }

    expect(() => factory.createAtom(config)).toThrow('Maximum atom nesting depth');
  });

  it('should allow nesting up to the maximum depth', () => {
    // Build a config with exactly depth = 10 (should work)
    let config: any = {
      id: 'leaf',
      label: 'Leaf',
      category: 'service',
      profile: 'slim',
      level: 'L1',
      layer: 'infra',
      traits: [],
      edges: [],
    };

    for (let i = 9; i >= 0; i--) {
      config = {
        id: `level-${i}`,
        label: `Level ${i}`,
        category: 'service',
        profile: 'slim',
        level: 'L1',
        layer: 'infra',
        traits: [],
        edges: [],
        children: [config],
      };
    }

    expect(() => factory.createAtom(config)).not.toThrow();
  });

  it('should promote atom from slim to standard', () => {
    factory.createAtom({
      id: 'promotable',
      label: 'Promotable',
      category: 'service',
      profile: 'slim',
      level: 'L1',
      layer: 'infra',
      traits: [],
      edges: [],
    });

    const promoted = factory.promoteAtom('promotable', 'standard');
    expect(promoted.profile).toBe('standard');
    expect(promoted.genome).toBeDefined();
    expect(promoted.mailbox).toBeDefined();
  });

  it('should reject invalid profile demotion', () => {
    factory.createAtom({
      id: 'full-atom',
      label: 'Full Atom',
      category: 'service',
      profile: 'full',
      level: 'L1',
      layer: 'infra',
      traits: [],
      edges: [],
    });

    expect(() => factory.promoteAtom('full-atom', 'slim')).toThrow('Invalid profile promotion');
  });

  it('should create a service convenience atom', () => {
    const atom = factory.createService('my-service', 'My Service');
    expect(atom.category).toBe('service');
    expect(atom.profile).toBe('standard');
  });

  it('should create a reflex convenience atom', () => {
    const atom = factory.createReflex('my-reflex', 'My Reflex');
    expect(atom.category).toBe('reflex');
    expect(atom.profile).toBe('slim');
  });
});
