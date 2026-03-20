import { GhostAtomImpl } from './GhostAtomImpl';

export interface ClipboardItem {
  id: string;
  content: string;
  timestamp: number;
  type: 'text' | 'image' | 'link';
}

export class ClipboardService extends GhostAtomImpl {
  private static instance: ClipboardService;
  private history: ClipboardItem[] = [];
  private maxHistory = 10;

  constructor() {
    super({
      id: 'clipboard-service',
      label: 'Clipboard Service',
      category: 'service',
      traits: ['system-utility'],
      edges: [],
      level: 'L1',
      layer: 'system',
      profile: 'slim'
    });
    this.activate();
  }

  public static getInstance(): ClipboardService {
    if (!ClipboardService.instance) {
      ClipboardService.instance = new ClipboardService();
    }
    return ClipboardService.instance;
  }

  public async copy(content: string, type: 'text' | 'image' | 'link' = 'text') {
    try {
      await navigator.clipboard.writeText(content);
      const newItem: ClipboardItem = {
        id: Math.random().toString(36).substr(2, 9),
        content,
        timestamp: Date.now(),
        type
      };
      this.history = [newItem, ...this.history.filter(h => h.content !== content)].slice(0, this.maxHistory);
      this.appendJournal(`Copied to clipboard: ${content.substring(0, 20)}...`);
      this.notify();
    } catch (err) {
      this.appendJournal(`Failed to copy: ${err}`);
    }
  }

  public getHistory(): ClipboardItem[] {
    return this.history;
  }

  public clearHistory() {
    this.history = [];
    this.notify();
  }
}
