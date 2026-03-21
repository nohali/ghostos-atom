/**
 * Ghost OS v15 Atomic - OpenAI Provider
 * Cloud: OpenAI (also compatible with Azure OpenAI, OpenRouter, etc.)
 */

import { BaseProvider } from './BaseProvider';
import {
  ProviderIdentity,
  ProviderConfig,
  ProviderResponse,
  ProviderCapability,
  ProviderCost,
} from '../../types/provider';

export class OpenAIProvider extends BaseProvider {
  readonly identity: ProviderIdentity;
  readonly capabilities: ProviderCapability[];
  readonly cost: ProviderCost;

  constructor(opts: {
    id?: string;
    label?: string;
    model?: string;
    apiKey?: string;
    baseUrl?: string;
    cost?: Partial<ProviderCost>;
    capabilities?: ProviderCapability[];
  } = {}) {
    super({
      apiKey: opts.apiKey,
      baseUrl: opts.baseUrl || 'https://api.openai.com/v1',
      timeout: 12000,
    });

    this.identity = {
      id: opts.id || 'gpt-4o-mini',
      label: opts.label || 'GPT-4o Mini',
      cloud: 'openai',
      model: opts.model || 'gpt-4o-mini',
    };

    this.capabilities = opts.capabilities || ['chat', 'streaming', 'vision', 'code', 'function-calling'];

    this.cost = {
      inputTokenPrice: opts.cost?.inputTokenPrice ?? 0.00015,
      outputTokenPrice: opts.cost?.outputTokenPrice ?? 0.0006,
      currency: opts.cost?.currency ?? 'USD',
    };
  }

  async call(prompt: string, config: Partial<ProviderConfig> = {}): Promise<ProviderResponse> {
    const merged = this.mergeConfig(config);
    const apiKey = merged.apiKey || this.config.apiKey;
    if (!apiKey) throw new Error('OpenAI API key not configured');

    const start = Date.now();
    try {
      const response = await this.fetchWithTimeout(
        `${this.config.baseUrl}/chat/completions`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey}`,
            ...this.config.headers,
          },
          body: JSON.stringify({
            model: this.identity.model,
            messages: [{ role: 'user', content: prompt }],
            temperature: merged.temperature,
            max_tokens: merged.maxTokens,
          }),
        },
        merged.timeout
      );

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(`OpenAI API error: ${response.statusText} ${JSON.stringify(errData)}`);
      }

      const data = await response.json();
      const latencyMs = Date.now() - start;
      const content = data.choices?.[0]?.message?.content;
      if (typeof content !== 'string') throw new Error('OpenAI returned invalid response');

      this.recordSuccess(latencyMs);

      return {
        text: content,
        providerId: this.identity.id,
        model: this.identity.model,
        cloud: this.identity.cloud,
        inputTokens: data.usage?.prompt_tokens,
        outputTokens: data.usage?.completion_tokens,
        latencyMs,
      };
    } catch (e) {
      this.recordFailure();
      throw e;
    }
  }

  async *stream(prompt: string, config: Partial<ProviderConfig> = {}): AsyncGenerator<string> {
    const merged = this.mergeConfig(config);
    const apiKey = merged.apiKey || this.config.apiKey;
    if (!apiKey) throw new Error('OpenAI API key not configured');

    const response = await this.fetchWithTimeout(
      `${this.config.baseUrl}/chat/completions`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
          ...this.config.headers,
        },
        body: JSON.stringify({
          model: this.identity.model,
          messages: [{ role: 'user', content: prompt }],
          temperature: merged.temperature,
          max_tokens: merged.maxTokens,
          stream: true,
        }),
      },
      merged.timeout
    );

    if (!response.ok) throw new Error(`OpenAI stream error: ${response.statusText}`);

    const reader = response.body?.getReader();
    if (!reader) throw new Error('No reader available');

    const decoder = new TextDecoder();
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      const chunk = decoder.decode(value, { stream: true });
      for (const line of chunk.split('\n')) {
        if (line.startsWith('data: ')) {
          const dataStr = line.slice(6);
          if (dataStr === '[DONE]') return;
          try {
            const data = JSON.parse(dataStr);
            const content = data.choices?.[0]?.delta?.content;
            if (content) yield content;
          } catch { /* skip */ }
        }
      }
    }
  }
}
