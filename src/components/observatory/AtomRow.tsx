import React from 'react';
import { Database, Zap, Box, Cpu } from 'lucide-react';
import { GhostAtom } from '../../types/atom';

interface AtomRowProps {
  atom: GhostAtom;
  isSelected: boolean;
  onClick: () => void;
}

export const AtomRow: React.FC<AtomRowProps> = ({ atom, isSelected, onClick }) => (
  <div 
    onClick={onClick}
    className={`p-3 rounded-xl flex items-center gap-3 cursor-pointer transition-all ${
      isSelected ? 'bg-[var(--ghost-blue)] text-white shadow-lg shadow-[var(--ghost-blue)]/20' : 'hover:bg-white/5 text-[var(--text-secondary)]'
    }`}
  >
    <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${isSelected ? 'bg-white/20' : 'bg-white/5'}`}>
      {atom.category === 'service' ? <Database size={14} /> : 
       atom.category === 'agent' ? <Zap size={14} /> : 
       atom.category === 'app' ? <Box size={14} /> : <Cpu size={14} />}
    </div>
    <div className="flex-1 overflow-hidden">
      <div className="text-xs font-bold truncate">{atom.label}</div>
      <div className={`text-[9px] uppercase tracking-widest opacity-50 truncate ${isSelected ? 'text-white' : ''}`}>{atom.id}</div>
    </div>
    <div className="flex items-center gap-2">
      <div className="w-10 h-1 bg-white/10 rounded-full overflow-hidden">
        <div 
          className="h-full" 
          style={{ 
            width: `${atom.fitness * 100}%`,
            backgroundColor: atom.fitness > 0.7 ? 'var(--bio-green)' : atom.fitness > 0.4 ? 'var(--amber)' : 'var(--alert-coral)'
          }} 
        />
      </div>
      <span className="text-[9px] font-mono w-6 text-right">{atom.fitness.toFixed(2)}</span>
    </div>
  </div>
);
