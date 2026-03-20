import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Smartphone, Wifi, Battery, Signal, Phone, MessageSquare, Camera, Music, Settings, Map, Clock, X, Minimize2, Activity } from 'lucide-react';
import { IVE_SPRINGS, Z_INDEX, MAC_OS } from '../config/designTokens';

interface iPhoneMirroringProps {
  isOpen: boolean;
  onClose: () => void;
}

const StatusBar: React.FC = () => {
  const [time] = useState(new Date());
  return (
    <div className="flex items-center justify-between px-6 pt-2 pb-1 text-white text-[10px] font-semibold">
      <span>{time.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</span>
      <div className="flex items-center gap-1">
        <Signal size={10} />
        <Wifi size={10} />
        <Battery size={10} />
      </div>
    </div>
  );
};

const IOSApp: React.FC<{ icon: React.ReactNode; label: string; gradient: string; badge?: number }> = ({ icon, label, gradient, badge }) => (
  <motion.div
    whileHover={{ scale: 1.1 }}
    whileTap={{ scale: 0.9 }}
    className="flex flex-col items-center gap-1 cursor-pointer"
  >
    <div className="relative">
      <div className={`w-12 h-12 rounded-[13px] flex items-center justify-center text-white shadow-lg ${gradient}`}>
        {icon}
      </div>
      {badge && badge > 0 && (
        <div className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-[var(--alert-coral)] text-white text-[9px] font-bold flex items-center justify-center border border-black/20">
          {badge}
        </div>
      )}
    </div>
    <span className="text-[9px] text-white font-medium truncate w-14 text-center">{label}</span>
  </motion.div>
);

export const IPhoneMirroring: React.FC<iPhoneMirroringProps> = ({ isOpen, onClose }) => {
  const [currentScreen, setCurrentScreen] = useState<'home' | 'app'>('home');

  const apps = [
    { icon: <Phone size={20} />, label: 'Telephone', gradient: 'bg-gradient-to-br from-green-400 to-green-600', badge: 2 },
    { icon: <MessageSquare size={20} />, label: 'Messages', gradient: 'bg-gradient-to-br from-green-400 to-green-500', badge: 5 },
    { icon: <Camera size={20} />, label: 'Appareil', gradient: 'bg-gradient-to-br from-gray-600 to-gray-800' },
    { icon: <Music size={20} />, label: 'Musique', gradient: 'bg-gradient-to-br from-pink-500 to-red-500' },
    { icon: <Map size={20} />, label: 'Plans', gradient: 'bg-gradient-to-br from-green-300 to-green-500' },
    { icon: <Settings size={20} />, label: 'Reglages', gradient: 'bg-gradient-to-br from-gray-400 to-gray-600' },
    { icon: <Clock size={20} />, label: 'Horloge', gradient: 'bg-gradient-to-br from-gray-800 to-black' },
    { icon: <Activity size={20} />, label: 'Ghost IA', gradient: 'bg-gradient-to-br from-[#4A6CF7] to-[#6C63FF]', badge: 1 },
  ];

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0, scale: 0.8, y: 50 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.8, y: 50 }}
          transition={IVE_SPRINGS.bouncy}
          className="fixed"
          style={{
            zIndex: Z_INDEX.spotlight - 100,
            right: 40,
            top: '50%',
            transform: 'translateY(-50%)'
          }}
        >
          {/* iPhone Frame */}
          <div className="relative">
            {/* Close button */}
            <motion.button
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              onClick={onClose}
              className="absolute -top-3 -right-3 w-7 h-7 rounded-full bg-black/60 border border-white/10 flex items-center justify-center text-white/50 hover:text-white z-10 backdrop-blur-sm"
            >
              <X size={12} />
            </motion.button>

            {/* iPhone Body */}
            <div
              className="w-[280px] h-[580px] rounded-[40px] overflow-hidden border-[3px] border-gray-700 relative"
              style={{
                boxShadow: '0 25px 60px rgba(0,0,0,0.5), inset 0 0 0 2px rgba(255,255,255,0.05)',
                background: 'linear-gradient(180deg, #1c1c1e 0%, #0a0a0f 100%)',
              }}
            >
              {/* Dynamic Island */}
              <div className="flex justify-center pt-2 relative z-10">
                <motion.div
                  whileHover={{ scaleX: 1.1 }}
                  className="w-[90px] h-[25px] bg-black rounded-full border border-gray-800 flex items-center justify-center cursor-pointer"
                >
                  <div className="w-2 h-2 rounded-full bg-gray-700" />
                </motion.div>
              </div>

              {/* Status Bar */}
              <StatusBar />

              {/* Screen Content */}
              <div className="px-5 pt-4 h-full">
                {/* Time Header */}
                <div className="text-center mb-6">
                  <div className="text-white/30 text-[10px] font-bold uppercase tracking-widest mb-1">Ghost iPhone</div>
                </div>

                {/* App Grid */}
                <div className="grid grid-cols-4 gap-y-5 gap-x-2">
                  {apps.map((app, i) => (
                    <IOSApp key={i} {...app} />
                  ))}
                </div>

                {/* Widget on Home Screen */}
                <div className="mt-6 p-3 rounded-2xl bg-white/[0.06] border border-white/[0.08]">
                  <div className="flex items-center gap-2 mb-2">
                    <Activity size={12} className="text-[var(--ghost-blue)]" />
                    <span className="text-[9px] font-bold text-white/40 uppercase tracking-widest">Ghost Sync</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex flex-col">
                      <span className="text-xs font-bold text-white/70">24 atomes syncs</span>
                      <span className="text-[9px] text-white/30">Derniere sync: 2 min</span>
                    </div>
                    <div className="w-8 h-8 rounded-full bg-[var(--bio-green)]/20 flex items-center justify-center">
                      <div className="w-2 h-2 rounded-full bg-[var(--bio-green)] animate-pulse" />
                    </div>
                  </div>
                </div>
              </div>

              {/* Home Indicator */}
              <div className="absolute bottom-2 left-1/2 -translate-x-1/2">
                <div className="w-32 h-1 rounded-full bg-white/20" />
              </div>
            </div>

            {/* Connection indicator */}
            <div className="absolute -bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-1.5">
              <div className="w-1.5 h-1.5 rounded-full bg-[var(--bio-green)] animate-pulse" />
              <span className="text-[9px] font-bold text-[var(--text-muted)] uppercase tracking-widest">Continuite Active</span>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
