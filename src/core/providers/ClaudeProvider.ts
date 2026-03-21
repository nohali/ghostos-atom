/**
 * Ghost OS v15 Atomic - Anthropic Claude Provider
 * Cloud: Anthropic
 */

import { BaseProvider } from './BaseProvider';
import {
  ProviderIdentity,
  ProviderConfig,
  ProviderResponse,
  ProviderCapability,
  ProviderCost,
} from '../../types/provider';

export class ClaudeProvider extends BaseProvider {
  readonly identity: ProviderIdentity = {
    id: 'claude-sonnet',
    label: 'Claude Sonnet 4',
    cloud: 'anthropic',
    model: 'claude-sonnet-4-20250514',
  };

  readonly capabilities: ProviderCapability[] = ['chat', 'streaming', 'vision', 'code', 'reasoning'];

  readonly cost: ProviderCost = {
    inputTokenPrice: 0.003,
    outputTokenPrice: 0.015,
    currency: 'USD',
  };

  constructor(apiKey?: string) {
    super({
      apiKey,
      baseUrl: 'https://api.anthropic.com/v1',
      timeout: 15000,
    });
  }

  async call(prompt: string, config: Partial<ProviderConfig> = {}): Promise<ProviderResponse> {
    const merged = this.mergeConfig(config);
    const apiKey = merged.apiKey || this.config.apiKey;
    if (!apiKey) throw new Error('Claude API key not configured');

    const start = Date.now();
    try {
      const response = await this.fetchWithTimeout(
        `${this.config.baseUrl}/messages`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-api-key': apiKey,
            'anthropic-version': '2023-06-01',
          },
          body: JSON.stringify({
            model: this.identity.model,
            max_tokens: merged.maxTokens,
            messages: [{ role: 'user', content: prompt }],
          }),
        },
        merged.timeout
      );

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(`Claude API error: ${response.statusText} ${JSON.stringify(errData)}`);
      }

      const data = await response.json();
      const latencyMs = Date.now() - start;
      const content = data.content?.[0]?.text;
      if (typeof content !== 'string') throw new Error('Claude returned invalid response');

      this.recordSuccess(latencyMs);

      return {
        text: content,
        providerId: this.identity.id,
        model: this.identity.model,
        cloud: this.identity.cloud,
        inputTokens: data.usage?.input_tokens,
        outputTokens: data.usage?.output_tokens,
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
    if (!apiKey) throw new Error('Claude API key not configured');

    const response = await this.fetchWithTimeout(
      `${this.config.baseUrl}/messages`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model: this.identity.model,
          max_tokens: merged.maxTokens,
          messages: [{ role: 'user', content: prompt }],
          stream: true,
        }),
      },
      merged.timeout
    );

    if (!response.ok) throw new Error(`Claude stream error: ${response.statusText}`);

    const reader = response.body?.getReader();
    if (!reader) throw new Error('No reader available');

    const decoder = new TextDecoder();
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      const chunk = decoder.decode(value, { stream: true });
      for (const line of chunk.split('\n')) {
        if (line.startsWith('data: ')) {
          try {
            const data = JSON.parse(line.slice(6));
            if (data.type === 'content_block_delta') {
              const text = data.delta?.text;
              if (text) yield text;
            }
          } catch { /* skip partial chunks */ }
        }
      }
    }
  }
}
