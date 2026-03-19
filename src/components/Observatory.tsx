import React, { useState, useEffect } from 'react';
import { GhostAtomRegistry } from '../core/GhostAtomRegistry';
import { GhostAtom } from '../types/atom';
import { Activity, Zap, Heart, Database, Layers, Search, Filter, ChevronRight, ChevronDown, Terminal as TerminalIcon, FileText, Settings, Eye, Cpu, Layout, Share2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { AtomGraph } from './AtomGraph';

export const Observatory: React.FC = () => {
  const [atoms, setAtoms] = useState<GhostAtom[]>([]);
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'population' | 'evolution' | 'graph'>('population');
  const registry = GhostAtomRegistry.getInstance();

  useEffect(() => {
    const update = () => {
      setAtoms(registry.getAll());
    };
    update();
    const interval = setInterval(update, 2000);
    return () => clearInterval(interval);
  }, []);

  const filteredAtoms = atoms.filter(a => 
    a.id.toLowerCase().includes(search.toLowerCase()) || 
    a.label.toLowerCase().includes(search.toLowerCase())
  );

  const stats = {
    total: atoms.length,
    active: atoms.filter(a => a.status === 'ACTIVE').length,
    avgFitness: atoms.reduce((acc, a) => acc + a.fitness, 0) / (atoms.length || 1),
    layers: Array.from(new Set(atoms.map(a => a.layer))).length
  };

  return (
    <div className="h-full flex flex-col bg-[var(--background)]/50 backdrop-blur-xl">
      {/* Header Stats */}
      <div className="grid grid-cols-4 gap-2 p-4 border-b border-[var(--border)]/30">
        <StatCard label="Total" value={stats.total} icon={<Database size={12} />} />
        <StatCard label="Actifs" value={stats.active} icon={<Zap size={12} className="text-[var(--ghost-blue)]" />} />
        <StatCard label="Santé" value={`${Math.round(stats.avgFitness * 100)}%`} icon={<Heart size={12} className="text-[var(--bio-green)]" />} />
        <StatCard label="Layers" value={stats.layers} icon={<Layers size={12} className="text-[var(--phantom-purple)]" />} />
      </div>

      {/* Tabs */}
      <div className="flex border-b border-[var(--border)]/30">
        <button 
          onClick={() => setActiveTab('population')}
          className={`flex-1 py-2 text-[10px] font-bold uppercase tracking-widest transition-colors ${activeTab === 'population' ? 'text-[var(--ghost-blue)] border-b-2 border-[var(--ghost-blue)]' : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'}`}
        >
          Population
        </button>
        <button 
          onClick={() => setActiveTab('evolution')}
          className={`flex-1 py-2 text-[10px] font-bold uppercase tracking-widest transition-colors ${activeTab === 'evolution' ? 'text-[var(--phantom-purple)] border-b-2 border-[var(--phantom-purple)]' : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'}`}
        >
          Évolution
        </button>
        <button 
          onClick={() => setActiveTab('graph')}
          className={`flex-1 py-2 text-[10px] font-bold uppercase tracking-widest transition-colors ${activeTab === 'graph' ? 'text-[var(--ghost-blue)] border-b-2 border-[var(--ghost-blue)]' : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'}`}
        >
          Graph
        </button>
      </div>

      {activeTab === 'population' ? (
        <>
          {/* Search & Filter */}
          <div className="p-2 border-b border-[var(--border)]/30 flex gap-2">
            <div className="flex-1 relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
              <input 
                type="text" 
                placeholder="Rechercher un atom..." 
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full bg-[var(--surface)]/50 border border-[var(--border)]/30 rounded-lg py-1.5 pl-9 pr-3 text-xs outline-none focus:border-[var(--ghost-blue)]/50 transition-colors"
              />
            </div>
          </div>

          {/* Main Content */}
          <div className="flex-1 flex overflow-hidden">
            {/* List */}
            <div className="w-1/2 border-r border-[var(--border)]/30 overflow-auto p-2 space-y-1">
              {filteredAtoms.map(atom => (
                <AtomListItem 
                  key={atom.id} 
                  atom={atom} 
                  isSelected={selectedId === atom.id}
                  onClick={() => setSelectedId(atom.id)}
                />
              ))}
            </div>

            {/* Details */}
            <div className="w-1/2 overflow-auto p-4">
              <AnimatePresence mode="wait">
                {selectedId ? (
                  <AtomDetails key={selectedId} atom={atoms.find(a => a.id === selectedId)!} />
                ) : (
                  <div className="h-full flex flex-col items-center justify-center text-[var(--text-muted)] opacity-50">
                    <Eye size={48} strokeWidth={1} className="mb-4" />
                    <div className="text-xs font-bold uppercase tracking-widest">Sélectionnez un atom</div>
                  </div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </>
      ) : activeTab === 'evolution' ? (
        <EvolutionView atoms={atoms} />
      ) : (
        <div className="flex-1 overflow-hidden">
          <AtomGraph atoms={atoms} />
        </div>
      )}
    </div>
  );
};

const EvolutionView: React.FC<{ atoms: GhostAtom[] }> = ({ atoms }) => {
  const evolvableAtoms = atoms.filter(a => a.profile !== 'slim');
  
  return (
    <div className="flex-1 overflow-auto p-4 space-y-6">
      <div className="space-y-2">
        <div className="text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider">Heatmap de Santé</div>
        <div className="grid grid-cols-10 gap-1">
          {atoms.map(atom => (
            <motion.div 
              key={atom.id}
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              className="aspect-square rounded-sm relative group"
              style={{ 
                backgroundColor: atom.fitness > 0.8 ? 'var(--bio-green)' : 
                                atom.fitness > 0.5 ? 'var(--amber)' : 
                                atom.fitness > 0.3 ? 'var(--alert-coral)' : 
                                'var(--text-muted)'
              }}
            >
              <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 bg-[var(--surface)] border border-[var(--border)] rounded text-[9px] whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity z-10 ghost-shadow-sm">
                {atom.label}: {Math.round(atom.fitness * 100)}%
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      <div className="space-y-4">
        <div className="text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider">Log d'Évolution Global</div>
        <div className="bg-black/20 rounded-xl p-4 font-mono text-[10px] space-y-2 border border-[var(--border)]/30 max-h-[400px] overflow-auto">
          {atoms.flatMap(a => a.journal.getAll().filter(j => {
            const msg = typeof j === 'string' ? j : j?.message;
            return msg && (msg.includes('MUTATE') || msg.includes('PROMOTE') || msg.includes('EXTINCT') || msg.includes('PROTECT'));
          }).map(j => ({ 
            message: typeof j === 'string' ? j : j.message, 
            timestamp: typeof j === 'string' ? Date.now() : j.timestamp, 
            atomLabel: a.label 
          })))
            .sort((a, b) => b.timestamp - a.timestamp)
            .slice(0, 50)
            .map((entry, i) => (
              <div key={i} className="flex gap-2 border-b border-white/5 pb-1">
                <span className="text-[var(--text-muted)] opacity-50">[{new Date(entry.timestamp).toLocaleTimeString()}]</span>
                <span className="text-[var(--phantom-purple)] font-bold">{entry.atomLabel}</span>
                <span className={
                  entry.message.includes('PROMOTE') ? 'text-[var(--bio-green)]' :
                  entry.message.includes('EXTINCT') ? 'text-[var(--alert-coral)]' :
                  'text-[var(--amber)]'
                }>{entry.message}</span>
              </div>
            ))
          }
          {atoms.every(a => !a.journal.getAll().some(j => {
            const msg = typeof j === 'string' ? j : j?.message;
            return msg && (msg.includes('MUTATE') || msg.includes('PROMOTE'));
          })) && (
            <div className="text-center py-8 opacity-30 italic">Aucun événement d'évolution enregistré...</div>
          )}
        </div>
      </div>
    </div>
  );
};

const StatCard: React.FC<{ label: string; value: string | number; icon: React.ReactNode }> = ({ label, value, icon }) => (
  <div className="p-2 rounded-xl bg-[var(--surface)]/50 border border-[var(--border)]/30">
    <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] mb-1">
      {icon}
      <span>{label}</span>
    </div>
    <div className="text-lg font-bold text-[var(--text-primary)]">{value}</div>
  </div>
);

const AtomListItem: React.FC<{ atom: GhostAtom; isSelected: boolean; onClick: () => void }> = ({ atom, isSelected, onClick }) => {
  const getIcon = () => {
    if (atom.category === 'app') return <Layout size={14} />;
    if (atom.category === 'agent') return <Cpu size={14} />;
    if (atom.category === 'orchestrator') return <Layers size={14} />;
    if (atom.category === 'reflex') return <Zap size={14} />;
    return <Database size={14} />;
  };

  return (
    <div 
      onClick={onClick}
      className={`p-2 rounded-lg flex items-center gap-3 cursor-pointer transition-all ${
        isSelected 
          ? 'bg-[var(--ghost-blue)] text-white shadow-lg shadow-[var(--ghost-blue)]/20' 
          : 'hover:bg-[var(--text-primary)]/5 text-[var(--text-secondary)]'
      }`}
    >
      <div className={`${isSelected ? 'text-white' : 'text-[var(--ghost-blue)]'}`}>
        {getIcon()}
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-xs font-bold truncate">{atom.label}</div>
        <div className={`text-[10px] truncate opacity-70 font-mono ${isSelected ? 'text-white' : 'text-[var(--text-muted)]'}`}>
          {atom.id}
        </div>
      </div>
      <div className="flex flex-col items-end gap-1">
        <div className={`w-1.5 h-1.5 rounded-full ${atom.status === 'ACTIVE' ? 'bg-[var(--bio-green)] shadow-[0_0_8px_var(--bio-green)]' : 'bg-[var(--text-muted)]'}`} />
        <div className="text-[9px] font-bold">{Math.round(atom.fitness * 100)}%</div>
      </div>
    </div>
  );
};

const AtomDetails: React.FC<{ atom: GhostAtom }> = ({ atom }) => {
  const snapshot = atom.toSnapshot();

  return (
    <motion.div 
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      className="space-y-6"
    >
      {/* Identity Header */}
      <div>
        <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-[var(--ghost-blue)] mb-1">
          <Database size={10} />
          <span>{atom.category} · {atom.profile}</span>
        </div>
        <h2 className="text-xl font-bold text-[var(--text-primary)]">{atom.label}</h2>
        <code className="text-[10px] text-[var(--text-muted)] bg-[var(--surface)] px-1.5 py-0.5 rounded">{atom.id}</code>
      </div>

      {/* Fitness & Genome */}
      <div className="space-y-3">
        <div className="flex items-center justify-between text-[11px] font-bold">
          <span className="text-[var(--text-muted)] uppercase tracking-wider">Santé (Fitness)</span>
          <span className="text-[var(--bio-green)]">{Math.round(atom.fitness * 100)}%</span>
        </div>
        <div className="h-2 bg-[var(--border)]/30 rounded-full overflow-hidden">
          <motion.div 
            initial={{ width: 0 }}
            animate={{ width: `${atom.fitness * 100}%` }}
            className="h-full bg-[var(--bio-green)]"
          />
        </div>
      </div>

      {/* Genes */}
      {Object.keys(snapshot.genes).length > 0 && (
        <div className="space-y-2">
          <div className="text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider">Génome</div>
          <div className="grid gap-2">
            {Object.entries(snapshot.genes).map(([key, gene]: [string, any]) => (
              <div key={key} className="p-2 rounded-lg bg-[var(--surface)]/50 border border-[var(--border)]/30 flex items-center justify-between">
                <span className="text-[10px] font-mono text-[var(--text-secondary)]">{key}</span>
                <span className="text-[10px] font-bold text-[var(--phantom-purple)]">{JSON.stringify(gene.value)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Journal */}
      <div className="space-y-2">
        <div className="text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider">Journal d'activité</div>
        <div className="bg-black/20 rounded-xl p-3 font-mono text-[10px] space-y-1 max-h-[200px] overflow-auto border border-[var(--border)]/30">
          {snapshot.journal.slice().reverse().map((entry: any, i: number) => (
            <div key={i} className="flex gap-2">
              <span className="text-[var(--text-muted)] opacity-50">[{new Date(entry.timestamp).toLocaleTimeString()}]</span>
              <span className="text-[var(--text-primary)]">{entry.message}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-2 gap-2">
        <div className="p-3 rounded-xl bg-[var(--surface)]/30 border border-[var(--border)]/30">
          <div className="text-[9px] font-bold text-[var(--text-muted)] uppercase mb-1">Exécutions</div>
          <div className="text-lg font-bold">{snapshot.metrics.execCount}</div>
        </div>
        <div className="p-3 rounded-xl bg-[var(--surface)]/30 border border-[var(--border)]/30">
          <div className="text-[9px] font-bold text-[var(--text-muted)] uppercase mb-1">Erreurs</div>
          <div className="text-lg font-bold text-[var(--alert-coral)]">{snapshot.metrics.errorRate.toFixed(2)}%</div>
        </div>
      </div>
    </motion.div>
  );
};
