import React from 'react';
import { motion } from 'motion/react';
import { Database, Zap, Box, Cpu, History, Settings, Info } from 'lucide-react';
import { GhostAtom } from '../../types/atom';

interface AtomDetailsProps {
  selectedAtom: GhostAtom | undefined;
}

export const AtomDetails: React.FC<AtomDetailsProps> = ({ selectedAtom }) => {
  if (!selectedAtom) {
    return (
      <div className="h-full flex flex-col items-center justify-center text-[var(--text-muted)] opacity-30 gap-4">
        <div className="w-20 h-20 rounded-3xl border-2 border-dashed border-current flex items-center justify-center">
          <Info size={40} strokeWidth={1} />
        </div>
        <div className="text-sm font-bold uppercase tracking-[0.2em]">Sélectionnez un atom pour l'inspecter</div>
      </div>
    );
  }

  return (
    <motion.div 
      key={selectedAtom.id}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-8"
    >
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-[var(--ghost-blue)]/10 flex items-center justify-center text-[var(--ghost-blue)] shadow-xl">
            {selectedAtom.category === 'service' ? <Database size={32} /> : 
             selectedAtom.category === 'agent' ? <Zap size={32} /> : 
             selectedAtom.category === 'app' ? <Box size={32} /> : <Cpu size={32} />}
          </div>
          <div>
            <h2 className="text-2xl font-bold tracking-tight">{selectedAtom.label}</h2>
            <div className="flex items-center gap-3 mt-1">
              <span className="text-xs font-mono text-[var(--text-muted)]">{selectedAtom.id}</span>
              <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase ${
                selectedAtom.status === 'ACTIVE' ? 'bg-[var(--bio-green)]/10 text-[var(--bio-green)]' : 'bg-[var(--text-muted)]/10 text-[var(--text-muted)]'
              }`}>
                {selectedAtom.status}
              </span>
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          <button className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-[var(--text-muted)] transition-all"><History size={18} /></button>
          <button className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-[var(--text-muted)] transition-all"><Settings size={18} /></button>
        </div>
      </div>

      {/* Grid Stats */}
      <div className="grid grid-cols-3 gap-4">
        <div className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-2">
          <div className="text-[10px] font-bold uppercase tracking-widest text-[var(--text-muted)] opacity-50">Santé (Fitness)</div>
          <div className="flex items-center gap-3">
            <div className="text-2xl font-bold font-mono" style={{ color: selectedAtom.fitness > 0.7 ? 'var(--bio-green)' : 'var(--amber)' }}>
              {(selectedAtom.fitness * 100).toFixed(1)}%
            </div>
            <div className="flex-1 h-2 bg-white/5 rounded-full overflow-hidden">
              <motion.div 
                initial={{ width: 0 }}
                animate={{ width: `${selectedAtom.fitness * 100}%` }}
                className="h-full"
                style={{ backgroundColor: selectedAtom.fitness > 0.7 ? 'var(--bio-green)' : 'var(--amber)' }}
              />
            </div>
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-2">
          <div className="text-[10px] font-bold uppercase tracking-widest text-[var(--text-muted)] opacity-50">Complexité (Cortex)</div>
          <div className="text-2xl font-bold font-mono">{(selectedAtom as any).cortex?.complexity || 0}/10</div>
        </div>
        <div className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-2">
          <div className="text-[10px] font-bold uppercase tracking-widest text-[var(--text-muted)] opacity-50">Layer</div>
          <div className="text-2xl font-bold font-mono">{selectedAtom.level}</div>
        </div>
      </div>

      {/* Journal */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold uppercase tracking-widest opacity-50">Journal d'activité</h3>
          <span className="text-[10px] font-mono text-[var(--text-muted)]">{selectedAtom.journal.getAll().length} entrées</span>
        </div>
        <div className="bg-black/20 rounded-2xl border border-white/5 p-4 font-mono text-[11px] space-y-2 max-h-60 overflow-y-auto custom-scrollbar">
          {selectedAtom.journal.getAll().map((entry, i) => (
            <div key={i} className="flex gap-3 opacity-70 hover:opacity-100 transition-opacity">
              <span className="text-[var(--text-muted)] shrink-0">[{new Date(entry.timestamp).toLocaleTimeString()}]</span>
              <span className="text-[var(--ghost-blue)] shrink-0">INFO</span>
              <span className="text-[var(--text-primary)]">{entry.message}</span>
            </div>
          ))}
          {selectedAtom.journal.getAll().length === 0 && (
            <div className="text-center py-8 text-[var(--text-muted)] italic">Aucune activité enregistrée</div>
          )}
        </div>
      </div>

      {/* Genome */}
      {(selectedAtom as any).genome && (
        <div className="space-y-4">
          <h3 className="text-sm font-bold uppercase tracking-widest opacity-50">Génome (Genes)</h3>
          <div className="grid grid-cols-2 gap-4">
            {Object.entries((selectedAtom as any).genome.genes).map(([id, gene]: [string, any]) => (
              <div key={id} className="p-4 rounded-2xl bg-white/5 border border-white/5 flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold font-mono text-[var(--phantom-purple)]">{id}</span>
                  <span className="text-[10px] font-mono text-[var(--text-muted)]">rate: {gene.mutationRate}</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-bold">{String(gene.value)}</span>
                  <div className="flex-1 h-1 bg-white/5 rounded-full overflow-hidden relative">
                    {typeof gene.value === 'number' && gene.range && (
                      <>
                        <div 
                          className="absolute h-full bg-[var(--phantom-purple)]/30" 
                          style={{ width: '100%' }} 
                        />
                        <div 
                          className="absolute w-2 h-2 bg-[var(--phantom-purple)] rounded-full -top-0.5 shadow-lg"
                          style={{ left: `${((gene.value - gene.range[0]) / (gene.range[1] - gene.range[0])) * 100}%` }}
                        />
                      </>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </motion.div>
  );
};
