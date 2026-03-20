import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Window } from './Window';
import { WindowManager, WindowState } from '../core/WindowManager';
import { YamlAppRenderer } from './YamlAppRenderer';
import { FileText, Mail, Terminal, Settings, Activity, Search, Command, Eye, Layout, LayoutGrid } from 'lucide-react';
import { DesktopWidgets } from './DesktopWidgets';

import { NotesApp } from './NotesApp';
import { MailApp } from './MailApp';
import { TerminalApp } from './TerminalApp';
import { SystemPreferences } from './SystemPreferences';
import { Observatory } from './Observatory';
import { RoadmapApp } from './RoadmapApp';
import { Milestone } from 'lucide-react';

export const Desktop: React.FC = () => {
  const [windows, setWindows] = useState<WindowState[]>([]);
  const [showStageManager, setShowStageManager] = useState(true);
  const [showWidgets, setShowWidgets] = useState(true);
  const [quickLookItem, setQuickLookItem] = useState<any>(null);
  const windowManager = WindowManager.getInstance();

  useEffect(() => {
    const unsubscribe = windowManager.onChange(() => {
      setWindows(windowManager.getWindows());
    });
    setWindows(windowManager.getWindows());

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !quickLookItem) {
        // Find focused window or selected item
        const activeWin = windowManager.getWindows().reverse().find(w => !w.isMinimized);
        if (activeWin) {
          e.preventDefault();
          setQuickLookItem({
            title: activeWin.title,
            appId: activeWin.appId,
            type: 'window'
          });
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
  }, [quickLookItem]);

  const getIcon = (appId: string) => {
    switch (appId) {
      case 'notes-app': return <FileText size={16} />;
      case 'mail-app': return <Mail size={16} />;
      case 'terminal-app': return <Terminal size={16} />;
      case 'settings-app': return <Settings size={16} />;
      case 'observatory-app': return <Eye size={16} />;
      case 'roadmap-app': return <Milestone size={16} />;
      default: return <FileText size={16} />;
    }
  };

  const activeWindow = windows.find(w => !w.isMinimized && w.zIndex === Math.max(...windows.map(win => win.zIndex)));
  const otherWindows = windows.filter(w => w.id !== activeWindow?.id);

  return (
    <main className="flex-1 relative overflow-hidden flex">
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

      <div className="flex-1 relative p-4">
        {/* Desktop Icons */}
        <div className="flex gap-8">
          <div className="grid grid-flow-col grid-rows-6 gap-6 w-fit pointer-events-auto">
            <DesktopIcon icon={<FileText />} label="Notes" onClick={() => windowManager.openApp('notes-app', 'Notes')} gradientClass="gradient-notes" />
            <DesktopIcon icon={<Mail />} label="Mail" onClick={() => windowManager.openApp('mail-app', 'Mail')} gradientClass="gradient-mail" />
            <DesktopIcon icon={<Terminal />} label="Terminal" onClick={() => windowManager.openApp('terminal-app', 'Terminal')} gradientClass="gradient-terminal" />
            <DesktopIcon icon={<Settings />} label="Réglages" onClick={() => windowManager.openApp('settings-app', 'Réglages')} gradientClass="gradient-settings" />
            <DesktopIcon icon={<Eye />} label="Observatory" onClick={() => windowManager.openApp('observatory-app', 'Observatory')} gradientClass="gradient-observatory" />
            <DesktopIcon icon={<Milestone />} label="Roadmap" onClick={() => windowManager.openApp('roadmap-app', 'Roadmap')} gradientClass="gradient-roadmap" />
          </div>

          {/* macOS Sonoma/Sequoia Desktop Widgets */}
          <AnimatePresence>
            {showWidgets && windows.length === 0 && (
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className="pointer-events-auto"
              >
                <DesktopWidgets />
              </motion.div>
            )}
          </AnimatePresence>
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
      </div>
    </main>
  );
};

const DesktopIcon: React.FC<{ icon: React.ReactNode; label: string; onClick: () => void; gradientClass?: string }> = ({ icon, label, onClick, gradientClass }) => (
  <motion.div 
    whileHover={{ scale: 1.05, y: -2 }}
    whileTap={{ scale: 0.95 }}
    className="w-20 flex flex-col items-center gap-2 p-2 rounded-2xl cursor-pointer group transition-all"
    onClick={onClick}
  >
    <div className={`w-14 h-14 rounded-[22%] flex items-center justify-center text-white icon-shadow shadow-2xl relative overflow-hidden ${gradientClass || 'bg-white/10'}`}>
      {/* Glass Overlay */}
      <div className="absolute inset-0 bg-white/5 border border-white/20 rounded-[22%] pointer-events-none" />
      <div className="relative z-10 w-8 h-8 flex items-center justify-center">
        {React.cloneElement(icon as React.ReactElement<any>, { size: '100%', strokeWidth: 2 })}
      </div>
    </div>
    <span className="text-[11px] font-bold text-white text-center drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)] tracking-tight opacity-80 group-hover:opacity-100 transition-opacity">{label}</span>
  </motion.div>
);
