import { GhostAtomImpl } from './GhostAtomImpl';
import { SignalBus, Signal } from './SignalBus';

export interface SecurityViolation {
  userId: string;
  action: string;
  resource: string;
  reason: string;
  timestamp: number;
}

export class SecurityDashboardAtom extends GhostAtomImpl {
  private violations: SecurityViolation[] = [];
  private signalBus: SignalBus;

  constructor() {
    super({
      id: 'security-dashboard',
      label: 'Security Dashboard',
      category: 'service',
      profile: 'standard',
      layer: 'L2',
      traits: ['security', 'monitoring', 'dashboard'],
      edges: [],
      level: 'L2'
    });
    this.signalBus = SignalBus.getInstance();
    this.subscribeToViolations();
  }

  private subscribeToViolations() {
    this.signalBus.subscribe('security:violation', (signal: Signal) => {
      const violation = signal.payload as SecurityViolation;
      this.violations.push(violation);
      this.appendJournal(`ALERT: Security violation recorded for user ${violation.userId}`);
      
      // Keep only last 100 violations
      if (this.violations.length > 100) {
        this.violations.shift();
      }
      
      this.notify();
    });
  }

  public getViolations(): SecurityViolation[] {
    return [...this.violations];
  }

  public clearViolations() {
    this.violations = [];
    this.appendJournal('Security violations log cleared');
    this.notify();
  }
}
