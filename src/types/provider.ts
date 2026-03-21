/**
 * Ghost OS v15 Atomic - Provider Types
 * Agnostic / Multicloud / Multi-Provider Architecture
 */

export type ProviderCloud = 'openai' | 'anthropic' | 'google' | 'mistral' | 'local' | 'edge' | 'custom';
export type ProviderStatus = 'available' | 'degraded' | 'unavailable' | 'rate-limited' | 'initializing';
export type ProviderCapability = 'chat' | 'streaming' | 'vision' | 'embeddings' | 'code' | 'function-calling' | 'audio' | 'reasoning';

export interface ProviderIdentity {
  id: string;
  label: string;
  cloud: ProviderCloud;
  model: string;
  version?: string;
  region?: string;
}

export interface ProviderConfig {
  apiKey?: string;
  baseUrl?: string;
  timeout: number;
  maxRetries: number;
  temperature: number;
  maxTokens: number;
  headers?: Record<string, string>;
}

export interface ProviderHealth {
  status: ProviderStatus;
  latencyMs: number;
  uptime: number;
  lastCheck: number;
  errorRate: number;
  consecutiveFailures: number;
}

export interface ProviderCost {
  inputTokenPrice: number;   // per 1K tokens
  outputTokenPrice: number;  // per 1K tokens
  currency: string;
}

export interface ProviderUsage {
  totalRequests: number;
  totalInputTokens: number;
  totalOutputTokens: number;
  totalCost: number;
  avgLatencyMs: number;
  errorCount: number;
  lastUsed: number;
}

export interface ProviderResponse {
  text: string;
  providerId: string;
  model: string;
  cloud: ProviderCloud;
  inputTokens?: number;
  outputTokens?: number;
  latencyMs: number;
  cached?: boolean;
}

export interface ProviderAdapter {
  readonly identity: ProviderIdentity;
  readonly capabilities: ProviderCapability[];
  readonly cost: ProviderCost;

  call(prompt: string, config: Partial<ProviderConfig>): Promise<ProviderResponse>;
  stream?(prompt: string, config: Partial<ProviderConfig>): AsyncGenerator<string>;
  healthCheck(): Promise<ProviderHealth>;
  isAvailable(): boolean;
}

export interface DeviceInfo {
  id: string;
  type: 'desktop' | 'mobile' | 'tablet' | 'server' | 'edge' | 'unknown';
  platform: string;
  userAgent?: string;
  screen?: { width: number; height: number };
  gpu?: { vendor: string; renderer: string; backend: string };
  capabilities: DeviceCapability[];
  lastSeen: number;
  isCurrentDevice: boolean;
}

export type DeviceCapability = 'webgpu' | 'webgl' | 'wasm' | 'service-worker' | 'notifications' | 'geolocation' | 'bluetooth' | 'usb' | 'audio' | 'camera';

export interface InsightEntry {
  id: string;
  timestamp: number;
  type: InsightType;
  providerId: string;
  model: string;
  cloud: ProviderCloud;
  inputTokens: number;
  outputTokens: number;
  latencyMs: number;
  cost: number;
  success: boolean;
  tier: string;
  deviceId: string;
  error?: string;
}

export type InsightType = 'completion' | 'stream' | 'embedding' | 'fallback' | 'reflex';

export interface InsightAggregation {
  period: 'hour' | 'day' | 'week' | 'month';
  startTime: number;
  endTime: number;
  totalRequests: number;
  totalCost: number;
  avgLatencyMs: number;
  errorRate: number;
  byProvider: Record<string, ProviderUsage>;
  byCloud: Record<string, ProviderUsage>;
  byTier: Record<string, number>;
  byDevice: Record<string, number>;
  topModels: Array<{ model: string; count: number; avgLatency: number }>;
}
