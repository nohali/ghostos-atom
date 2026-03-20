import React from 'react';
import { Pause, Trash2, ChevronRight } from 'lucide-react';

interface SignalBusViewProps {
  signals: any[];
  onClear: () => void;
}

export const SignalBusView: React.FC<SignalBusViewProps> = ({ signals, onClear }) => {
  return (
    <div className="h-full flex flex-col p-8 gap-8 overflow-hidden">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Signal Bus</h2>
          <p className="text-xs text-[var(--text-muted)] mt-1">Flux de signaux en temps réel entre les atoms.</p>
        </div>
        <div className="flex gap-2">
          <button className="flex items-center gap-2 px-4 py-2 bg-white/5 hover:bg-white/10 rounded-xl text-xs font-bold transition-all"><Pause size={14} /> Pause</button>
          <button 
            onClick={onClear}
            className="flex items-center gap-2 px-4 py-2 bg-red-500/10 hover:bg-red-500/20 text-red-500 rounded-xl text-xs font-bold transition-all"
          >
            <Trash2 size={14} /> Effacer
          </button>
        </div>
      </div>

      <div className="flex-1 bg-black/40 rounded-[24px] border border-white/5 p-6 font-mono text-[12px] overflow-y-auto custom-scrollbar space-y-3">
        {signals.map((signal, i) => (
          <div key={i} className="flex gap-4 opacity-70 hover:opacity-100 transition-opacity group">
            <span className="text-[var(--text-muted)] shrink-0">[{new Date(signal.timestamp).toLocaleTimeString()}]</span>
            <span className={`font-bold shrink-0 ${signal.type.startsWith('viz:') ? 'text-[var(--phantom-purple)]' : 'text-[var(--bio-green)]'}`}>
              {signal.type.startsWith('viz:') ? 'VIZ' : 'SIGNAL'}
            </span>
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-2">
                <span className="text-[var(--ghost-blue)]">{signal.source}</span>
                <ChevronRight size={10} className="text-[var(--text-muted)]" />
                <span className="text-[var(--text-primary)]">{signal.type}</span>
              </div>
              {signal.payload && (
                <div className="text-[var(--text-muted)] text-[11px] bg-white/5 p-2 rounded-lg mt-1 group-hover:bg-white/10 transition-all">
                  {JSON.stringify(signal.payload)}
                </div>
              )}
            </div>
          </div>
        ))}
        {signals.length === 0 && (
          <div className="h-full flex items-center justify-center text-[var(--text-muted)] italic">En attente de signaux...</div>
        )}
      </div>
    </div>
  );
};
