import React from 'react';
import { motion } from 'motion/react';
import { Play, RefreshCw, TrendingUp, ShieldCheck, GitBranch, AlertCircle, History, Target } from 'lucide-react';
import { NaturalSelectionEngine } from '../../core/NaturalSelectionEngine';
import { StatCard } from './StatCard';

export const EvolutionView: React.FC = () => {
  const engine = NaturalSelectionEngine.getInstance();
  const engineStatus = engine.getStatus();

  return (
    <div className="h-full flex flex-col p-8 gap-8 overflow-hidden">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Sélection Naturelle</h2>
          <p className="text-xs text-[var(--text-muted)] mt-1">Évolution autonome de la population d'atoms (cycle 60s).</p>
        </div>
        <div className="flex gap-2">
          <button className="flex items-center gap-2 px-4 py-2 bg-[var(--bio-green)]/10 text-[var(--bio-green)] rounded-xl text-xs font-bold transition-all hover:bg-[var(--bio-green)]/20">
            <Play size={14} /> Reprendre
          </button>
          <button className="flex items-center gap-2 px-4 py-2 bg-white/5 hover:bg-white/10 rounded-xl text-xs font-bold transition-all">
            <RefreshCw size={14} /> Forcer Cycle
          </button>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-4">
        <StatCard icon={<TrendingUp size={18} />} label="Fitness Moyenne" value={`${(engineStatus.avgFitness * 100).toFixed(1)}%`} color="var(--bio-green)" trend={+2.4} />
        <StatCard icon={<ShieldCheck size={18} />} label="Stabilité" value={engineStatus.isStable ? 'STABLE' : 'INSTABLE'} color={engineStatus.isStable ? 'var(--bio-green)' : 'var(--alert-coral)'} />
        <StatCard icon={<GitBranch size={18} />} label="Atoms Évoluables" value={engineStatus.totalEvolvable} color="var(--phantom-purple)" />
        <StatCard icon={<AlertCircle size={18} />} label="Risque Extinction" value={engineStatus.lowFitness} color="var(--alert-coral)" />
      </div>

      <div className="flex-1 grid grid-cols-2 gap-8 overflow-hidden">
        <div className="bg-white/5 rounded-[24px] border border-white/5 p-6 flex flex-col gap-4 overflow-hidden">
          <h3 className="text-xs font-bold uppercase tracking-widest opacity-50 flex items-center gap-2">
            <History size={14} /> Historique des Cycles
          </h3>
          <div className="flex-1 overflow-y-auto space-y-3 custom-scrollbar pr-2">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="p-4 rounded-2xl bg-white/5 border border-white/5 flex items-center justify-between group hover:bg-white/10 transition-all">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center text-[var(--text-muted)] group-hover:text-white transition-colors">
                    <RefreshCw size={16} />
                  </div>
                  <div>
                    <div className="text-xs font-bold">Cycle #{1240 - i}</div>
                    <div className="text-[10px] text-[var(--text-muted)]">{i * 60}s ago · 342 atoms évalués</div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs font-bold text-[var(--bio-green)]">+0.02 fitness</div>
                  <div className="text-[10px] text-[var(--text-muted)]">2 mutations · 0 extinction</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white/5 rounded-[24px] border border-white/5 p-6 flex flex-col gap-4">
          <h3 className="text-xs font-bold uppercase tracking-widest opacity-50 flex items-center gap-2">
            <Target size={14} /> Distribution de Fitness
          </h3>
          <div className="flex-1 flex items-end justify-between gap-2 px-4 pb-4">
            {[0.1, 0.2, 0.4, 0.6, 0.8, 0.9, 0.7, 0.5, 0.3, 0.2].map((h, i) => (
              <div key={i} className="flex-1 flex flex-col items-center gap-2">
                <motion.div 
                  initial={{ height: 0 }}
                  animate={{ height: `${h * 100}%` }}
                  className="w-full rounded-t-lg transition-all"
                  style={{ 
                    backgroundColor: i > 7 ? 'var(--bio-green)' : i > 4 ? 'var(--amber)' : 'var(--alert-coral)',
                    opacity: 0.3 + (h * 0.7)
                  }}
                />
                <span className="text-[8px] font-mono opacity-30">{(i * 0.1).toFixed(1)}</span>
              </div>
            ))}
          </div>
          <div className="p-4 rounded-2xl bg-[var(--alert-coral)]/10 border border-[var(--alert-coral)]/20 flex items-center gap-4">
            <div className="p-2 rounded-lg bg-[var(--alert-coral)]/20 text-[var(--alert-coral)]">
              <AlertCircle size={16} />
            </div>
            <div className="flex-1">
              <div className="text-[10px] font-bold text-[var(--alert-coral)] uppercase tracking-widest">Alerte Extinction</div>
              <div className="text-xs text-[var(--alert-coral)]/80">3 atoms critiques (boot-critical) ont une fitness &lt; 0.3.</div>
            </div>
            <button className="px-3 py-1 bg-[var(--alert-coral)] text-white text-[10px] font-bold rounded-lg">Protéger</button>
          </div>
        </div>
      </div>
    </div>
  );
};
