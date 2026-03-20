import { GhostAtom } from '../types/atom';
import { GhostAtomImpl } from './GhostAtomImpl';
import { TenantAtom } from './TenantAtom';
import { REGISTRY } from '../constants/system';
import { logger } from './logger';

export class GhostAtomRegistry {
  private static instance: GhostAtomRegistry;
  private atoms: Map<string, GhostAtom> = new Map();
  private listeners: Set<(atoms: GhostAtom[]) => void> = new Set();
  private tenantService: TenantAtom | null = null;

  private constructor() {}

  public static getInstance(): GhostAtomRegistry {
    if (!GhostAtomRegistry.instance) {
      GhostAtomRegistry.instance = new GhostAtomRegistry();
    }
    return GhostAtomRegistry.instance;
  }

  private getTenantId(): string {
    if (!this.tenantService) {
      this.tenantService = TenantAtom.getInstance();
    }
    return this.tenantService.getTenantId();
  }

  private isAccessible(atom: GhostAtom, currentTenant: string): boolean {
    return !atom.tenantId || 
           atom.tenantId === currentTenant || 
           atom.tenantId === REGISTRY.DEFAULT_TENANT;
  }

  public register(atom: GhostAtom) {
    if (!atom.tenantId) {
      atom.tenantId = this.getTenantId();
    }
    this.atoms.set(atom.id, atom);
    this.notify();
  }

  public resolve(id: string): GhostAtom {
    const atom = this.atoms.get(id);
    if (!atom) throw new Error(`Atom ${id} not found in registry`);
    
    const currentTenant = this.getTenantId();
    if (!this.isAccessible(atom, currentTenant)) {
      throw new Error(`Access denied: Atom ${id} belongs to another tenant.`);
    }
    
    return atom;
  }

  public tryResolve(id: string): GhostAtom | null {
    const atom = this.atoms.get(id);
    if (!atom) return null;
    
    const currentTenant = this.getTenantId();
    if (!this.isAccessible(atom, currentTenant)) {
      return null;
    }
    
    return atom;
  }

  public resolveByTrait(trait: string): GhostAtom[] {
    const currentTenant = this.getTenantId();
    return Array.from(this.atoms.values()).filter(atom => 
      atom.traits.includes(trait) && this.isAccessible(atom, currentTenant)
    );
  }

  public resolveByCategory(category: string): GhostAtom[] {
    const currentTenant = this.getTenantId();
    return Array.from(this.atoms.values()).filter(atom => 
      atom.category === category && this.isAccessible(atom, currentTenant)
    );
  }

  public getAll(): GhostAtom[] {
    const currentTenant = this.getTenantId();
    return Array.from(this.atoms.values()).filter(atom => 
      this.isAccessible(atom, currentTenant)
    );
  }

  public loadSnapshot(snapshots: any[]) {
    const currentTenant = this.getTenantId();
    snapshots.forEach(snapshot => {
      if (snapshot.tenantId && snapshot.tenantId !== currentTenant && snapshot.tenantId !== REGISTRY.DEFAULT_TENANT) {
        return;
      }

      let atom = this.tryResolve(snapshot.id);
      if (atom) {
        if (snapshot.genes) {
          Object.entries(snapshot.genes).forEach(([id, gene]: [string, any]) => {
            atom!.setGene(id, gene.value);
          });
        }
        if (snapshot.fitness !== undefined) {
          atom.setFitness(snapshot.fitness);
        }
        if (snapshot.metrics) {
          Object.assign(atom.metrics, snapshot.metrics);
        }
        if (snapshot.status) {
          atom.status = snapshot.status;
        }
      } else {
        const newAtom = new GhostAtomImpl({
          id: snapshot.id,
          label: snapshot.label || snapshot.id,
          category: snapshot.category || 'service',
          profile: snapshot.profile || 'standard',
          level: snapshot.level || 'L1',
          layer: snapshot.layer || 'default',
          traits: snapshot.traits || [],
          edges: snapshot.edges || [],
          genes: snapshot.genes,
          tenantId: snapshot.tenantId || currentTenant
        });
        
        if (snapshot.fitness !== undefined) {
          newAtom.setFitness(snapshot.fitness);
        }
        if (snapshot.metrics) {
          Object.assign(newAtom.metrics, snapshot.metrics);
        }
        if (snapshot.status) {
          newAtom.status = snapshot.status;
        }
        
        this.register(newAtom);
      }
    });
    this.notify();
    logger.info({ count: snapshots.length }, 'Registry hydrated from snapshot');
  }

  public unregister(id: string) {
    this.atoms.delete(id);
    this.notify();
  }

  public dispose(id: string) {
    const atom = this.atoms.get(id);
    if (atom) {
      atom.dispose();
      this.atoms.delete(id);
      this.notify();
    }
  }

  public runGC() {
    const now = Date.now();
    const currentTenant = this.getTenantId();
    
    const policy: Record<string, number> = {
      'reflex': REGISTRY.GC_POLICY.REFLEX,
      'boot': REGISTRY.GC_POLICY.BOOT,
      'widget': REGISTRY.GC_POLICY.WIDGET,
      'agent': REGISTRY.GC_POLICY.AGENT,
    };

    let removedCount = 0;

    for (const [id, atom] of this.atoms.entries()) {
      if (atom.tenantId === REGISTRY.DEFAULT_TENANT || atom.traits.includes('boot-critical')) continue;
      
      const ttl = policy[atom.category];
      if (!ttl) continue;

      const lastActive = atom.metrics.lastActiveAt || 0;
      if (now - lastActive > ttl && atom.status !== 'ACTIVE') {
        this.atoms.delete(id);
        removedCount++;
      }
    }

    if (removedCount > 0) {
      logger.info({ removedCount }, 'Registry GC: Removed inactive atoms');
      this.notify();
    }
  }

  public onChange(callback: (atoms: GhostAtom[]) => void) {
    this.listeners.add(callback);
    return () => {
      this.listeners.delete(callback);
    };
  }

  public notify() {
    const allAtoms = this.getAll();
    this.listeners.forEach(listener => listener(allAtoms));
  }
}

