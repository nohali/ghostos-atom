import { VirtualFile } from './types';
import { AppError } from './errors';
import { Serializer } from './serializer';
import { CompatLRUCache } from './lruCache';

const DB_NAME = 'GhostOS_Kernel_DB';
const DB_VERSION = 4;
const STORE_DATA = 'vfs_v6';
const STORE_JOURNAL = 'vfs_journal';

export class AsyncFileSystem {
  private db: IDBDatabase | null = null;
  private cache = new CompatLRUCache<string, VirtualFile>(50, 5 * 60 * 1000); // 50 items, 5 mins
  private initPromise: Promise<void> | null = null;

  constructor() {}

  private async initDB(): Promise<void> {
    if (this.db) return;
    if (this.initPromise) return this.initPromise;

    this.initPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;
        if (!db.objectStoreNames.contains(STORE_DATA)) {
          db.createObjectStore(STORE_DATA, { keyPath: 'name' });
        }
        if (!db.objectStoreNames.contains(STORE_JOURNAL)) {
          db.createObjectStore(STORE_JOURNAL, { keyPath: 'id', autoIncrement: true });
        }
      };

      request.onsuccess = (event) => {
        this.db = (event.target as IDBOpenDBRequest).result;
        this.recoverFromJournal().then(resolve).catch(reject);
      };

      request.onerror = (event) => {
        reject(new AppError('VFS_MOUNT_FAIL', 'CRITICAL', 'Failed to open IndexedDB', (event.target as IDBOpenDBRequest).error));
      };
    });

    return this.initPromise;
  }

  private async recoverFromJournal(): Promise<void> {
    if (!this.db) return;
    return new Promise((resolve, reject) => {
      const tx = this.db!.transaction(STORE_JOURNAL, 'readwrite');
      const store = tx.objectStore(STORE_JOURNAL);
      const request = store.clear();
      request.onsuccess = () => resolve();
      request.onerror = () => reject(new AppError('VFS_WAL_FAIL', 'CRITICAL', 'Failed to clear journal'));
    });
  }

  private normalizePath(path: string): string {
    let normalized = path.startsWith('/root/') ? path : `/root/${path.replace(/^\//, '')}`;
    return normalized.replace(/\/+/g, '/');
  }

  private async acquireLock<T>(path: string, mode: 'exclusive' | 'shared', cb: () => Promise<T>): Promise<T> {
    if (typeof navigator !== 'undefined' && navigator.locks) {
      try {
        return await navigator.locks.request(`vfs:${path}`, { mode }, cb);
      } catch (e) {
        throw new AppError('VFS_LOCK_FAIL', 'MEDIUM', `Failed to acquire lock for ${path}`, e);
      }
    }
    return cb();
  }

  private isVirtualMount(path: string): boolean {
    return path.startsWith('/root/system/apps/');
  }

  private async getVirtualFile(path: string): Promise<VirtualFile | null> {
    if (!this.isVirtualMount(path)) return null;
    
    const appId = path.split('/').pop()?.replace('.json', '');
    if (!appId) return null;

    const content = Serializer.pack(JSON.stringify({ id: appId, name: appId, type: 'app' }));
    return {
      name: path,
      content,
      type: 'json',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      size: content.length
    };
  }

  async readFile(path: string): Promise<VirtualFile> {
    await this.initDB();
    const normalizedPath = this.normalizePath(path);

    const cached = this.cache.get(normalizedPath);
    if (cached) return cached;

    if (this.isVirtualMount(normalizedPath)) {
      const vFile = await this.getVirtualFile(normalizedPath);
      if (vFile) {
        this.cache.set(normalizedPath, vFile);
        return vFile;
      }
      throw new AppError('VFS_READ_ERR', 'MEDIUM', `Virtual file not found: ${normalizedPath}`);
    }

    return this.acquireLock(normalizedPath, 'shared', async () => {
      return new Promise((resolve, reject) => {
        const tx = this.db!.transaction(STORE_DATA, 'readonly');
        const store = tx.objectStore(STORE_DATA);
        const request = store.get(normalizedPath);

        request.onsuccess = () => {
          if (request.result) {
            this.cache.set(normalizedPath, request.result);
            resolve(request.result);
          } else {
            reject(new AppError('VFS_READ_ERR', 'MEDIUM', `File not found: ${normalizedPath}`));
          }
        };
        request.onerror = () => reject(new AppError('VFS_READ_ERR', 'MEDIUM', `Failed to read file: ${normalizedPath}`));
      });
    });
  }

  async saveFile(path: string, content: string, type: VirtualFile['type'] = 'text', tags?: string[]): Promise<void> {
    await this.initDB();
    const normalizedPath = this.normalizePath(path);

    if (this.isVirtualMount(normalizedPath)) {
      throw new AppError('VFS_PERM_DENIED', 'MEDIUM', `Cannot write to virtual mount: ${normalizedPath}`);
    }

    const packedContent = Serializer.pack(content);
    const file: VirtualFile = {
      name: normalizedPath,
      content: packedContent,
      type,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      size: packedContent.length,
      tags
    };

    return this.acquireLock(normalizedPath, 'exclusive', async () => {
      return new Promise((resolve, reject) => {
        const walTx = this.db!.transaction(STORE_JOURNAL, 'readwrite');
        const walStore = walTx.objectStore(STORE_JOURNAL);
        walStore.add({ op: 'write', file });

        walTx.oncomplete = () => {
          const tx = this.db!.transaction(STORE_DATA, 'readwrite');
          const store = tx.objectStore(STORE_DATA);
          const request = store.put(file);

          request.onsuccess = () => {
            this.cache.set(normalizedPath, file);
            resolve();
          };
          request.onerror = () => reject(new AppError('VFS_WRITE_ERR', 'MEDIUM', `Failed to write file: ${normalizedPath}`));
        };
        walTx.onerror = () => reject(new AppError('VFS_WAL_FAIL', 'CRITICAL', `WAL failed for write: ${normalizedPath}`));
      });
    });
  }

  async deleteFile(path: string): Promise<void> {
    await this.initDB();
    const normalizedPath = this.normalizePath(path);

    if (this.isVirtualMount(normalizedPath)) {
      throw new AppError('VFS_PERM_DENIED', 'MEDIUM', `Cannot delete from virtual mount: ${normalizedPath}`);
    }

    return this.acquireLock(normalizedPath, 'exclusive', async () => {
      return new Promise((resolve, reject) => {
        const walTx = this.db!.transaction(STORE_JOURNAL, 'readwrite');
        const walStore = walTx.objectStore(STORE_JOURNAL);
        walStore.add({ op: 'delete', path: normalizedPath });

        walTx.oncomplete = () => {
          const tx = this.db!.transaction(STORE_DATA, 'readwrite');
          const store = tx.objectStore(STORE_DATA);
          const request = store.delete(normalizedPath);

          request.onsuccess = () => {
            this.cache.delete(normalizedPath);
            resolve();
          };
          request.onerror = () => reject(new AppError('VFS_WRITE_ERR', 'MEDIUM', `Failed to delete file: ${normalizedPath}`));
        };
        walTx.onerror = () => reject(new AppError('VFS_WAL_FAIL', 'CRITICAL', `WAL failed for delete: ${normalizedPath}`));
      });
    });
  }

  async listDirectory(dir: string): Promise<VirtualFile[]> {
    await this.initDB();
    const normalizedDir = this.normalizePath(dir);
    const prefix = normalizedDir.endsWith('/') ? normalizedDir : `${normalizedDir}/`;

    return new Promise((resolve, reject) => {
      const tx = this.db!.transaction(STORE_DATA, 'readonly');
      const store = tx.objectStore(STORE_DATA);
      const request = store.getAll();

      request.onsuccess = () => {
        const files = (request.result as VirtualFile[]).filter(f => f.name.startsWith(prefix) && f.name !== prefix);
        
        if (prefix === '/root/system/apps/') {
           files.push({
             name: '/root/system/apps/NOTES.json',
             content: Serializer.pack('{}'),
             type: 'json',
             createdAt: Date.now(),
             updatedAt: Date.now(),
             size: 2
           });
        }
        resolve(files);
      };
      request.onerror = () => reject(new AppError('VFS_READ_ERR', 'MEDIUM', `Failed to list directory: ${normalizedDir}`));
    });
  }

  async getAll(): Promise<VirtualFile[]> {
    await this.initDB();
    return new Promise((resolve, reject) => {
      const tx = this.db!.transaction(STORE_DATA, 'readonly');
      const store = tx.objectStore(STORE_DATA);
      const request = store.getAll();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(new AppError('VFS_READ_ERR', 'MEDIUM', 'Failed to get all files'));
    });
  }

  async copyFile(src: string, dest: string): Promise<void> {
    const file = await this.readFile(src);
    await this.saveFile(dest, Serializer.unpack(file.content), file.type, file.tags);
  }

  async moveFile(src: string, dest: string): Promise<void> {
    await this.copyFile(src, dest);
    await this.deleteFile(src);
  }

  async renameFile(path: string, newName: string): Promise<void> {
    const normalizedPath = this.normalizePath(path);
    const parts = normalizedPath.split('/');
    parts.pop();
    const dest = [...parts, newName].join('/');
    await this.moveFile(normalizedPath, dest);
  }

  async duplicateFile(path: string): Promise<void> {
    const normalizedPath = this.normalizePath(path);
    const parts = normalizedPath.split('/');
    const filename = parts.pop() || '';
    const extIdx = filename.lastIndexOf('.');
    let newName = '';
    if (extIdx > -1) {
      newName = `${filename.substring(0, extIdx)} copy${filename.substring(extIdx)}`;
    } else {
      newName = `${filename} copy`;
    }
    const dest = [...parts, newName].join('/');
    await this.copyFile(normalizedPath, dest);
  }

  async moveToTrash(path: string): Promise<void> {
    const normalizedPath = this.normalizePath(path);
    const filename = normalizedPath.split('/').pop();
    const dest = `/root/.trash/${Date.now()}_${filename}`;
    await this.moveFile(normalizedPath, dest);
  }

  async emptyTrash(): Promise<void> {
    const files = await this.listDirectory('/root/.trash/');
    for (const file of files) {
      await this.deleteFile(file.name);
    }
  }

  async getTrashStats(): Promise<{ count: number; size: number }> {
    const files = await this.listDirectory('/root/.trash/');
    return {
      count: files.length,
      size: files.reduce((acc, f) => acc + f.size, 0)
    };
  }
}

export const storageService = new AsyncFileSystem();
