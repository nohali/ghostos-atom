/**
 * Ghost OS v15 Atomic - InsightsEngine
 * Analytics, cost tracking, latency monitoring, and usage insights
 * across all providers, tiers, devices, and clouds.
 */

import { GhostAtomImpl } from './GhostAtomImpl';
import { SignalBus } from './SignalBus';
import { ProviderRegistry } from './ProviderRegistry';
import { DeviceAtom } from './DeviceAtom';
import {
  InsightEntry,
  InsightType,
  InsightAggregation,
  ProviderCloud,
  ProviderUsage,
  ProviderResponse,
} from '../types/provider';

export class InsightsEngine extends GhostAtomImpl {
  private static instance: InsightsEngine;
  private entries: InsightEntry[] = [];
  private listeners: Set<(entry: InsightEntry) => void> = new Set();

  constructor() {
    super({
      id: 'insights-engine',
      label: 'Insights Engine',
      category: 'service',
      traits: ['analytics', 'insights', 'monitoring'],
      edges: ['dependency:provider-registry', 'dependency:device-manager'],
      level: 'L1',
      layer: 'analytics',
      profile: 'full',
    });

    this.setGene('max_entries', {
      value: 10000,
      range: [1000, 100000],
      mutationRate: 0.01,
    });
    this.setGene('aggregation_cache_ttl_ms', {
      value: 60000,
      range: [10000, 300000],
      mutationRate: 0.02,
    });
    this.setGene('cost_alert_threshold', {
      value: 10.0,
      range: [1.0, 100.0],
      mutationRate: 0.05,
    });
    this.setGene('latency_alert_threshold_ms', {
      value: 5000,
      range: [1000, 30000],
      mutationRate: 0.03,
    });
    this.setGene('error_rate_alert_threshold', {
      value: 0.1,
      range: [0.01, 0.5],
      mutationRate: 0.03,
    });

    this.subscribeToSignals();
    this.activate();
  }

  public static getInstance(): InsightsEngine {
    if (!InsightsEngine.instance) {
      InsightsEngine.instance = new InsightsEngine();
    }
    return InsightsEngine.instance;
  }

  /**
   * Subscribe to provider signals for automatic tracking
   */
  private subscribeToSignals() {
    const bus = SignalBus.getInstance();

    bus.subscribe('provider:success', (signal) => {
      const { providerId, cloud, tier, latencyMs } = signal.payload;
      // Auto-record from signal (basic entry, full entry recorded via record())
      this.appendJournal(`Tracked success: ${providerId} (${latencyMs}ms)`);
    });

    bus.subscribe('provider:fallback', (signal) => {
      this.appendJournal(
        `Fallback detected: ${signal.payload.from} → attempt ${signal.payload.attempt}`
      );
    });

    bus.subscribe('provider:health', (signal) => {
      const { providerId, health } = signal.payload;
      if (health.status === 'unavailable') {
        this.appendJournal(`Provider ${providerId} went unavailable`);
      }
    });
  }

  /**
   * Record a completed AI request
   */
  record(
    response: ProviderResponse,
    opts: {
      type?: InsightType;
      tier?: string;
      success?: boolean;
      error?: string;
    } = {}
  ): InsightEntry {
    const deviceId = DeviceAtom.getInstance().getCurrentDeviceId();
    const cost =
      ((response.inputTokens ?? 0) / 1000) * this.getProviderCost(response.providerId, 'input') +
      ((response.outputTokens ?? 0) / 1000) * this.getProviderCost(response.providerId, 'output');

    const entry: InsightEntry = {
      id: `ins-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: Date.now(),
      type: opts.type ?? 'completion',
      providerId: response.providerId,
      model: response.model,
      cloud: response.cloud,
      inputTokens: response.inputTokens ?? 0,
      outputTokens: response.outputTokens ?? 0,
      latencyMs: response.latencyMs,
      cost,
      success: opts.success ?? true,
      tier: opts.tier ?? 'T3',
      deviceId,
      error: opts.error,
    };

    this.entries.push(entry);
    this.trimEntries();
    this.checkAlerts(entry);

    // Notify listeners
    this.listeners.forEach(l => l(entry));

    SignalBus.getInstance().emit({
      type: 'insight:recorded',
      source: this.id,
      payload: {
        id: entry.id,
        providerId: entry.providerId,
        cost: entry.cost,
        latencyMs: entry.latencyMs,
      },
    });

    return entry;
  }

  /**
   * Get provider cost from registry
   */
  private getProviderCost(providerId: string, type: 'input' | 'output'): number {
    const registry = ProviderRegistry.getInstance();
    const entry = registry.getAll().get(providerId);
    if (!entry) return 0;
    return type === 'input'
      ? entry.provider.cost.inputTokenPrice
      : entry.provider.cost.outputTokenPrice;
  }

  /**
   * Check alert thresholds
   */
  private checkAlerts(entry: InsightEntry) {
    const bus = SignalBus.getInstance();

    // Latency alert
    const latencyThreshold = this.genome?.genes['latency_alert_threshold_ms']?.value ?? 5000;
    if (entry.latencyMs > latencyThreshold) {
      bus.emit({
        type: 'insight:alert:latency',
        source: this.id,
        payload: {
          providerId: entry.providerId,
          latencyMs: entry.latencyMs,
          threshold: latencyThreshold,
        },
      });
      this.appendJournal(
        `ALERT: High latency on ${entry.providerId}: ${entry.latencyMs}ms (threshold: ${latencyThreshold}ms)`
      );
    }

    // Cost alert (cumulative daily)
    const costThreshold = this.genome?.genes['cost_alert_threshold']?.value ?? 10.0;
    const dailyCost = this.getDailyCost();
    if (dailyCost > costThreshold) {
      bus.emit({
        type: 'insight:alert:cost',
        source: this.id,
        payload: { dailyCost, threshold: costThreshold },
      });
    }

    // Error rate alert
    const errorThreshold = this.genome?.genes['error_rate_alert_threshold']?.value ?? 0.1;
    const recentErrorRate = this.getRecentErrorRate(300000); // last 5 min
    if (recentErrorRate > errorThreshold) {
      bus.emit({
        type: 'insight:alert:error-rate',
        source: this.id,
        payload: { errorRate: recentErrorRate, threshold: errorThreshold },
      });
    }
  }

  /**
   * Trim entries to max size
   */
  private trimEntries() {
    const max = this.genome?.genes['max_entries']?.value ?? 10000;
    if (this.entries.length > max) {
      this.entries = this.entries.slice(this.entries.length - max);
    }
  }

  // ─── Query API ─────────────────────────────────────────────

  /**
   * Get all raw entries (optionally filtered)
   */
  getEntries(filter?: {
    providerId?: string;
    cloud?: ProviderCloud;
    tier?: string;
    deviceId?: string;
    since?: number;
    until?: number;
  }): InsightEntry[] {
    let result = this.entries;
    if (filter) {
      if (filter.providerId) result = result.filter(e => e.providerId === filter.providerId);
      if (filter.cloud) result = result.filter(e => e.cloud === filter.cloud);
      if (filter.tier) result = result.filter(e => e.tier === filter.tier);
      if (filter.deviceId) result = result.filter(e => e.deviceId === filter.deviceId);
      if (filter.since) result = result.filter(e => e.timestamp >= filter.since!);
      if (filter.until) result = result.filter(e => e.timestamp <= filter.until!);
    }
    return result;
  }

  /**
   * Aggregate insights for a time period
   */
  aggregate(period: InsightAggregation['period'] = 'day'): InsightAggregation {
    const now = Date.now();
    const periodMs: Record<string, number> = {
      hour: 3600000,
      day: 86400000,
      week: 604800000,
      month: 2592000000,
    };
    const startTime = now - periodMs[period];
    const filtered = this.entries.filter(e => e.timestamp >= startTime);

    const byProvider: Record<string, ProviderUsage> = {};
    const byCloud: Record<string, ProviderUsage> = {};
    const byTier: Record<string, number> = {};
    const byDevice: Record<string, number> = {};
    const modelCounts: Record<string, { count: number; totalLatency: number }> = {};

    let totalCost = 0;
    let totalLatency = 0;
    let errorCount = 0;

    for (const entry of filtered) {
      totalCost += entry.cost;
      totalLatency += entry.latencyMs;
      if (!entry.success) errorCount++;

      // By provider
      if (!byProvider[entry.providerId]) {
        byProvider[entry.providerId] = { totalRequests: 0, totalInputTokens: 0, totalOutputTokens: 0, totalCost: 0, avgLatencyMs: 0, errorCount: 0, lastUsed: 0 };
      }
      const bp = byProvider[entry.providerId];
      bp.totalRequests++;
      bp.totalInputTokens += entry.inputTokens;
      bp.totalOutputTokens += entry.outputTokens;
      bp.totalCost += entry.cost;
      bp.errorCount += entry.success ? 0 : 1;
      bp.lastUsed = Math.max(bp.lastUsed, entry.timestamp);

      // By cloud
      if (!byCloud[entry.cloud]) {
        byCloud[entry.cloud] = { totalRequests: 0, totalInputTokens: 0, totalOutputTokens: 0, totalCost: 0, avgLatencyMs: 0, errorCount: 0, lastUsed: 0 };
      }
      const bc = byCloud[entry.cloud];
      bc.totalRequests++;
      bc.totalCost += entry.cost;
      bc.lastUsed = Math.max(bc.lastUsed, entry.timestamp);

      // By tier
      byTier[entry.tier] = (byTier[entry.tier] ?? 0) + 1;

      // By device
      byDevice[entry.deviceId] = (byDevice[entry.deviceId] ?? 0) + 1;

      // Model counts
      if (!modelCounts[entry.model]) modelCounts[entry.model] = { count: 0, totalLatency: 0 };
      modelCounts[entry.model].count++;
      modelCounts[entry.model].totalLatency += entry.latencyMs;
    }

    // Compute avg latencies for providers
    for (const id of Object.keys(byProvider)) {
      const provEntries = filtered.filter(e => e.providerId === id);
      byProvider[id].avgLatencyMs =
        provEntries.reduce((sum, e) => sum + e.latencyMs, 0) / (provEntries.length || 1);
    }

    const topModels = Object.entries(modelCounts)
      .map(([model, data]) => ({
        model,
        count: data.count,
        avgLatency: Math.round(data.totalLatency / data.count),
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    return {
      period,
      startTime,
      endTime: now,
      totalRequests: filtered.length,
      totalCost,
      avgLatencyMs: filtered.length > 0 ? Math.round(totalLatency / filtered.length) : 0,
      errorRate: filtered.length > 0 ? errorCount / filtered.length : 0,
      byProvider,
      byCloud,
      byTier,
      byDevice,
      topModels,
    };
  }

  /**
   * Get total cost for today
   */
  getDailyCost(): number {
    const dayStart = new Date();
    dayStart.setHours(0, 0, 0, 0);
    return this.entries
      .filter(e => e.timestamp >= dayStart.getTime())
      .reduce((sum, e) => sum + e.cost, 0);
  }

  /**
   * Get recent error rate
   */
  getRecentErrorRate(windowMs: number = 300000): number {
    const cutoff = Date.now() - windowMs;
    const recent = this.entries.filter(e => e.timestamp >= cutoff);
    if (recent.length === 0) return 0;
    return recent.filter(e => !e.success).length / recent.length;
  }

  /**
   * Get provider ranking by a metric
   */
  getRanking(metric: 'cost' | 'latency' | 'reliability' | 'usage'): Array<{
    providerId: string;
    cloud: ProviderCloud;
    score: number;
  }> {
    const agg = this.aggregate('day');
    return Object.entries(agg.byProvider)
      .map(([id, usage]) => {
        let score: number;
        switch (metric) {
          case 'cost':
            score = -usage.totalCost; // lower is better
            break;
          case 'latency':
            score = -usage.avgLatencyMs; // lower is better
            break;
          case 'reliability':
            score = usage.totalRequests > 0 ? 1 - usage.errorCount / usage.totalRequests : 0;
            break;
          case 'usage':
            score = usage.totalRequests;
            break;
        }
        const entry = this.entries.find(e => e.providerId === id);
        return {
          providerId: id,
          cloud: (entry?.cloud ?? 'custom') as ProviderCloud,
          score,
        };
      })
      .sort((a, b) => b.score - a.score);
  }

  /**
   * Subscribe to new insights
   */
  onInsight(callback: (entry: InsightEntry) => void): () => void {
    this.listeners.add(callback);
    return () => this.listeners.delete(callback);
  }

  /**
   * Dashboard summary for UI
   */
  getDashboard(): {
    today: InsightAggregation;
    week: InsightAggregation;
    recentErrors: InsightEntry[];
    topProviders: Array<{ providerId: string; cloud: ProviderCloud; score: number }>;
    deviceCount: number;
    providerCount: number;
  } {
    return {
      today: this.aggregate('day'),
      week: this.aggregate('week'),
      recentErrors: this.entries.filter(e => !e.success).slice(-20),
      topProviders: this.getRanking('reliability'),
      deviceCount: DeviceAtom.getInstance().getActiveDevices().length,
      providerCount: ProviderRegistry.getInstance().getAll().size,
    };
  }

  toSnapshot() {
    return {
      ...super.toSnapshot(),
      totalEntries: this.entries.length,
      dailyCost: this.getDailyCost(),
      recentErrorRate: this.getRecentErrorRate(),
    };
  }
}
