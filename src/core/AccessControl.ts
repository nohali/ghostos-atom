import { GhostAtomImpl } from './GhostAtomImpl';
import { AuthGateway } from './AuthGateway';
import { SignalBus } from './SignalBus';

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
  private signalBus: SignalBus;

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
    this.signalBus = SignalBus.getInstance();
  }

  public static getInstance(): AccessControl {
    if (!AccessControl.instance) {
      AccessControl.instance = new AccessControl();
    }
    return AccessControl.instance;
  }

  public can(action: Action, resource: Resource, context?: PermissionContext): boolean {
    const user = this.auth.getUser();
    if (!user) {
      this.reportViolation('anonymous', action, resource, 'No user session');
      return false;
    }

    const sensitivity = context?.sensitivity || 'low';
    const role = user.role as string;

    // ABAC Logic
    this.appendJournal(`Checking permission: ${role} -> ${action} on ${resource} (Sensitivity: ${sensitivity})`);

    let allowed = false;

    // 1. Admin bypass
    if (role === 'admin') allowed = true;

    // 2. Critical resources: only admins
    else if (sensitivity === 'critical') allowed = role === 'admin';

    // 3. High sensitivity: admins or specific owners with high trust
    else if (sensitivity === 'high') {
      if (role === 'admin') allowed = true;
      else if (role === 'user' && context?.ownerId === user.id && action === 'read') allowed = true;
    }

    // 4. Standard Role-based rules
    else if (role === 'user') {
      if (action === 'read') allowed = true;
      else if (action === 'execute') {
        allowed = context?.ownerId === user.id || sensitivity === 'low';
      }
      else if (action === 'write') {
        if (resource === 'data') allowed = true;
        else if (resource === 'atom' && context?.ownerId === user.id) allowed = true;
        else if (resource === 'config' && context?.ownerId === user.id) allowed = true;
      }
      else if (action === 'delete') {
        allowed = context?.ownerId === user.id && sensitivity !== 'medium';
      }
    }

    else if (role === 'guest') {
      allowed = action === 'read' && resource === 'data' && sensitivity === 'low';
    }

    if (!allowed) {
      this.reportViolation(user.id, action, resource, `Insufficient permissions for role ${role}`);
    }

    return allowed;
  }

  private reportViolation(userId: string, action: string, resource: string, reason: string) {
    this.appendJournal(`SECURITY_VIOLATION: ${userId} -> ${action} on ${resource} (${reason})`);
    this.signalBus.emit({
      type: 'security:violation',
      source: this.id,
      payload: {
        userId,
        action,
        resource,
        reason,
        timestamp: Date.now()
      }
    });
  }

  public validateTenant(tenantId: string): boolean {
    const user = this.auth.getUser();
    if (!user) return false;
    
    const userTenantId = (user as any).tenantId || user.id;
    const isAuthorized = tenantId === userTenantId || user.role === 'admin';
    
    if (!isAuthorized) {
      this.reportViolation(user.id, 'access', 'tenant', `Tenant isolation violation: tried to access ${tenantId}`);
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
