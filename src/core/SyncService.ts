import { GhostAtomImpl } from './GhostAtomImpl';
import { SignalBus } from './SignalBus';
import { StorageAtom } from './StorageAtom';

export interface SyncChange {
  table: string;
  rowId: string;
  data: any;
  timestamp: number;
}

export class SyncService extends GhostAtomImpl {
  private static instance: SyncService;
  private lastSyncTimestamp: number = 0;
  private syncInterval: number = 30000; // 30s
  private timer: any;
  private bus: SignalBus;
  private storage: StorageAtom;
  private isOnline: boolean = navigator.onLine;
  private syncQueue: any[] = [];

  private constructor() {
    super({
      id: 'sync-service',
      label: 'Sync Service',
      category: 'service',
      profile: 'standard',
      layer: 'L1',
      traits: ['sync', 'local-first', 'network', 'cloud-sync'],
      edges: [],
      level: 'L1'
    });
    this.bus = SignalBus.getInstance();
    this.storage = StorageAtom.getInstance();

    window.addEventListener('online', () => this.handleOnline());
    window.addEventListener('offline', () => this.handleOffline());
  }

  private handleOnline() {
    this.isOnline = true;
    this.appendJournal('Network restored. Processing sync queue...');
    this.sync();
  }

  private handleOffline() {
    this.isOnline = false;
    this.appendJournal('Network lost. Syncing paused, mutations queued.');
  }

  public static getInstance(): SyncService {
    if (!SyncService.instance) {
      SyncService.instance = new SyncService();
    }
    return SyncService.instance;
  }

  public start() {
    if (this.timer) return;
    this.timer = setInterval(() => this.sync(), this.syncInterval);
    this.appendJournal('Sync Service started.');
  }

  public stop() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  public queueMutation(mutation: any) {
    this.syncQueue.push({ ...mutation, timestamp: Date.now() });
    this.appendJournal(`Mutation queued: ${mutation.type}. Queue size: ${this.syncQueue.length}`);
    if (this.isOnline) {
      this.sync();
    }
  }

  private async sync() {
    if (!this.isOnline) {
      this.appendJournal('Sync skipped: Offline.');
      return;
    }

    this.appendJournal('Starting sync cycle...');
    
    // 1. Pull changes from cloud via StorageAtom
    try {
      const cloudSnapshots = await this.storage.loadFromCloud();
      if (cloudSnapshots.length > 0) {
        this.appendJournal(`Pulled ${cloudSnapshots.length} atom snapshots from cloud.`);
        this.bus.emit({
          type: 'registry:sync',
          source: this.id,
          payload: cloudSnapshots
        });
      }
    } catch (err) {
      this.appendJournal('Failed to pull cloud snapshots.');
    }

    // 2. Push local changes via StorageAtom.save()
    try {
      if (this.syncQueue.length > 0) {
        this.appendJournal(`Pushing ${this.syncQueue.length} queued mutations...`);
        // In a real app, we'd send the queue to the server
        this.syncQueue = []; // Clear queue on success
      }
      await this.storage.save();
    } catch (err) {
      this.appendJournal('Failed to push local changes to cloud.');
    }
  }

  private applyRemoteChanges(changes: SyncChange[]) {
    for (const change of changes) {
      // Emit signal for local atoms to update
      this.bus.emit({
        type: 'data:sync',
        source: this.id,
        payload: change
      });
    }
  }

  public setSyncInterval(ms: number) {
    this.syncInterval = ms;
    this.stop();
    this.start();
  }
}
