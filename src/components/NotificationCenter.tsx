import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Bell, X, Info, AlertTriangle, CheckCircle, Zap } from 'lucide-react';
import { SignalBus } from '../core/SignalBus';

interface Notification {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'warning' | 'error' | 'success';
  timestamp: Date;
}

export const NotificationCenter: React.FC<{ isOpen: boolean; onClose: () => void }> = ({ isOpen, onClose }) => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const signalBus = SignalBus.getInstance();

  useEffect(() => {
    const unsubscribe = signalBus.subscribe('ghost:notification', (signal) => {
      const newNotif: Notification = {
        id: Math.random().toString(36).substr(2, 9),
        title: signal.payload.title || 'Système',
        message: signal.payload.message,
        type: signal.payload.type || 'info',
        timestamp: new Date()
      };
      setNotifications(prev => [newNotif, ...prev].slice(0, 20));
    });

    return () => { unsubscribe(); };
  }, []);

  const clearAll = () => setNotifications([]);
  const removeOne = (id: string) => setNotifications(prev => prev.filter(n => n.id !== id));

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[400] bg-black/5 backdrop-blur-[2px]"
            onClick={onClose}
          />
          <motion.div
            initial={{ x: 400, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 400, opacity: 0 }}
            className="fixed top-12 right-4 bottom-20 w-80 glass rounded-2xl border border-white/10 ghost-shadow-lg z-[401] flex flex-col overflow-hidden"
          >
            <div className="p-4 border-b border-white/5 flex items-center justify-between bg-white/5">
              <div className="flex items-center gap-2">
                <Bell size={16} className="text-[var(--ghost-blue)]" />
                <h2 className="text-sm font-bold uppercase tracking-widest">Notifications</h2>
              </div>
              <button 
                onClick={clearAll}
                className="text-[10px] font-bold text-[var(--text-muted)] hover:text-white transition-colors"
              >
                TOUT EFFACER
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-3">
              {notifications.length > 0 ? (
                notifications.map(n => (
                  <motion.div
                    key={n.id}
                    layout
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    className="p-3 rounded-xl bg-white/5 border border-white/5 relative group"
                  >
                    <button 
                      onClick={() => removeOne(n.id)}
                      className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity text-[var(--text-muted)] hover:text-white"
                    >
                      <X size={12} />
                    </button>
                    
                    <div className="flex gap-3">
                      <div className={`mt-1 ${
                        n.type === 'error' ? 'text-[var(--alert-coral)]' :
                        n.type === 'warning' ? 'text-[var(--amber)]' :
                        n.type === 'success' ? 'text-[var(--bio-green)]' :
                        'text-[var(--ghost-blue)]'
                      }`}>
                        {n.type === 'error' ? <AlertTriangle size={14} /> :
                         n.type === 'warning' ? <AlertTriangle size={14} /> :
                         n.type === 'success' ? <CheckCircle size={14} /> :
                         <Info size={14} />}
                      </div>
                      <div className="flex-1 space-y-1">
                        <div className="text-xs font-bold">{n.title}</div>
                        <div className="text-[11px] text-[var(--text-muted)] leading-relaxed">{n.message}</div>
                        
                        {/* Action Buttons */}
                        <div className="flex items-center gap-2 mt-2">
                          <button 
                            className="px-2 py-1 rounded-md bg-white/5 hover:bg-white/10 text-[9px] font-bold text-white/60 transition-colors uppercase tracking-widest"
                            onClick={() => removeOne(n.id)}
                          >
                            Ignorer
                          </button>
                          <button 
                            className="px-2 py-1 rounded-md bg-[var(--ghost-blue)]/20 hover:bg-[var(--ghost-blue)]/30 text-[9px] font-bold text-[var(--ghost-blue)] transition-colors uppercase tracking-widest"
                            onClick={() => {
                              console.log('Action triggered for:', n.id);
                              removeOne(n.id);
                            }}
                          >
                            Ouvrir
                          </button>
                        </div>

                        <div className="text-[9px] font-bold text-white/20 uppercase mt-1">
                          {n.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </div>
                    </div>
                  </motion.div>
                ))
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-[var(--text-muted)] opacity-30">
                  <Bell size={48} className="mb-4" />
                  <p className="text-xs font-bold uppercase tracking-widest">Aucune notification</p>
                </div>
              )}
            </div>

            <div className="p-4 bg-black/20 border-t border-white/5">
              <div className="flex items-center justify-between text-[10px] font-bold text-white/30 uppercase tracking-widest">
                <span>Ghost OS v15 Atomic</span>
                <div className="flex items-center gap-1">
                  <Zap size={10} /> {notifications.length} actives
                </div>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
