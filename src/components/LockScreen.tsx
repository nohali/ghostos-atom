import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Lock, Fingerprint, ChevronUp, Battery, Wifi, Activity } from 'lucide-react';
import { IVE_SPRINGS, Z_INDEX } from '../config/designTokens';

interface LockScreenProps {
  isLocked: boolean;
  onUnlock: () => void;
}

export const LockScreen: React.FC<LockScreenProps> = ({ isLocked, onUnlock }) => {
  const [time, setTime] = useState(new Date());
  const [passcode, setPasscode] = useState('');
  const [showPasscode, setShowPasscode] = useState(false);
  const [isUnlocking, setIsUnlocking] = useState(false);
  const [dragY, setDragY] = useState(0);

  useEffect(() => {
    if (!isLocked) return;
    const t = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(t);
  }, [isLocked]);

  const handlePasscodeKey = (key: string) => {
    if (passcode.length >= 6) return;
    const next = passcode + key;
    setPasscode(next);
    if (next.length === 6) {
      setIsUnlocking(true);
      setTimeout(() => {
        setPasscode('');
        setIsUnlocking(false);
        onUnlock();
      }, 600);
    }
  };

  const notifications = [
    { app: 'Ghost AI', message: 'Evolution cycle terminee - fitness +2.3%', time: '2 min', icon: <Activity size={14} /> },
    { app: 'Mail', message: '3 nouveaux messages de l\'equipe', time: '15 min', icon: <Activity size={14} /> },
  ];

  return (
    <AnimatePresence>
      {isLocked && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.1 }}
          transition={{ duration: 0.4 }}
          className="fixed inset-0 flex flex-col items-center justify-between overflow-hidden cursor-default"
          style={{ zIndex: Z_INDEX.bootScreen - 1 }}
        >
          {/* Background */}
          <div className="absolute inset-0 bg-gradient-to-b from-[#0a0a1a] via-[#1a1a3e] to-[#0d0d2b]" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_0%,rgba(74,108,247,0.15),transparent_60%)]" />

          {/* Status Bar */}
          <div className="relative z-10 w-full flex items-center justify-between px-6 pt-3">
            <div className="flex items-center gap-2 text-white/40">
              <Wifi size={14} />
              <span className="text-[10px] font-bold">GhostNet</span>
            </div>
            <div className="flex items-center gap-2 text-white/40">
              <span className="text-[10px] font-bold">84%</span>
              <Battery size={14} />
            </div>
          </div>

          {/* Clock & Date - iOS 18 style */}
          <div className="relative z-10 flex flex-col items-center mt-16">
            <motion.div
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.2 }}
              className="flex flex-col items-center"
            >
              <div className="text-[96px] font-black text-white tracking-tighter leading-none tabular-nums" style={{ fontFeatureSettings: '"ss01"' }}>
                {time.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
              </div>
              <div className="text-lg font-semibold text-white/50 mt-2 capitalize">
                {time.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}
              </div>
            </motion.div>

            {/* Lock Screen Widgets - iOS 18 */}
            <motion.div
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.4 }}
              className="flex gap-3 mt-8"
            >
              <div className="px-4 py-2 rounded-2xl bg-white/[0.06] border border-white/[0.08] backdrop-blur-xl">
                <div className="text-[9px] font-bold text-white/30 uppercase tracking-widest">Atomes</div>
                <div className="text-lg font-black text-white tabular-nums">24</div>
              </div>
              <div className="px-4 py-2 rounded-2xl bg-white/[0.06] border border-white/[0.08] backdrop-blur-xl">
                <div className="text-[9px] font-bold text-white/30 uppercase tracking-widest">Fitness</div>
                <div className="text-lg font-black text-[var(--bio-green)] tabular-nums">87%</div>
              </div>
              <div className="px-4 py-2 rounded-2xl bg-white/[0.06] border border-white/[0.08] backdrop-blur-xl">
                <div className="text-[9px] font-bold text-white/30 uppercase tracking-widest">Signaux</div>
                <div className="text-lg font-black text-[var(--ghost-blue)] tabular-nums">42/s</div>
              </div>
            </motion.div>
          </div>

          {/* Notifications on Lock Screen */}
          <motion.div
            initial={{ y: 30, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.6 }}
            className="relative z-10 w-full max-w-sm px-6 space-y-2"
          >
            {notifications.map((n, i) => (
              <div key={i} className="p-3 rounded-2xl bg-white/[0.06] border border-white/[0.08] backdrop-blur-xl flex items-start gap-3">
                <div className="w-8 h-8 rounded-xl bg-[var(--ghost-blue)]/20 flex items-center justify-center text-[var(--ghost-blue)] shrink-0 mt-0.5">
                  {n.icon}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-white/70">{n.app}</span>
                    <span className="text-[9px] text-white/30">{n.time}</span>
                  </div>
                  <div className="text-[11px] text-white/50 truncate">{n.message}</div>
                </div>
              </div>
            ))}
          </motion.div>

          {/* Unlock Area */}
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.8 }}
            className="relative z-10 flex flex-col items-center pb-12 mt-auto"
          >
            {!showPasscode ? (
              <div className="flex flex-col items-center gap-4">
                <motion.button
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => {
                    setIsUnlocking(true);
                    setTimeout(() => {
                      setIsUnlocking(false);
                      onUnlock();
                    }, 800);
                  }}
                  className="w-16 h-16 rounded-full bg-white/[0.06] border border-white/10 flex items-center justify-center backdrop-blur-xl hover:bg-white/10 transition-colors"
                >
                  <motion.div
                    animate={isUnlocking ? { scale: [1, 1.2, 0.8, 1], opacity: [1, 0.5, 1] } : {}}
                    transition={{ duration: 0.6 }}
                  >
                    <Fingerprint size={28} className="text-white/50" />
                  </motion.div>
                </motion.button>
                <button
                  onClick={() => setShowPasscode(true)}
                  className="text-[11px] font-bold text-white/30 hover:text-white/50 transition-colors uppercase tracking-widest"
                >
                  Code d'acces
                </button>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-6">
                <div className="flex items-center gap-2">
                  <Lock size={14} className="text-white/30" />
                  <span className="text-xs font-bold text-white/50">Entrez le code</span>
                </div>
                {/* Dots */}
                <div className="flex gap-3">
                  {[...Array(6)].map((_, i) => (
                    <motion.div
                      key={i}
                      animate={i < passcode.length ? { scale: [1, 1.3, 1], backgroundColor: 'rgba(255,255,255,0.8)' } : {}}
                      className={`w-3 h-3 rounded-full border border-white/30 ${i < passcode.length ? 'bg-white' : 'bg-transparent'}`}
                    />
                  ))}
                </div>
                {/* Numpad */}
                <div className="grid grid-cols-3 gap-4">
                  {['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'].map((key, i) => (
                    key ? (
                      <motion.button
                        key={i}
                        whileTap={{ scale: 0.9, backgroundColor: 'rgba(255,255,255,0.15)' }}
                        onClick={() => {
                          if (key === '⌫') setPasscode(p => p.slice(0, -1));
                          else handlePasscodeKey(key);
                        }}
                        className="w-16 h-16 rounded-full bg-white/[0.06] border border-white/10 flex flex-col items-center justify-center text-white text-xl font-semibold hover:bg-white/10 transition-colors backdrop-blur-sm"
                      >
                        <span>{key}</span>
                        {key !== '⌫' && key !== '0' && (
                          <span className="text-[7px] font-bold text-white/20 tracking-[0.2em] uppercase">
                            {key === '1' ? '' : key === '2' ? 'ABC' : key === '3' ? 'DEF' : key === '4' ? 'GHI' : key === '5' ? 'JKL' : key === '6' ? 'MNO' : key === '7' ? 'PQRS' : key === '8' ? 'TUV' : 'WXYZ'}
                          </span>
                        )}
                      </motion.button>
                    ) : <div key={i} className="w-16 h-16" />
                  ))}
                </div>
                <button
                  onClick={() => { setShowPasscode(false); setPasscode(''); }}
                  className="text-[11px] font-bold text-white/30 hover:text-white/50 transition-colors"
                >
                  Annuler
                </button>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
