import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Info, AlertTriangle, CheckCircle, X, Bell } from 'lucide-react';
import { SignalBus } from '../core/SignalBus';

interface ToastMessage {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'warning' | 'error' | 'success';
}

export const Toast: React.FC = () => {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const signalBus = SignalBus.getInstance();

  useEffect(() => {
    const unsubscribe = signalBus.subscribe('ghost:notification', (signal) => {
      const newToast: ToastMessage = {
        id: Math.random().toString(36).substr(2, 9),
        title: signal.payload.title || 'Système',
        message: signal.payload.message,
        type: signal.payload.type || 'info',
      };
      
      setToasts(prev => [...prev, newToast]);
      
      // Auto-remove after 5 seconds
      setTimeout(() => {
        setToasts(prev => prev.filter(t => t.id !== newToast.id));
      }, 5000);
    });

    return () => { unsubscribe(); };
  }, []);

  const removeToast = (id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  return (
    <div className="fixed top-16 right-6 z-[1000] flex flex-col gap-3 pointer-events-none">
      <AnimatePresence>
        {toasts.map(toast => (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, x: 100, scale: 0.9 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 100, scale: 0.9 }}
            className="pointer-events-auto w-72 glass-ultraThick rounded-2xl border border-white/20 ghost-shadow-lg p-4 flex gap-3 overflow-hidden group"
          >
            <div className={`mt-0.5 ${
              toast.type === 'error' ? 'text-[var(--alert-coral)]' :
              toast.type === 'warning' ? 'text-[var(--amber)]' :
              toast.type === 'success' ? 'text-[var(--bio-green)]' :
              'text-[var(--ghost-blue)]'
            }`}>
              {toast.type === 'error' ? <AlertTriangle size={18} /> :
               toast.type === 'warning' ? <AlertTriangle size={18} /> :
               toast.type === 'success' ? <CheckCircle size={18} /> :
               <Info size={18} />}
            </div>
            
            <div className="flex-1 min-w-0">
              <div className="text-xs font-bold truncate">{toast.title}</div>
              <div className="text-[11px] text-[var(--text-muted)] leading-tight mt-0.5 line-clamp-2">
                {toast.message}
              </div>
            </div>

            <button 
              onClick={() => removeToast(toast.id)}
              className="opacity-0 group-hover:opacity-100 transition-opacity text-[var(--text-muted)] hover:text-white"
            >
              <X size={14} />
            </button>

            {/* Progress bar */}
            <motion.div 
              initial={{ width: '100%' }}
              animate={{ width: '0%' }}
              transition={{ duration: 5, ease: 'linear' }}
              className={`absolute bottom-0 left-0 h-0.5 ${
                toast.type === 'error' ? 'bg-[var(--alert-coral)]' :
                toast.type === 'warning' ? 'bg-[var(--amber)]' :
                toast.type === 'success' ? 'bg-[var(--bio-green)]' :
                'bg-[var(--ghost-blue)]'
              }`}
            />
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
};
