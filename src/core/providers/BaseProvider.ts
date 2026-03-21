/**
 * Ghost OS v15 Atomic - Base Provider Adapter
 * Abstract class for all AI provider adapters (multicloud agnostic)
 */

import {
  ProviderAdapter,
  ProviderIdentity,
  ProviderConfig,
  ProviderHealth,
  ProviderCost,
  ProviderResponse,
  ProviderCapability,
  ProviderStatus,
} from '../../types/provider';

export abstract class BaseProvider implements ProviderAdapter {
  abstract readonly identity: ProviderIdentity;
  abstract readonly capabilities: ProviderCapability[];
  abstract readonly cost: ProviderCost;

  protected config: ProviderConfig;
  protected health: ProviderHealth;
  protected consecutiveFailures = 0;
  private static readonly MAX_CONSECUTIVE_FAILURES = 5;

  constructor(config: Partial<ProviderConfig> = {}) {
    this.config = {
      timeout: config.timeout ?? 10000,
      maxRetries: config.maxRetries ?? 2,
      temperature: config.temperature ?? 0.7,
      maxTokens: config.maxTokens ?? 512,
      apiKey: config.apiKey,
      baseUrl: config.baseUrl,
      headers: config.headers,
    };
    this.health = {
      status: 'initializing',
      latencyMs: 0,
      uptime: 1.0,
      lastCheck: Date.now(),
      errorRate: 0,
      consecutiveFailures: 0,
    };
  }

  abstract call(prompt: string, config: Partial<ProviderConfig>): Promise<ProviderResponse>;

  isAvailable(): boolean {
    return (
      this.health.status === 'available' ||
      this.health.status === 'initializing' ||
      this.health.status === 'degraded'
    );
  }

  async healthCheck(): Promise<ProviderHealth> {
    this.health.lastCheck = Date.now();
    return this.health;
  }

  protected mergeConfig(override: Partial<ProviderConfig>): ProviderConfig {
    return { ...this.config, ...override };
  }

  protected recordSuccess(latencyMs: number) {
    this.consecutiveFailures = 0;
    this.health.consecutiveFailures = 0;
    this.health.latencyMs = latencyMs;
    this.health.status = 'available';
    this.health.lastCheck = Date.now();
  }

  protected recordFailure() {
    this.consecutiveFailures++;
    this.health.consecutiveFailures = this.consecutiveFailures;
    this.health.lastCheck = Date.now();
    if (this.consecutiveFailures >= BaseProvider.MAX_CONSECUTIVE_FAILURES) {
      this.health.status = 'unavailable';
    } else if (this.consecutiveFailures >= 2) {
      this.health.status = 'degraded';
    }
  }

  protected async fetchWithTimeout(
    url: string,
    init: RequestInit,
    timeoutMs: number
  ): Promise<Response> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(url, { ...init, signal: controller.signal });
      clearTimeout(timeoutId);
      return response;
    } catch (e) {
      clearTimeout(timeoutId);
      throw e;
    }
  }
}
