/**
 * Ghost OS v15 Atomic - Provider Registry
 * Multicloud / Multi-Provider dynamic management
 *
 * Central registry for all AI providers. Manages provider lifecycle,
 * health checking, tier routing, and intelligent fallback selection.
 */

import { GhostAtomImpl } from './GhostAtomImpl';
import { SignalBus } from './SignalBus';
import {
  ProviderAdapter,
  ProviderCloud,
  ProviderHealth,
  ProviderResponse,
  ProviderConfig,
  ProviderUsage,
} from '../types/provider';

export type RoutingStrategy = 'cost' | 'latency' | 'reliability' | 'round-robin' | 'manual';

interface ProviderEntry {
  provider: ProviderAdapter;
  tier: string;
  priority: number;
  enabled: boolean;
  usage: ProviderUsage;
}

export class ProviderRegistry extends GhostAtomImpl {
  private static instance: ProviderRegistry;
  private providers: Map<string, ProviderEntry> = new Map();
  private routingStrategy: RoutingStrategy = 'reliability';
  private roundRobinIndex = 0;
  private healthCheckTimer: any;

  constructor() {
    super({
      id: 'provider-registry',
      label: 'Provider Registry',
      category: 'service',
      traits: ['boot-critical', 'multicloud', 'multi-provider'],
      edges: ['dependency:signal-bus'],
      level: 'L1',
      layer: 'gateway',
      profile: 'full',
    });

    this.setGene('health_check_interval_ms', {
      value: 60000,
      range: [10000, 300000],
      mutationRate: 0.02,
    });
    this.setGene('fallback_max_retries', {
      value: 3,
      range: [1, 5],
      mutationRate: 0.02,
    });
    this.setGene('cost_weight', {
      value: 0.3,
      range: [0, 1],
      mutationRate: 0.05,
    });
    this.setGene('latency_weight', {
      value: 0.3,
      range: [0, 1],
      mutationRate: 0.05,
    });
    this.setGene('reliability_weight', {
      value: 0.4,
      range: [0, 1],
      mutationRate: 0.05,
    });

    this.activate();
  }

  public static getInstance(): ProviderRegistry {
    if (!ProviderRegistry.instance) {
      ProviderRegistry.instance = new ProviderRegistry();
    }
    return ProviderRegistry.instance;
  }

  /**
   * Register a provider with tier assignment and priority
   */
  register(provider: ProviderAdapter, tier: string, priority: number = 0): void {
    const entry: ProviderEntry = {
      provider,
      tier,
      priority,
      enabled: true,
      usage: {
        totalRequests: 0,
        totalInputTokens: 0,
        totalOutputTokens: 0,
        totalCost: 0,
        avgLatencyMs: 0,
        errorCount: 0,
        lastUsed: 0,
      },
    };

    this.providers.set(provider.identity.id, entry);
    this.appendJournal(
      `Provider registered: ${provider.identity.id} (${provider.identity.cloud}/${provider.identity.model}) → Tier ${tier}, priority ${priority}`
    );

    SignalBus.getInstance().emit({
      type: 'provider:registered',
      source: this.id,
      payload: { providerId: provider.identity.id, cloud: provider.identity.cloud, tier },
    });
  }

  /**
   * Unregister a provider
   */
  unregister(providerId: string): boolean {
    const removed = this.providers.delete(providerId);
    if (removed) {
      this.appendJournal(`Provider unregistered: ${providerId}`);
      SignalBus.getInstance().emit({
        type: 'provider:unregistered',
        source: this.id,
        payload: { providerId },
      });
    }
    return removed;
  }

  /**
   * Enable/disable a provider dynamically
   */
  setEnabled(providerId: string, enabled: boolean): void {
    const entry = this.providers.get(providerId);
    if (entry) {
      entry.enabled = enabled;
      this.appendJournal(`Provider ${providerId} ${enabled ? 'enabled' : 'disabled'}`);
    }
  }

  /**
   * Get all registered providers
   */
  getAll(): Map<string, ProviderEntry> {
    return new Map(this.providers);
  }

  /**
   * Get providers for a specific tier
   */
  getByTier(tier: string): ProviderEntry[] {
    return Array.from(this.providers.values())
      .filter(e => e.tier === tier && e.enabled)
      .sort((a, b) => b.priority - a.priority);
  }

  /**
   * Get providers for a specific cloud
   */
  getByCloud(cloud: ProviderCloud): ProviderEntry[] {
    return Array.from(this.providers.values())
      .filter(e => e.provider.identity.cloud === cloud && e.enabled);
  }

  /**
   * Intelligent call with routing, fallback, and usage tracking
   */
  async call(
    prompt: string,
    tier: string,
    config: Partial<ProviderConfig> = {}
  ): Promise<ProviderResponse> {
    const candidates = this.selectCandidates(tier);
    if (candidates.length === 0) {
      throw new Error(`No available providers for tier ${tier}`);
    }

    const maxRetries = this.genome?.genes['fallback_max_retries']?.value ?? 3;
    let lastError: Error | null = null;

    for (let i = 0; i < Math.min(candidates.length, maxRetries); i++) {
      const entry = candidates[i];
      try {
        const response = await entry.provider.call(prompt, config);
        this.recordUsage(entry, response);

        SignalBus.getInstance().emit({
          type: 'provider:success',
          source: this.id,
          payload: {
            providerId: entry.provider.identity.id,
            cloud: entry.provider.identity.cloud,
            tier,
            latencyMs: response.latencyMs,
          },
        });

        return response;
      } catch (e: any) {
        lastError = e;
        entry.usage.errorCount++;
        this.appendJournal(
          `Provider ${entry.provider.identity.id} failed: ${e.message}. Trying next...`
        );

        SignalBus.getInstance().emit({
          type: 'provider:fallback',
          source: this.id,
          payload: {
            from: entry.provider.identity.id,
            reason: e.message,
            tier,
            attempt: i + 1,
          },
        });
      }
    }

    // All candidates exhausted — try cross-tier fallback
    const allAvailable = this.selectAllAvailable().filter(
      e => !candidates.includes(e)
    );

    for (const entry of allAvailable) {
      try {
        this.appendJournal(
          `Cross-tier fallback: trying ${entry.provider.identity.id} (${entry.tier})`
        );
        const response = await entry.provider.call(prompt, config);
        this.recordUsage(entry, response);
        return response;
      } catch (e: any) {
        entry.usage.errorCount++;
      }
    }

    throw new Error(`All providers exhausted. Last error: ${lastError?.message}`);
  }

  /**
   * Select candidates based on routing strategy
   */
  private selectCandidates(tier: string): ProviderEntry[] {
    const tierProviders = this.getByTier(tier);
    if (tierProviders.length === 0) return this.selectAllAvailable();

    switch (this.routingStrategy) {
      case 'cost':
        return tierProviders.sort((a, b) => {
          const costA = a.provider.cost.inputTokenPrice + a.provider.cost.outputTokenPrice;
          const costB = b.provider.cost.inputTokenPrice + b.provider.cost.outputTokenPrice;
          return costA - costB;
        });

      case 'latency':
        return tierProviders.sort(
          (a, b) => a.usage.avgLatencyMs - b.usage.avgLatencyMs
        );

      case 'reliability':
        return tierProviders.sort((a, b) => {
          const reliA = a.usage.totalRequests > 0 ? 1 - a.usage.errorCount / a.usage.totalRequests : 0.5;
          const reliB = b.usage.totalRequests > 0 ? 1 - b.usage.errorCount / b.usage.totalRequests : 0.5;
          return reliB - reliA;
        });

      case 'round-robin':
        this.roundRobinIndex = (this.roundRobinIndex + 1) % tierProviders.length;
        return [
          ...tierProviders.slice(this.roundRobinIndex),
          ...tierProviders.slice(0, this.roundRobinIndex),
        ];

      default:
        return tierProviders;
    }
  }

  private selectAllAvailable(): ProviderEntry[] {
    return Array.from(this.providers.values())
      .filter(e => e.enabled && e.provider.isAvailable())
      .sort((a, b) => b.priority - a.priority);
  }

  private recordUsage(entry: ProviderEntry, response: ProviderResponse) {
    const u = entry.usage;
    u.totalRequests++;
    u.totalInputTokens += response.inputTokens ?? 0;
    u.totalOutputTokens += response.outputTokens ?? 0;
    u.totalCost +=
      ((response.inputTokens ?? 0) / 1000) * entry.provider.cost.inputTokenPrice +
      ((response.outputTokens ?? 0) / 1000) * entry.provider.cost.outputTokenPrice;
    u.avgLatencyMs =
      u.totalRequests === 1
        ? response.latencyMs
        : u.avgLatencyMs * 0.9 + response.latencyMs * 0.1;
    u.lastUsed = Date.now();
  }

  /**
   * Set routing strategy
   */
  setRoutingStrategy(strategy: RoutingStrategy) {
    this.routingStrategy = strategy;
    this.appendJournal(`Routing strategy changed to: ${strategy}`);
  }

  getRoutingStrategy(): RoutingStrategy {
    return this.routingStrategy;
  }

  /**
   * Start periodic health checks
   */
  startHealthChecks() {
    const interval = this.genome?.genes['health_check_interval_ms']?.value ?? 60000;
    if (this.healthCheckTimer) clearInterval(this.healthCheckTimer);

    this.healthCheckTimer = setInterval(async () => {
      for (const [id, entry] of this.providers) {
        if (!entry.enabled) continue;
        try {
          const health = await entry.provider.healthCheck();
          if (health.status === 'unavailable') {
            this.appendJournal(`Provider ${id} is unavailable`);
            SignalBus.getInstance().emit({
              type: 'provider:health',
              source: this.id,
              payload: { providerId: id, health },
            });
          }
        } catch {
          // Health check itself failed
        }
      }
    }, interval);

    this.appendJournal(`Health checks started (interval: ${interval}ms)`);
  }

  /**
   * Get usage stats for all providers
   */
  getUsageStats(): Record<string, ProviderUsage> {
    const stats: Record<string, ProviderUsage> = {};
    for (const [id, entry] of this.providers) {
      stats[id] = { ...entry.usage };
    }
    return stats;
  }

  /**
   * Get aggregated usage by cloud provider
   */
  getUsageByCloud(): Record<ProviderCloud, ProviderUsage> {
    const byCloud: Record<string, ProviderUsage> = {};
    for (const [, entry] of this.providers) {
      const cloud = entry.provider.identity.cloud;
      if (!byCloud[cloud]) {
        byCloud[cloud] = {
          totalRequests: 0, totalInputTokens: 0, totalOutputTokens: 0,
          totalCost: 0, avgLatencyMs: 0, errorCount: 0, lastUsed: 0,
        };
      }
      const agg = byCloud[cloud];
      agg.totalRequests += entry.usage.totalRequests;
      agg.totalInputTokens += entry.usage.totalInputTokens;
      agg.totalOutputTokens += entry.usage.totalOutputTokens;
      agg.totalCost += entry.usage.totalCost;
      agg.errorCount += entry.usage.errorCount;
      agg.lastUsed = Math.max(agg.lastUsed, entry.usage.lastUsed);
    }
    return byCloud as Record<ProviderCloud, ProviderUsage>;
  }

  /**
   * Snapshot for persistence
   */
  toSnapshot() {
    return {
      ...super.toSnapshot(),
      routingStrategy: this.routingStrategy,
      providers: Array.from(this.providers.entries()).map(([id, e]) => ({
        id,
        cloud: e.provider.identity.cloud,
        model: e.provider.identity.model,
        tier: e.tier,
        priority: e.priority,
        enabled: e.enabled,
        usage: e.usage,
      })),
    };
  }
}
