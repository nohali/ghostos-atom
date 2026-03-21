/**
 * Ghost OS v15 Atomic - Mistral AI Provider
 * Cloud: Mistral (EU-sovereign)
 */

import { BaseProvider } from './BaseProvider';
import {
  ProviderIdentity,
  ProviderConfig,
  ProviderResponse,
  ProviderCapability,
  ProviderCost,
} from '../../types/provider';

export class MistralProvider extends BaseProvider {
  readonly identity: ProviderIdentity = {
    id: 'mistral-small',
    label: 'Mistral Small',
    cloud: 'mistral',
    model: 'mistral-small-latest',
    region: 'eu-west',
  };

  readonly capabilities: ProviderCapability[] = ['chat', 'streaming', 'code', 'function-calling'];

  readonly cost: ProviderCost = {
    inputTokenPrice: 0.001,
    outputTokenPrice: 0.003,
    currency: 'USD',
  };

  constructor(apiKey?: string) {
    super({
      apiKey,
      baseUrl: 'https://api.mistral.ai/v1',
      timeout: 8000,
    });
  }

  async call(prompt: string, config: Partial<ProviderConfig> = {}): Promise<ProviderResponse> {
    const merged = this.mergeConfig(config);
    const apiKey = merged.apiKey || this.config.apiKey;
    if (!apiKey) throw new Error('Mistral API key not configured');

    const start = Date.now();
    try {
      const response = await this.fetchWithTimeout(
        `${this.config.baseUrl}/chat/completions`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey}`,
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
        throw new Error(`Mistral API error: ${response.statusText} ${JSON.stringify(errData)}`);
      }

      const data = await response.json();
      const latencyMs = Date.now() - start;
      const content = data.choices?.[0]?.message?.content;
      if (typeof content !== 'string') throw new Error('Mistral returned invalid response');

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
    if (!apiKey) throw new Error('Mistral API key not configured');

    const response = await this.fetchWithTimeout(
      `${this.config.baseUrl}/chat/completions`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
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

    if (!response.ok) throw new Error(`Mistral stream error: ${response.statusText}`);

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
          } catch { /* skip partial chunks */ }
        }
      }
    }
  }
}
