import React, { useState, useEffect, useMemo } from 'react';
import { Activity, RefreshCw, Settings, Box, Cpu, Network, Zap, History } from 'lucide-react';
import { motion } from 'motion/react';

import { GhostAtomRegistry } from '../core/GhostAtomRegistry';
import { GhostAtom } from '../types/atom';
import { SignalBus } from '../core/SignalBus';
import { useDeferredRender } from '../hooks/useDeferredRender';
import { OBSERVATORY } from '../constants/ui';

// Sub-components
import { PopulationView } from './observatory/PopulationView';
import { TopologyGraph } from './observatory/TopologyGraph';
import { SignalBusView } from './observatory/SignalBusView';
import { EvolutionView } from './observatory/EvolutionView';
import { OrchestratorView } from './observatory/OrchestratorView';

export const Observatory: React.FC = () => {
  const registry = GhostAtomRegistry.getInstance();
  const [atoms, setAtoms] = useState<GhostAtom[]>([]);
  const [selectedAtomId, setSelectedAtomId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'population' | 'graph' | 'signals' | 'evolution' | 'orchestrators'>('population');
  const [signals, setSignals] = useState<any[]>([]);

  useEffect(() => {
    const bus = SignalBus.getInstance();
    const unsub = bus.subscribe('*', (signal) => {
      setSignals(prev => [signal, ...prev].slice(0, OBSERVATORY.MAX_SIGNALS));
    });
    return () => { unsub(); };
  }, []);

  useEffect(() => {
    const updateAtoms = () => {
      setAtoms(registry.getAll());
    };
    updateAtoms();
    
    // Subscribe to changes for all atoms
    const unsubs = registry.getAll().map(a => a.onChange(updateAtoms));
    return () => unsubs.forEach(u => u());
  }, []);

  const showGraph = useDeferredRender(OBSERVATORY.DEFERRED_RENDER_LONG_MS);
  const showEvolution = useDeferredRender(OBSERVATORY.DEFERRED_RENDER_MS);

  const renderTabContent = () => {
    switch (activeTab) {
      case 'population':
        return (
          <PopulationView 
            atoms={atoms} 
            selectedAtomId={selectedAtomId} 
            onSelectAtom={setSelectedAtomId} 
          />
        );

      case 'signals':
        return (
          <SignalBusView 
            signals={signals} 
            onClear={() => setSignals([])} 
          />
        );

      case 'orchestrators':
        return (
          <OrchestratorView 
            atoms={atoms} 
            onSelectOrchestrator={(id) => {
              setSelectedAtomId(id);
              setActiveTab('population');
            }} 
          />
        );

      case 'evolution':
        return showEvolution ? (
          <EvolutionView />
        ) : (
          <div className="h-full flex items-center justify-center">
            <RefreshCw className="animate-spin text-[var(--ghost-blue)]" />
          </div>
        );

      case 'graph':
        return showGraph ? (
          <TopologyGraph atoms={atoms} />
        ) : (
          <div className="h-full flex items-center justify-center">
            <RefreshCw className="animate-spin text-[var(--ghost-blue)]" />
          </div>
        );
    }
  };

  const avgFitness = useMemo(() => 
    atoms.reduce((acc, a) => acc + a.fitness, 0) / (atoms.length || 1),
  [atoms]);

  return (
    <div className="flex h-full bg-[#0a0a0f] text-[var(--text-primary)] overflow-hidden">
      {/* Sidebar Navigation */}
      <div className="w-20 border-r border-white/5 flex flex-col items-center py-8 gap-8 bg-black/20">
        <div className="w-10 h-10 rounded-xl bg-[var(--ghost-blue)] flex items-center justify-center text-white shadow-lg shadow-[var(--ghost-blue)]/20">
          <Activity size={20} />
        </div>
        
        <div className="flex-1 flex flex-col gap-4">
          {[
            { id: 'population', icon: <Box size={20} />, label: 'Population' },
            { id: 'orchestrators', icon: <Cpu size={20} />, label: 'Orchestrateurs' },
            { id: 'graph', icon: <Network size={20} />, label: 'Graph' },
            { id: 'signals', icon: <Zap size={20} />, label: 'Signals' },
            { id: 'evolution', icon: <History size={20} />, label: 'Evolution' },
          ].map(tab => (
            <button 
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all group relative ${
                activeTab === tab.id ? 'bg-white/10 text-[var(--ghost-blue)]' : 'text-[var(--text-muted)] hover:bg-white/5 hover:text-white'
              }`}
            >
              {tab.icon}
              <div className="absolute left-full ml-4 px-2 py-1 bg-black text-white text-[10px] font-bold uppercase tracking-widest rounded opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity z-50 whitespace-nowrap">
                {tab.label}
              </div>
              {activeTab === tab.id && (
                <motion.div layoutId="active-tab" className="absolute left-0 w-1 h-6 bg-[var(--ghost-blue)] rounded-full" />
              )}
            </button>
          ))}
        </div>

        <button className="w-12 h-12 rounded-2xl flex items-center justify-center text-[var(--text-muted)] hover:bg-white/5 hover:text-white transition-all">
          <Settings size={20} />
        </button>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header Stats */}
        <header className="h-20 border-b border-white/5 flex items-center px-8 gap-8 bg-black/10">
          <div className="flex items-center gap-3">
            <div className="text-xs font-bold uppercase tracking-[0.2em] text-[var(--text-muted)]">Observatory</div>
            <div className="h-4 w-px bg-white/10" />
            <div className="text-xs font-mono text-[var(--bio-green)]">v15.0.4-atomic</div>
          </div>

          <div className="flex-1 flex items-center justify-center gap-12">
            <div className="flex flex-col">
              <span className="text-[10px] font-bold uppercase tracking-widest text-[var(--text-muted)] opacity-50">Population</span>
              <span className="text-lg font-bold font-mono">{atoms.length} <span className="text-xs font-normal opacity-50">atoms</span></span>
            </div>
            <div className="flex flex-col">
              <span className="text-[10px] font-bold uppercase tracking-widest text-[var(--text-muted)] opacity-50">Santé Moyenne</span>
              <span className="text-lg font-bold font-mono text-[var(--bio-green)]">{(avgFitness * 100).toFixed(1)}%</span>
            </div>
            <div className="flex flex-col">
              <span className="text-[10px] font-bold uppercase tracking-widest text-[var(--text-muted)] opacity-50">Signaux / sec</span>
              <span className="text-lg font-bold font-mono text-[var(--ghost-blue)]">42.8</span>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-[var(--bio-green)]/10 text-[var(--bio-green)] text-[10px] font-bold uppercase tracking-widest">
              <div className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" />
              Live Monitoring
            </div>
            <button className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-[var(--text-muted)] transition-all">
              <RefreshCw size={18} />
            </button>
          </div>
        </header>

        {/* Tab Content */}
        <div className="flex-1 overflow-hidden">
          {renderTabContent()}
        </div>
      </div>
    </div>
  );
};
