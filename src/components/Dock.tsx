import React, { useRef, useState, useEffect, useMemo } from 'react';
import { motion, useMotionValue, useSpring, useTransform, MotionValue, AnimatePresence } from 'motion/react';
import {
  FileText,
  Mail,
  Search,
  Terminal,
  Settings,
  Calendar,
  Eye,
  Plus,
  Milestone,
  Smartphone
} from 'lucide-react';
import { WindowManager } from '../core/WindowManager';
import { IVE_SPRINGS, Z_INDEX, COLORS } from '../config/designTokens';
import { GhostAtomRegistry } from '../core/GhostAtomRegistry';

interface DockItemProps {
  appId: string;
  icon: React.ReactNode;
  label: string;
  onClick?: () => void;
  isOpen?: boolean;
  mouseX: MotionValue<number>;
  gradientClass?: string;
  badge?: number;
}

const DockItem: React.FC<DockItemProps> = ({ appId, icon, label, onClick, isOpen, mouseX, gradientClass, badge }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [fitness, setFitness] = useState(0.8);
  const [isHovered, setIsHovered] = useState(false);

  useEffect(() => {
    const registry = GhostAtomRegistry.getInstance();
    const atom = registry.tryResolve(appId);
    if (atom) {
      setFitness(atom.fitness);
      return atom.onChange((a) => setFitness(a.fitness));
    }
  }, [appId]);

  const distance = useTransform(mouseX, (val: number) => {
    const bounds = ref.current?.getBoundingClientRect() ?? { x: 0, width: 0 };
    return val - bounds.x - bounds.width / 2;
  });

  // Magnification effect
  const sizeSync = useTransform(distance, [-150, 0, 150], [48, 80, 48]);
  const size = useSpring(sizeSync, IVE_SPRINGS.bouncy);
  
  const iconSizeSync = useTransform(distance, [-150, 0, 150], [24, 40, 24]);
  const iconSize = useSpring(iconSizeSync, IVE_SPRINGS.bouncy);

  const getFitnessColor = (f: number) => {
    if (f >= 0.8) return COLORS.bioGreen;
    if (f >= 0.3) return COLORS.amber;
    return COLORS.alertCoral;
  };

  const [isJumping, setIsJumping] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setIsJumping(true);
      const timer = setTimeout(() => setIsJumping(false), 1000);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  return (
    <div className="relative group flex flex-col items-center">
      <AnimatePresence>
        {isHovered && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.8 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.8 }}
            className="absolute -top-14 px-3 py-1.5 glass-ultraThick rounded-xl text-[12px] font-semibold text-[var(--text-primary)] ghost-shadow-lg z-[100] border border-white/20 whitespace-nowrap"
          >
            {label}
            <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-2 h-2 glass-ultraThick rotate-45 border-r border-b border-white/20" />
          </motion.div>
        )}
      </AnimatePresence>

      <motion.div
        ref={ref}
        style={{ width: size, height: size }}
        animate={isJumping ? {
          y: [0, -20, 0, -10, 0],
        } : {}}
        transition={isJumping ? {
          duration: 0.6,
          times: [0, 0.2, 0.4, 0.6, 1],
          ease: "easeOut"
        } : {}}
        whileTap={{ scale: 0.9, y: -4 }}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        className={`relative cursor-pointer rounded-[22%] flex items-center justify-center focus:outline-none focus:ring-2 focus:ring-[var(--ghost-blue)]/50 transition-shadow hover:shadow-2xl ${gradientClass || 'bg-white/10'}`}
        onClick={onClick}
        role="button"
        aria-label={label}
        aria-pressed={isOpen}
        tabIndex={0}
        onKeyDown={(e) => e.key === 'Enter' && onClick?.()}
      >
        {/* Glass Overlay for Premium Look */}
        <div className="absolute inset-0 rounded-[22%] bg-white/5 border border-white/20 pointer-events-none" />
        
        {/* Fitness Glow */}
        <motion.div 
          animate={{ 
            opacity: [0.2, 0.5, 0.2],
            scale: [1, 1.1, 1]
          }}
          transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
          className="absolute inset-0 rounded-[22%] blur-md pointer-events-none"
          style={{ backgroundColor: `${getFitnessColor(fitness)}22` }}
        />

        <motion.div 
          style={{ width: iconSize, height: iconSize }}
          className="text-white flex items-center justify-center icon-shadow" 
          aria-hidden="true"
        >
          {React.cloneElement(icon as React.ReactElement<any>, { size: '100%', strokeWidth: 2 })}
        </motion.div>
        
        {/* Notification Badge (macOS Sequoia) */}
        {badge && badge > 0 ? (
          <div className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[var(--alert-coral)] text-white text-[10px] font-bold flex items-center justify-center border-2 border-black/20 notification-badge z-10"
            style={{ boxShadow: '0 2px 8px rgba(255,59,48,0.4)' }}
          >
            {badge > 99 ? '99+' : badge}
          </div>
        ) : (
          /* Fitness Indicator Dot */
          <div
            className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full border border-black/20"
            style={{
              backgroundColor: getFitnessColor(fitness),
              boxShadow: `0 0 10px ${getFitnessColor(fitness)}`
            }}
          />
        )}
      </motion.div>

      {/* Active Indicator */}
      <div className="h-1.5 mt-1 flex items-center justify-center">
        {isOpen && (
          <motion.div 
            layoutId={`active-dot-${appId}`}
            className="w-1.5 h-1.5 rounded-full bg-[var(--text-primary)] shadow-[0_0_8px_var(--text-primary)]" 
          />
        )}
      </div>
    </div>
  );
};

export const Dock: React.FC = () => {
  const windowManager = WindowManager.getInstance();
  const [windows, setWindows] = React.useState(windowManager.getWindows());
  const mouseX = useMotionValue(Infinity);

  React.useEffect(() => {
    const unsubscribe = windowManager.onChange(() => {
      setWindows(windowManager.getWindows());
    });
    return () => {
      unsubscribe();
    };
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
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2" style={{ zIndex: Z_INDEX.dock }} role="toolbar" aria-label="Dock des applications">
      <motion.div 
        onMouseMove={(e) => mouseX.set(e.pageX)}
        onMouseLeave={() => mouseX.set(Infinity)}
        className="glass-ultraThick px-4 py-3 rounded-[32px] flex items-end gap-3 ghost-shadow-lg border border-white/20"
      >
        <DockItem appId="notes-app" mouseX={mouseX} icon={<FileText />} label="Notes" isOpen={isAppOpen('notes-app')} onClick={() => handleAppClick('notes-app', 'Notes')} gradientClass="gradient-notes" />
        <DockItem appId="mail-app" mouseX={mouseX} icon={<Mail />} label="Mail" isOpen={isAppOpen('mail-app')} onClick={() => handleAppClick('mail-app', 'Mail')} gradientClass="gradient-mail" badge={3} />
        <DockItem appId="finder-app" mouseX={mouseX} icon={<Search />} label="Finder" isOpen={isAppOpen('finder-app')} onClick={() => handleAppClick('finder-app', 'Finder')} gradientClass="gradient-finder" />
        <DockItem appId="terminal-app" mouseX={mouseX} icon={<Terminal />} label="Terminal" isOpen={isAppOpen('terminal-app')} onClick={() => handleAppClick('terminal-app', 'Terminal')} gradientClass="gradient-terminal" />
        <DockItem appId="calendar-app" mouseX={mouseX} icon={<Calendar />} label="Calendrier" isOpen={isAppOpen('calendar-app')} onClick={() => handleAppClick('calendar-app', 'Calendrier')} gradientClass="gradient-calendar" />
        <DockItem appId="settings-app" mouseX={mouseX} icon={<Settings />} label="Réglages" isOpen={isAppOpen('settings-app')} onClick={() => handleAppClick('settings-app', 'Réglages')} gradientClass="gradient-settings" />
        <DockItem appId="roadmap-app" mouseX={mouseX} icon={<Milestone />} label="Roadmap" isOpen={isAppOpen('roadmap-app')} onClick={() => handleAppClick('roadmap-app', 'Roadmap')} gradientClass="gradient-roadmap" />
        
        <DockItem appId="phone-mirror" mouseX={mouseX} icon={<Smartphone />} label="iPhone" onClick={() => {
          import('../core/SignalBus').then(m => m.SignalBus.getInstance().emit({ type: 'iphone:toggle', source: 'dock' }));
        }} gradientClass="gradient-phone" />

        <div className="w-[1px] h-12 bg-white/10 mx-1 self-center" />
        
        <DockItem appId="universal-new" mouseX={mouseX} icon={<Plus />} label="Nouveau" onClick={() => {
          const registry = GhostAtomRegistry.getInstance();
          const notesService = registry.tryResolve('notes-service') as any;
          if (notesService) {
            notesService.createOrUpdateNoteByTitle('Nouvelle Note');
            windowManager.openApp('notes-app', 'Notes');
          }
        }} gradientClass="bg-[var(--ghost-blue)]/20 text-[var(--ghost-blue)]" />

        <DockItem appId="observatory-app" mouseX={mouseX} icon={<Eye />} label="Observatory" isOpen={isAppOpen('observatory-app')} onClick={() => handleAppClick('observatory-app', 'Observatory')} gradientClass="gradient-observatory" />
        <DockItem appId="add-app" mouseX={mouseX} icon={<Plus />} label="Ajouter" gradientClass="gradient-add text-[var(--text-muted)]" />
      </motion.div>
    </div>
  );
};
