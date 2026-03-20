import fs from 'fs';
import path from 'path';
import yaml from 'js-yaml';

const ATOMS_DIR = path.join(process.cwd(), 'src/config/atoms');

function atomCensus() {
  console.log('📊 Ghost OS v15 Atom Census...');
  
  const stats = {
    total: 0,
    byLayer: { l0: 0, l1: 0, l2: 0, l3: 0, apps: 0 },
    byProfile: { slim: 0, standard: 0, full: 0 },
    byCategory: {} as Record<string, number>,
    orphans: 0
  };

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
        
        stats.total++;
        stats.byLayer[layer as keyof typeof stats.byLayer]++;
        stats.byProfile[doc.profile as keyof typeof stats.byProfile]++;
        
        const cat = doc.category || 'unknown';
        stats.byCategory[cat] = (stats.byCategory[cat] || 0) + 1;
        
        // Orphan check (no edges)
        if (!doc.edges || doc.edges.length === 0) {
          stats.orphans++;
        }
        
      } catch (e: any) {
        console.error(`❌ Error parsing ${file}: ${e.message}`);
      }
    });
  });

  console.log(`\nTotal Atoms: ${stats.total}`);
  console.log('\nBy Layer:');
  Object.entries(stats.byLayer).forEach(([l, count]) => console.log(`  ${l.toUpperCase()}: ${count}`));
  
  console.log('\nBy Profile:');
  Object.entries(stats.byProfile).forEach(([p, count]) => console.log(`  ${p}: ${count}`));
  
  console.log('\nBy Category:');
  Object.entries(stats.byCategory).forEach(([c, count]) => console.log(`  ${c}: ${count}`));
  
  console.log(`\nOrphans (no dependencies): ${stats.orphans}`);
}

atomCensus();
