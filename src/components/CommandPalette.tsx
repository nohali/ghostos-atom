import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Search, Command, Terminal, FileText, Settings, Eye, Activity, Zap, Heart, Milestone, Moon, Sliders, LogOut, LayoutGrid, Trash2, Calculator, Calendar, CloudSun, Globe } from 'lucide-react';
import { WindowManager } from '../core/WindowManager';
import { GhostAtomRegistry } from '../core/GhostAtomRegistry';
import { ReflexEngine } from '../core/ReflexEngine';
import { ClipboardService } from '../core/ClipboardService';
import { AuthGateway } from '../core/AuthGateway';
import { SignalBus } from '../core/SignalBus';

interface CommandItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  category: string;
  action: () => void;
}

export const CommandPalette: React.FC<{ isOpen: boolean; onClose: () => void }> = ({ isOpen, onClose }) => {
  const [search, setSearch] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const windowManager = WindowManager.getInstance();
  const registry = GhostAtomRegistry.getInstance();

  const commands: CommandItem[] = [
    { id: 'open-notes', label: 'Ouvrir Notes', icon: <FileText size={16} />, category: 'Applications', action: () => windowManager.openApp('notes-app', 'Notes') },
    { id: 'open-mail', label: 'Ouvrir Mail', icon: <Terminal size={16} />, category: 'Applications', action: () => windowManager.openApp('mail-app', 'Mail') },
    { id: 'open-finder', label: 'Ouvrir Finder', icon: <Search size={16} />, category: 'Applications', action: () => windowManager.openApp('finder-app', 'Finder') },
    { id: 'open-trash', label: 'Ouvrir Corbeille', icon: <Trash2 size={16} />, category: 'Applications', action: () => windowManager.openApp('trash-app', 'Corbeille') },
    { id: 'open-launchpad', label: 'Ouvrir Launchpad', icon: <LayoutGrid size={16} />, category: 'Applications', action: () => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'F4' })) },
    { id: 'open-terminal', label: 'Ouvrir Terminal', icon: <Terminal size={16} />, category: 'Applications', action: () => windowManager.openApp('terminal-app', 'Terminal') },
    { id: 'open-settings', label: 'Ouvrir Paramètres', icon: <Settings size={16} />, category: 'Applications', action: () => windowManager.openApp('settings-app', 'Paramètres') },
    { id: 'open-calculator', label: 'Ouvrir Calculette', icon: <Calculator size={16} />, category: 'Applications', action: () => windowManager.openApp('calculator-app', 'Calculette') },
    { id: 'open-calendar', label: 'Ouvrir Calendrier', icon: <Calendar size={16} />, category: 'Applications', action: () => windowManager.openApp('calendar-app', 'Calendrier') },
    { id: 'open-weather', label: 'Ouvrir Météo', icon: <CloudSun size={16} />, category: 'Applications', action: () => windowManager.openApp('weather-app', 'Météo') },
    { id: 'open-browser', label: 'Ouvrir Navigateur', icon: <Globe size={16} />, category: 'Applications', action: () => windowManager.openApp('browser-app', 'Navigateur') },
    { id: 'open-observatory', label: 'Ouvrir Observatory', icon: <Eye size={16} />, category: 'Applications', action: () => windowManager.openApp('observatory-app', 'Observatory') },
    { id: 'open-roadmap', label: 'Ouvrir Roadmap', icon: <Milestone size={16} />, category: 'Applications', action: () => windowManager.openApp('roadmap-app', 'Roadmap') },
    { id: 'sys-purge', label: 'Optimisation Reflex (Purge)', icon: <Activity size={16} />, category: 'Système', action: () => ReflexEngine.getInstance().purge() },
    { id: 'sys-clipboard', label: 'Historique Presse-papier', icon: <Sliders size={16} />, category: 'Système', action: () => {
      const history = ClipboardService.getInstance().getHistory();
      console.log('Clipboard History:', history);
    }},
    { id: 'sys-focus', label: 'Basculer Mode Focus', icon: <Moon size={16} />, category: 'Système', action: () => SignalBus.getInstance().emit({ type: 'focus:toggle', source: 'command-palette', payload: true }) },
    { id: 'sys-restart', label: 'Redémarrer le système', icon: <Zap size={16} />, category: 'Système', action: () => window.location.reload() },
    { id: 'sys-logout', label: 'Déconnexion', icon: <LogOut size={16} />, category: 'Système', action: () => AuthGateway.getInstance().logout() },
  ];

  // Add atoms to commands
  const atomCommands = registry.getAll().map(atom => ({
    id: `atom-${atom.id}`,
    label: `Inspecter Atom: ${atom.label}`,
    icon: <Zap size={16} />,
    category: 'Atoms',
    action: () => {
      windowManager.openApp('observatory-app', 'Observatory');
      // In a real app, we'd pass the atom ID to focus it in Observatory
    }
  }));

  const allCommands = [...commands, ...atomCommands];

  const filteredCommands = allCommands.filter(cmd => 
    cmd.label.toLowerCase().includes(search.toLowerCase()) ||
    cmd.category.toLowerCase().includes(search.toLowerCase())
  );

  useEffect(() => {
    if (isOpen) {
      setSearch('');
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [isOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex(prev => (prev + 1) % filteredCommands.length);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex(prev => (prev - 1 + filteredCommands.length) % filteredCommands.length);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (filteredCommands[selectedIndex]) {
          filteredCommands[selectedIndex].action();
          onClose();
        }
      } else if (e.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, filteredCommands, selectedIndex, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[1000] flex items-start justify-center pt-[15vh] p-4">
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={onClose}
          />
          
          <motion.div
            initial={{ scale: 0.95, opacity: 0, y: -20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: -20 }}
            className="w-full max-w-2xl glass rounded-2xl border border-white/10 ghost-shadow-lg overflow-hidden flex flex-col z-10"
          >
            <div className="p-4 border-b border-white/5 flex items-center gap-3 bg-white/5">
              <Command size={20} className="text-[var(--ghost-blue)]" />
              <input 
                ref={inputRef}
                type="text" 
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tapez une commande ou recherchez..."
                className="flex-1 bg-transparent border-none outline-none text-lg text-white placeholder:text-white/20"
              />
              <div className="px-2 py-1 rounded bg-white/5 border border-white/10 text-[10px] font-bold text-white/40">ESC</div>
            </div>

            <div className="max-h-[60vh] overflow-y-auto p-2">
              {filteredCommands.length > 0 ? (
                <div className="space-y-4">
                  {Array.from(new Set(filteredCommands.map(c => c.category))).map(category => (
                    <div key={category} className="space-y-1">
                      <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-white/30">{category}</div>
                      {filteredCommands.filter(c => c.category === category).map((cmd) => {
                        const index = filteredCommands.indexOf(cmd);
                        const isSelected = index === selectedIndex;
                        return (
                          <button
                            key={cmd.id}
                            onClick={() => {
                              cmd.action();
                              onClose();
                            }}
                            onMouseEnter={() => setSelectedIndex(index)}
                            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all text-left ${
                              isSelected ? 'bg-[var(--ghost-blue)] text-white' : 'hover:bg-white/5 text-white/70'
                            }`}
                          >
                            <div className={`${isSelected ? 'text-white' : 'text-[var(--ghost-blue)]'}`}>{cmd.icon}</div>
                            <span className="flex-1 text-sm font-medium">{cmd.label}</span>
                            {isSelected && <div className="text-[10px] font-bold opacity-50">ENTER</div>}
                          </button>
                        );
                      })}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-8 text-center text-white/30">
                  <Search size={32} className="mx-auto mb-3 opacity-20" />
                  <p>Aucun résultat pour "{search}"</p>
                </div>
              )}
            </div>

            <div className="p-3 border-t border-white/5 bg-black/20 flex items-center justify-between text-[10px] font-bold text-white/30 uppercase tracking-widest">
              <div className="flex gap-4">
                <span className="flex items-center gap-1"><ChevronDown size={10} /> <ChevronUp size={10} /> Naviguer</span>
                <span className="flex items-center gap-1">ENTER Sélectionner</span>
              </div>
              <span>Ghost OS v15 Atomic</span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

const ChevronUp = ({ size }: { size: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m18 15-6-6-6 6"/></svg>
);

const ChevronDown = ({ size }: { size: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6"/></svg>
);
