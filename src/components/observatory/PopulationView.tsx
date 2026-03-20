import React, { useState, useMemo } from 'react';
import * as ReactWindow from 'react-window';
import { Search } from 'lucide-react';
import { GhostAtom } from '../../types/atom';
import { AtomRow } from './AtomRow';
import { AtomDetails } from './AtomDetails';
import { OBSERVATORY } from '../../constants/ui';

const FixedSizeList = (ReactWindow as any).FixedSizeList || (ReactWindow as any).default?.FixedSizeList || ReactWindow;

interface PopulationViewProps {
  atoms: GhostAtom[];
  selectedAtomId: string | null;
  onSelectAtom: (id: string) => void;
}

export const PopulationView: React.FC<PopulationViewProps> = ({ atoms, selectedAtomId, onSelectAtom }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState<string | 'all'>('all');

  const filteredAtoms = useMemo(() => {
    return atoms.filter(a => {
      const matchesSearch = a.label.toLowerCase().includes(searchQuery.toLowerCase()) || a.id.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCategory = filterCategory === 'all' || a.category === filterCategory;
      return matchesSearch && matchesCategory;
    });
  }, [atoms, searchQuery, filterCategory]);

  const selectedAtom = atoms.find(a => a.id === selectedAtomId);

  return (
    <div className="flex h-full overflow-hidden">
      {/* List */}
      <div className="w-80 border-r border-white/5 flex flex-col">
        <div className="p-4 space-y-4">
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
            <input 
              type="text" 
              placeholder="Filtrer les atoms..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-white/5 border border-white/5 rounded-xl py-2 pl-9 pr-4 text-xs focus:outline-none focus:border-[var(--ghost-blue)]/50 transition-all"
            />
          </div>
          <div className="flex gap-2 overflow-x-auto pb-2 custom-scrollbar">
            {['all', 'service', 'agent', 'app', 'orchestrator'].map(cat => (
              <button 
                key={cat}
                onClick={() => setFilterCategory(cat)}
                className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest transition-all whitespace-nowrap ${
                  filterCategory === cat ? 'bg-[var(--ghost-blue)] text-white' : 'bg-white/5 text-[var(--text-muted)] hover:bg-white/10'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
        <div className="flex-1 overflow-hidden p-2">
          <FixedSizeList
            height={window.innerHeight - OBSERVATORY.LIST_HEIGHT_OFFSET}
            itemCount={filteredAtoms.length}
            itemSize={OBSERVATORY.ITEM_SIZE}
            width={OBSERVATORY.LIST_WIDTH}
            className="custom-scrollbar"
          >
            {({ index, style }: { index: number; style: React.CSSProperties }) => (
              <div style={style}>
                <AtomRow 
                  atom={filteredAtoms[index]} 
                  isSelected={selectedAtomId === filteredAtoms[index].id} 
                  onClick={() => onSelectAtom(filteredAtoms[index].id)} 
                />
              </div>
            )}
          </FixedSizeList>
        </div>
      </div>

      {/* Details */}
      <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
        <AtomDetails selectedAtom={selectedAtom} />
      </div>
    </div>
  );
};
