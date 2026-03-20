import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import yaml from 'js-yaml';
import { ManifestValidator } from '../core/manifest/Validator';
import { logger } from '../core/logger';
import { ManifestPaths } from '../core/manifest/ManifestPaths';

const CONFIG_DIR = ManifestPaths.CONFIG_DIR;
const LOCK_FILE = ManifestPaths.LOCK_FILE;

function calculateHash(content: string): string {
  return crypto.createHash('sha256').update(content).digest('hex');
}

function walkDir(dir: string, callback: (filePath: string) => void) {
  fs.readdirSync(dir).forEach(f => {
    const dirPath = path.join(dir, f);
    const isDirectory = fs.statSync(dirPath).isDirectory();
    isDirectory ? walkDir(dirPath, callback) : callback(path.join(dir, f));
  });
}

function validateAll() {
  const isCheckMode = process.argv.includes('--check');
  logger.info(`--- Ghost OS Manifest Validation (${isCheckMode ? 'Check Mode' : 'Update Mode'}) ---`);
  let total = 0;
  let failed = 0;
  let lockMismatch = false;
  const lockData: Record<string, string> = {};

  if (!fs.existsSync(CONFIG_DIR)) {
    logger.error(`Config directory not found: ${CONFIG_DIR}`);
    return;
  }

  const existingLock = fs.existsSync(LOCK_FILE) ? JSON.parse(fs.readFileSync(LOCK_FILE, 'utf8')) : {};

  walkDir(CONFIG_DIR, (filePath) => {
    if (filePath.endsWith('.yaml') || filePath.endsWith('.yml')) {
      total++;
      try {
        const content = fs.readFileSync(filePath, 'utf8');
        const hash = calculateHash(content);
        const relativePath = ManifestPaths.getRelativePath(filePath);
        
        // Skip lock file itself
        if (filePath === LOCK_FILE) return;
        
        lockData[relativePath] = hash;

        if (isCheckMode) {
          if (existingLock[relativePath] !== hash) {
            logger.error({ filePath }, '❌ Manifest hash mismatch in lock file');
            lockMismatch = true;
          }
        }

        const manifest = yaml.load(content);
        const result = ManifestValidator.validate(manifest);
        
        if (!result.valid) {
          failed++;
          logger.error({ filePath, errors: result.errors }, `❌ Validation failed`);
        } else if (!isCheckMode || existingLock[relativePath] === hash) {
          logger.info(`✅ ${filePath}`);
        }
      } catch (e: any) {
        failed++;
        logger.error({ filePath, error: e.message }, `❌ Error processing manifest`);
      }
    }
  });

  if (!isCheckMode) {
    // Save lock file (Quick Win #9 / Phase 1: Manifest Lock System)
    fs.writeFileSync(LOCK_FILE, JSON.stringify(lockData, null, 2));
    logger.info({ lockFile: LOCK_FILE }, '🔒 Manifest lock updated');
  }

  logger.info(`Summary: ${total} manifests, ${failed} failed, ${lockMismatch ? 'Lock mismatch detected' : 'Lock OK'}.`);
  
  if (failed > 0 || (isCheckMode && lockMismatch)) {
    process.exit(1);
  }
}

validateAll();
