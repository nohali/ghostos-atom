/**
 * Ghost OS v15 Atomic - Reflex Provider (T0 local pattern matching)
 * Cloud: local (zero-cost, instant)
 */

import { BaseProvider } from './BaseProvider';
import {
  ProviderIdentity,
  ProviderConfig,
  ProviderResponse,
  ProviderCapability,
  ProviderCost,
} from '../../types/provider';

export class ReflexProvider extends BaseProvider {
  readonly identity: ProviderIdentity = {
    id: 'reflex-local',
    label: 'Reflex (Local)',
    cloud: 'local',
    model: 'pattern-match-v1',
  };

  readonly capabilities: ProviderCapability[] = ['chat'];

  readonly cost: ProviderCost = {
    inputTokenPrice: 0,
    outputTokenPrice: 0,
    currency: 'USD',
  };

  private patterns: Map<RegExp, (match: RegExpMatchArray) => string> = new Map();

  constructor() {
    super({ timeout: 100, maxRetries: 0 });

    this.registerDefaultPatterns();
    this.health.status = 'available';
  }

  private registerDefaultPatterns() {
    this.patterns.set(
      /\bheure\b/i,
      () => `Il est ${new Date().toLocaleTimeString()}.`
    );
    this.patterns.set(
      /\bdate\b/i,
      () => `Nous sommes le ${new Date().toLocaleDateString()}.`
    );
    this.patterns.set(
      /\btime\b/i,
      () => `It is ${new Date().toLocaleTimeString()}.`
    );
    this.patterns.set(
      /\btoday\b/i,
      () => `Today is ${new Date().toLocaleDateString()}.`
    );
  }

  addPattern(regex: RegExp, handler: (match: RegExpMatchArray) => string) {
    this.patterns.set(regex, handler);
  }

  async call(prompt: string, _config: Partial<ProviderConfig> = {}): Promise<ProviderResponse> {
    const start = Date.now();

    for (const [pattern, handler] of this.patterns) {
      const match = prompt.match(pattern);
      if (match) {
        const text = handler(match);
        const latencyMs = Date.now() - start;
        this.recordSuccess(latencyMs);
        return {
          text,
          providerId: this.identity.id,
          model: this.identity.model,
          cloud: 'local',
          latencyMs,
        };
      }
    }

    return {
      text: 'Aucun réflexe correspondant.',
      providerId: this.identity.id,
      model: this.identity.model,
      cloud: 'local',
      latencyMs: Date.now() - start,
    };
  }

  isAvailable(): boolean {
    return true;
  }
}
