import fs from 'fs';
import path from 'path';
import yaml from 'js-yaml';
import { ManifestValidator } from '../core/manifest/Validator';

const CONFIG_DIR = path.join(process.cwd(), 'src', 'config');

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

  if (!fs.existsSync(CONFIG_DIR)) {
    console.log(`Config directory not found: ${CONFIG_DIR}`);
    return;
  }

  walkDir(CONFIG_DIR, (filePath) => {
    if (filePath.endsWith('.yaml') || filePath.endsWith('.yml')) {
      total++;
      try {
        const content = fs.readFileSync(filePath, 'utf8');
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

  console.log('-----------------------------------');
  console.log(`Summary: ${total} manifests, ${failed} failed.`);
  
  if (failed > 0) {
    process.exit(1);
  }
}

validateAll();
