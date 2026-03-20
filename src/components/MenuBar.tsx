import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { GhostAtomRegistry } from '../core/GhostAtomRegistry';
import { AuthGateway } from '../core/AuthGateway';
import { SignalBus } from '../core/SignalBus';
import { Activity, Battery, Wifi, Search, Clock, LogOut, User, Sliders, Bell, Moon, Sun, Monitor, Volume2, Maximize2, CheckCircle2, Circle, Settings, Sparkles, Command, Mic, LayoutGrid, Calendar } from 'lucide-react';

import { NotificationCenter } from './NotificationCenter';

import { IVE_SPRINGS, Z_INDEX, MAC_OS } from '../config/designTokens';

export const MenuBar: React.FC = () => {
  const [time, setTime] = useState(new Date());
  const [isControlCenterOpen, setIsControlCenterOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isNotificationCenterOpen, setIsNotificationCenterOpen] = useState(false);
  const [isGhostMenuOpen, setIsGhostMenuOpen] = useState(false);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [isBreathing, setIsBreathing] = useState(false);
  const [isFocusMode, setIsFocusMode] = useState(false);
  const authGateway = AuthGateway.getInstance();
  const user = authGateway.getUser();
  const controlCenterRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const ghostMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    
    const breatheTimer = setInterval(() => {
      setIsBreathing(true);
      setTimeout(() => setIsBreathing(false), 3000);
    }, 60000);

    const bus = SignalBus.getInstance();
    const focusUnsub = bus.subscribe('focus:toggle', () => {
      setIsFocusMode(prev => !prev);
    });

    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      clearInterval(timer);
      clearInterval(breatheTimer);
      focusUnsub();
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (controlCenterRef.current && !controlCenterRef.current.contains(e.target as Node)) {
        setIsControlCenterOpen(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setIsUserMenuOpen(false);
      }
      if (ghostMenuRef.current && !ghostMenuRef.current.contains(e.target as Node)) {
        setIsGhostMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div 
      className={`h-7 ${MAC_OS.vibrancy} flex items-center justify-between px-3 fixed top-0 left-0 right-0 text-[13px] font-medium border-b border-black/5 select-none`}
      style={{ zIndex: Z_INDEX.menubar }}
      role="menubar"
      aria-label="Barre de menu Ghost OS"
    >
      <div className="flex items-center gap-1" role="none">
        <div className="relative" ref={ghostMenuRef}>
          <div 
            className={`flex items-center justify-center w-8 h-full cursor-pointer hover:bg-white/10 transition-all group rounded-md ${isGhostMenuOpen ? 'bg-white/10' : ''}`}
            role="menuitem"
            aria-label="Menu Ghost"
            onClick={() => setIsGhostMenuOpen(!isGhostMenuOpen)}
          >
            <Activity size={16} className={`text-[var(--text-primary)] group-hover:scale-110 transition-transform ${isBreathing ? 'animate-breathe' : ''}`} aria-hidden="true" />
          </div>
          <AnimatePresence>
            {isGhostMenuOpen && (
              <motion.div
                initial={{ opacity: 0, y: 5, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 5, scale: 0.98 }}
                className="absolute top-full left-0 mt-1 w-56 p-1 glass-ultraThick rounded-[10px] ghost-shadow-lg border border-white/10 z-[110]"
                style={{ boxShadow: MAC_OS.shadow.menu }}
              >
                <MenuAction label="À propos de ce Ghost" />
                <div className="h-px bg-white/5 my-1" />
                <MenuAction label="Réglages Système..." />
                <MenuAction label="App Store..." />
                <div className="h-px bg-white/5 my-1" />
                <MenuAction label="Éléments récents" hasSubmenu />
                <div className="h-px bg-white/5 my-1" />
                <MenuAction label="Forcer à quitter..." shortcut="⌥⌘⎋" />
                <div className="h-px bg-white/5 my-1" />
                <MenuAction label="Suspendre" />
                <MenuAction label="Redémarrer..." />
                <MenuAction label="Éteindre..." />
                <div className="h-px bg-white/5 my-1" />
                <MenuAction label="Verrouiller l'écran" shortcut="⌃⌘Q" />
                <MenuAction label="Fermer la session..." shortcut="⇧⌘Q" />
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="flex items-center gap-0 text-[var(--text-primary)]" role="none">
          <span className="font-bold cursor-pointer hover:bg-white/10 px-2.5 py-0.5 rounded-md transition-all" role="menuitem">Ghost OS</span>
          <div className="flex items-center gap-0 text-[var(--text-primary)]" role="none">
            {['Fichier', 'Édition', 'Vue', 'Aller', 'Fenêtre', 'Aide'].map((item) => (
              <span key={item} className="cursor-pointer hover:bg-white/10 px-2.5 py-0.5 rounded-md transition-all" role="menuitem">{item}</span>
            ))}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3 text-[var(--text-primary)]" role="none">
        <div className="flex items-center gap-2.5" role="none">
          <button 
            className="hover:bg-white/10 p-1 rounded-md transition-all text-[var(--ghost-blue)]"
            aria-label="Apple Intelligence"
            onClick={() => SignalBus.getInstance().emit({ type: 'ai:trigger', source: 'menu-bar', payload: true })}
          >
            <Sparkles size={15} className="animate-pulse" />
          </button>

          <button 
            className="hover:bg-white/10 p-1 rounded-md transition-all text-[var(--text-primary)]"
            aria-label="Siri"
            onClick={() => SignalBus.getInstance().emit({ type: 'ai:trigger', source: 'siri', payload: true })}
          >
            <Mic size={15} />
          </button>

          <div className="flex items-center gap-1 hover:bg-white/10 p-1 rounded-md transition-all cursor-default">
            <Wifi size={15} className={isOnline ? 'text-[var(--text-primary)]' : 'text-[var(--alert-coral)] opacity-50'} />
          </div>
          
          <div className="flex items-center gap-1 hover:bg-white/10 p-1 rounded-md transition-all cursor-default">
            <span className="text-[10px] font-bold">84%</span>
            <Battery size={15} className="rotate-90" />
          </div>
          
          <button 
            onClick={() => setIsNotificationCenterOpen(!isNotificationCenterOpen)}
            className={`hover:bg-white/10 p-1 rounded-md transition-all ${isNotificationCenterOpen ? 'bg-white/10' : ''}`}
            aria-label="Notifications"
          >
            <Bell size={15} />
          </button>

          <div className="relative" ref={controlCenterRef} role="none">
            <button
              aria-label="Centre de contrôle"
              aria-haspopup="true"
              aria-expanded={isControlCenterOpen}
              onClick={() => setIsControlCenterOpen(!isControlCenterOpen)}
              className={`hover:bg-white/10 p-1 rounded-md transition-all ${isControlCenterOpen ? 'bg-white/10' : ''}`}
            >
              <Sliders size={15} aria-hidden="true" />
            </button>
            <AnimatePresence>
              {isControlCenterOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 10, scale: 0.95 }}
                  className="absolute top-full right-0 mt-2 w-80 p-4 glass-ultraThick rounded-[24px] ghost-shadow-lg border border-white/10 z-[110]"
                  style={{ boxShadow: MAC_OS.shadow.popover }}
                >
                  <div className="grid grid-cols-2 gap-3 mb-4">
                    <ControlTile icon={<Wifi size={18} />} label="Wi-Fi" value="GhostNet_5G" active />
                    <ControlTile icon={<Activity size={18} />} label="Genome" value="Optimisé" active color="var(--bio-green)" />
                    <ControlTile 
                      icon={<Moon size={18} />} 
                      label="Focus" 
                      value={isFocusMode ? "Activé" : "Désactivé"} 
                      active={isFocusMode} 
                      color="var(--phantom-purple)" 
                      onClick={() => SignalBus.getInstance().emit({ type: 'focus:toggle', source: 'menu-bar', payload: true })}
                    />
                    <ControlTile icon={<Monitor size={18} />} label="Stage Manager" value="Activé" active color="var(--ghost-blue)" />
                  </div>
                  
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-widest text-[var(--text-muted)]">
                        <span>Luminosité</span>
                        <Sun size={12} />
                      </div>
                      <div className="h-6 bg-white/5 rounded-full overflow-hidden relative border border-white/5">
                        <div className="h-full bg-white/20 w-[75%]" />
                      </div>
                    </div>
                    
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-widest text-[var(--text-muted)]">
                        <span>Volume</span>
                        <Volume2 size={12} />
                      </div>
                      <div className="h-6 bg-white/5 rounded-full overflow-hidden relative border border-white/5">
                        <div className="h-full bg-white/20 w-[60%]" />
                      </div>
                    </div>
                  </div>
                  
                  <div className="mt-4 pt-4 border-t border-white/10 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[var(--ghost-blue)] to-[var(--phantom-purple)] flex items-center justify-center text-white text-xs font-bold">
                        {user?.name?.[0] || 'R'}
                      </div>
                      <div className="flex flex-col">
                        <span className="text-xs font-bold">{user?.name || 'Rachid'}</span>
                        <span className="text-[9px] text-[var(--text-muted)] uppercase tracking-widest">Administrateur</span>
                      </div>
                    </div>
                    <button className="p-2 hover:bg-white/10 rounded-lg transition-colors text-[var(--text-muted)] hover:text-[var(--text-primary)]">
                      <Settings size={16} />
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="relative" ref={userMenuRef}>
            <User 
              size={15} 
              className={`cursor-pointer hover:text-[var(--text-primary)] transition-colors ${isUserMenuOpen ? 'text-[var(--text-primary)]' : ''}`}
              onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
            />
            <AnimatePresence>
              {isUserMenuOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 10, scale: 0.95 }}
                  className="absolute top-full right-0 mt-2 w-48 p-1 glass-ultraThick rounded-2xl ghost-shadow-lg border border-white/10 z-[110]"
                  style={{ boxShadow: MAC_OS.shadow.popover }}
                >
                  <div className="px-3 py-2 border-b border-white/10 mb-1">
                    <div className="text-xs font-bold">{user?.name || 'Rachid'}</div>
                    <div className="text-[10px] text-[var(--text-muted)] truncate">{user?.email || 'rachid@getlood.com'}</div>
                  </div>
                  <MenuAction label="Mon Profil" icon={<User size={14} />} />
                  <MenuAction label="Réglages" icon={<Settings size={14} />} />
                  <div className="h-px bg-white/10 my-1" />
                  <MenuAction 
                    label="Déconnexion" 
                    icon={<LogOut size={14} />} 
                    variant="danger"
                    onClick={() => authGateway.logout()}
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          
          <div className="flex items-center gap-1.5 ml-1 cursor-pointer hover:bg-white/10 px-2.5 py-0.5 rounded-md transition-all">
            <span className="text-[var(--text-primary)] font-bold tracking-tight">
              {time.toLocaleTimeString('fr-FR', { 
                weekday: 'short', 
                day: 'numeric', 
                month: 'short', 
                hour: '2-digit', 
                minute: '2-digit' 
              }).replace('.', '')}
            </span>
          </div>
        </div>
      </div>
      <NotificationCenter isOpen={isNotificationCenterOpen} onClose={() => setIsNotificationCenterOpen(false)} />
    </div>
  );
};

const MenuAction: React.FC<{ label: string; icon?: React.ReactNode; shortcut?: string; hasSubmenu?: boolean; variant?: 'default' | 'danger'; onClick?: () => void }> = ({ label, icon, shortcut, hasSubmenu, variant = 'default', onClick }) => (
  <button 
    onClick={onClick}
    className={`w-full flex items-center justify-between px-3 py-1.5 rounded-md transition-colors text-left group ${variant === 'danger' ? 'hover:bg-[var(--alert-coral)] text-[var(--alert-coral)] hover:text-white' : 'hover:bg-[var(--ghost-blue)] text-[var(--text-primary)] hover:text-white'}`}
  >
    <div className="flex items-center gap-3">
      {icon && <span className="opacity-60 group-hover:opacity-100">{icon}</span>}
      <span className="text-xs">{label}</span>
    </div>
    {shortcut && <span className="text-[10px] opacity-40 group-hover:opacity-100 font-mono">{shortcut}</span>}
    {hasSubmenu && <span className="text-[10px] opacity-40 group-hover:opacity-100">▶</span>}
  </button>
);

const ControlTile: React.FC<{ icon: React.ReactNode; label: string; value: string; active?: boolean; color?: string; onClick?: () => void }> = ({ icon, label, value, active, color, onClick }) => (
  <div 
    onClick={onClick}
    className={`p-3 rounded-2xl border transition-all flex flex-col gap-2 cursor-pointer ${active ? 'bg-white/10 border-white/10' : 'bg-white/5 border-transparent opacity-60'}`}
  >
    <div 
      className="w-8 h-8 rounded-lg flex items-center justify-center shadow-sm"
      style={{ backgroundColor: active ? `${color || 'var(--ghost-blue)'}20` : 'rgba(255,255,255,0.05)', color: active ? (color || 'var(--ghost-blue)') : 'var(--text-muted)' }}
    >
      {icon}
    </div>
    <div className="flex flex-col">
      <span className="text-[10px] font-bold text-[var(--text-primary)]">{label}</span>
      <span className="text-[9px] text-[var(--text-muted)] truncate">{value}</span>
    </div>
  </div>
);
