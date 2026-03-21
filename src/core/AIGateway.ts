/**
 * Ghost OS v15 Atomic - AI Gateway
 * Agnostic / Multicloud / Multi-Provider / Multi-Device
 *
 * Refactored to use ProviderAdapter pattern for cloud-agnostic AI routing.
 * Delegates to ProviderRegistry for provider management and InsightsEngine for analytics.
 */

import { GhostAtomImpl } from './GhostAtomImpl';
import { SignalBus } from './SignalBus';
import { GhostCortex, Tier } from './subsystems/GhostCortex';
import { AtomMetricsTracker } from './subsystems/AtomMetricsTracker';
import { ProviderRegistry } from './ProviderRegistry';
import { InsightsEngine } from './InsightsEngine';
import { DeviceAtom } from './DeviceAtom';
import { ProviderResponse } from '../types/provider';

// Provider adapters
import { MistralProvider } from './providers/MistralProvider';
import { ClaudeProvider } from './providers/ClaudeProvider';
import { GeminiProvider } from './providers/GeminiProvider';
import { OpenAIProvider } from './providers/OpenAIProvider';
import { OllamaProvider } from './providers/OllamaProvider';
import { WebLLMProvider } from './providers/WebLLMProvider';
import { ReflexProvider } from './providers/ReflexProvider';

import * as tf from '@tensorflow/tfjs';
import '@tensorflow/tfjs-backend-webgpu';
import '@tensorflow/tfjs-backend-webgl';
import * as ort from 'onnxruntime-web';

export type AITier = Tier;

// Tier-to-provider mapping
const TIER_MAP: Record<AITier, string> = {
  T0: 'T0',
  T1: 'T1',
  T2: 'T2',
  T3: 'T3',
  T4: 'T4',
};

export class AIGateway extends GhostAtomImpl {
  private static instance: AIGateway;
  private tierMetrics: Map<AITier, AtomMetricsTracker> = new Map();
  private hasGPU: boolean = false;
  private gpuBackend: string = 'CPU';
  private providerRegistry: ProviderRegistry;
  private insights: InsightsEngine;
  private device: DeviceAtom;

  constructor() {
    super({
      id: 'ai-gateway',
      label: 'AI Gateway',
      category: 'gateway',
      traits: ['boot-critical', 'ai-domain', 'multicloud', 'multi-provider'],
      edges: ['dependency:provider-registry', 'dependency:insights-engine', 'dependency:device-manager'],
      level: 'L1',
      layer: 'gateway',
      profile: 'full'
    });

    this.providerRegistry = ProviderRegistry.getInstance();
    this.insights = InsightsEngine.getInstance();
    this.device = DeviceAtom.getInstance();

    this.initTierMetrics();
    this.checkGPU();
    this.registerDefaultProviders();

    // Initialize genes
    this.setGene('temperature', {
      value: 0.7,
      range: [0, 1],
      mutationRate: 0.05
    });
    this.setGene('max_tokens', {
      value: 512,
      range: [64, 2048],
      mutationRate: 0.1
    });
    this.setGene('local_threshold', {
      value: 3,
      range: [1, 5],
      mutationRate: 0.02
    });
    this.setGene('cloud_threshold', {
      value: 7,
      range: [5, 9],
      mutationRate: 0.02
    });

    this.activate();
  }

  private initTierMetrics() {
    (['T0', 'T1', 'T2', 'T3', 'T4'] as AITier[]).forEach(tier => {
      this.tierMetrics.set(tier, new AtomMetricsTracker());
    });
  }

  /**
   * Register all default providers based on available API keys
   */
  private registerDefaultProviders() {
    const mistralKey = (import.meta as any).env?.VITE_MISTRAL_API_KEY || process.env.MISTRAL_API_KEY;
    const claudeKey = (import.meta as any).env?.VITE_CLAUDE_API_KEY || process.env.CLAUDE_API_KEY;
    const geminiKey = (import.meta as any).env?.VITE_GEMINI_API_KEY || process.env.GEMINI_API_KEY;
    const openaiKey = (import.meta as any).env?.VITE_OPENAI_API_KEY || process.env.OPENAI_API_KEY;

    // T0: Reflex (always available, highest priority for T0)
    this.providerRegistry.register(new ReflexProvider(), 'T0', 100);

    // T1: WebLLM (browser-side, edge)
    if (typeof window !== 'undefined') {
      this.providerRegistry.register(new WebLLMProvider(), 'T1', 50);
    }

    // T2: Ollama (local server)
    this.providerRegistry.register(new OllamaProvider(), 'T2', 50);

    // T3: Cloud providers (Mistral, Gemini, OpenAI)
    if (mistralKey) {
      this.providerRegistry.register(new MistralProvider(mistralKey), 'T3', 80);
      this.appendJournal('Mistral provider registered (T3)');
    }
    if (geminiKey) {
      this.providerRegistry.register(new GeminiProvider(geminiKey), 'T3', 70);
      this.appendJournal('Gemini provider registered (T3)');
    }
    if (openaiKey) {
      this.providerRegistry.register(new OpenAIProvider({ apiKey: openaiKey }), 'T3', 60);
      this.appendJournal('OpenAI provider registered (T3)');
    }

    // T4: Premium / reasoning providers
    if (claudeKey) {
      this.providerRegistry.register(new ClaudeProvider(claudeKey), 'T4', 90);
      this.appendJournal('Claude provider registered (T4)');
    }
    if (openaiKey) {
      this.providerRegistry.register(
        new OpenAIProvider({
          id: 'gpt-4o',
          label: 'GPT-4o',
          model: 'gpt-4o',
          apiKey: openaiKey,
          cost: { inputTokenPrice: 0.005, outputTokenPrice: 0.015, currency: 'USD' },
        }),
        'T4',
        70
      );
    }

    this.appendJournal(
      `Providers initialized: ${this.providerRegistry.getAll().size} total across T0-T4`
    );

    // Start health checks
    this.providerRegistry.startHealthChecks();
  }

  private async checkGPU() {
    this.appendJournal('Initializing GPU acceleration check...');

    try {
      if (typeof navigator !== 'undefined' && (navigator as any).gpu) {
        this.hasGPU = true;
        this.gpuBackend = 'WebGPU';
        this.appendJournal('WebGPU detected via Navigator API.');
      }

      await tf.ready();
      const tfBackend = tf.getBackend();
      this.appendJournal(`TensorFlow.js initialized with backend: ${tfBackend}`);

      if (tfBackend === 'webgpu' || tfBackend === 'webgl') {
        this.hasGPU = true;
        this.gpuBackend = tfBackend === 'webgpu' ? 'WebGPU' : 'WebGL';
        this.appendJournal(`GPU acceleration confirmed via TensorFlow.js (${tfBackend}).`);
      }

      if ((ort as any).env?.webgpu) {
         this.appendJournal('ONNX Runtime WebGPU support detected.');
         this.hasGPU = true;
         this.gpuBackend = 'WebGPU';
      }
    } catch (e) {
      this.appendJournal(`GPU detection error: ${e instanceof Error ? e.message : String(e)}`);
    }

    if (!this.hasGPU) {
      this.appendJournal('No GPU acceleration found. CPU fallback.');
    } else {
      this.appendJournal(`GPU Acceleration active [${this.gpuBackend}]. T1/T2 optimized.`);
    }
  }

  public static getInstance(): AIGateway {
    if (!AIGateway.instance) {
      AIGateway.instance = new AIGateway();
    }
    return AIGateway.instance;
  }

  /**
   * Main entry point — routes to the best provider via ProviderRegistry
   */
  public async callAI(prompt: string, complexity: number = 5): Promise<{ text: string, tier: AITier, provider?: string, cloud?: string }> {
    const decision = this.cortex.analyze(prompt);
    let targetTier = decision.tier;

    this.appendJournal(
      `Routing to tier ${targetTier} (complexity: ${decision.complexity.toFixed(1)})${decision.isManual ? ' [MANUAL]' : ''}`
    );

    const temperature = this.genome?.genes['temperature']?.value || 0.7;
    const maxTokens = this.genome?.genes['max_tokens']?.value || 512;

    try {
      const response = await this.providerRegistry.call(prompt, targetTier, {
        temperature,
        maxTokens,
      });

      // Record metrics
      const metrics = this.tierMetrics.get(targetTier)!;
      metrics.trackExecution(response.latencyMs, false);

      // Record insight
      this.insights.record(response, {
        tier: targetTier,
        success: true,
      });

      return {
        text: response.text,
        tier: targetTier,
        provider: response.providerId,
        cloud: response.cloud,
      };
    } catch (e: any) {
      this.appendJournal(`CRITICAL: All providers for tier ${targetTier} failed: ${e.message}`);

      // Fitness penalty
      this.setFitness(Math.max(0.1, this.fitness - 0.2));
      this.appendJournal(`Fitness penalty applied. Current fitness: ${this.fitness.toFixed(2)}`);

      // Emit failure signal
      SignalBus.getInstance().emit({
        type: 'ai:all-failed',
        source: this.id,
        payload: { tier: targetTier, error: e.message },
      });

      throw new Error(`All AI providers failed for tier ${targetTier}: ${e.message}`);
    }
  }

  /**
   * Stream from the best available streaming provider
   */
  public async *callStream(prompt: string): AsyncGenerator<string> {
    const decision = this.cortex.analyze(prompt);
    const candidates = this.providerRegistry.getByTier(decision.tier);

    for (const entry of candidates) {
      if (entry.provider.stream) {
        try {
          yield* entry.provider.stream(prompt, {
            temperature: this.genome?.genes['temperature']?.value || 0.7,
            maxTokens: this.genome?.genes['max_tokens']?.value || 512,
          });
          return;
        } catch (e) {
          this.appendJournal(`Stream failed for ${entry.provider.identity.id}, trying next...`);
        }
      }
    }

    // Fallback to non-streaming
    const result = await this.callAI(prompt);
    yield result.text;
  }

  public getCortex(): GhostCortex {
    return this.cortex;
  }

  public getProviderRegistry(): ProviderRegistry {
    return this.providerRegistry;
  }

  public getInsights(): InsightsEngine {
    return this.insights;
  }

  public getDevice(): DeviceAtom {
    return this.device;
  }

  /**
   * Backward-compatible streaming for Mistral (used by StreamStage)
   */
  public async *callMistralStream(prompt: string): AsyncGenerator<string> {
    const mistralProviders = Array.from(this.providerRegistry.getAll().values())
      .filter(e => e.provider.identity.cloud === 'mistral' && e.enabled);

    if (mistralProviders.length > 0 && mistralProviders[0].provider.stream) {
      yield* mistralProviders[0].provider.stream(prompt, {
        temperature: this.genome?.genes['temperature']?.value || 0.7,
        maxTokens: this.genome?.genes['max_tokens']?.value || 512,
      });
    } else {
      yield* this.callStream(prompt);
    }
  }
}
