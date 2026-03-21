import { GhostAtomImpl } from './GhostAtomImpl';
import { GhostAtomRegistry } from './GhostAtomRegistry';
import { createClient, Client } from '@libsql/client';
import { localDB } from './LocalDB';

export class StorageAtom extends GhostAtomImpl {
  private static instance: StorageAtom;
  private registry: GhostAtomRegistry;
  private storageKey: string = 'ghost-os-registry-v15';
  private client: Client | null = null;

  private constructor() {
    super({
      id: 'storage-atom',
      label: 'Storage Atom',
      category: 'service',
      profile: 'standard',
      layer: 'L0',
      traits: ['boot-critical', 'local-first', 'persistence', 'cloud-sync'],
      edges: [],
      level: 'L0'
    });
    this.registry = GhostAtomRegistry.getInstance();
    this.initCloudClient();
  }

  private initCloudClient() {
    const url = process.env.TURSO_URL;
    const authToken = process.env.TURSO_AUTH_TOKEN;

    if (url && authToken) {
      try {
        this.client = createClient({ url, authToken });
        this.appendJournal('Turso Cloud Client initialized.');
      } catch (e) {
        this.appendJournal(`Turso Initialization Error: ${e}`);
      }
    }
  }

  public static getInstance(): StorageAtom {
    if (!StorageAtom.instance) {
      StorageAtom.instance = new StorageAtom();
    }
    return StorageAtom.instance;
  }

  public async save() {
    const atoms = this.registry.getAll();
    const snapshots = atoms.map(a => a.toSnapshot());
    const data = JSON.stringify(snapshots);
    
    // Local save to IndexedDB
    try {
      await localDB.keyval.put({ key: this.storageKey, value: data });
      this.appendJournal(`Registry saved to IndexedDB (${atoms.length} atoms)`);
    } catch (e) {
      this.appendJournal(`IndexedDB Save Error: ${e}`);
    }

    // Cloud sync if available
    if (this.client) {
      try {
        // In a real app, we'd use cr-sqlite or a proper table structure
        // Here we'll simulate a simple blob storage for the registry
        await this.client.execute({
          sql: "INSERT OR REPLACE INTO registry (id, data, updated_at) VALUES ('main', ?, CURRENT_TIMESTAMP)",
          args: [data]
        });
        this.appendJournal('Registry synced to Turso Cloud.');
      } catch (e) {
        this.appendJournal(`Cloud Sync Error: ${e}`);
      }
    }
  }

  public async load(): Promise<any[]> {
    try {
      const record = await localDB.keyval.get(this.storageKey);
      if (!record || !record.value) return [];
      
      const snapshots = JSON.parse(record.value);
      this.appendJournal(`Registry loaded from IndexedDB (${snapshots.length} atoms)`);
      return snapshots;
    } catch (e) {
      this.appendJournal('Error loading registry from IndexedDB');
      return [];
    }
  }

  public async loadFromCloud(): Promise<any[]> {
    if (!this.client) return [];
    try {
      const result = await this.client.execute("SELECT data FROM registry WHERE id = 'main'");
      if (result.rows.length > 0) {
        const data = result.rows[0].data as string;
        const snapshots = JSON.parse(data);
        this.appendJournal(`Registry loaded from Turso Cloud (${snapshots.length} atoms)`);
        return snapshots;
      }
    } catch (e) {
      this.appendJournal(`Cloud Load Error: ${e}`);
    }
    return [];
  }

  public startAutoSave(intervalMs: number = 10000) {
    setInterval(() => this.save(), intervalMs);
    this.appendJournal(`Auto-save started every ${intervalMs}ms`);
  }
}
