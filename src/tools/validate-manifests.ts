import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import yaml from 'js-yaml';
import { ManifestValidator } from '../core/manifest/Validator';

const CONFIG_DIR = path.join(process.cwd(), 'src', 'config');
const LOCK_FILE = path.join(CONFIG_DIR, 'manifest-lock.json');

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
  console.log('--- Ghost OS Manifest Validation ---');
  let total = 0;
  let failed = 0;
  const lockData: Record<string, string> = {};

  if (!fs.existsSync(CONFIG_DIR)) {
    console.log(`Config directory not found: ${CONFIG_DIR}`);
    return;
  }

  walkDir(CONFIG_DIR, (filePath) => {
    if (filePath.endsWith('.yaml') || filePath.endsWith('.yml')) {
      total++;
      try {
        const content = fs.readFileSync(filePath, 'utf8');
        const hash = calculateHash(content);
        const relativePath = path.relative(CONFIG_DIR, filePath);
        lockData[relativePath] = hash;

        const manifest = yaml.load(content);
        const result = ManifestValidator.validate(manifest);
        
        if (!result.valid) {
          failed++;
          console.error(`❌ ${filePath}`);
          result.errors?.forEach(err => console.error(`   - ${err}`));
        } else {
          console.log(`✅ ${filePath}`);
        }
      } catch (e: any) {
        failed++;
        console.error(`❌ ${filePath}: ${e.message}`);
      }
    }
  });

  // Save lock file (Quick Win #9)
  fs.writeFileSync(LOCK_FILE, JSON.stringify(lockData, null, 2));
  console.log(`🔒 Manifest lock updated: ${LOCK_FILE}`);

  console.log('-----------------------------------');
  console.log(`Summary: ${total} manifests, ${failed} failed.`);
  
  if (failed > 0) {
    process.exit(1);
  }
}

validateAll();
