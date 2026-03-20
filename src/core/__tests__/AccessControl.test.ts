import { describe, it, expect, beforeEach } from 'vitest';
import { AccessControl } from '../AccessControl';
import { AuthGateway } from '../AuthGateway';
import { TenantAtom } from '../TenantAtom';
import { GhostAtomRegistry } from '../GhostAtomRegistry';

// Reset all singletons between tests
function resetSingletons() {
  (AccessControl as any).instance = undefined;
  (AuthGateway as any).instance = undefined;
  (TenantAtom as any).instance = undefined;
  (GhostAtomRegistry as any).instance = undefined;
}

function setMockUser(auth: AuthGateway, user: any) {
  (auth as any).user = user;
  (auth as any).isAuthenticated = !!user;
}

describe('AccessControl', () => {
  let ac: AccessControl;
  let auth: AuthGateway;

  beforeEach(() => {
    resetSingletons();
    auth = AuthGateway.getInstance();
    ac = AccessControl.getInstance();
  });

  describe('unauthenticated user', () => {
    it('should deny all actions when no user is logged in', () => {
      expect(ac.can('read', 'data')).toBe(false);
      expect(ac.can('write', 'data')).toBe(false);
      expect(ac.can('admin', 'system')).toBe(false);
    });
  });

  describe('admin role', () => {
    beforeEach(() => {
      setMockUser(auth, { id: 'admin-1', email: 'admin@test.com', name: 'Admin', role: 'admin' });
    });

    it('should allow all actions for admin', () => {
      expect(ac.can('read', 'data')).toBe(true);
      expect(ac.can('write', 'system')).toBe(true);
      expect(ac.can('delete', 'atom')).toBe(true);
      expect(ac.can('admin', 'system')).toBe(true);
      expect(ac.can('execute', 'atom')).toBe(true);
    });

    it('should allow admin to access critical resources', () => {
      expect(ac.can('write', 'system', { sensitivity: 'critical' })).toBe(true);
    });
  });

  describe('user role', () => {
    beforeEach(() => {
      setMockUser(auth, { id: 'user-1', email: 'user@test.com', name: 'User', role: 'user' });
    });

    it('should allow reading low/medium sensitivity data', () => {
      expect(ac.can('read', 'data')).toBe(true);
      expect(ac.can('read', 'data', { sensitivity: 'medium' })).toBe(true);
    });

    it('should deny writing to system resources', () => {
      expect(ac.can('write', 'system')).toBe(false);
    });

    it('should allow writing to own atoms', () => {
      expect(ac.can('write', 'atom', { ownerId: 'user-1' })).toBe(true);
    });

    it('should deny writing to others atoms', () => {
      expect(ac.can('write', 'atom', { ownerId: 'other-user' })).toBe(false);
    });

    it('should allow executing low sensitivity atoms', () => {
      expect(ac.can('execute', 'atom', { sensitivity: 'low' })).toBe(true);
    });

    it('should deny access to critical resources', () => {
      expect(ac.can('read', 'system', { sensitivity: 'critical' })).toBe(false);
    });

    it('should allow reading high sensitivity own resources', () => {
      expect(ac.can('read', 'data', { sensitivity: 'high', ownerId: 'user-1' })).toBe(true);
    });

    it('should deny reading high sensitivity other resources', () => {
      expect(ac.can('read', 'data', { sensitivity: 'high', ownerId: 'other' })).toBe(false);
    });
  });

  describe('guest role', () => {
    beforeEach(() => {
      setMockUser(auth, { id: 'guest-1', email: 'guest@test.com', name: 'Guest', role: 'guest' });
    });

    it('should only allow reading low sensitivity data', () => {
      expect(ac.can('read', 'data', { sensitivity: 'low' })).toBe(true);
    });

    it('should deny reading non-data resources', () => {
      expect(ac.can('read', 'system')).toBe(false);
      expect(ac.can('read', 'atom')).toBe(false);
    });

    it('should deny all write/delete/execute actions', () => {
      expect(ac.can('write', 'data')).toBe(false);
      expect(ac.can('delete', 'data')).toBe(false);
      expect(ac.can('execute', 'atom')).toBe(false);
    });
  });

  describe('tenant isolation', () => {
    it('should allow access to own tenant', () => {
      setMockUser(auth, { id: 'user-1', email: 'u@t.com', name: 'U', role: 'user', tenantId: 'tenant-a' });
      expect(ac.validateTenant('tenant-a')).toBe(true);
    });

    it('should deny access to other tenant', () => {
      setMockUser(auth, { id: 'user-1', email: 'u@t.com', name: 'U', role: 'user', tenantId: 'tenant-a' });
      expect(ac.validateTenant('tenant-b')).toBe(false);
    });

    it('should allow admin to access any tenant', () => {
      setMockUser(auth, { id: 'admin-1', email: 'a@t.com', name: 'A', role: 'admin', tenantId: 'tenant-a' });
      expect(ac.validateTenant('tenant-b')).toBe(true);
    });

    it('should deny unauthenticated tenant access', () => {
      expect(ac.validateTenant('tenant-a')).toBe(false);
    });
  });

  describe('manifest sanitization', () => {
    it('should strip !!js/function patterns', () => {
      const malicious = 'key: !!js/function "function() { return 1; }"';
      const sanitized = ac.sanitizeManifest(malicious);
      expect(sanitized).not.toContain('!!js/function');
      expect(sanitized).toContain('[REDACTED]');
    });

    it('should strip script tags', () => {
      const malicious = 'key: <script>alert("xss")</script>';
      const sanitized = ac.sanitizeManifest(malicious);
      expect(sanitized).not.toContain('<script>');
    });

    it('should strip javascript: URLs', () => {
      const malicious = 'url: javascript:alert(1)';
      const sanitized = ac.sanitizeManifest(malicious);
      expect(sanitized).not.toContain('javascript:');
    });

    it('should pass through clean YAML unchanged', () => {
      const clean = 'id: my-atom\nlabel: My Atom\ncategory: service';
      expect(ac.sanitizeManifest(clean)).toBe(clean);
    });
  });
});
