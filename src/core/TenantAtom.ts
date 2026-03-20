import { GhostAtomImpl } from './GhostAtomImpl';

export interface TenantConfig {
  id: string;
  name: string;
  domain: string;
  quota: {
    maxAtoms: number;
    maxStorageMb: number;
    aiTierLimit: string;
  };
  features: string[];
}

export class TenantAtom extends GhostAtomImpl {
  private static instance: TenantAtom;
  private currentTenant: TenantConfig | null = null;

  private constructor() {
    super({
      id: 'tenant-service',
      label: 'Tenant Service',
      category: 'service',
      profile: 'standard',
      layer: 'L0',
      traits: ['boot-critical', 'multi-tenant', 'isolation'],
      edges: [],
      level: 'L0'
    });
  }

  public static getInstance(): TenantAtom {
    if (!TenantAtom.instance) {
      TenantAtom.instance = new TenantAtom();
    }
    return TenantAtom.instance;
  }

  public setTenant(tenant: TenantConfig) {
    this.currentTenant = tenant;
    this.appendJournal(`Tenant set to: ${tenant.name} (${tenant.id})`);
  }

  public getTenant(): TenantConfig | null {
    return this.currentTenant;
  }

  public getTenantId(): string {
    return this.currentTenant?.id || 'default';
  }

  public checkQuota(atomCount: number): boolean {
    if (!this.currentTenant) return true;
    return atomCount < this.currentTenant.quota.maxAtoms;
  }
}
