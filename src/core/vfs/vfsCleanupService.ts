import { storageService } from './storageService';
import { AppError } from './errors';

export interface CleanupConfig {
  tmpMaxAgeHours: number;
  logMaxAgeDays: number;
  intervalHours: number;
}

const DEFAULT_CONFIG: CleanupConfig = {
  tmpMaxAgeHours: 24,
  logMaxAgeDays: 7,
  intervalHours: 24
};

export class VfsCleanupService {
  private config: CleanupConfig;
  private timer: NodeJS.Timeout | null = null;

  constructor(config: Partial<CleanupConfig> = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
    this.loadConfig();
  }

  private loadConfig() {
    try {
      const saved = localStorage.getItem('vfs_cleanup_config');
      if (saved) {
        this.config = { ...this.config, ...JSON.parse(saved) };
      }
    } catch (e) {
      console.warn('Failed to load cleanup config', e);
    }
  }

  public saveConfig(config: Partial<CleanupConfig>) {
    this.config = { ...this.config, ...config };
    localStorage.setItem('vfs_cleanup_config', JSON.stringify(this.config));
    this.restart();
  }

  public start() {
    if (this.timer) return;
    this.runCleanup(); // Run immediately on start
    this.timer = setInterval(() => this.runCleanup(), this.config.intervalHours * 60 * 60 * 1000);
  }

  public stop() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  public restart() {
    this.stop();
    this.start();
  }

  private async runCleanup() {
    try {
      const report = {
        tmpDeleted: 0,
        logsArchived: 0,
        errors: [] as string[]
      };

      // Clean .tmp files
      try {
        const tmpFiles = await storageService.listDirectory('/root/.tmp/');
        const tmpThreshold = Date.now() - (this.config.tmpMaxAgeHours * 60 * 60 * 1000);
        
        for (const file of tmpFiles) {
          if (file.updatedAt < tmpThreshold) {
            await storageService.deleteFile(file.name);
            report.tmpDeleted++;
          }
        }
      } catch (e) {
        report.errors.push(`Failed to clean .tmp: ${e instanceof Error ? e.message : String(e)}`);
      }

      // Archive logs
      try {
        const logFiles = await storageService.listDirectory('/root/system/logs/');
        const logThreshold = Date.now() - (this.config.logMaxAgeDays * 24 * 60 * 60 * 1000);
        
        for (const file of logFiles) {
          if (file.updatedAt < logThreshold) {
            const dateStr = new Date(file.updatedAt).toISOString().split('T')[0];
            const filename = file.name.split('/').pop();
            await storageService.moveFile(file.name, `/root/.archive/logs/${dateStr}/${filename}`);
            report.logsArchived++;
          }
        }
      } catch (e) {
        report.errors.push(`Failed to archive logs: ${e instanceof Error ? e.message : String(e)}`);
      }

      // Emit SIG_SENTINEL
      console.log('SIG_SENTINEL: VFS Cleanup Report', report);
      
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('SIG_SENTINEL', { detail: { type: 'VFS_CLEANUP', report } }));
      }

    } catch (error) {
      console.error('VFS Cleanup failed', error);
    }
  }
}

export const vfsCleanupService = new VfsCleanupService();
