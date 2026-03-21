import { GhostAtomImpl } from '../GhostAtomImpl';
import { AIGateway } from '../AIGateway';
import { SignalBus } from '../SignalBus';
import { ReflexEngine } from '../subsystems/ReflexEngine';
import { NormalizedInput } from './NormalizeStage';
import { RouteResult } from './RouteStage';

export class ExecuteStage extends GhostAtomImpl {
  private aiGateway: AIGateway;
  private signalBus: SignalBus;

  constructor() {
    super({
      id: 'pipeline:execute',
      label: 'Execute',
      category: 'reflex',
      traits: ['pipeline-stage'],
      edges: ['data-flow:pipeline:stream'],
      level: 'L1',
      layer: 'ai',
      profile: 'full'
    });
    this.aiGateway = AIGateway.getInstance();
    this.signalBus = SignalBus.getInstance();
    
    this.setGene('retry_budget', { 
      value: 2, 
      range: [0, 5], 
      mutationRate: 0.1 
    });
  }

  public async execute(input: { input: NormalizedInput; route: RouteResult }): Promise<string> {
    const start = Date.now();
    this.isExecuting = true;
    try {
      this.appendJournal(`[Execute] Input: "${input.input.normalized}" via ${input.route.tier} (complexity: ${input.route.complexity.toFixed(1)})`);
      
      let result: string;
      if (input.route.tier === 'T0') {
        this.appendJournal(`[Execute] Using ReflexEngine for T0 (Local pattern match)...`);
        const reflexEngine = ReflexEngine.getInstance();
        result = await reflexEngine.execute({ intent: input.route.target, query: input.input.normalized });
        this.appendJournal(`[Execute] ReflexEngine returned response for intent: ${input.route.target}`);
      } else {
        this.appendJournal(`[Execute] Calling AIGateway for ${input.route.tier} (Complexity: ${input.route.complexity.toFixed(1)})...`);
        
        if (input.route.tier === 'T3' && this.aiGateway.callMistralStream) {
          result = '';
          for await (const token of this.aiGateway.callMistralStream(input.input.normalized)) {
            result += token;
            this.signalBus.emit({ type: 'pipeline:token', source: this.id, payload: token });
          }
        } else {
          const { text, tier } = await this.aiGateway.callAI(input.input.normalized, input.route.complexity);
          this.appendJournal(`[Execute] AIGateway returned response from ${tier} (Model: ${input.route.model}).`);
          result = text;
        }
      }
      
      result = result || 'No response generated.';
      this.appendJournal(`[Execute] Execution successful. Result length: ${result.length} chars.`);
      
      const duration = Date.now() - start;
      this.appendJournal(`[Execute] Completed in ${duration}ms`);
      this.metrics.trackExecution(duration);
      return result;
    } catch (e: any) {
      this.metrics.trackExecution(Date.now() - start, true);
      this.appendJournal(`[Execute] Error: ${e.message}`);
      throw e;
    } finally {
      this.isExecuting = false;
    }
  }
}
