import React from 'react';
import { motion } from 'motion/react';
import { 
  FileText, 
  Mail, 
  Search, 
  Terminal, 
  Settings, 
  Calendar, 
  Eye,
  Plus
} from 'lucide-react';
import { WindowManager } from '../core/WindowManager';

interface DockItemProps {
  icon: React.ReactNode;
  label: string;
  onClick?: () => void;
  isOpen?: boolean;
}

const DockItem: React.FC<DockItemProps> = ({ icon, label, onClick, isOpen }) => {
  return (
    <motion.div
      whileHover={{ scale: 1.2, y: -10 }}
      whileTap={{ scale: 0.9 }}
      className="relative group cursor-pointer p-2 rounded-xl hover:bg-[var(--text-primary)]/5 transition-colors flex flex-col items-center"
      onClick={onClick}
    >
      <div className="text-[var(--text-primary)]">
        {icon}
      </div>
      {isOpen && (
        <div className="absolute -bottom-1 w-1 h-1 rounded-full bg-[var(--ghost-blue)]" />
      )}
      <div className="absolute -top-10 left-1/2 -translate-x-1/2 px-2 py-1 bg-[var(--surface)] border border-[var(--border)] rounded-md text-[11px] font-medium opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none ghost-shadow-sm">
        {label}
      </div>
    </motion.div>
  );
};

export const Dock: React.FC = () => {
  const windowManager = WindowManager.getInstance();
  const [windows, setWindows] = React.useState(windowManager.getWindows());

  React.useEffect(() => {
    return windowManager.onChange(() => {
      setWindows(windowManager.getWindows());
    });
  }, []);

  const isAppOpen = (appId: string) => windows.some(w => w.appId === appId);

  const handleAppClick = (appId: string, title: string) => {
    const win = windows.find(w => w.appId === appId);
    if (win && win.isMinimized) {
      windowManager.restoreWindow(appId);
    } else {
      windowManager.openApp(appId, title);
    }
  };

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50">
      <div className="glass px-4 py-2 rounded-2xl flex items-center gap-2 ghost-shadow-lg">
        <DockItem icon={<FileText size={24} />} label="Notes" isOpen={isAppOpen('notes-app')} onClick={() => handleAppClick('notes-app', 'Notes')} />
        <DockItem icon={<Mail size={24} />} label="Mail" isOpen={isAppOpen('mail-app')} onClick={() => handleAppClick('mail-app', 'Mail')} />
        <DockItem icon={<Search size={24} />} label="Finder" isOpen={isAppOpen('finder-app')} onClick={() => handleAppClick('finder-app', 'Finder')} />
        <DockItem icon={<Terminal size={24} />} label="Terminal" isOpen={isAppOpen('terminal-app')} onClick={() => handleAppClick('terminal-app', 'Terminal')} />
        <DockItem icon={<Calendar size={24} />} label="Calendrier" isOpen={isAppOpen('calendar-app')} onClick={() => handleAppClick('calendar-app', 'Calendrier')} />
        <DockItem icon={<Settings size={24} />} label="Réglages" isOpen={isAppOpen('settings-app')} onClick={() => handleAppClick('settings-app', 'Réglages')} />
        
        <div className="w-[1px] h-8 bg-[var(--border)] mx-1" />
        
        <DockItem icon={<Eye size={24} className="text-[var(--phantom-purple)]" />} label="Observatory" isOpen={isAppOpen('observatory-app')} onClick={() => handleAppClick('observatory-app', 'Observatory')} />
        <DockItem icon={<Plus size={24} className="text-[var(--text-muted)]" />} label="Ajouter" />
      </div>
    </div>
  );
};
