/**
 * Ghost OS v15 Atomic - WebLLM Provider (Browser-side inference)
 * Cloud: edge (runs locally in browser via WASM/WebGPU)
 */

import { BaseProvider } from './BaseProvider';
import {
  ProviderIdentity,
  ProviderConfig,
  ProviderResponse,
  ProviderCapability,
  ProviderCost,
} from '../../types/provider';

export class WebLLMProvider extends BaseProvider {
  readonly identity: ProviderIdentity = {
    id: 'webllm-phi3',
    label: 'WebLLM (Phi-3 Mini)',
    cloud: 'edge',
    model: 'Phi-3-mini-4k-instruct-q4f16_1-MLC',
  };

  readonly capabilities: ProviderCapability[] = ['chat'];

  readonly cost: ProviderCost = {
    inputTokenPrice: 0,
    outputTokenPrice: 0,
    currency: 'USD',
  };

  private engine: any = null;
  private isLoading = false;

  constructor() {
    super({ timeout: 30000 });
  }

  async call(prompt: string, config: Partial<ProviderConfig> = {}): Promise<ProviderResponse> {
    const merged = this.mergeConfig(config);
    const start = Date.now();

    try {
      await this.ensureEngine();

      const response = await this.engine.chat.completions.create({
        messages: [{ role: 'user', content: prompt }],
        temperature: merged.temperature,
        max_tokens: merged.maxTokens,
      });

      const content = response.choices?.[0]?.message?.content;
      if (typeof content !== 'string') throw new Error('WebLLM returned invalid response');

      const latencyMs = Date.now() - start;
      this.recordSuccess(latencyMs);

      return {
        text: content,
        providerId: this.identity.id,
        model: this.identity.model,
        cloud: 'edge',
        latencyMs,
      };
    } catch (e) {
      this.recordFailure();
      throw e;
    }
  }

  private async ensureEngine() {
    if (this.engine) return;
    if (this.isLoading) throw new Error('WebLLM still loading');

    this.isLoading = true;
    try {
      const { CreateMLCEngine } = await import('@mlc-ai/web-llm');
      this.engine = await CreateMLCEngine(this.identity.model, {
        initProgressCallback: () => {},
      });
      this.isLoading = false;
    } catch (e) {
      this.isLoading = false;
      throw e;
    }
  }

  async healthCheck() {
    if (typeof window === 'undefined') {
      this.health.status = 'unavailable';
    } else if (this.engine) {
      this.health.status = 'available';
    } else {
      this.health.status = 'initializing';
    }
    this.health.lastCheck = Date.now();
    return this.health;
  }
}
