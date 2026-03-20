import { GhostAtomImpl } from './GhostAtomImpl';
import { SignalBus } from './SignalBus';
import { CircuitBreaker } from './CircuitBreaker';
import { GhostCortex, Tier } from './subsystems/GhostCortex';
import { AtomMetricsTracker } from './subsystems/AtomMetricsTracker';
import * as tf from '@tensorflow/tfjs';
import '@tensorflow/tfjs-backend-webgpu';
import '@tensorflow/tfjs-backend-webgl';
import * as ort from 'onnxruntime-web';
import { CreateMLCEngine, MLCEngineInterface } from '@mlc-ai/web-llm';

export type AITier = Tier;

export class AIGateway extends GhostAtomImpl {
  private static instance: AIGateway;
  private mistralApiKey: string | undefined;
  private claudeApiKey: string | undefined;
  private tierMetrics: Map<AITier, AtomMetricsTracker> = new Map();
  private tierBreakers: Map<AITier, CircuitBreaker> = new Map();
  private hasGPU: boolean = false;
  private gpuBackend: string = 'CPU';
  private webLLMEngine: MLCEngineInterface | null = null;
  private isWebLLMLoading: boolean = false;

  constructor() {
    super({
      id: 'ai-gateway',
      label: 'AI Gateway',
      category: 'gateway',
      traits: ['boot-critical', 'ai-domain'],
      edges: [],
      level: 'L1',
      layer: 'gateway',
      profile: 'full'
    });
    this.mistralApiKey = (import.meta as any).env?.VITE_MISTRAL_API_KEY || process.env.MISTRAL_API_KEY;
    this.claudeApiKey = (import.meta as any).env?.VITE_CLAUDE_API_KEY || process.env.CLAUDE_API_KEY;
    
    this.initTierMetrics();
    this.initCircuitBreakers();
    this.checkGPU();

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

  private initCircuitBreakers() {
    (['T0', 'T1', 'T2', 'T3', 'T4'] as AITier[]).forEach(tier => {
      const breaker = new CircuitBreaker(`cb-${tier.toLowerCase()}`, `Circuit Breaker ${tier}`);
      this.tierBreakers.set(tier, breaker);
    });
  }

  private async checkGPU() {
    this.appendJournal('Initializing GPU acceleration check...');
    
    try {
      // 1. Check WebGPU (Modern)
      if (typeof navigator !== 'undefined' && (navigator as any).gpu) {
        this.hasGPU = true;
        this.gpuBackend = 'WebGPU';
        this.appendJournal('WebGPU detected via Navigator API.');
      }

      // 2. Check TensorFlow.js backends
      await tf.ready();
      const tfBackend = tf.getBackend();
      this.appendJournal(`TensorFlow.js initialized with backend: ${tfBackend}`);
      
      if (tfBackend === 'webgpu' || tfBackend === 'webgl') {
        this.hasGPU = true;
        this.gpuBackend = tfBackend === 'webgpu' ? 'WebGPU' : 'WebGL';
        this.appendJournal(`GPU acceleration confirmed via TensorFlow.js (${tfBackend}).`);
      }

      // 3. Check ONNX Runtime Web capabilities
      if ((ort as any).env?.webgpu) {
         this.appendJournal('ONNX Runtime WebGPU support detected.');
         this.hasGPU = true;
         this.gpuBackend = 'WebGPU';
      }

    } catch (e) {
      this.appendJournal(`GPU detection error: ${e instanceof Error ? e.message : String(e)}`);
    }

    if (!this.hasGPU) {
      this.appendJournal('No GPU acceleration found. Performance may be degraded (CPU fallback).');
    } else {
      this.appendJournal(`GPU Acceleration active [${this.gpuBackend}]. T1 and T2 tiers optimized.`);
    }
  }

  public static getInstance(): AIGateway {
    if (!AIGateway.instance) {
      AIGateway.instance = new AIGateway();
    }
    return AIGateway.instance;
  }

  /**
   * Main entry point for AI calls with routing and fallback
   */
  public async callAI(prompt: string, complexity: number = 5): Promise<{ text: string, tier: AITier }> {
    const decision = this.cortex.analyze(prompt);
    let targetTier = decision.tier;

    this.appendJournal(`Routing to tier ${targetTier} (complexity: ${decision.complexity.toFixed(1)})${decision.isManual ? ' [MANUAL]' : ''}`);

    try {
      return await this.executeTierWithMetrics(targetTier, prompt);
    } catch (e: any) {
      this.appendJournal(`CRITICAL: Tier ${targetTier} failed: ${e.message}.`);
      
      // Record fitness penalty
      const penalty = 0.2;
      this.setFitness(Math.max(0.1, this.fitness - penalty));
      this.appendJournal(`Fitness penalty applied: -${penalty}. Current fitness: ${this.fitness.toFixed(2)}`);
      
      // Dynamic fallback chain based on historical performance (metrics)
      const tiers: AITier[] = ['T4', 'T3', 'T2', 'T1', 'T0'];
      
      // Sort candidates by reliability (1 - errorRate / execCount) and then by latency
      const fallbackCandidates = tiers
        .filter(t => t !== targetTier)
        .sort((a, b) => {
          const metricsA = this.tierMetrics.get(a)!;
          const metricsB = this.tierMetrics.get(b)!;
          
          const reliabilityA = metricsA.execCount > 0 ? (1 - metricsA.errorRate / metricsA.execCount) : 0.5;
          const reliabilityB = metricsB.execCount > 0 ? (1 - metricsB.errorRate / metricsB.execCount) : 0.5;
          
          if (reliabilityA !== reliabilityB) return reliabilityB - reliabilityA;
          return metricsA.avgDurationMs - metricsB.avgDurationMs;
        });
      
      this.appendJournal(`Initiating dynamic fallback sequence for complexity ${complexity}...`);
      
      for (const fallbackTier of fallbackCandidates) {
        try {
          this.appendJournal(`Fallback attempt: ${fallbackTier} (Reliability: ${((1 - (this.tierMetrics.get(fallbackTier)!.errorRate / (this.tierMetrics.get(fallbackTier)!.execCount || 1))) * 100).toFixed(1)}%)`);
          
          // Notify UI of fallback
          SignalBus.getInstance().emit({
            type: 'ai:fallback',
            source: this.id,
            payload: { from: targetTier, to: fallbackTier, reason: e.message }
          });

          const result = await this.executeTierWithMetrics(fallbackTier, prompt);
          this.appendJournal(`SUCCESS: Fallback to ${fallbackTier} recovered the request.`);
          
          // Small recovery bonus for successful fallback
          this.setFitness(Math.min(1.0, this.fitness + 0.05));
          
          return result;
        } catch (err: any) {
          this.appendJournal(`ERROR: Fallback to ${fallbackTier} failed: ${err.message}`);
          // Additional penalty for each failed fallback
          this.setFitness(Math.max(0.1, this.fitness - 0.05));
        }
      }
      
      this.appendJournal(`FATAL: All AI tiers and fallbacks exhausted.`);
      throw new Error("All AI tiers failed.");
    }
  }

  public getCortex(): GhostCortex {
    return this.cortex;
  }

  private async executeTierWithMetrics(tier: AITier, prompt: string): Promise<{ text: string, tier: AITier }> {
    const start = Date.now();
    const metrics = this.tierMetrics.get(tier)!;
    const breaker = this.tierBreakers.get(tier)!;

    try {
      const result = await breaker.call(() => this.executeTier(tier, prompt));
      metrics.trackExecution(Date.now() - start, false);
      return result;
    } catch (e: any) {
      metrics.trackExecution(Date.now() - start, true);

      // Emit signal when circuit opens so UI can show degraded-mode indicators
      if (breaker.getState() === 'OPEN') {
        SignalBus.getInstance().emit({
          type: 'ai:circuit-open',
          source: this.id,
          payload: { tier, reason: e.message }
        });
        this.appendJournal(`Circuit breaker OPEN for tier ${tier}: ${e.message}`);
      }

      throw e;
    }
  }

  private async executeTier(tier: AITier, prompt: string): Promise<{ text: string, tier: AITier }> {
    switch (tier) {
      case 'T4': return { text: await this.callClaude(prompt), tier };
      case 'T3': return { text: await this.callMistral(prompt), tier };
      case 'T2': return { text: await this.callOllama(prompt), tier };
      case 'T1': return { text: await this.callWebLLM(prompt), tier };
      case 'T0': return { text: await this.callReflex(prompt), tier };
      default: return { text: await this.callReflex(prompt), tier: 'T0' };
    }
  }

  public async *callMistralStream(prompt: string): AsyncGenerator<string> {
    this.appendJournal(`Calling Mistral Stream (T3)...`);
    
    if (!this.mistralApiKey) {
      throw new Error('MISTRAL_API_KEY not found');
    }

    const temperature = this.genome?.genes['temperature']?.value || 0.7;
    const maxTokens = this.genome?.genes['max_tokens']?.value || 512;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000); // 10s timeout

    try {
      const response = await fetch('https://api.mistral.ai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.mistralApiKey}`
        },
        body: JSON.stringify({
          model: 'mistral-small-latest',
          messages: [{ role: 'user', content: prompt }],
          temperature,
          max_tokens: maxTokens,
          stream: true
        }),
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`Mistral API error: ${response.statusText}`);
      }

      const reader = response.body?.getReader();
      if (!reader) throw new Error('No reader available');

      const decoder = new TextDecoder();
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split('\n');

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const dataStr = line.slice(6);
            if (dataStr === '[DONE]') break;
            try {
              const data = JSON.parse(dataStr);
              const content = data.choices[0].delta.content;
              if (content) yield content;
            } catch (e) {
              // Ignore parse errors for incomplete chunks
            }
          }
        }
      }
    } catch (e: any) {
      clearTimeout(timeoutId);
      throw e;
    }
  }

  public async callMistral(prompt: string): Promise<string> {
    this.appendJournal(`Calling Mistral (T3)...`);
    const start = Date.now();

    const temperature = this.genome?.genes['temperature']?.value || 0.7;
    const maxTokens = this.genome?.genes['max_tokens']?.value || 512;

    if (!this.mistralApiKey) {
      throw new Error('MISTRAL_API_KEY not found');
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000); // 8s timeout

    try {
      const response = await fetch('https://api.mistral.ai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.mistralApiKey}`
        },
        body: JSON.stringify({
          model: 'mistral-small-latest',
          messages: [{ role: 'user', content: prompt }],
          temperature,
          max_tokens: maxTokens
        }),
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(`Mistral API error: ${response.statusText} ${JSON.stringify(errorData)}`);
      }

      const data = await response.json();
      this.metrics.trackExecution(Date.now() - start);
      return data.choices[0].message.content;
    } catch (e: any) {
      clearTimeout(timeoutId);
      throw e;
    }
  }

  public async callClaude(prompt: string): Promise<string> {
    this.appendJournal(`Calling Claude (T4)...`);
    if (!this.claudeApiKey) throw new Error('CLAUDE_API_KEY not found');
    
    // Mock for now as we don't have the full SDK/proxy here
    await new Promise(resolve => setTimeout(resolve, 2000));
    return `[CLAUDE T4] Réponse complexe pour : ${prompt}`;
  }

  public async callOllama(prompt: string): Promise<string> {
    const accel = this.hasGPU ? `GPU (${this.gpuBackend})` : 'CPU';
    this.appendJournal(`Calling Ollama (T2) [${accel}]...`);
    
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000); // 5s timeout

      const response = await fetch('http://localhost:11434/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'mistral:7b',
          prompt: prompt,
          stream: false
        }),
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error('Ollama not responding');
      }

      const data = await response.json();
      return `[OLLAMA T2] (${accel}) ${data.response}`;
    } catch (e) {
      this.appendJournal(`Ollama call failed: ${e instanceof Error ? e.message : String(e)}`);
      throw new Error('Ollama unavailable');
    }
  }

  public async callWebLLM(prompt: string): Promise<string> {
    const accel = this.hasGPU ? `GPU (${this.gpuBackend})` : 'WASM';
    this.appendJournal(`Calling WebLLM (T1) [${accel}]...`);
    
    try {
      if (!this.webLLMEngine && !this.isWebLLMLoading) {
        this.isWebLLMLoading = true;
        this.appendJournal('Initializing WebLLM Engine (Phi-3-mini)...');
        this.webLLMEngine = await CreateMLCEngine('Phi-3-mini-4k-instruct-q4f16_1-MLC', {
          initProgressCallback: (report) => {
            this.appendJournal(`WebLLM Progress: ${report.text}`);
          }
        });
        this.isWebLLMLoading = false;
      }

      if (this.isWebLLMLoading) {
        throw new Error('WebLLM still loading');
      }

      const response = await this.webLLMEngine!.chat.completions.create({
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.7,
        max_tokens: 512
      });

      return `[WEBLLM T1] (${accel}) ${response.choices[0].message.content}`;
    } catch (e) {
      this.appendJournal(`WebLLM call failed: ${e instanceof Error ? e.message : String(e)}`);
      throw new Error('WebLLM unavailable');
    }
  }

  public async callReflex(prompt: string): Promise<string> {
    this.appendJournal(`Calling Reflex (T0)...`);
    // Pattern matching simple
    if (prompt.toLowerCase().includes('heure')) return `Il est ${new Date().toLocaleTimeString()}.`;
    if (prompt.toLowerCase().includes('date')) return `Nous sommes le ${new Date().toLocaleDateString()}.`;
    return `[REFLEX T0] Je ne connais pas de réflexe pour cette commande.`;
  }
}
