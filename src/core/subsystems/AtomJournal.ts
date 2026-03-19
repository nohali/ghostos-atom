export interface JournalEntry {
  timestamp: number;
  message: string;
}

export class AtomJournal {
  private entries: JournalEntry[] = [];
  private maxSize: number;

  constructor(maxSize: number = 50) {
    this.maxSize = maxSize;
  }

  public append(message: string) {
    const entry: JournalEntry = {
      timestamp: Date.now(),
      message
    };
    this.entries.push(entry);
    if (this.entries.length > this.maxSize) {
      this.entries.shift();
    }
  }

  public getAll(): JournalEntry[] {
    return [...this.entries];
  }

  public clear() {
    this.entries = [];
  }
}
