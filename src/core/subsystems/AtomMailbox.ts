import { Signal } from '../SignalBus';

export class AtomMailbox {
  private queue: Signal[] = [];
  private processing: boolean = false;
  private maxQueueSize: number = 100;

  public enqueue(signal: Signal) {
    if (this.queue.length >= this.maxQueueSize) {
      this.queue.shift(); // Drop oldest
    }
    this.queue.push(signal);
  }

  public async process(handler: (signal: Signal) => Promise<void>) {
    if (this.processing) return;
    this.processing = true;

    while (this.queue.length > 0) {
      const signal = this.queue.shift();
      if (signal) {
        try {
          await handler(signal);
        } catch (e) {
          console.error(`Error processing signal: ${e}`);
        }
      }
    }

    this.processing = false;
  }

  public getQueueSize(): number {
    return this.queue.length;
  }
}
