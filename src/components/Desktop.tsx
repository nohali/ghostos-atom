import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Window } from './Window';
import { WindowManager, WindowState } from '../core/WindowManager';
import { YamlAppRenderer } from './YamlAppRenderer';
import { FileText, Mail, Terminal, Settings, Activity, Search, Command, Eye, Layout, ChevronRight, Trash2, Folder } from 'lucide-react';

import { NotesApp } from './NotesApp';
import { MailApp } from './MailApp';
import { TerminalApp } from './TerminalApp';
import { SystemPreferences } from './SystemPreferences';
import { Observatory } from './Observatory';
import { RoadmapApp } from './RoadmapApp';
import { FinderApp } from './FinderApp';
import { TrashApp } from './TrashApp';
import { CalculatorApp } from './CalculatorApp';
import { CalendarApp } from './CalendarApp';
import { WeatherApp } from './WeatherApp';
import { BrowserApp } from './BrowserApp';
import { Milestone, Calculator, Calendar, CloudSun, Globe } from 'lucide-react';
import { TrashAtom } from '../core/TrashAtom';

export const Desktop: React.FC = () => {
  const [windows, setWindows] = useState<WindowState[]>([]);
  const [showStageManager, setShowStageManager] = useState(true);
  const [quickLookItem, setQuickLookItem] = useState<any>(null);
  const [contextMenu, setContextMenu] = useState<{ x: number, y: number, type?: 'desktop' | 'icon', appId?: string, title?: string, customId?: string } | null>(null);
  const [customIcons, setCustomIcons] = useState<{ id: string, label: string, type: 'folder' | 'file' }[]>([]);
  const [selectedIcon, setSelectedIcon] = useState<string | null>(null);
  const windowManager = WindowManager.getInstance();

  useEffect(() => {
    const unsubscribe = windowManager.onChange(() => {
      setWindows(windowManager.getWindows());
    });
    setWindows(windowManager.getWindows());

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !quickLookItem) {
        if (selectedIcon) {
          e.preventDefault();
          const custom = customIcons.find(c => c.id === selectedIcon);
          if (custom) {
            setQuickLookItem({ title: custom.label, appId: custom.type === 'folder' ? 'finder-app' : 'notes-app', type: 'icon' });
          } else {
            setQuickLookItem({ title: selectedIcon, appId: selectedIcon, type: 'icon' });
          }
        } else {
          // Find focused window
          const activeWin = windowManager.getWindows().reverse().find(w => !w.isMinimized);
          if (activeWin) {
            e.preventDefault();
            setQuickLookItem({
              title: activeWin.title,
              appId: activeWin.appId,
              type: 'window'
            });
          }
        }
      } else if (e.code === 'Escape' || e.code === 'Space') {
        setQuickLookItem(null);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      unsubscribe();
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [quickLookItem, selectedIcon, customIcons]);

  const getIcon = (appId: string) => {
    switch (appId) {
      case 'notes-app': return <FileText size={16} />;
      case 'mail-app': return <Mail size={16} />;
      case 'terminal-app': return <Terminal size={16} />;
      case 'settings-app': return <Settings size={16} />;
      case 'observatory-app': return <Eye size={16} />;
      case 'roadmap-app': return <Milestone size={16} />;
      case 'finder-app': return <Search size={16} />;
      case 'trash-app': return <Trash2 size={16} />;
      case 'calculator-app': return <Calculator size={16} />;
      case 'calendar-app': return <Calendar size={16} />;
      case 'weather-app': return <CloudSun size={16} />;
      case 'browser-app': return <Globe size={16} />;
      default: return <FileText size={16} />;
    }
  };

  const activeWindow = windows.find(w => !w.isMinimized && w.zIndex === Math.max(...windows.map(win => win.zIndex)));
  const otherWindows = windows.filter(w => w.id !== activeWindow?.id);

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    setContextMenu({ x: e.clientX, y: e.clientY, type: 'desktop' });
  };

  const handleIconContextMenu = (e: React.MouseEvent, appId: string, title: string) => {
    e.preventDefault();
    e.stopPropagation();
    setContextMenu({ x: e.clientX, y: e.clientY, type: 'icon', appId, title });
  };

  const closeContextMenu = () => {
    if (contextMenu) setContextMenu(null);
  };

  return (
    <main className="flex-1 relative overflow-hidden flex" onContextMenu={handleContextMenu} onClick={closeContextMenu}>
      {/* Stage Manager Sidebar */}
      <AnimatePresence>
        {showStageManager && otherWindows.length > 0 && (
          <motion.div 
            initial={{ x: -100, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: -100, opacity: 0 }}
            className="w-32 h-full flex flex-col gap-4 p-4 pt-12 z-10 pointer-events-none"
          >
            {otherWindows.map((win) => (
              <motion.div
                key={win.id}
                whileHover={{ scale: 1.05, x: 10 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => windowManager.focusWindow(win.id)}
                className="w-24 aspect-[4/3] glass rounded-xl border border-white/10 ghost-shadow-sm cursor-pointer pointer-events-auto overflow-hidden group relative"
              >
                <div className="absolute inset-0 bg-white/5 group-hover:bg-white/10 transition-colors" />
                <div className="absolute top-2 left-2 w-6 h-6 rounded-lg bg-white/10 flex items-center justify-center text-white/50 group-hover:text-white transition-all">
                  {getIcon(win.appId)}
                </div>
                <div className="absolute bottom-2 left-2 right-2 text-[8px] font-bold text-white/40 truncate group-hover:text-white/80 transition-all">
                  {win.title}
                </div>
              </motion.div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex-1 relative p-4" onClick={() => setSelectedIcon(null)}>
        {/* Desktop Icons */}
        <div className="grid grid-flow-col grid-rows-6 gap-6 w-fit pointer-events-auto">
          <DesktopIcon icon={<FileText />} label="Notes" selected={selectedIcon === 'notes-app'} onSelect={() => setSelectedIcon('notes-app')} onClick={() => windowManager.openApp('notes-app', 'Notes')} onContextMenu={(e) => handleIconContextMenu(e, 'notes-app', 'Notes')} gradientClass="gradient-notes" />
          <DesktopIcon icon={<Mail />} label="Mail" selected={selectedIcon === 'mail-app'} onSelect={() => setSelectedIcon('mail-app')} onClick={() => windowManager.openApp('mail-app', 'Mail')} onContextMenu={(e) => handleIconContextMenu(e, 'mail-app', 'Mail')} gradientClass="gradient-mail" />
          <DesktopIcon icon={<Terminal />} label="Terminal" selected={selectedIcon === 'terminal-app'} onSelect={() => setSelectedIcon('terminal-app')} onClick={() => windowManager.openApp('terminal-app', 'Terminal')} onContextMenu={(e) => handleIconContextMenu(e, 'terminal-app', 'Terminal')} gradientClass="gradient-terminal" />
          <DesktopIcon icon={<Settings />} label="Réglages" selected={selectedIcon === 'settings-app'} onSelect={() => setSelectedIcon('settings-app')} onClick={() => windowManager.openApp('settings-app', 'Réglages')} onContextMenu={(e) => handleIconContextMenu(e, 'settings-app', 'Réglages')} gradientClass="gradient-settings" />
          <DesktopIcon icon={<Eye />} label="Observatory" selected={selectedIcon === 'observatory-app'} onSelect={() => setSelectedIcon('observatory-app')} onClick={() => windowManager.openApp('observatory-app', 'Observatory')} onContextMenu={(e) => handleIconContextMenu(e, 'observatory-app', 'Observatory')} gradientClass="gradient-observatory" />
          <DesktopIcon icon={<Milestone />} label="Roadmap" selected={selectedIcon === 'roadmap-app'} onSelect={() => setSelectedIcon('roadmap-app')} onClick={() => windowManager.openApp('roadmap-app', 'Roadmap')} onContextMenu={(e) => handleIconContextMenu(e, 'roadmap-app', 'Roadmap')} gradientClass="gradient-roadmap" />
          {customIcons.map(icon => (
            <DesktopIcon 
              key={icon.id} 
              icon={icon.type === 'folder' ? <Folder className="text-blue-400" fill="currentColor" /> : <FileText />} 
              label={icon.label} 
              selected={selectedIcon === icon.id}
              onSelect={() => setSelectedIcon(icon.id)}
              onClick={() => windowManager.openApp('finder-app', icon.label)} 
              onContextMenu={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setContextMenu({ x: e.clientX, y: e.clientY, type: 'icon', customId: icon.id, title: icon.label });
              }} 
            />
          ))}
        </div>

        {/* Windows Layer */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="relative w-full h-full pointer-events-auto">
            {windows.map((win) => (
              <Window
                key={win.id}
                id={win.id}
                title={win.title}
                icon={getIcon(win.appId)}
                zIndex={win.zIndex}
                onClose={() => windowManager.closeWindow(win.id)}
                onFocus={() => windowManager.focusWindow(win.id)}
                onMinimize={() => windowManager.minimizeWindow(win.id)}
                position={win.position}
                size={win.size}
                onUpdate={(updates) => windowManager.updateWindow(win.id, updates)}
                isMinimized={win.isMinimized}
                snapMode={win.snapMode}
                onSnap={(mode) => windowManager.snapWindow(win.id, mode)}
              >
                {win.yamlContent ? (
                  <YamlAppRenderer yamlContent={win.yamlContent} />
                ) : win.appId === 'notes-app' ? (
                  <NotesApp />
                ) : win.appId === 'mail-app' ? (
                  <MailApp />
                ) : win.appId === 'terminal-app' ? (
                  <TerminalApp />
                ) : win.appId === 'settings-app' ? (
                  <SystemPreferences />
                ) : win.appId === 'observatory-app' ? (
                  <Observatory />
                ) : win.appId === 'roadmap-app' ? (
                  <RoadmapApp />
                ) : win.appId === 'finder-app' ? (
                  <FinderApp />
                ) : win.appId === 'trash-app' ? (
                  <TrashApp />
                ) : win.appId === 'calculator-app' ? (
                  <CalculatorApp />
                ) : win.appId === 'calendar-app' ? (
                  <CalendarApp />
                ) : win.appId === 'weather-app' ? (
                  <WeatherApp />
                ) : win.appId === 'browser-app' ? (
                  <BrowserApp />
                ) : (
                  <div className="p-8 flex flex-col items-center justify-center h-full text-[var(--text-muted)]">
                    <div className="w-16 h-16 rounded-2xl bg-[var(--text-primary)]/5 flex items-center justify-center mb-4">
                      {getIcon(win.appId)}
                    </div>
                    <div className="text-sm font-bold">{win.title}</div>
                    <div className="text-xs opacity-50">Application en cours de développement...</div>
                  </div>
                )}
              </Window>
            ))}
          </div>
        </div>

        {/* Quick Look Overlay */}
        <AnimatePresence>
          {quickLookItem && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="fixed inset-0 z-[2000] flex items-center justify-center p-8 pointer-events-none"
            >
              <div className="absolute inset-0 bg-black/20 backdrop-blur-md" />
              <div className="w-full max-w-3xl aspect-video glass-ultraThick rounded-[32px] border border-white/20 ghost-shadow-2xl overflow-hidden flex flex-col pointer-events-auto">
                <div className="h-12 flex items-center justify-between px-6 border-b border-white/10">
                  <div className="flex items-center gap-3">
                    <div className="text-[var(--ghost-blue)]">{getIcon(quickLookItem.appId)}</div>
                    <span className="text-sm font-bold">{quickLookItem.title}</span>
                  </div>
                  <div className="text-[10px] font-bold text-white/40 uppercase tracking-widest">Aperçu Rapide</div>
                </div>
                <div className="flex-1 flex flex-col items-center justify-center p-12 text-center">
                  <div className="w-24 h-24 rounded-3xl bg-white/5 flex items-center justify-center mb-6 text-[var(--ghost-blue)]">
                    {React.cloneElement(getIcon(quickLookItem.appId) as React.ReactElement<any>, { size: 48 })}
                  </div>
                  <h2 className="text-2xl font-bold mb-2">{quickLookItem.title}</h2>
                  <p className="text-[var(--text-muted)] max-w-md">
                    Ceci est un aperçu rapide de l'application. Appuyez sur Espace ou Échap pour fermer.
                  </p>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Context Menu */}
        <AnimatePresence>
          {contextMenu && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.1 }}
              className="fixed z-[3000] w-56 glass-ultraThick border border-white/20 rounded-xl shadow-2xl py-1 overflow-hidden"
              style={{ left: contextMenu.x, top: contextMenu.y }}
            >
              {contextMenu.type === 'icon' ? (
                <>
                  <ContextMenuItem label="Ouvrir" onClick={() => {
                    if (contextMenu.appId && contextMenu.title) {
                      windowManager.openApp(contextMenu.appId, contextMenu.title);
                    }
                  }} />
                  <div className="h-px bg-white/10 my-1 mx-2" />
                  <ContextMenuItem label="Obtenir des informations" onClick={() => {}} />
                  <ContextMenuItem label="Renommer" onClick={() => {}} />
                  <div className="h-px bg-white/10 my-1 mx-2" />
                  <ContextMenuItem label="Dupliquer" onClick={() => {}} />
                  <ContextMenuItem label="Créer un alias" onClick={() => {}} />
                  <div className="h-px bg-white/10 my-1 mx-2" />
                  <ContextMenuItem label="Copier" onClick={() => {}} />
                  <div className="h-px bg-white/10 my-1 mx-2" />
                  <div 
                    className="px-3 py-1 text-sm text-red-400 hover:bg-red-500 hover:text-white cursor-default flex justify-between items-center"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (contextMenu.customId) {
                        const iconToRemove = customIcons.find(i => i.id === contextMenu.customId);
                        if (iconToRemove) {
                          TrashAtom.getInstance().addItem({
                            name: iconToRemove.label,
                            type: iconToRemove.type,
                            size: '--',
                            originalPath: `Desktop/${iconToRemove.label}`
                          });
                          setCustomIcons(prev => prev.filter(i => i.id !== contextMenu.customId));
                        }
                      } else if (contextMenu.appId && contextMenu.title) {
                        TrashAtom.getInstance().addItem({
                          name: contextMenu.title,
                          type: 'app',
                          size: '--',
                          originalPath: `Desktop/${contextMenu.title}`
                        });
                      }
                      setContextMenu(null);
                    }}
                  >
                    Placer dans la corbeille
                  </div>
                </>
              ) : (
                <>
                  <ContextMenuItem label="Nouveau dossier" onClick={() => {
                    const newId = Math.random().toString(36).substring(2, 9);
                    setCustomIcons(prev => [...prev, { id: newId, label: `Nouveau dossier ${prev.length > 0 ? prev.length + 1 : ''}`.trim(), type: 'folder' }]);
                    setContextMenu(null);
                  }} />
                  <ContextMenuItem label="Nouveau fichier" onClick={() => {
                    const newId = Math.random().toString(36).substring(2, 9);
                    setCustomIcons(prev => [...prev, { id: newId, label: `Nouveau fichier ${prev.length > 0 ? prev.length + 1 : ''}.txt`.trim(), type: 'file' }]);
                    setContextMenu(null);
                  }} />
                  <div className="h-px bg-white/10 my-1 mx-2" />
                  <ContextMenuItem label="Obtenir des informations" onClick={() => {}} />
                  <ContextMenuItem label="Modifier le fond d'écran..." onClick={() => windowManager.openApp('settings-app', 'Réglages')} />
                  <div className="h-px bg-white/10 my-1 mx-2" />
                  <ContextMenuItem label="Vider la corbeille" onClick={() => windowManager.openApp('trash-app', 'Corbeille')} />
                  <div className="h-px bg-white/10 my-1 mx-2" />
                  <ContextMenuItem label="Utiliser les piles" onClick={() => {}} />
                  <ContextMenuItem label="Trier par" onClick={() => {}} hasSubmenu />
                  <div className="h-px bg-white/10 my-1 mx-2" />
                  <ContextMenuItem label="Afficher les options de présentation" onClick={() => {}} />
                </>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </main>
  );
};

const ContextMenuItem: React.FC<{ label: string; onClick: () => void; hasSubmenu?: boolean }> = ({ label, onClick, hasSubmenu }) => (
  <div 
    className="px-3 py-1 text-sm text-[var(--text-primary)] hover:bg-[var(--ghost-blue)] hover:text-white cursor-default flex justify-between items-center"
    onClick={(e) => {
      e.stopPropagation();
      onClick();
    }}
  >
    <span>{label}</span>
    {hasSubmenu && <ChevronRight size={14} className="opacity-50" />}
  </div>
);

const DesktopIcon: React.FC<{ icon: React.ReactNode; label: string; selected?: boolean; onSelect?: () => void; onClick: () => void; onContextMenu?: (e: React.MouseEvent) => void; gradientClass?: string }> = ({ icon, label, selected, onSelect, onClick, onContextMenu, gradientClass }) => (
  <motion.div 
    whileHover={{ scale: 1.05, y: -2 }}
    whileTap={{ scale: 0.95 }}
    className={`w-20 flex flex-col items-center gap-2 p-2 rounded-2xl cursor-pointer group transition-all ${selected ? 'bg-white/10 ring-2 ring-white/20' : ''}`}
    onClick={(e) => {
      e.stopPropagation();
      if (onSelect) onSelect();
    }}
    onDoubleClick={(e) => {
      e.stopPropagation();
      onClick();
    }}
    onContextMenu={(e) => {
      if (onSelect) onSelect();
      if (onContextMenu) onContextMenu(e);
    }}
  >
    <div className={`w-14 h-14 rounded-[22%] flex items-center justify-center text-white icon-shadow shadow-2xl relative overflow-hidden ${gradientClass || 'bg-white/10'}`}>
      {/* Glass Overlay */}
      <div className="absolute inset-0 bg-white/5 border border-white/20 rounded-[22%] pointer-events-none" />
      <div className="relative z-10 w-8 h-8 flex items-center justify-center">
        {React.cloneElement(icon as React.ReactElement<any>, { size: '100%', strokeWidth: 2 })}
      </div>
    </div>
    <span className={`text-[11px] font-bold text-white text-center drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)] tracking-tight transition-opacity ${selected ? 'bg-[var(--ghost-blue)] px-1.5 rounded-md opacity-100' : 'opacity-80 group-hover:opacity-100'}`}>{label}</span>
  </motion.div>
);
