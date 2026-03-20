import React, { useState, useEffect, useCallback } from 'react';
import yaml from 'js-yaml';
import { Search, Plus, Trash2, Edit3, FileText, Mail, List, Table, Settings, Terminal, Calendar, Layout, MessageSquare, Code, BarChart, FileSearch, SplitSquareVertical, ChevronRight, CheckCircle2, Circle, Send, ArrowRight, AlertCircle, Sparkles, Wand2, Type, Languages, FileJson } from 'lucide-react';
import { GhostAtomRegistry } from '../core/GhostAtomRegistry';
import { NotesAtom } from '../core/NotesAtom';
import { SignalBus } from '../core/SignalBus';
import { MAC_OS, IVE_SPRINGS } from '../config/designTokens';
import { motion, AnimatePresence } from 'motion/react';

interface YamlAppRendererProps {
  yamlContent: string;
}

const SLOT_WHITELIST = [
  'list', 'rich-text-editor', 'terminal-shell', 'chat', 'data-table', 'code-editor', 'chart', 'markdown', 'split-pane', 'file-browser', 'tsx-slot', 'empty'
];

const isComplexLogic = (val: any): boolean => {
  if (typeof val === 'string') {
    return val.split('\n').length > 5;
  }
  if (typeof val === 'object' && val !== null) {
    return Object.values(val).some(v => isComplexLogic(v));
  }
  return false;
};

export const YamlAppRenderer: React.FC<YamlAppRendererProps> = ({ yamlContent }) => {
  const [appConfig, setAppConfig] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const registry = GhostAtomRegistry.getInstance();

  useEffect(() => {
    try {
      const config = yaml.load(yamlContent) as any;
      
      // Sandbox Validation
      if (config.layer && (config.layer < 'L0' || config.layer > 'L4')) {
        throw new Error(`Layer violation: ${config.layer} is out of bounds [L0-L4]`);
      }

      const isUserApp = config.traits?.includes('user-created');
      
      // Check for complex logic in non-user apps
      if (!isUserApp) {
        const hasComplexLogic = Object.values(config.slots || {}).some(slot => isComplexLogic(slot));
        if (hasComplexLogic) {
          throw new Error('Complex conditional logic (>5 lines) detected in YAML slot. This is only allowed in user-created apps. Please refactor into a custom TSX component.');
        }
      }

      setAppConfig(config);
    } catch (e: any) {
      setError(e.message);
    }
  }, [yamlContent]);

  if (error) {
    return (
      <div className="p-8 text-red-500 font-mono text-xs h-full flex flex-col justify-center items-center gap-4">
        <div className="w-16 h-16 rounded-full bg-red-500/10 flex items-center justify-center">
          <AlertCircle size={32} />
        </div>
        <div className="text-center">
          <div className="font-bold mb-2 uppercase tracking-widest">Sandbox Violation / Syntax Error</div>
          <pre className="bg-red-500/10 p-4 rounded-lg border border-red-500/20 max-w-lg overflow-auto">{error}</pre>
        </div>
      </div>
    );
  }

  if (!appConfig) return null;

  const renderSlot = (slot: any) => {
    if (Array.isArray(slot)) {
      return slot.map((s, i) => <div key={i} className="h-full">{renderSlot(s)}</div>);
    }

    if (!SLOT_WHITELIST.includes(slot.type)) {
      return (
        <div className="p-4 text-xs text-red-500 bg-red-500/5 border border-red-500/20 rounded-lg m-4 flex items-center gap-2">
          <AlertCircle size={14} />
          <span>Slot type "{slot.type}" is not authorized in this sandbox.</span>
        </div>
      );
    }

    const isUserApp = appConfig.traits?.includes('user-created');
    if (slot.type === 'tsx-slot' && !isUserApp) {
      return (
        <div className="p-4 text-xs text-red-500 bg-red-500/5 border border-red-500/20 rounded-lg m-4 flex items-center gap-2">
          <AlertCircle size={14} />
          <span>Custom TSX components (tsx-slot) are only allowed in user-created apps.</span>
        </div>
      );
    }

    switch (slot.type) {
      case 'list':
        return <ListSlot config={slot} />;
      case 'rich-text-editor':
        return <RichTextSlot config={slot} />;
      case 'terminal-shell':
        return <TerminalShellSlot config={slot} />;
      case 'chat':
        return <ChatSlot config={slot} />;
      case 'data-table':
        return <DataTableSlot config={slot} />;
      case 'code-editor':
        return <CodeEditorSlot config={slot} />;
      case 'file-browser':
        return <FileBrowserSlot config={slot} />;
      default:
        return <div className="p-4 text-xs text-[var(--text-muted)] italic">Slot type "{slot.type}" not implemented</div>;
    }
  };

  const renderLayout = () => {
    const { layout } = appConfig.anatomy || { layout: 'single-pane' };

    if (layout === 'split-pane') {
      const { sidebar, main } = appConfig.slots;
      return (
        <div className="flex h-full overflow-hidden">
          <div className="w-[200px] border-r border-black/5 bg-black/[0.02] backdrop-blur-xl overflow-y-auto flex-shrink-0">
            {renderSlot(sidebar)}
          </div>
          <div className="flex-1 bg-white/[0.02] overflow-hidden">
            {renderSlot(main)}
          </div>
        </div>
      );
    }

    if (layout === 'single-pane') {
      const { main } = appConfig.slots;
      return (
        <div className="h-full bg-[var(--background)]/10 overflow-hidden">
          {renderSlot(main)}
        </div>
      );
    }

    return <div className="p-4">Layout {layout} not implemented</div>;
  };

  return (
    <div className="h-full flex flex-col overflow-hidden">
      {renderLayout()}
    </div>
  );
};

// --- Slot Components ---

const ListSlot: React.FC<{ config: any }> = ({ config }) => {
  const registry = GhostAtomRegistry.getInstance();
  const [state, setState] = useState<any>({});
  
  // Try to find a service that provides this data
  const service = registry.getAll().find(a => a.traits.includes('data-provider') && a.getUIState()?.hasOwnProperty(config.bind));

  useEffect(() => {
    if (service) {
      const update = () => setState(service.getUIState());
      update();
      return service.onChange(update);
    }
  }, [service, config.bind]);

  const items = state[config.bind] || [];
  const selectedId = state.selectedNoteId;

  const handleSelect = (id: string) => {
    if (service && (service as any).selectNote) {
      (service as any).selectNote(id);
    }
  };

  const handleCreate = () => {
    if (service && (service as any).createNote) {
      (service as any).createNote();
    }
  };

  return (
    <div className="p-2 flex flex-col gap-1 h-full">
      <div className="p-2 flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] opacity-50">
        <span>{config.bind}</span>
        <div className="flex gap-1">
          {config.actions?.includes('create') && (
            <button onClick={handleCreate} className="hover:text-[var(--ghost-blue)] transition-colors">
              <Plus size={12} />
            </button>
          )}
        </div>
      </div>
      <div className="flex flex-col gap-0.5 overflow-y-auto">
        {items.map((item: any, i: number) => {
          const id = typeof item === 'string' ? item : item.id || i.toString();
          const label = typeof item === 'string' ? item : item.title || item.label || item.name || id;
          const isSelected = selectedId === id;

          return (
            <div 
              key={id} 
              onClick={() => handleSelect(id)}
              className={`px-2 py-1.5 rounded-md text-[13px] flex items-center gap-2 cursor-pointer transition-all ${
                isSelected 
                  ? 'bg-[var(--ghost-blue)] text-white font-medium shadow-sm' 
                  : 'hover:bg-black/5 text-[var(--text-primary)]'
              }`}
            >
              <FileText size={14} className={isSelected ? 'text-white' : 'text-[var(--text-muted)]'} />
              <span className="truncate">{label}</span>
            </div>
          );
        })}
        {items.length === 0 && (
          <div className="p-4 text-center text-[10px] text-[var(--text-muted)] italic opacity-50">
            Aucun élément
          </div>
        )}
      </div>
    </div>
  );
};

const RichTextSlot: React.FC<{ config: any }> = ({ config }) => {
  const registry = GhostAtomRegistry.getInstance();
  const [state, setState] = useState<any>({});
  const [isAiActive, setIsAiActive] = useState(false);
  const [aiMenuOpen, setAiMenuOpen] = useState(false);
  
  const service = registry.getAll().find(a => a.traits.includes('data-provider') && a.getUIState()?.hasOwnProperty('selectedNote'));

  useEffect(() => {
    if (service) {
      const update = () => setState(service.getUIState());
      update();
      return service.onChange(update);
    }
  }, [service]);

  const note = state.selectedNote;

  const handleInput = (e: React.FormEvent<HTMLDivElement>) => {
    if (service && (service as any).updateNoteContent) {
      (service as any).updateNoteContent(e.currentTarget.innerText);
    }
  };

  const triggerAi = (action: string) => {
    setIsAiActive(true);
    setAiMenuOpen(false);
    // Simulate AI processing
    setTimeout(() => {
      setIsAiActive(false);
      SignalBus.getInstance().emit({ 
        type: 'ghost:notification', 
        source: 'ai-writing-tools', 
        payload: { type: 'success', message: `Note ${action === 'summarize' ? 'résumée' : 'réécrite'} avec succès.` } 
      });
    }, 2000);
  };

  if (!note) {
    return (
      <div className="h-full flex items-center justify-center text-[var(--text-muted)] opacity-50 italic text-xs">
        Sélectionnez une note pour l'éditer
      </div>
    );
  }

  return (
    <div className={`h-full flex flex-col overflow-hidden transition-all duration-700 ${isAiActive ? 'ai-processing-glow' : ''}`}>
      <div className="h-10 border-b border-black/5 flex items-center justify-between px-4 flex-shrink-0 bg-white/5">
        <div className="flex items-center gap-1 overflow-x-auto">
          {config.toolbar?.map((tool: string, i: number) => (
            <button key={i} className="px-2 py-1 rounded hover:bg-black/5 text-[11px] font-medium text-[var(--text-muted)] transition-colors">
              {tool === 'ai-assist' ? <Sparkles size={14} className="text-[var(--ghost-blue)]" /> : tool}
            </button>
          ))}
        </div>
        
        <div className="relative">
          <button 
            onClick={() => setAiMenuOpen(!aiMenuOpen)}
            className="flex items-center gap-1.5 px-2 py-1 rounded-md hover:bg-black/5 text-[11px] font-bold text-[var(--ghost-blue)] transition-all"
          >
            <Wand2 size={14} />
            <span>Writing Tools</span>
          </button>
          
          <AnimatePresence>
            {aiMenuOpen && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 5 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 5 }}
                className="absolute top-full right-0 mt-1 w-48 glass-ultraThick rounded-xl border border-white/10 shadow-2xl z-50 p-1"
              >
                <div className="px-2 py-1.5 text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-widest border-b border-white/5 mb-1">Apple Intelligence</div>
                <AiMenuItem icon={<Type size={14} />} label="Réécrire" onClick={() => triggerAi('rewrite')} />
                <AiMenuItem icon={<FileJson size={14} />} label="Résumer" onClick={() => triggerAi('summarize')} />
                <AiMenuItem icon={<Languages size={14} />} label="Traduire" onClick={() => triggerAi('translate')} />
                <div className="h-px bg-white/5 my-1" />
                <AiMenuItem icon={<Sparkles size={14} />} label="Corriger" onClick={() => triggerAi('proofread')} />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
      <div 
        className="flex-1 p-12 font-sans text-[15px] leading-relaxed text-[var(--text-primary)] outline-none overflow-y-auto max-w-2xl mx-auto w-full" 
        contentEditable 
        onInput={handleInput} 
        spellCheck={false}
        suppressContentEditableWarning={true}
      >
        <h1 className="text-3xl font-bold mb-8 tracking-tight">{note.title}</h1>
        <div className="whitespace-pre-wrap opacity-90">{note.content}</div>
      </div>
    </div>
  );
};

const AiMenuItem: React.FC<{ icon: React.ReactNode; label: string; onClick: () => void }> = ({ icon, label, onClick }) => (
  <button 
    onClick={onClick}
    className="w-full flex items-center gap-2.5 px-2 py-1.5 hover:bg-[var(--ghost-blue)] hover:text-white rounded-lg transition-all text-left text-[13px]"
  >
    <div className="opacity-70">{icon}</div>
    <span>{label}</span>
  </button>
);

const ChatSlot: React.FC<{ config: any }> = ({ config }) => {
  const [messages, setMessages] = useState<any[]>([]);
  const [input, setInput] = useState('');

  const handleSend = () => {
    if (!input.trim()) return;
    setMessages([...messages, { role: 'user', content: input }]);
    setInput('');
    // Mock AI response
    setTimeout(() => {
      setMessages(prev => [...prev, { role: 'assistant', content: `Je suis l'assistant Ghost OS. Vous avez dit : "${input}"` }]);
    }, 1000);
  };

  return (
    <div className="h-full flex flex-col overflow-hidden">
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[80%] p-3 rounded-2xl text-sm ${
              m.role === 'user' 
                ? 'bg-[var(--ghost-blue)] text-white rounded-tr-none' 
                : 'bg-[var(--surface)] border border-[var(--border)]/30 text-[var(--text-primary)] rounded-tl-none'
            }`}>
              {m.content}
            </div>
          </div>
        ))}
        {messages.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center text-[var(--text-muted)] opacity-50 gap-2">
            <MessageSquare size={32} strokeWidth={1} />
            <div className="text-xs font-bold uppercase tracking-widest">Nouvelle Conversation</div>
          </div>
        )}
      </div>
      <div className="p-4 border-t border-[var(--border)]/30 bg-[var(--surface)]/30">
        <div className="relative">
          <input 
            type="text" 
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            placeholder="Écrivez un message..."
            className="w-full bg-[var(--background)] border border-[var(--border)]/30 rounded-xl py-3 pl-4 pr-12 text-sm outline-none focus:border-[var(--ghost-blue)]/50 transition-all"
          />
          <button 
            onClick={handleSend}
            className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg bg-[var(--ghost-blue)] text-white flex items-center justify-center hover:opacity-90 transition-opacity"
          >
            <Send size={14} />
          </button>
        </div>
      </div>
    </div>
  );
};

const DataTableSlot: React.FC<{ config: any }> = ({ config }) => {
  const registry = GhostAtomRegistry.getInstance();
  const [data, setData] = useState<any[]>([]);
  const [columns, setColumns] = useState<string[]>([]);

  // Try to find a service that provides this data
  const service = registry.getAll().find(a => a.traits.includes('data-provider') && a.getUIState()?.hasOwnProperty(config.bind));

  useEffect(() => {
    if (service) {
      const update = () => {
        const state = service.getUIState();
        const items = state[config.bind] || [];
        setData(items);
        if (items.length > 0) {
          setColumns(Object.keys(items[0]));
        }
      };
      update();
      return service.onChange(update);
    } else if (config.bind === 'atoms') {
      // Default fallback to registry atoms if bind is 'atoms'
      const update = () => {
        const allAtoms = registry.getAll().map(a => a.toSnapshot());
        setData(allAtoms);
        setColumns(['id', 'label', 'category', 'status', 'fitness']);
      };
      update();
      const unsubscribes = registry.getAll().map(a => a.onChange(update));
      return () => unsubscribes.forEach(u => u());
    }
  }, [service, config.bind]);

  return (
    <div className="h-full overflow-auto bg-[var(--surface)]/10">
      <table className="w-full text-left border-collapse min-w-[600px]">
        <thead>
          <tr className="border-b border-[var(--border)]/30 bg-[var(--surface)]/50 sticky top-0 z-10">
            {columns.map(col => (
              <th key={col} className="p-3 text-[10px] font-bold uppercase tracking-widest text-[var(--text-muted)]">
                {col}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((item, i) => (
            <tr key={item.id || i} className="border-b border-[var(--border)]/10 hover:bg-[var(--text-primary)]/5 transition-colors">
              {columns.map(col => (
                <td key={col} className="p-3 text-xs">
                  {col === 'fitness' && typeof item[col] === 'number' ? (
                    <div className="flex items-center gap-2">
                      <div className="w-12 h-1.5 bg-[var(--border)]/20 rounded-full overflow-hidden">
                        <div 
                          className="h-full" 
                          style={{ 
                            width: `${item[col] * 100}%`,
                            backgroundColor: item[col] > 0.7 ? 'var(--bio-green)' : item[col] > 0.4 ? 'var(--amber)' : 'var(--alert-coral)'
                          }} 
                        />
                      </div>
                      <span className="font-mono" style={{ color: item[col] > 0.7 ? 'var(--bio-green)' : item[col] > 0.4 ? 'var(--amber)' : 'var(--alert-coral)' }}>
                        {item[col].toFixed(2)}
                      </span>
                    </div>
                  ) : col === 'status' ? (
                    <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase ${
                      item[col] === 'ACTIVE' ? 'bg-[var(--bio-green)]/10 text-[var(--bio-green)]' :
                      item[col] === 'SUSPENDED' ? 'bg-[var(--amber)]/10 text-[var(--amber)]' :
                      'bg-[var(--text-muted)]/10 text-[var(--text-muted)]'
                    }`}>
                      {item[col]}
                    </span>
                  ) : (
                    <span className={col === 'id' ? 'font-mono text-[var(--text-muted)]' : 'text-[var(--text-primary)]'}>
                      {String(item[col])}
                    </span>
                  )}
                </td>
              ))}
            </tr>
          ))}
          {data.length === 0 && (
            <tr>
              <td colSpan={columns.length || 1} className="p-8 text-center text-[10px] text-[var(--text-muted)] italic opacity-50">
                Aucune donnée à afficher pour "{config.bind}"
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
};

const CodeEditorSlot: React.FC<{ config: any }> = ({ config }) => {
  const [code, setCode] = useState('// Ghost OS Code Editor\n\nconsole.log("Hello Atomic World");');
  
  return (
    <div className="h-full bg-[#1e1e2e] p-4 font-mono text-[13px] text-[#cdd6f4] overflow-auto flex flex-col">
      <div className="flex items-center justify-between mb-4 border-b border-white/10 pb-2">
        <div className="flex items-center gap-2">
          <Code size={14} className="text-[var(--phantom-purple)]" />
          <span className="text-xs font-bold uppercase tracking-widest opacity-50">{config.bind || 'Editor'}</span>
        </div>
        <button className="px-2 py-1 bg-white/5 hover:bg-white/10 rounded text-[10px] font-bold uppercase transition-colors">Run</button>
      </div>
      <textarea 
        value={code}
        onChange={(e) => setCode(e.target.value)}
        spellCheck={false}
        className="flex-1 bg-transparent border-none outline-none resize-none leading-relaxed"
      />
    </div>
  );
};

const TerminalShellSlot: React.FC<{ config: any }> = ({ config }) => {
  const registry = GhostAtomRegistry.getInstance();
  const [state, setState] = useState<any>({});
  const [input, setInput] = useState('');
  const [output, setOutput] = useState<string[]>([]);
  
  const service = registry.getAll().find(a => a.traits.includes('shell') && a.getUIState()?.hasOwnProperty('session'));

  useEffect(() => {
    if (service) {
      const update = () => setState(service.getUIState());
      update();
      return service.onChange(update);
    }
  }, [service]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && input.trim()) {
      const result = (service as any).executeCommand(input);
      setOutput(prev => [...prev, `rachid@ghost-os ~ $ ${input}`, result]);
      setInput('');
    }
  };

  return (
    <div className="h-full bg-[#0a0a0f] p-4 font-mono text-[13px] text-[var(--text-primary)] overflow-auto flex flex-col">
      <div className="text-[var(--ghost-blue)] font-bold mb-1">Ghost OS v15 Atomic Kernel [Shell: {config.bind}]</div>
      <div className="text-[var(--text-muted)] text-[11px] mb-4">Session started: {new Date().toLocaleString()}</div>
      
      <div className="flex-1 overflow-y-auto space-y-1 mb-4">
        {output.map((line, i) => (
          <div key={i} className={line.startsWith('rachid@ghost-os') ? 'text-[var(--text-primary)]' : 'text-[var(--text-muted)] pl-4 border-l border-white/5 ml-2 my-1 whitespace-pre-wrap'}>
            {line.startsWith('rachid@ghost-os') ? (
              <div className="flex gap-2">
                <span className="text-[var(--bio-green)]">rachid@ghost-os</span>
                <span className="text-[var(--text-muted)]">~</span>
                <span className="text-[var(--phantom-purple)]">$</span>
                <span>{line.split('$ ')[1]}</span>
              </div>
            ) : line}
          </div>
        ))}
        {output.length === 0 && (
          <div className="text-[var(--text-muted)] opacity-50 italic">Tapez 'help' pour commencer...</div>
        )}
      </div>

      <div className="flex gap-2 items-center flex-shrink-0">
        <span className="text-[var(--bio-green)]">rachid@ghost-os</span>
        <span className="text-[var(--text-muted)]">~</span>
        <span className="text-[var(--phantom-purple)]">$</span>
        <input 
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          autoFocus
          className="flex-1 bg-transparent border-none outline-none text-[var(--text-primary)]"
        />
      </div>
    </div>
  );
};

const FileBrowserSlot: React.FC<{ config: any }> = ({ config }) => {
  const registry = GhostAtomRegistry.getInstance();
  const [state, setState] = useState<any>({});
  
  const service = registry.getAll().find(a => a.traits.includes('file-system') && a.getUIState()?.hasOwnProperty('files'));

  useEffect(() => {
    if (service) {
      const update = () => setState(service.getUIState());
      update();
      return service.onChange(update);
    }
  }, [service]);

  const files = state.files || [];
  const path = state.path || '/';

  return (
    <div className="h-full flex flex-col overflow-hidden bg-[var(--background)]/30">
      <div className="p-2 border-b border-[var(--border)]/30 flex items-center gap-2 bg-[var(--surface)]/50">
        <div className="flex gap-1">
          <button className="p-1 hover:bg-[var(--text-primary)]/5 rounded text-[var(--text-muted)]"><ChevronRight size={14} className="rotate-180" /></button>
          <button className="p-1 hover:bg-[var(--text-primary)]/5 rounded text-[var(--text-muted)]"><ChevronRight size={14} /></button>
        </div>
        <div className="flex-1 bg-[var(--background)]/50 border border-[var(--border)]/30 rounded px-2 py-1 text-[10px] font-mono text-[var(--text-muted)]">
          {path}
        </div>
        <div className="relative">
          <Search size={12} className="absolute left-2 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
          <input type="text" placeholder="Rechercher..." className="bg-[var(--background)]/50 border border-[var(--border)]/30 rounded pl-7 pr-2 py-1 text-[10px] outline-none w-32" />
        </div>
      </div>
      <div className="flex-1 overflow-auto p-2">
        <div className="grid grid-cols-[repeat(auto-fill,minmax(80px,1fr))] gap-2">
          {files.map((file: any, i: number) => (
            <div key={i} className="flex flex-col items-center gap-1 p-2 rounded-xl hover:bg-[var(--text-primary)]/5 cursor-pointer group transition-all">
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${file.type === 'directory' ? 'text-[var(--ghost-blue)]' : 'text-[var(--text-muted)]'}`}>
                {file.type === 'directory' ? <Layout size={32} /> : <FileText size={32} />}
              </div>
              <span className="text-[10px] text-center truncate w-full font-medium">{file.name}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

const SplitPaneSlot: React.FC<{ config: any; renderSlot: any }> = ({ config, renderSlot }) => (
  <div className="flex h-full overflow-hidden">
    <div className="w-[240px] border-r border-[var(--border)]/30 bg-[var(--surface)]/30 overflow-y-auto flex-shrink-0">
      {renderSlot(config.sidebar)}
    </div>
    <div className="flex-1 overflow-hidden">
      {renderSlot(config.main)}
    </div>
  </div>
);
