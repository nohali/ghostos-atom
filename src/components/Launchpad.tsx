import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Search, FileText, Mail, Terminal, Settings, Eye, Milestone, LayoutGrid, X, Calculator, Calendar, CloudSun, Globe } from 'lucide-react';
import { WindowManager } from '../core/WindowManager';
import { Z_INDEX } from '../config/designTokens';

interface LaunchpadProps {
  isOpen: boolean;
  onClose: () => void;
}

export const Launchpad: React.FC<LaunchpadProps> = ({ isOpen, onClose }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const windowManager = WindowManager.getInstance();

  const apps = [
    { id: 'notes-app', label: 'Notes', icon: <FileText size={48} />, gradient: 'gradient-notes' },
    { id: 'mail-app', label: 'Mail', icon: <Mail size={48} />, gradient: 'gradient-mail' },
    { id: 'finder-app', label: 'Finder', icon: <Search size={48} />, gradient: 'gradient-finder' },
    { id: 'terminal-app', label: 'Terminal', icon: <Terminal size={48} />, gradient: 'gradient-terminal' },
    { id: 'settings-app', label: 'Réglages', icon: <Settings size={48} />, gradient: 'gradient-settings' },
    { id: 'calculator-app', label: 'Calculette', icon: <Calculator size={48} />, gradient: 'bg-[#FF9F0A]' },
    { id: 'calendar-app', label: 'Calendrier', icon: <Calendar size={48} />, gradient: 'gradient-calendar' },
    { id: 'weather-app', label: 'Météo', icon: <CloudSun size={48} />, gradient: 'bg-[#4A90E2]' },
    { id: 'browser-app', label: 'Navigateur', icon: <Globe size={48} />, gradient: 'bg-[#007AFF]' },
    { id: 'observatory-app', label: 'Observatory', icon: <Eye size={48} />, gradient: 'gradient-observatory' },
    { id: 'roadmap-app', label: 'Roadmap', icon: <Milestone size={48} />, gradient: 'gradient-roadmap' },
  ];

  const filteredApps = apps.filter(app => app.label.toLowerCase().includes(searchQuery.toLowerCase()));

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isOpen && e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, scale: 1.1 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 1.1 }}
        transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
        className="fixed inset-0 z-[5000] bg-black/40 backdrop-blur-2xl flex flex-col items-center pt-20"
      >
        <div className="absolute top-8 w-full max-w-md px-4">
          <div className="relative">
            <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-white/50" />
            <input
              type="text"
              placeholder="Rechercher"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-white/10 border border-white/20 rounded-full py-2 pl-10 pr-4 text-white placeholder:text-white/50 focus:outline-none focus:ring-2 focus:ring-white/30 focus:bg-white/20 transition-all text-center"
              autoFocus
            />
          </div>
        </div>

        <div className="flex-1 w-full max-w-5xl p-8 mt-12">
          <div className="grid grid-cols-4 sm:grid-cols-5 md:grid-cols-7 gap-x-4 gap-y-12 place-items-center">
            {filteredApps.map((app, index) => (
              <motion.div
                key={app.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.02, duration: 0.4, ease: "easeOut" }}
                className="flex flex-col items-center gap-3 cursor-pointer group"
                onClick={() => {
                  windowManager.openApp(app.id, app.label);
                  onClose();
                }}
              >
                <div className={`w-20 h-20 rounded-[22%] flex items-center justify-center text-white shadow-2xl relative overflow-hidden transition-transform duration-200 group-hover:scale-110 ${app.gradient || 'bg-white/10'}`}>
                  <div className="absolute inset-0 bg-white/5 border border-white/20 rounded-[22%] pointer-events-none" />
                  <div className="relative z-10">
                    {app.icon}
                  </div>
                </div>
                <span className="text-sm font-medium text-white drop-shadow-md">{app.label}</span>
              </motion.div>
            ))}
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
};
