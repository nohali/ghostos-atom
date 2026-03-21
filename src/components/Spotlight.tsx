import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Search, Command, Zap, Cloud, Cpu, Terminal, ArrowRight, Loader2, CheckCircle2, Circle, Info, FileText, Mail, Settings, Eye, Activity, Plus, Mic, MicOff, Volume2, History, Layout, Box, Milestone, Sliders, Moon, Trash2, LayoutGrid, Calculator, Calendar, CloudSun, Globe } from 'lucide-react';
import { Pipeline } from '../core/Pipeline';
import { SignalBus } from '../core/SignalBus';
import { AIGateway } from '../core/AIGateway';
import { VoiceIOAtom } from '../core/VoiceIOAtom';
import { GhostCortex, CortexDecision, Tier } from '../core/subsystems/GhostCortex';

import { WindowManager } from '../core/WindowManager';

import { GhostAtomRegistry } from '../core/GhostAtomRegistry';
import { NotesAtom } from '../core/NotesAtom';
import { SearchService } from '../core/SearchService';
import { ReflexEngine } from '../core/ReflexEngine';
import { ActionDispatcher } from '../core/ActionDispatcher';
import { SearchResult } from '../types/atom';

interface SpotlightProps {
  isOpen: boolean;
  onClose: () => void;
}

const STAGES = [
  'Normalize', 'Classify', 'Route', 'Plan', 'HITL Gate', 'Execute', 'Stream', 'Feedback'
];

import { IVE_SPRINGS, Z_INDEX } from '../config/designTokens';

export const Spotlight: React.FC<SpotlightProps> = ({ isOpen, onClose }) => {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [tier, setTier] = useState<string>('T0');
  const [decision, setDecision] = useState<CortexDecision | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [currentStage, setCurrentStage] = useState<number>(-1);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<any>(null);
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [fallbackInfo, setFallbackInfo] = useState<{ from: string, to: string, reason: string } | null>(null);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const signalBus = SignalBus.getInstance();
  const aiGateway = AIGateway.getInstance();
  const voiceIO = VoiceIOAtom.getInstance();
  const cortex = aiGateway.getCortex();
  const windowManager = WindowManager.getInstance();
  const searchService = SearchService.getInstance();

  const [history, setHistory] = useState<string[]>(searchService.getHistory());
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const [isTierMenuOpen, setIsTierMenuOpen] = useState(false);

  const registry = GhostAtomRegistry.getInstance();
  const notesService = registry.tryResolve('notes-service') as NotesAtom;

  useEffect(() => {
    const performSearch = async () => {
      if (query.length >= 2) {
        const results = await searchService.globalSearch(query);
        setSearchResults(results);
      } else {
        setSearchResults([]);
      }
    };
    performSearch();
  }, [query]);

  const noteCommandMatch = query.match(/^créer note\s*:\s*(.*)$/i);
  const noteTitle = noteCommandMatch ? noteCommandMatch[1].trim() : null;

  const suggestions = [
    { id: 'term', icon: <Terminal size={16} />, label: "Open Terminal", category: "Applications", shortcut: "⌘T", onClick: () => windowManager.openApp('terminal-app', 'Terminal') },
    { id: 'calc', icon: <Calculator size={16} />, label: "Open Calculator", category: "Applications", onClick: () => windowManager.openApp('calculator-app', 'Calculette') },
    { id: 'calendar', icon: <Calendar size={16} />, label: "Open Calendar", category: "Applications", onClick: () => windowManager.openApp('calendar-app', 'Calendrier') },
    { id: 'weather', icon: <CloudSun size={16} />, label: "Open Weather", category: "Applications", onClick: () => windowManager.openApp('weather-app', 'Météo') },
    { id: 'browser', icon: <Globe size={16} />, label: "Open Browser", category: "Applications", onClick: () => windowManager.openApp('browser-app', 'Navigateur') },
    { id: 'launchpad', icon: <LayoutGrid size={16} />, label: "Open Launchpad", category: "Applications", shortcut: "F4", onClick: () => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'F4' })) },
    { id: 'trash', icon: <Trash2 size={16} />, label: "Open Trash", category: "Applications", shortcut: "⌘⌫", onClick: () => windowManager.openApp('trash-app', 'Corbeille') },
    { id: 'note', icon: <Plus size={16} />, label: "New Note", category: "Actions", shortcut: "⌘N", onClick: () => {
      notesService.createOrUpdateNoteByTitle('New Note');
      windowManager.openApp('notes-app', 'Notes');
    } },
    { id: 'mail', icon: <Mail size={16} />, label: "Read my Emails", category: "Applications", shortcut: "⌘M", onClick: () => windowManager.openApp('mail-app', 'Mail') },
    { id: 'stats', icon: <Activity size={16} />, label: "System Health", category: "System", shortcut: "⌘S", onClick: () => setQuery('Stats') },
    { id: 'obs', icon: <Eye size={16} />, label: "Open Observatory", category: "System", shortcut: "⌘O", onClick: () => windowManager.openApp('observatory-app', 'Observatory') },
    { id: 'settings', icon: <Settings size={16} />, label: "System Settings", category: "System", shortcut: "⌘,", onClick: () => windowManager.openApp('settings-app', 'Settings') },
    { id: 'roadmap', icon: <Milestone size={16} />, label: "View Roadmap", category: "System", shortcut: "⌘R", onClick: () => windowManager.openApp('roadmap-app', 'Roadmap') },
    { id: 'purge', icon: <Trash2 size={16} />, label: "Purge Reflex Engine", category: "System", onClick: () => ReflexEngine.getInstance().purge() },
    { id: 'focus', icon: <Moon size={16} />, label: "Toggle Focus Mode", category: "System", shortcut: "⌘F", onClick: () => signalBus.emit({ type: 'focus:toggle', source: 'spotlight', payload: true }) },
    { id: 'clear-history', icon: <Trash2 size={16} />, label: "Clear Search History", category: "Actions", onClick: () => searchService.clearHistory() },
  ];

  const filteredSuggestions = query 
    ? [
        ...suggestions.filter(s => s.label.toLowerCase().includes(query.toLowerCase())),
        ...searchResults.map(r => ({
          id: r.id,
          icon: r.metadata?.icon === 'Settings' ? <Settings size={16} /> :
                r.metadata?.icon === 'FileText' ? <FileText size={16} /> :
                r.metadata?.icon === 'Mail' ? <Mail size={16} /> :
                r.metadata?.icon === 'Monitor' ? <Layout size={16} /> :
                r.metadata?.icon === 'Wifi' ? <Box size={16} /> :
                r.metadata?.icon === 'Milestone' ? <Milestone size={16} /> :
                r.metadata?.icon === 'Sun' ? <Layout size={16} /> :
                r.metadata?.icon === 'Moon' ? <Moon size={16} /> :
                r.metadata?.icon === 'Sliders' ? <Sliders size={16} /> :
                r.metadata?.icon === 'Activity' ? <Activity size={16} /> :
                r.category === 'note' ? <FileText size={16} /> : 
                (r.category === 'app' ? <Box size={16} /> : <FileText size={16} />),
          label: r.title,
          category: r.category ? (r.category.charAt(0).toUpperCase() + r.category.slice(1)) : 'Result',
          excerpt: r.excerpt,
          onClick: () => {
            if (r.id === 'sys:settings') windowManager.openApp('settings-app', 'Settings');
            else if (r.id === 'sys:notes') { notesService.createOrUpdateNoteByTitle('New Note'); windowManager.openApp('notes-app', 'Notes'); }
            else if (r.id === 'sys:mail') windowManager.openApp('mail-app', 'Mail');
            else if (r.id === 'sys:roadmap') windowManager.openApp('roadmap-app', 'Roadmap');
            else if (r.id === 'sys:focus') signalBus.emit({ type: 'focus:toggle', source: 'spotlight', payload: true });
            else if (r.id === 'sys:purge') ReflexEngine.getInstance().purge();
            else if (r.id === 'sys:clipboard') windowManager.openApp('clipboard-app', 'Clipboard History');
            else if (r.id === 'sys:clear-history') searchService.clearHistory();
            else if (r.category === 'note') {
              notesService.selectNote(r.metadata.id);
              windowManager.openApp('notes-app', 'Notes');
            } else if (r.category === 'file') {
              windowManager.openApp('finder-app', 'Finder');
            } else if (r.category === 'app') {
              windowManager.openApp(r.id, r.title);
            }
          }
        }))
      ]
    : [
        ...suggestions,
        ...history.map((h, i) => ({
          id: `history-${i}`,
          icon: <History size={16} className="opacity-50" />,
          label: h,
          category: "Recent",
          onClick: () => {
            setQuery(h);
            // Trigger search after a small delay to allow state update
            setTimeout(() => {
              handleSearch({ preventDefault: () => {} } as any);
            }, 10);
          }
        }))
      ];

  useEffect(() => {
    if (query) {
      const d = cortex.analyze(query);
      setDecision(d);
      setTier(d.tier);
      setFallbackInfo(null);
    } else {
      const manual = cortex.getManualTier();
      setDecision(null);
      setTier(manual || 'T0');
      setFallbackInfo(null);
    }
    setSelectedIndex(0);
    setShowConfirmation(false);
  }, [query]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex(prev => (prev + 1) % (filteredSuggestions.length || 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex(prev => (prev - 1 + (filteredSuggestions.length || 1)) % (filteredSuggestions.length || 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filteredSuggestions[selectedIndex]) {
        filteredSuggestions[selectedIndex].onClick();
        onClose();
      } else {
        if (showConfirmation) {
          handleSearch(e as any, true);
        } else {
          handleSearch(e as any);
        }
      }
    } else if (e.key === 'Escape') {
      onClose();
    }
  };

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
      setFallbackInfo(null);
      voiceIO.stopAll();
    }
  }, [isOpen]);

  useEffect(() => {
    const unsubscribe = signalBus.subscribe('*', (signal) => {
      if (signal.type === 'pipeline:token') {
        setResult((prev: any) => {
          if (!prev) return { result: signal.payload };
          return { ...prev, result: (prev.result || '') + signal.payload };
        });
      } else if (signal.type === 'ai:fallback') {
        setFallbackInfo(signal.payload);
        setTier(signal.payload.to);
      } else if (signal.type === 'voice:listening') {
        setIsListening(signal.payload);
      } else if (signal.type === 'voice:speaking') {
        setIsSpeaking(signal.payload);
      } else if (signal.type.startsWith('pipeline:')) {
        const stageName = signal.type.split(':')[1];
        const stageIndex = STAGES.findIndex(s => s.toLowerCase().replace(' ', '') === stageName);
        if (stageIndex !== -1) {
          setCurrentStage(stageIndex);
          setProgress(((stageIndex + 1) / STAGES.length) * 100);
        }
      }
    });

    const unsubscribeSearch = searchService.onChange(() => {
      setHistory(searchService.getHistory());
    });

    return () => {
      unsubscribe();
      unsubscribeSearch();
    };
  }, []);

  const handleVoiceInput = async () => {
    const transcript = await voiceIO.startListening();
    if (transcript) {
      setQuery(transcript);
      // Automatically trigger search after voice input
      setTimeout(() => {
        const fakeEvent = { preventDefault: () => {} } as any;
        handleSearch(fakeEvent);
      }, 500);
    }
  };

  const handleApply = () => {
    if (!result) return;
    // Execute the action based on result.target
    console.log(`Applying action to ${result.target}: ${result.result}`);
    // In a real OS, this would trigger a window open, a setting change, etc.
    onClose();
  };

  const handleSearch = async (e: React.FormEvent, confirmed: boolean = false) => {
    e.preventDefault();
    if (!query || isProcessing) return;

    // Complexity-based confirmation (T3/T4)
    if (!confirmed && decision && decision.complexity > 4 && (decision.tier === 'T3' || decision.tier === 'T4')) {
      setShowConfirmation(true);
      return;
    }

    setShowConfirmation(false);
    setIsProcessing(true);
    setCurrentStage(0);
    setResult(null);
    
    // Add to history
    searchService.addToHistory(query);
    
    try {
      // 1. Try Reflex Engine (System 1)
      const reflexEngine = ReflexEngine.getInstance();
      const reflexResult = await reflexEngine.execute({ 
        input: query, 
        context: { action: null, risk: 'low', traceId: Math.random().toString(36).substring(7) } 
      });

      if (reflexResult.success && reflexResult.output?.action) {
        // Match found! Dispatch it.
        const actionDispatcher = ActionDispatcher.getInstance();
        const dispatchResult = await actionDispatcher.execute({
          input: reflexResult.output,
          context: { action: reflexResult.output.action, risk: reflexResult.output.risk, traceId: Math.random().toString(36).substring(7) }
        });

        if (dispatchResult.success) {
          setResult({
            result: `Action ${reflexResult.output.action} exécutée avec succès.`,
            target: reflexResult.output.action,
            complexity: 1,
            tier: 'T0'
          });
          setTier('T0');
          
          // Auto-close for some actions
          if (['OPEN_APP', 'TOGGLE_THEME', 'MISSION_CONTROL'].includes(reflexResult.output.action)) {
            setTimeout(() => onClose(), 1000);
          }
          return;
        }
      }

      // 2. Fallback to Pipeline (System 2)
      const pipeline = Pipeline.getInstance();
      const route = await pipeline.process(query);
      setResult(route);
      setTier(route.tier);
      
      // Speak the result if it's short
      if (route.result && route.result.length < 200) {
        voiceIO.speak(route.result);
      }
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
        <div className="fixed inset-0 flex items-start justify-center pt-[18vh] px-4" style={{ zIndex: Z_INDEX.spotlight }}>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/30 backdrop-blur-[2px]"
            onClick={onClose}
          />
          
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: -20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: -20 }}
            transition={IVE_SPRINGS.gentle}
            className="w-full max-w-2xl glass-ultraThick rounded-[24px] overflow-hidden ghost-shadow-lg border border-white/20 relative"
          >
            {/* Siri Glow Effect */}
            {(isProcessing || isListening || isSpeaking) && (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="absolute inset-0 pointer-events-none overflow-hidden"
              >
                <div className={`absolute -bottom-20 left-1/2 -translate-x-1/2 w-[120%] h-40 bg-gradient-to-t blur-3xl animate-pulse ${
                  isListening ? 'from-[var(--bio-green)]/20 via-[var(--bio-green)]/10' :
                  isSpeaking ? 'from-[var(--phantom-purple)]/20 via-[var(--phantom-purple)]/10' :
                  'from-[var(--ghost-blue)]/20 via-[var(--phantom-purple)]/10'
                } to-transparent`} />
              </motion.div>
            )}

            <form 
              onSubmit={handleSearch} 
              className="p-5 flex items-center gap-4 border-b border-white/10 relative z-10"
              role="search"
              aria-label="Recherche globale Ghost OS"
            >
              <Search className="text-[var(--text-muted)]" size={22} aria-hidden="true" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={isListening ? "J'écoute..." : "Spotlight Search"}
                className="flex-1 bg-transparent border-none outline-none text-[22px] font-light placeholder:text-[var(--text-muted)]/50 focus:ring-0"
                disabled={isProcessing}
                aria-label="Champ de recherche"
                aria-autocomplete="list"
                aria-controls="spotlight-results"
                aria-expanded={filteredSuggestions.length > 0}
              />
              <div className="flex items-center gap-3 relative">
                <div className="relative group">
                  <button
                    type="button"
                    onClick={handleVoiceInput}
                    className={`p-2 rounded-full transition-all relative z-10 ${isListening ? 'bg-[var(--bio-green)] text-white shadow-[0_0_15px_rgba(0,212,170,0.5)]' : 'hover:bg-white/10 text-[var(--text-muted)]'}`}
                    aria-label={isListening ? "Arrêter l'écoute vocale" : "Démarrer l'écoute vocale"}
                    aria-pressed={isListening}
                  >
                    {isListening ? <MicOff size={20} className="animate-pulse" /> : <Mic size={20} />}
                  </button>
                  
                  {/* Tooltip / Status */}
                  <AnimatePresence>
                    {(isListening || !query) && (
                      <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 10 }}
                        className="absolute -top-8 left-1/2 -translate-x-1/2 px-2 py-0.5 glass-thin rounded text-[9px] font-bold uppercase tracking-widest text-[var(--text-muted)] whitespace-nowrap pointer-events-none"
                      >
                        {isListening ? 'Whisper WASM Active' : 'Whisper WASM'}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {isProcessing ? (
                  <Loader2 size={18} className="animate-spin text-[var(--ghost-blue)]" />
                ) : (
                  <div 
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold flex items-center gap-1.5 transition-all group relative cursor-pointer ${cortex.getManualTier() ? 'ring-1 ring-inset ring-current' : ''}`}
                    style={{ backgroundColor: `${getTierInfo(tier).color}20`, color: getTierInfo(tier).color }}
                    onClick={() => setIsTierMenuOpen(!isTierMenuOpen)}
                  >
                    {getTierInfo(tier).icon}
                    {getTierInfo(tier).label}
                  </div>
                )}
              </div>
            </form>

            {fallbackInfo && (
              <motion.div 
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                className="bg-[var(--amber)]/10 border-b border-[var(--amber)]/20 px-5 py-2 flex items-center gap-3 text-[11px] text-[var(--amber)]"
              >
                <Info size={14} />
                <span className="flex-1">
                  Dégradation : <strong>{fallbackInfo.from}</strong> → <strong>{fallbackInfo.to}</strong> ({fallbackInfo.reason})
                </span>
              </motion.div>
            )}

            {showConfirmation && (
              <motion.div 
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                className="bg-[var(--phantom-purple)]/10 border-b border-[var(--phantom-purple)]/20 px-5 py-3 flex flex-col gap-3"
              >
                <div className="flex items-center gap-3 text-[11px] text-[var(--phantom-purple)]">
                  <Zap size={14} className="animate-pulse" />
                  <span className="flex-1 font-medium">
                    Requête complexe détectée (Complexité: {decision?.complexity.toFixed(1)}). 
                    Ghost OS suggère d'utiliser le tier <strong>{decision?.tier}</strong>.
                  </span>
                </div>
                <div className="flex gap-2 justify-end">
                  <button 
                    type="button"
                    onClick={() => setShowConfirmation(false)}
                    className="px-3 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider hover:bg-white/5 transition-colors"
                  >
                    Annuler
                  </button>
                  <button 
                    type="button"
                    onClick={() => handleSearch({ preventDefault: () => {} } as any, true)}
                    className="px-3 py-1 rounded-lg bg-[var(--phantom-purple)] text-white text-[10px] font-bold uppercase tracking-wider hover:brightness-110 transition-all"
                  >
                    Confirmer & Exécuter
                  </button>
                </div>
              </motion.div>
            )}

            {isSpeaking && (
              <motion.div 
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                className="bg-[var(--phantom-purple)]/10 border-b border-[var(--phantom-purple)]/20 px-5 py-2 flex items-center gap-3 text-[11px] text-[var(--phantom-purple)]"
              >
                <Volume2 size={14} className="animate-pulse" />
                <span className="flex-1 font-medium italic">
                  Ghost OS parle...
                </span>
              </motion.div>
            )}

            <div 
              id="spotlight-results"
              className="max-h-[450px] overflow-y-auto p-2 relative z-10"
              role="listbox"
              aria-label="Résultats de recherche"
            >
              {isProcessing ? (
                <div className="p-8 space-y-8">
                  <div className="flex flex-col items-center justify-center gap-6">
                    <div className="relative">
                      <Loader2 size={48} className="animate-spin text-[var(--ghost-blue)] opacity-20" />
                      <div className="absolute inset-0 flex items-center justify-center">
                        <Zap size={20} className="text-[var(--ghost-blue)] animate-pulse" />
                      </div>
                    </div>
                    <div className="text-sm font-medium text-[var(--text-secondary)] tracking-wide">
                      {currentStage === 0 && "Normalisation de l'entrée..."}
                      {currentStage === 1 && "Classification de l'intention..."}
                      {currentStage === 2 && "Routage vers le tier optimal..."}
                      {currentStage === 3 && "Planification de l'action..."}
                      {currentStage === 4 && "Validation de sécurité (HITL)..."}
                      {currentStage === 5 && "Exécution du plan..."}
                      {currentStage === 6 && "Streaming de la réponse..."}
                      {currentStage === 7 && "Finalisation du feedback..."}
                      {currentStage === -1 && "Initialisation du Pipeline..."}
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-4 gap-3">
                    {STAGES.map((s, i) => (
                      <div key={s} className={`p-3 rounded-xl border transition-all flex flex-col gap-2 ${
                        i < currentStage ? 'bg-[var(--bio-green)]/10 border-[var(--bio-green)]/30 text-[var(--bio-green)]' :
                        i === currentStage ? 'bg-[var(--ghost-blue)]/10 border-[var(--ghost-blue)]/50 text-[var(--ghost-blue)]' :
                        'bg-white/5 border-white/5 text-[var(--text-muted)] opacity-40'
                      }`}>
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold uppercase tracking-widest">{s}</span>
                          {i < currentStage ? <CheckCircle2 size={12} /> : <Circle size={12} />}
                        </div>
                        <div className="h-1 bg-current opacity-20 rounded-full overflow-hidden">
                          {i === currentStage && (
                            <motion.div 
                              initial={{ x: '-100%' }}
                              animate={{ x: '100%' }}
                              transition={{ repeat: Infinity, duration: 1.5, ease: 'linear' }}
                              className="h-full bg-current"
                            />
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : result ? (
                <div className="p-3">
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="p-6 rounded-[24px] bg-white/5 border border-white/10 space-y-6"
                  >
                    <div className="flex items-start gap-5">
                      <div 
                        className="w-14 h-14 rounded-2xl flex items-center justify-center shadow-2xl"
                        style={{ backgroundColor: `${getTierInfo(tier).color}20`, color: getTierInfo(tier).color }}
                      >
                        {React.cloneElement(getTierInfo(tier).icon as React.ReactElement<any>, { size: 28 })}
                      </div>
                      <div className="flex-1">
                        <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-[var(--text-muted)] mb-2">Intelligence {getTierInfo(tier).label}</div>
                        <div className="text-[16px] font-normal text-[var(--text-primary)] leading-relaxed animate-stream-char">
                          {result.result}
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-6 pt-5 border-t border-white/10">
                      <div className="flex flex-col">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] mb-1">Cible</span>
                        <span className="text-xs font-mono bg-white/5 px-2 py-1 rounded">{result.target}</span>
                      </div>
                      <div className="flex flex-col">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] mb-1">Complexité</span>
                        <span className="text-xs font-mono bg-white/5 px-2 py-1 rounded">{result.complexity}/10</span>
                      </div>
                      <div className="ml-auto">
                        <button 
                          onClick={handleApply}
                          className="px-5 py-2.5 bg-[var(--ghost-blue)] text-white rounded-xl text-sm font-bold flex items-center gap-2 hover:brightness-110 transition-all shadow-lg shadow-[var(--ghost-blue)]/20"
                        >
                          <span>Appliquer</span>
                          <ArrowRight size={16} />
                        </button>
                      </div>
                    </div>
                  </motion.div>
                </div>
              ) : (
                filteredSuggestions.length > 0 && (
                  <div className="p-2 space-y-6">
                    {Array.from(new Set(filteredSuggestions.map(s => s.category))).map(category => (
                      <div key={category}>
                        <div className="text-[11px] font-bold uppercase tracking-[0.15em] mb-3 opacity-40 px-4 flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            {category === 'Applications' && <Box size={12} />}
                            {category === 'Actions' && <Zap size={12} />}
                            {category === 'Recent' && <History size={12} />}
                            {category === 'Note' && <FileText size={12} />}
                            {category === 'System' && <Settings size={12} />}
                            {category}
                          </div>
                          {category === 'Recent' && (
                            <button 
                              onClick={(e) => { e.stopPropagation(); searchService.clearHistory(); }}
                              className="hover:text-[var(--ghost-blue)] transition-colors lowercase tracking-normal font-normal opacity-60 hover:opacity-100"
                            >
                              Effacer
                            </button>
                          )}
                        </div>
                        <div className="space-y-0.5">
                          {filteredSuggestions.filter(s => s.category === category).map((s: any) => {
                            const index = filteredSuggestions.indexOf(s);
                            return (
                              <SuggestionItem 
                                key={s.id}
                                icon={s.icon} 
                                label={s.label} 
                                category={s.category}
                                excerpt={s.excerpt}
                                shortcut={s.shortcut}
                                isSelected={index === selectedIndex}
                                onClick={() => {
                                  s.onClick();
                                  onClose();
                                }} 
                              />
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                )
              )}
            </div>
            
            <div className="p-4 bg-black/20 border-t border-white/5 flex items-center justify-between text-[11px] text-[var(--text-muted)] font-medium">
              <div className="flex gap-5">
                <span className="flex items-center gap-1.5"><kbd className="bg-white/5 px-1.5 py-0.5 rounded border border-white/10 text-[9px]">↑↓</kbd> Naviguer</span>
                <span className="flex items-center gap-1.5"><kbd className="bg-white/5 px-1.5 py-0.5 rounded border border-white/10 text-[9px]">↵</kbd> Ouvrir</span>
              </div>
              <div className="flex items-center gap-2 opacity-60">
                <Zap size={12} className="text-[var(--ghost-blue)]" />
                <span className="tracking-widest uppercase text-[9px]">Ghost OS Intelligence</span>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

const SuggestionItem: React.FC<{ icon: React.ReactNode; label: string; category?: string; excerpt?: string; shortcut?: string; isSelected?: boolean; onClick?: () => void }> = ({ icon, label, category, excerpt, shortcut, isSelected, onClick }) => (
  <div 
    onClick={onClick}
    className={`flex items-center gap-4 px-4 py-3 rounded-xl cursor-pointer transition-all duration-150 ${isSelected ? 'bg-white/10 ghost-shadow-sm' : 'hover:bg-white/5'}`}
    role="option"
    aria-selected={isSelected}
    tabIndex={isSelected ? 0 : -1}
  >
    <div className={`transition-colors ${isSelected ? 'text-[var(--ghost-blue)]' : 'text-[var(--text-muted)]'}`}>{icon}</div>
    <div className="flex-1 min-w-0">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[15px] font-normal truncate">{label}</span>
        <div className="flex items-center gap-2 shrink-0">
          {shortcut && <kbd className="text-[9px] font-bold bg-white/5 px-1.5 py-0.5 rounded border border-white/10 opacity-40">{shortcut}</kbd>}
          {category && <span className="text-[10px] font-bold uppercase tracking-widest opacity-30">{category}</span>}
        </div>
      </div>
      {excerpt && (
        <div className="text-[12px] text-[var(--text-muted)] truncate mt-0.5 opacity-60">
          {excerpt}
        </div>
      )}
    </div>
  </div>
);
