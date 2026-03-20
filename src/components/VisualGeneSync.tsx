import React, { useEffect } from 'react';
import { GhostAtomRegistry } from '../core/GhostAtomRegistry';
import { GhostAtom, EvolvableAtom } from '../types/atom';

/**
 * VisualGeneSync Component
 * Runs on RAF to sync all genes marked as isVisual: true from all atoms to CSS variables.
 */
export const VisualGeneSync: React.FC = () => {
  useEffect(() => {
    const registry = GhostAtomRegistry.getInstance();
    let rafId: number;

    const syncAllVisualGenes = () => {
      const root = document.documentElement;
      const atoms = registry.getAll();

      atoms.forEach(atom => {
        if (atom.genome && atom.genome.genes) {
          const genes = atom.genome.genes;
          Object.entries(genes).forEach(([geneId, gene]) => {
            if (gene.isVisual) {
              // Convert geneId to CSS variable name: --ghost-gene-id
              const cssVarName = `--ghost-${geneId.replace(/_/g, '-')}`;
              
              let value = gene.value;
              // Handle units if necessary (heuristic)
              if (typeof value === 'number') {
                if (geneId.includes('intensity') || geneId.includes('blur') || geneId.includes('height') || geneId.includes('width') || geneId.includes('size') || geneId.includes('px')) {
                  value = `${value}px`;
                } else if (geneId.includes('saturation') || geneId.includes('opacity') && value > 1) {
                  value = `${value}%`;
                }
              }
              
              root.style.setProperty(cssVarName, String(value));
            }
          });
        }
      });

      // Special derived variables
      const desktop = registry.tryResolve('desktop-atom');
      if (desktop && desktop.genome) {
        const h = desktop.genome.genes['ui_accent_hue']?.value ?? 228;
        const s = desktop.genome.genes['ui_accent_saturation']?.value ?? 93;
        root.style.setProperty('--ghost-accent', `hsl(${h}, ${s}%, 63%)`);
      }

      rafId = requestAnimationFrame(syncAllVisualGenes);
    };

    rafId = requestAnimationFrame(syncAllVisualGenes);

    return () => {
      cancelAnimationFrame(rafId);
    };
  }, []);

  return null;
};
