import { GhostAtomImpl } from '../GhostAtomImpl';
import { SignalBus } from '../SignalBus';

export class StreamStage extends GhostAtomImpl {
  constructor() {
    super({
      id: 'pipeline:stream',
      label: 'Stream',
      category: 'reflex',
      traits: ['pipeline-stage'],
      edges: ['data-flow:pipeline:feedback'],
      level: 'L1',
      layer: 'ai',
      profile: 'standard'
    });
    
    this.setGene('buffer_size', { 
      value: 16, 
      range: [4, 64], 
      mutationRate: 0.1 
    });
  }

  public async execute(result: string): Promise<string> {
    const start = Date.now();
    this.isExecuting = true;
    try {
      const safeResult = result || '';
      this.appendJournal(`[Stream] Streaming result: ${safeResult.substring(0, 20)}...`);
      
      const bufferSize = this.genome?.genes['buffer_size']?.value || 16;
      const signalBus = SignalBus.getInstance();
      
      this.appendJournal(`[Stream] Buffer size: ${bufferSize}ms delay per chunk.`);
      
      // Simulate streaming by emitting chunks
      const chunkSize = 5;
      let chunksCount = 0;
      for (let i = 0; i < safeResult.length; i += chunkSize) {
        const chunk = safeResult.substring(i, i + chunkSize);
        signalBus.emit({ 
          type: 'pipeline:stream:chunk', 
          source: this.id, 
          payload: { chunk, isLast: i + chunkSize >= safeResult.length } 
        });
        chunksCount++;
        await new Promise(resolve => setTimeout(resolve, bufferSize));
      }
      
      this.appendJournal(`[Stream] Streamed ${chunksCount} chunks.`);
      
      const duration = Date.now() - start;
      this.appendJournal(`[Stream] Completed in ${duration}ms`);
      this.metrics.trackExecution(duration);
      return safeResult;
    } catch (e: any) {
      this.metrics.trackExecution(Date.now() - start, true);
      this.appendJournal(`[Stream] Error: ${e.message}`);
      throw e;
    } finally {
      this.isExecuting = false;
    }
  }
}
