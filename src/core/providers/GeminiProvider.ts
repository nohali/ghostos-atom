/**
 * Ghost OS v15 Atomic - Google Gemini Provider
 * Cloud: Google Cloud
 */

import { BaseProvider } from './BaseProvider';
import {
  ProviderIdentity,
  ProviderConfig,
  ProviderResponse,
  ProviderCapability,
  ProviderCost,
} from '../../types/provider';

export class GeminiProvider extends BaseProvider {
  readonly identity: ProviderIdentity = {
    id: 'gemini-flash',
    label: 'Gemini 2.0 Flash',
    cloud: 'google',
    model: 'gemini-2.0-flash',
  };

  readonly capabilities: ProviderCapability[] = ['chat', 'streaming', 'vision', 'code', 'function-calling'];

  readonly cost: ProviderCost = {
    inputTokenPrice: 0.00015,
    outputTokenPrice: 0.0006,
    currency: 'USD',
  };

  constructor(apiKey?: string) {
    super({
      apiKey,
      baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
      timeout: 10000,
    });
  }

  async call(prompt: string, config: Partial<ProviderConfig> = {}): Promise<ProviderResponse> {
    const merged = this.mergeConfig(config);
    const apiKey = merged.apiKey || this.config.apiKey;
    if (!apiKey) throw new Error('Gemini API key not configured');

    const start = Date.now();
    try {
      const url = `${this.config.baseUrl}/models/${this.identity.model}:generateContent?key=${apiKey}`;
      const response = await this.fetchWithTimeout(
        url,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: merged.temperature,
              maxOutputTokens: merged.maxTokens,
            },
          }),
        },
        merged.timeout
      );

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(`Gemini API error: ${response.statusText} ${JSON.stringify(errData)}`);
      }

      const data = await response.json();
      const latencyMs = Date.now() - start;
      const content = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (typeof content !== 'string') throw new Error('Gemini returned invalid response');

      this.recordSuccess(latencyMs);

      return {
        text: content,
        providerId: this.identity.id,
        model: this.identity.model,
        cloud: this.identity.cloud,
        inputTokens: data.usageMetadata?.promptTokenCount,
        outputTokens: data.usageMetadata?.candidatesTokenCount,
        latencyMs,
      };
    } catch (e) {
      this.recordFailure();
      throw e;
    }
  }
}
