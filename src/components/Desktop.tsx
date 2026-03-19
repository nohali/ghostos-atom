import React, { useState, useEffect } from 'react';
import { Window } from './Window';
import { WindowManager, WindowState } from '../core/WindowManager';
import { YamlAppRenderer } from './YamlAppRenderer';
import { Observatory } from './Observatory';
import { FileText, Mail, Terminal, Settings, Activity, Search, Command, Eye } from 'lucide-react';

export const Desktop: React.FC = () => {
  const [windows, setWindows] = useState<WindowState[]>([]);
  const windowManager = WindowManager.getInstance();

  useEffect(() => {
    const unsubscribe = windowManager.onChange(() => {
      setWindows(windowManager.getWindows());
    });
    setWindows(windowManager.getWindows());
    return unsubscribe;
  }, []);

  const getIcon = (appId: string) => {
    switch (appId) {
      case 'notes-app': return <FileText size={16} />;
      case 'mail-app': return <Mail size={16} />;
      case 'terminal-app': return <Terminal size={16} />;
      case 'settings-app': return <Settings size={16} />;
      case 'observatory-app': return <Eye size={16} />;
      default: return <FileText size={16} />;
    }
  };

  return (
    <main className="flex-1 relative overflow-hidden p-4">
      {/* Desktop Icons */}
      <div className="grid grid-flow-col grid-rows-6 gap-4 w-fit pointer-events-auto">
        <DesktopIcon icon={<FileText size={32} />} label="Notes" onClick={() => windowManager.openApp('notes-app', 'Notes')} />
        <DesktopIcon icon={<Mail size={32} />} label="Mail" onClick={() => windowManager.openApp('mail-app', 'Mail')} />
        <DesktopIcon icon={<Terminal size={32} />} label="Terminal" onClick={() => windowManager.openApp('terminal-app', 'Terminal')} />
        <DesktopIcon icon={<Settings size={32} />} label="Paramètres" onClick={() => windowManager.openApp('settings-app', 'Paramètres')} />
        <DesktopIcon icon={<Eye size={32} />} label="Observatory" onClick={() => windowManager.openApp('observatory-app', 'Observatory')} />
      </div>

      {/* Windows Layer */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="relative w-full h-full pointer-events-auto">
          {windows.map((win, i) => (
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
            >
              {win.yamlContent ? (
                <YamlAppRenderer yamlContent={win.yamlContent} />
              ) : win.appId === 'notes-app' ? (
                <YamlAppRenderer yamlContent={`
id: notes-app
label: Notes
category: app
profile: full
layer: L4
traits: [user-facing, text-editor, local-first]
anatomy:
  layout: split-pane
slots:
  sidebar:
    - type: list
      bind: notes
      actions: [create, delete, rename]
  main:
    - type: rich-text-editor
      bind: selectedNote.content
      toolbar: [bold, italic, heading, code, ai-assist]
                `} />
              ) : win.appId === 'mail-app' ? (
                <YamlAppRenderer yamlContent={`
id: mail-app
label: Mail
category: app
profile: full
layer: L4
traits: [user-facing, communication, local-first]
anatomy:
  layout: split-pane
slots:
  sidebar:
    - type: list
      bind: mailboxes
      actions: [create]
  main:
    - type: chat
      bind: messages
                `} />
              ) : win.appId === 'terminal-app' ? (
                <YamlAppRenderer yamlContent={`
id: terminal-app
label: Terminal
anatomy:
  layout: single-pane
slots:
  main:
    - type: terminal-shell
      bind: shell.session
                `} />
              ) : win.appId === 'observatory-app' ? (
                <Observatory />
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
    </main>
  );
};

const DesktopIcon: React.FC<{ icon: React.ReactNode; label: string; onClick: () => void }> = ({ icon, label, onClick }) => (
  <div 
    className="w-20 flex flex-col items-center gap-1 p-2 rounded-xl hover:bg-white/10 cursor-pointer group transition-all active:scale-95"
    onClick={onClick}
  >
    <div className="w-12 h-12 rounded-2xl bg-white/5 backdrop-blur-md border border-white/10 flex items-center justify-center text-white/80 group-hover:bg-white/20 group-hover:text-white transition-all shadow-sm">
      {icon}
    </div>
    <span className="text-[10px] font-bold text-white text-center drop-shadow-md">{label}</span>
  </div>
);
