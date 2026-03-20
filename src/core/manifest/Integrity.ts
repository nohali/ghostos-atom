import fs from 'fs';
import crypto from 'crypto';
import { logger } from '../logger';
import { ManifestPaths } from './ManifestPaths';

export class ManifestIntegrity {
  private static LOCK_FILE = ManifestPaths.LOCK_FILE;

  public static verifyLock(filePath: string, content: string): boolean {
    if (!fs.existsSync(this.LOCK_FILE)) {
      logger.warn('Manifest lock file not found. Skipping integrity check.');
      return true;
    }

    try {
      const lockData = JSON.parse(fs.readFileSync(this.LOCK_FILE, 'utf8'));
      const relativePath = ManifestPaths.getRelativePath(filePath);
      const expectedHash = lockData[relativePath];

      if (!expectedHash) {
        logger.error({ filePath }, 'Manifest not found in lock file. Unauthorized change detected.');
        return false;
      }

      const actualHash = crypto.createHash('sha256').update(content).digest('hex');
      if (actualHash !== expectedHash) {
        logger.error({ filePath }, 'Manifest hash mismatch. Unauthorized modification detected.');
        return false;
      }

      return true;
    } catch (e) {
      logger.error(e, 'Error verifying manifest lock');
      return false;
    }
  }
}
