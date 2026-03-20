import { GhostAtomImpl } from './GhostAtomImpl';
import { TenantAtom } from './TenantAtom';

export interface User {
  id: string;
  email: string;
  name: string;
  role: 'admin' | 'user' | 'guest';
  tenantId?: string;
}

export class AuthGateway extends GhostAtomImpl {
  private static instance: AuthGateway;
  private user: User | null = null;
  private isAuthenticated: boolean = false;
  private tenantService: TenantAtom;

  private constructor() {
    super({
      id: 'auth-gateway',
      label: 'Auth Gateway',
      category: 'gateway',
      profile: 'standard',
      layer: 'L1',
      traits: ['auth', 'security', 'session'],
      edges: [],
      level: 'L1'
    });
    this.tenantService = TenantAtom.getInstance();
  }

  public static getInstance(): AuthGateway {
    if (!AuthGateway.instance) {
      AuthGateway.instance = new AuthGateway();
    }
    return AuthGateway.instance;
  }

  private updateTenant(user: User | null) {
    if (user?.tenantId) {
      this.tenantService.setTenant({
        id: user.tenantId,
        name: user.tenantId === 'getlood' ? 'GETLOOD' : 'PME Client',
        domain: `${user.tenantId}.ghost-os.fr`,
        quota: {
          maxAtoms: 5000,
          maxStorageMb: 100,
          aiTierLimit: 'T4'
        },
        features: ['ai-premium', 'sync-cloud']
      });
    }
  }

  async checkSession(): Promise<boolean> {
    try {
      const response = await fetch('/api/auth/me');
      if (response.ok) {
        const data = await response.json();
        if (data.user) {
          this.user = data.user;
          this.isAuthenticated = true;
          this.updateTenant(this.user);
          this.notify();
          return true;
        }
      }
      return false;
    } catch (err) {
      return false;
    }
  }

  async signup(email: string, password: string, name: string): Promise<boolean> {
    this.appendJournal(`Création de compte pour ${email}...`);
    try {
      const response = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, name })
      });

      if (response.ok) {
        const data = await response.json();
        this.user = data.user;
        this.isAuthenticated = true;
        this.updateTenant(this.user);
        this.appendJournal(`Compte créé pour ${this.user?.name}`);
        this.notify();
        return true;
      } else {
        const error = await response.json();
        this.appendJournal(`Échec de création: ${error.message}`);
        return false;
      }
    } catch (err: any) {
      this.appendJournal(`Erreur réseau: ${err.message}`);
      return false;
    }
  }

  async login(email: string, password: string): Promise<boolean> {
    this.appendJournal(`Tentative de connexion pour ${email}...`);
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });

      if (response.ok) {
        const data = await response.json();
        this.user = data.user;
        this.isAuthenticated = true;
        this.updateTenant(this.user);
        this.appendJournal(`Connexion réussie pour ${this.user?.name}`);
        this.notify();
        return true;
      } else {
        const error = await response.json();
        this.appendJournal(`Échec de connexion: ${error.message}`);
        return false;
      }
    } catch (err: any) {
      this.appendJournal(`Erreur réseau lors de la connexion: ${err.message}`);
      return false;
    }
  }

  async logout() {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch (err) {
      console.error('Logout error:', err);
    }
    this.user = null;
    this.isAuthenticated = false;
    this.appendJournal('Déconnexion effectuée');
    this.notify();
  }

  getUser() {
    return this.user;
  }

  isAuth() {
    return this.isAuthenticated;
  }

  toSnapshot() {
    return {
      ...super.toSnapshot(),
      isAuthenticated: this.isAuthenticated,
      user: this.user
    };
  }
}
