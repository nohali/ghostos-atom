import Dexie, { Table } from 'dexie';

export interface KeyValRecord {
  key: string;
  value: string;
  updatedAt?: number;
}

export class LocalDB extends Dexie {
  keyval!: Table<KeyValRecord>;

  constructor() {
    super('GhostOS_LocalDB');
    this.version(1).stores({
      keyval: 'key, updatedAt'
    });
  }

  async clearAll() {
    await this.keyval.clear();
    console.log('LocalDB: All data cleared.');
  }
}

export const localDB = new LocalDB();

localDB.on('ready', () => {
  console.log('LocalDB: GhostOS_LocalDB is ready.');
});
