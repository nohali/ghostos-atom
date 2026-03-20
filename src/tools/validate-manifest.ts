import fs from 'fs';
import path from 'path';
import yaml from 'js-yaml';

const ATOMS_DIR = path.join(process.cwd(), 'src/config/atoms');

function validateManifest() {
  console.log('🔍 Validating Ghost OS v15 Manifest...');
  let errors = 0;

  const layers = ['l0', 'l1', 'l2', 'l3', 'apps'];
  
  layers.forEach(layer => {
    const layerDir = path.join(ATOMS_DIR, layer);
    if (!fs.existsSync(layerDir)) return;

    const files = fs.readdirSync(layerDir).filter(f => f.endsWith('.yaml'));
    
    files.forEach(file => {
      const filePath = path.join(layerDir, file);
      const content = fs.readFileSync(filePath, 'utf8');
      
      try {
        const doc: any = yaml.load(content);
        
        // Basic validation
        if (!doc.id) {
          console.error(`❌ Error in ${file}: Missing 'id'`);
          errors++;
        }
        if (!doc.category) {
          console.error(`❌ Error in ${file}: Missing 'category'`);
          errors++;
        }
        if (!doc.profile) {
          console.error(`❌ Error in ${file}: Missing 'profile'`);
          errors++;
        }
        
        // Gene validation
        if (doc.genes) {
          Object.entries(doc.genes).forEach(([geneId, gene]: [string, any]) => {
            if (!gene.range) {
              console.error(`❌ Error in ${file}: Gene '${geneId}' missing 'range'`);
              errors++;
            }
          });
        }
        
      } catch (e: any) {
        console.error(`❌ Error parsing ${file}: ${e.message}`);
        errors++;
      }
    });
  });

  if (errors === 0) {
    console.log('✅ Manifest is valid.');
  } else {
    console.error(`❌ Manifest validation failed with ${errors} errors.`);
    process.exit(1);
  }
}

validateManifest();
