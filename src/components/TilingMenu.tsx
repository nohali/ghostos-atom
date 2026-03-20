import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { SnapMode } from '../core/WindowManager';
import { MAC_OS } from '../config/designTokens';

interface TilingMenuProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (mode: SnapMode) => void;
  position: { x: number; y: number };
}

interface TilingOption {
  mode: SnapMode;
  label: string;
  grid: boolean[][];
}

const tilingOptions: TilingOption[] = [
  { mode: 'maximize', label: 'Plein ecran', grid: [[true, true], [true, true]] },
  { mode: 'left', label: 'Gauche', grid: [[true, false], [true, false]] },
  { mode: 'right', label: 'Droite', grid: [[false, true], [false, true]] },
  { mode: 'top-left', label: 'Haut gauche', grid: [[true, false], [false, false]] },
  { mode: 'top-right', label: 'Haut droite', grid: [[false, true], [false, false]] },
  { mode: 'bottom-left', label: 'Bas gauche', grid: [[false, false], [true, false]] },
  { mode: 'bottom-right', label: 'Bas droite', grid: [[false, false], [false, true]] },
];

const TilingPreview: React.FC<{ grid: boolean[][]; isHovered: boolean }> = ({ grid, isHovered }) => (
  <div className="w-12 h-8 grid grid-cols-2 grid-rows-2 gap-0.5 rounded overflow-hidden">
    {grid.flat().map((active, i) => (
      <div
        key={i}
        className={`transition-all duration-150 rounded-[2px] ${
          active
            ? isHovered
              ? 'bg-[var(--ghost-blue)]'
              : 'bg-white/30'
            : 'bg-white/[0.06]'
        }`}
      />
    ))}
  </div>
);

export const TilingMenu: React.FC<TilingMenuProps> = ({ isOpen, onClose, onSelect, position }) => {
  const [hoveredMode, setHoveredMode] = useState<SnapMode | null>(null);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <div className="fixed inset-0 z-[9999]" onClick={onClose} />
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: -5 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: -5 }}
            transition={{ duration: 0.15 }}
            className="fixed z-[10000] glass-ultraThick rounded-2xl p-3 border border-white/15 ghost-shadow-lg"
            style={{
              left: position.x,
              top: position.y,
              boxShadow: MAC_OS.shadow.popover,
            }}
          >
            <div className="text-[9px] font-bold uppercase tracking-widest text-[var(--text-muted)] mb-2 px-1">
              Deplacer et redimensionner
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {tilingOptions.map((opt) => (
                <motion.button
                  key={opt.mode}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onMouseEnter={() => setHoveredMode(opt.mode)}
                  onMouseLeave={() => setHoveredMode(null)}
                  onClick={() => {
                    onSelect(opt.mode);
                    onClose();
                  }}
                  className={`flex flex-col items-center gap-1.5 p-2 rounded-xl transition-colors ${
                    hoveredMode === opt.mode ? 'bg-[var(--ghost-blue)]/10' : 'hover:bg-white/5'
                  }`}
                  title={opt.label}
                >
                  <TilingPreview grid={opt.grid} isHovered={hoveredMode === opt.mode} />
                  <span className="text-[8px] font-bold text-[var(--text-muted)] whitespace-nowrap">{opt.label}</span>
                </motion.button>
              ))}
            </div>
            <div className="mt-2 pt-2 border-t border-white/5">
              <motion.button
                whileTap={{ scale: 0.98 }}
                onClick={() => {
                  onSelect('none');
                  onClose();
                }}
                className="w-full text-left px-2 py-1.5 rounded-lg hover:bg-white/5 text-[10px] font-semibold text-[var(--text-muted)] transition-colors"
              >
                Restaurer la taille originale
              </motion.button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
