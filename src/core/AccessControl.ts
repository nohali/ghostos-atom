import { GhostAtomImpl } from './GhostAtomImpl';
import { AuthGateway } from './AuthGateway';

export type Action = 'read' | 'write' | 'delete' | 'admin' | 'execute';
export type Resource = 'atom' | 'user' | 'system' | 'data' | 'config';
export type Sensitivity = 'low' | 'medium' | 'high' | 'critical';

export interface PermissionContext {
  ownerId?: string;
  sensitivity?: Sensitivity;
  layer?: string;
  traits?: string[];
  tenantId?: string;
}

export class AccessControl extends GhostAtomImpl {
  private static instance: AccessControl;
  private auth: AuthGateway;

  private constructor() {
    super({
      id: 'access-control',
      label: 'Access Control',
      category: 'service',
      profile: 'standard',
      layer: 'L1',
      traits: ['abac', 'security', 'isolation', 'fine-grained'],
      edges: [],
      level: 'L1'
    });
    this.auth = AuthGateway.getInstance();
  }

  public static getInstance(): AccessControl {
    if (!AccessControl.instance) {
      AccessControl.instance = new AccessControl();
    }
    return AccessControl.instance;
  }

  public can(action: Action, resource: Resource, context?: PermissionContext): boolean {
    const user = this.auth.getUser();
    if (!user) return false;

    const sensitivity = context?.sensitivity || 'low';
    const role = user.role as string;

    // ABAC Logic
    this.appendJournal(`Checking permission: ${role} -> ${action} on ${resource} (Sensitivity: ${sensitivity})`);

    // 1. Admin bypass (except for critical system resources if we wanted to be super strict)
    if (role === 'admin') return true;

    // 2. Critical resources: only admins
    if (sensitivity === 'critical') return role === 'admin';

    // 3. High sensitivity: admins or specific owners with high trust
    if (sensitivity === 'high') {
      if (role === 'admin') return true;
      if (role === 'user' && context?.ownerId === user.id && action === 'read') return true;
      return false;
    }

    // 4. Standard Role-based rules
    if (role === 'user') {
      // Users can read everything low/medium
      if (action === 'read') return true;
      
      // Users can execute atoms they own or low sensitivity ones
      if (action === 'execute') {
        if (context?.ownerId === user.id) return true;
        return sensitivity === 'low';
      }

      // Users can write to their own resources
      if (action === 'write') {
        if (resource === 'data') return true;
        if (resource === 'atom' && context?.ownerId === user.id) return true;
        if (resource === 'config' && context?.ownerId === user.id) return true;
      }

      // Users can delete their own resources
      if (action === 'delete') {
        return context?.ownerId === user.id && sensitivity !== 'medium';
      }

      return false;
    }

    if (role === 'guest') {
      // Guests can only read low sensitivity data
      return action === 'read' && resource === 'data' && sensitivity === 'low';
    }

    return false;
  }

  public validateTenant(tenantId: string): boolean {
    const user = this.auth.getUser();
    if (!user) return false;
    
    const userTenantId = (user as any).tenantId || user.id;
    const isAuthorized = tenantId === userTenantId || user.role === 'admin';
    
    if (!isAuthorized) {
      this.appendJournal(`Tenant isolation violation: ${user.id} tried to access ${tenantId}`);
    }
    
    return isAuthorized;
  }

  /**
   * Sanitizes input to prevent injection attacks in YAML manifests.
   */
  public sanitizeManifest(yaml: string): string {
    // Basic sanitization: remove potentially dangerous script tags or executable patterns if they were to be evaluated
    // Since we use js-yaml, it's mostly safe, but we should prevent things like !!js/function
    const dangerousPatterns = [
      /!!js\/function/gi,
      /!!js\/eval/gi,
      /<script\b[^>]*>([\s\S]*?)<\/script>/gim,
      /javascript:/gi
    ];

    let sanitized = yaml;
    for (const pattern of dangerousPatterns) {
      sanitized = sanitized.replace(pattern, '[REDACTED]');
    }

    if (sanitized !== yaml) {
      this.appendJournal('MANIFEST_SANITIZATION: Detected and redacted dangerous patterns in YAML.');
    }

    return sanitized;
  }
}
