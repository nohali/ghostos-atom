import fs from 'fs';
import path from 'path';
import yaml from 'js-yaml';

/**
 * Simple YAML validator for Ghost OS Atoms and Apps
 */
function validateManifests() {
  const atomsDir = path.join(process.cwd(), 'packages/ghost-config/atoms');
  const appsDir = path.join(process.cwd(), 'packages/ghost-config/apps');

  console.log('🧬 Validating Ghost OS Manifests...');

  const validateDir = (dir: string) => {
    if (!fs.existsSync(dir)) return;
    const files = fs.readdirSync(dir);
    files.forEach(file => {
      const filePath = path.join(dir, file);
      if (fs.statSync(filePath).isDirectory()) {
        validateDir(filePath);
      } else if (file.endsWith('.yaml')) {
        try {
          const content = fs.readFileSync(filePath, 'utf8');
          const data = yaml.load(content) as any;
          
          // Basic validation
          if (!data.id) throw new Error('Missing id');
          if (!data.category) throw new Error('Missing category');
          if (!data.profile) throw new Error('Missing profile');
          
          console.log(`✅ ${file} is valid`);
        } catch (e: any) {
          console.error(`❌ ${file} is invalid: ${e.message}`);
          process.exit(1);
        }
      }
    });
  };

  validateDir(atomsDir);
  validateDir(appsDir);
  
  console.log('✨ All manifests are valid.');
}

validateManifests();
