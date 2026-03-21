/**
 * Ghost OS v15 Atomic - Ollama Provider (Local LLM)
 * Cloud: local
 */

import { BaseProvider } from './BaseProvider';
import {
  ProviderIdentity,
  ProviderConfig,
  ProviderResponse,
  ProviderCapability,
  ProviderCost,
} from '../../types/provider';

export class OllamaProvider extends BaseProvider {
  readonly identity: ProviderIdentity;
  readonly capabilities: ProviderCapability[] = ['chat', 'streaming', 'code'];

  readonly cost: ProviderCost = {
    inputTokenPrice: 0,
    outputTokenPrice: 0,
    currency: 'USD',
  };

  constructor(opts: { model?: string; baseUrl?: string } = {}) {
    super({
      baseUrl: opts.baseUrl || 'http://localhost:11434',
      timeout: 5000,
      maxRetries: 1,
    });

    this.identity = {
      id: `ollama-${opts.model || 'mistral:7b'}`,
      label: `Ollama (${opts.model || 'mistral:7b'})`,
      cloud: 'local',
      model: opts.model || 'mistral:7b',
    };
  }

  async call(prompt: string, config: Partial<ProviderConfig> = {}): Promise<ProviderResponse> {
    const merged = this.mergeConfig(config);
    const start = Date.now();

    try {
      const response = await this.fetchWithTimeout(
        `${this.config.baseUrl}/api/generate`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model: this.identity.model,
            prompt,
            stream: false,
            options: {
              temperature: merged.temperature,
              num_predict: merged.maxTokens,
            },
          }),
        },
        merged.timeout
      );

      if (!response.ok) throw new Error('Ollama not responding');

      const data = await response.json();
      const latencyMs = Date.now() - start;

      this.recordSuccess(latencyMs);

      return {
        text: data.response,
        providerId: this.identity.id,
        model: this.identity.model,
        cloud: 'local',
        inputTokens: data.prompt_eval_count,
        outputTokens: data.eval_count,
        latencyMs,
      };
    } catch (e) {
      this.recordFailure();
      throw e;
    }
  }

  async healthCheck() {
    try {
      const start = Date.now();
      const response = await this.fetchWithTimeout(
        `${this.config.baseUrl}/api/tags`,
        { method: 'GET' },
        3000
      );
      if (response.ok) {
        this.recordSuccess(Date.now() - start);
      } else {
        this.recordFailure();
      }
    } catch {
      this.recordFailure();
    }
    return this.health;
  }
}
