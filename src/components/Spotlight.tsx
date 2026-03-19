import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Search, Command, Zap, Cloud, Cpu, Terminal, ArrowRight, Loader2, CheckCircle2, Circle, Info, FileText, Mail, Settings, Eye, Activity, Plus } from 'lucide-react';
import { Pipeline } from '../core/Pipeline';
import { SignalBus } from '../core/SignalBus';
import { AIGateway } from '../core/AIGateway';
import { GhostCortex, CortexDecision, Tier } from '../core/subsystems/GhostCortex';

import { WindowManager } from '../core/WindowManager';

import { GhostAtomRegistry } from '../core/GhostAtomRegistry';
import { NotesAtom } from '../core/NotesAtom';

interface SpotlightProps {
  isOpen: boolean;
  onClose: () => void;
}

const STAGES = [
  'Normalize', 'Classify', 'Route', 'Plan', 'HITL Gate', 'Execute', 'Stream', 'Feedback'
];

export const Spotlight: React.FC<SpotlightProps> = ({ isOpen, onClose }) => {
  const [query, setQuery] = useState('');
  const [tier, setTier] = useState<string>('T0');
  const [decision, setDecision] = useState<CortexDecision | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [currentStage, setCurrentStage] = useState<number>(-1);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<any>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const signalBus = SignalBus.getInstance();
  const aiGateway = AIGateway.getInstance();
  const cortex = aiGateway.getCortex();
  const windowManager = WindowManager.getInstance();

  const [isTierMenuOpen, setIsTierMenuOpen] = useState(false);

  const registry = GhostAtomRegistry.getInstance();
  const notesService = registry.tryResolve('notes-service') as NotesAtom;

  const noteCommandMatch = query.match(/^créer note\s*:\s*(.*)$/i);
  const noteTitle = noteCommandMatch ? noteCommandMatch[1].trim() : null;

  useEffect(() => {
    if (query) {
      const d = cortex.analyze(query);
      setDecision(d);
      setTier(d.tier);
    } else {
      const manual = cortex.getManualTier();
      setDecision(null);
      setTier(manual || 'T0');
    }
  }, [query]);

  const handleTierSelect = (t: Tier | null) => {
    cortex.setManualTier(t);
    const currentTier = t || (decision?.tier || 'T0');
    setTier(currentTier);
    setIsTierMenuOpen(false);
  };

  const getTierInfo = (t: string) => {
    switch (t) {
      case 'T0': return { label: 'Reflex', color: 'var(--bio-green)', icon: <Zap size={10} />, desc: 'Local pattern match', latency: '< 5ms', cost: '0.00€' };
      case 'T1': return { label: 'WebLLM', color: 'var(--bio-green)', icon: <Cpu size={10} />, desc: 'In-browser LLM', latency: '~200ms', cost: '0.00€' };
      case 'T2': return { label: 'Ollama', color: 'var(--amber)', icon: <Cpu size={10} />, desc: 'Local machine LLM', latency: '~500ms', cost: '0.00€' };
      case 'T3': return { label: 'Mistral', color: 'var(--ghost-blue)', icon: <Cloud size={10} />, desc: 'Sovereign Cloud API', latency: '~1.5s', cost: '0.01€' };
      case 'T4': return { label: 'Claude', color: 'var(--phantom-purple)', icon: <Zap size={10} />, desc: 'Advanced Reasoning', latency: '~3.5s', cost: '0.05€' };
      default: return { label: 'Auto', color: 'var(--text-muted)', icon: <Activity size={10} />, desc: 'Automatic routing', latency: 'Variable', cost: 'Variable' };
    }
  };

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
    } else {
      setQuery('');
      setResult(null);
      setIsProcessing(false);
      setCurrentStage(-1);
    }
  }, [isOpen]);

  useEffect(() => {
    const unsubscribe = signalBus.subscribe('*', (signal) => {
      if (signal.type.startsWith('pipeline:')) {
        const stageName = signal.type.split(':')[1];
        const stageIndex = STAGES.findIndex(s => s.toLowerCase().replace(' ', '') === stageName);
        if (stageIndex !== -1) {
          setCurrentStage(stageIndex);
          setProgress(((stageIndex + 1) / STAGES.length) * 100);
        }
      }
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query || isProcessing) return;

    if (noteTitle !== null) {
      if (notesService) {
        notesService.createOrUpdateNoteByTitle(noteTitle || 'Nouvelle Note');
        onClose();
        windowManager.openApp('notes-app', 'Notes');
        return;
      }
    }

    setIsProcessing(true);
    setCurrentStage(0);
    setResult(null);
    
    try {
      const pipeline = Pipeline.getInstance();
      const route = await pipeline.process(query);
      setResult(route);
      setTier(route.tier);
    } catch (e) {
      console.error('Pipeline error:', e);
    } finally {
      setIsProcessing(false);
      setCurrentStage(-1);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-start justify-center pt-[15vh] px-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/20 backdrop-blur-sm"
            onClick={onClose}
          />
          
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: -20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -20 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="w-full max-w-2xl glass rounded-2xl overflow-hidden ghost-shadow-lg"
          >
            <form onSubmit={handleSearch} className="p-4 flex items-center gap-3 border-b border-[var(--border)]/30">
              <Search className="text-[var(--text-muted)]" size={20} />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Rechercher ou commander Ghost OS..."
                className="flex-1 bg-transparent border-none outline-none text-lg font-medium placeholder:text-[var(--text-muted)]"
                disabled={isProcessing}
              />
              <div className="flex items-center gap-2 relative">
                {isProcessing ? (
                  <Loader2 size={16} className="animate-spin text-[var(--ghost-blue)]" />
                ) : (
                  <div 
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold flex items-center gap-1 transition-all group relative cursor-pointer ${cortex.getManualTier() ? 'ring-1 ring-inset ring-current' : ''}`}
                    style={{ backgroundColor: `${getTierInfo(tier).color}20`, color: getTierInfo(tier).color }}
                    onClick={() => setIsTierMenuOpen(!isTierMenuOpen)}
                  >
                    {getTierInfo(tier).icon}
                    {getTierInfo(tier).label}
                    {cortex.getManualTier() && <span className="ml-1 opacity-50">Manual</span>}
                    
                    {decision && !isTierMenuOpen && (
                      <div className="absolute top-full right-0 mt-2 w-48 p-3 glass rounded-xl ghost-shadow-lg opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity z-50 text-left">
                        <div className="text-[9px] font-bold uppercase tracking-widest text-[var(--text-muted)] mb-2">Cortex Analysis</div>
                        <div className="space-y-1.5">
                          <div className="flex justify-between items-center">
                            <span className="text-[10px]">Complexité</span>
                            <span className="text-[10px] font-mono">{decision.complexity.toFixed(1)}/10</span>
                          </div>
                          <div className="h-1 bg-[var(--border)]/30 rounded-full overflow-hidden">
                            <div className="h-full bg-[var(--ghost-blue)]" style={{ width: `${decision.complexity * 10}%` }} />
                          </div>
                          <div className="grid grid-cols-3 gap-1 pt-1">
                            <div className="flex flex-col">
                              <span className="text-[8px] text-[var(--text-muted)]">Len</span>
                              <span className="text-[9px] font-mono">{decision.factors.inputLength.toFixed(1)}</span>
                            </div>
                            <div className="flex flex-col">
                              <span className="text-[8px] text-[var(--text-muted)]">Goal</span>
                              <span className="text-[9px] font-mono">{decision.factors.goalComplexity.toFixed(1)}</span>
                            </div>
                            <div className="flex flex-col">
                              <span className="text-[8px] text-[var(--text-muted)]">Ctx</span>
                              <span className="text-[9px] font-mono">{decision.factors.contextDepth.toFixed(1)}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <AnimatePresence>
                  {isTierMenuOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 10, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 10, scale: 0.95 }}
                      className="absolute top-full right-0 mt-2 w-56 p-2 glass rounded-2xl ghost-shadow-lg z-[110] border border-[var(--border)]/30"
                    >
                      <div className="text-[9px] font-bold uppercase tracking-widest text-[var(--text-muted)] px-3 py-2 border-b border-[var(--border)]/10 mb-1">
                        AI Tier Selection
                      </div>
                      <div className="space-y-1">
                        {(['T0', 'T1', 'T2', 'T3', 'T4'] as Tier[]).map((t) => (
                          <button
                            key={t}
                            type="button"
                            onClick={() => handleTierSelect(t)}
                            className={`w-full flex items-center gap-3 p-2 rounded-xl transition-colors text-left group ${tier === t ? 'bg-[var(--text-primary)]/10' : 'hover:bg-[var(--text-primary)]/5'}`}
                          >
                            <div 
                              className="w-8 h-8 rounded-lg flex items-center justify-center"
                              style={{ backgroundColor: `${getTierInfo(t).color}20`, color: getTierInfo(t).color }}
                            >
                              {getTierInfo(t).icon}
                            </div>
                            <div className="flex-1">
                              <div className="text-xs font-bold flex items-center justify-between">
                                <span>{getTierInfo(t).label}</span>
                                {tier === t && <CheckCircle2 size={10} className="text-[var(--bio-green)]" />}
                              </div>
                              <div className="text-[9px] text-[var(--text-muted)]">{getTierInfo(t).desc}</div>
                              <div className="flex items-center gap-2 mt-1">
                                <span className="text-[8px] px-1 bg-[var(--text-muted)]/10 rounded text-[var(--text-muted)]">{getTierInfo(t).latency}</span>
                                <span className="text-[8px] px-1 bg-[var(--text-muted)]/10 rounded text-[var(--text-muted)]">{getTierInfo(t).cost}</span>
                              </div>
                            </div>
                          </button>
                        ))}
                        <button
                          type="button"
                          onClick={() => handleTierSelect(null)}
                          className={`w-full flex items-center gap-3 p-2 rounded-xl transition-colors text-left ${!cortex.getManualTier() ? 'bg-[var(--text-primary)]/10' : 'hover:bg-[var(--text-primary)]/5'}`}
                        >
                          <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-[var(--text-muted)]/10 text-[var(--text-muted)]">
                            <Activity size={14} />
                          </div>
                          <div className="flex-1">
                            <div className="text-xs font-bold flex items-center justify-between">
                              <span>Auto</span>
                              {!cortex.getManualTier() && <CheckCircle2 size={10} className="text-[var(--bio-green)]" />}
                            </div>
                            <div className="text-[9px] text-[var(--text-muted)]">Dynamic routing based on complexity</div>
                          </div>
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
                <div className="flex items-center gap-1 px-1.5 py-0.5 bg-[var(--text-muted)]/10 rounded text-[10px] font-bold text-[var(--text-muted)]">
                  <Command size={10} />
                  <span>K</span>
                </div>
              </div>
            </form>

            <div className="max-h-[400px] overflow-y-auto p-2">
              {noteTitle !== null && (
                <div className="p-2">
                  <div className="text-xs font-bold uppercase tracking-wider mb-2 opacity-50 px-2">Commandes</div>
                  <SuggestionItem 
                    icon={<Plus size={14} className="text-[var(--ghost-blue)]" />} 
                    label={`Créer la note "${noteTitle || 'Nouvelle Note'}"`} 
                    onClick={() => {
                      if (notesService) {
                        notesService.createOrUpdateNoteByTitle(noteTitle || 'Nouvelle Note');
                        onClose();
                        windowManager.openApp('notes-app', 'Notes');
                      }
                    }} 
                  />
                </div>
              )}
              {!query && !result && !isProcessing ? (
                <div className="p-4 text-[var(--text-secondary)]">
                  <div className="text-xs font-bold uppercase tracking-wider mb-4 opacity-50">Suggestions</div>
                  <div className="grid grid-cols-2 gap-2">
                    <SuggestionItem icon={<Terminal size={14} />} label="Ouvrir le Terminal" onClick={() => setQuery('Ouvre Terminal')} />
                    <SuggestionItem icon={<FileText size={14} />} label="Nouvelle Note" onClick={() => setQuery('créer note : ')} />
                    <SuggestionItem icon={<Mail size={14} />} label="Lire mes Mails" onClick={() => setQuery('Mails')} />
                    <SuggestionItem icon={<Activity size={14} />} label="Santé du Système" onClick={() => setQuery('Stats')} />
                    <SuggestionItem icon={<Zap size={14} />} label="Optimiser le Genome" onClick={() => setQuery('Optimise le Genome')} />
                    <SuggestionItem icon={<Search size={14} />} label="Rechercher des Atoms" onClick={() => setQuery('Recherche des Atoms')} />
                    <SuggestionItem icon={<Settings size={14} />} label="Réglages Système" onClick={() => setQuery('Settings')} />
                    <SuggestionItem icon={<Eye size={14} />} label="Ouvrir l'Observatory" onClick={() => setQuery('Observatory')} />
                    <SuggestionItem icon={<Zap size={14} />} label="Quelle heure est-il ?" onClick={() => setQuery('Heure')} />
                    <SuggestionItem icon={<Zap size={14} />} label="Quelle est la date ?" onClick={() => setQuery('Date')} />
                  </div>
                </div>
              ) : isProcessing ? (
                <div className="p-6 space-y-6">
                  <div className="flex flex-col items-center justify-center gap-4 text-[var(--text-muted)]">
                    <Loader2 size={32} className="animate-spin text-[var(--ghost-blue)]" />
                    <div className="text-sm font-medium">Traitement par le Pipeline 8-étages...</div>
                  </div>
                  
                  {/* Global Progress Bar */}
                  <div className="w-full h-1.5 bg-[var(--border)]/20 rounded-full overflow-hidden mb-2">
                    <motion.div 
                      className="h-full bg-[var(--ghost-blue)] shadow-[0_0_10px_var(--ghost-blue)]"
                      initial={{ width: 0 }}
                      animate={{ width: `${progress}%` }}
                      transition={{ type: 'spring', damping: 20, stiffness: 100 }}
                    />
                  </div>
                  
                  <div className="grid grid-cols-4 gap-2">
                    {STAGES.map((s, i) => (
                      <div key={s} className={`p-2 rounded-lg border transition-all flex flex-col gap-1 ${
                        i < currentStage ? 'bg-[var(--bio-green)]/10 border-[var(--bio-green)]/30 text-[var(--bio-green)]' :
                        i === currentStage ? 'bg-[var(--ghost-blue)]/10 border-[var(--ghost-blue)]/50 text-[var(--ghost-blue)] animate-pulse' :
                        'bg-[var(--surface)]/50 border-[var(--border)]/30 text-[var(--text-muted)] opacity-50'
                      }`}>
                        <div className="flex items-center justify-between">
                          <span className="text-[9px] font-bold uppercase tracking-tighter">{s}</span>
                          {i < currentStage ? <CheckCircle2 size={10} /> : <Circle size={10} />}
                        </div>
                        <div className="h-1 bg-current opacity-20 rounded-full overflow-hidden">
                          {i === currentStage && (
                            <motion.div 
                              initial={{ x: '-100%' }}
                              animate={{ x: '100%' }}
                              transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}
                              className="h-full bg-current"
                            />
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : result ? (
                <div className="p-2">
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="p-4 rounded-2xl bg-[var(--surface)] border border-[var(--border)]/30 space-y-4"
                  >
                    <div className="flex items-center gap-4">
                      <div 
                        className="w-12 h-12 rounded-xl flex items-center justify-center shadow-lg"
                        style={{ backgroundColor: `${getTierInfo(tier).color}20`, color: getTierInfo(tier).color, boxShadow: `0 4px 12px ${getTierInfo(tier).color}20` }}
                      >
                        {React.cloneElement(getTierInfo(tier).icon as React.ReactElement, { size: 24 })}
                      </div>
                      <div className="flex-1">
                        <div className="text-xs font-bold uppercase tracking-widest text-[var(--text-muted)] mb-1">Résultat {getTierInfo(tier).label}</div>
                        <div className="text-sm font-medium text-[var(--text-primary)] leading-relaxed">
                          {result.result}
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-4 pt-4 border-t border-[var(--border)]/30">
                      <div className="flex flex-col">
                        <span className="text-[9px] font-bold uppercase text-[var(--text-muted)]">Cible</span>
                        <span className="text-xs font-mono">{result.target}</span>
                      </div>
                      <div className="flex flex-col">
                        <span className="text-[9px] font-bold uppercase text-[var(--text-muted)]">Complexité</span>
                        <span className="text-xs font-mono">{result.complexity}/10</span>
                      </div>
                      <div className="ml-auto">
                        <button className="px-3 py-1.5 bg-[var(--ghost-blue)] text-white rounded-lg text-xs font-bold flex items-center gap-2 hover:opacity-90 transition-opacity">
                          <span>Appliquer</span>
                          <ArrowRight size={14} />
                        </button>
                      </div>
                    </div>
                  </motion.div>
                </div>
              ) : null}
            </div>
            
            <div className="p-3 bg-[var(--text-primary)]/5 border-t border-[var(--border)]/30 flex items-center justify-between text-[11px] text-[var(--text-muted)]">
              <div className="flex gap-4">
                <span><kbd className="bg-[var(--surface)] px-1 rounded border border-[var(--border)]">↑↓</kbd> Naviguer</span>
                <span><kbd className="bg-[var(--surface)] px-1 rounded border border-[var(--border)]">↵</kbd> Sélectionner</span>
              </div>
              <div className="flex items-center gap-1">
                <Zap size={10} className="text-[var(--ghost-blue)]" />
                <span>Ghost OS v15 Atomic</span>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

const SuggestionItem: React.FC<{ icon: React.ReactNode; label: string; onClick?: () => void }> = ({ icon, label, onClick }) => (
  <div 
    onClick={onClick}
    className="flex items-center gap-3 p-3 rounded-xl hover:bg-[var(--text-primary)]/5 cursor-pointer transition-colors border border-transparent hover:border-[var(--border)]/30"
  >
    <div className="text-[var(--text-muted)]">{icon}</div>
    <span className="text-[13px] font-medium">{label}</span>
  </div>
);
