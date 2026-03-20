import React from 'react';
import { motion } from 'motion/react';
import { CheckCircle2, Circle, Clock, Zap, Target, Milestone, ArrowRight, Layers, Cpu, Shield, Globe, Sparkles } from 'lucide-react';

interface RoadmapItem {
  id: string;
  title: string;
  description: string;
  status: 'completed' | 'in-progress' | 'planned';
  level: string;
  tags: string[];
}

const ROADMAP_DATA: RoadmapItem[] = [
  {
    id: 'l0-core',
    title: 'L0: Substrate Core',
    description: 'Initial boot sequence, SignalBus orchestration, and basic Atom registry.',
    status: 'completed',
    level: 'L0',
    tags: ['Kernel', 'Signals', 'Boot']
  },
  {
    id: 'l1-reflex',
    title: 'L1: Reflex Engine',
    description: 'Implementation of ephemeral atoms and reactive system behaviors.',
    status: 'completed',
    level: 'L1',
    tags: ['Reflex', 'Reactive', 'Performance']
  },
  {
    id: 'l2-cortex',
    title: 'L2: Ghost Cortex',
    description: 'Query analysis, tier routing (T0-T4), and complex decision making.',
    status: 'completed',
    level: 'L2',
    tags: ['AI', 'Cortex', 'Routing']
  },
  {
    id: 'l2-pipeline',
    title: 'L2: 8-Stage Pipeline',
    description: 'Full execution pipeline from normalization to feedback loops.',
    status: 'completed',
    level: 'L2',
    tags: ['Pipeline', 'Execution', 'HITL']
  },
  {
    id: 'l3-evolution',
    title: 'L3: Visual Gene Sync',
    description: 'Real-time genetic mutation and visual feedback of system evolution.',
    status: 'in-progress',
    level: 'L3',
    tags: ['Evolution', 'Genetics', 'Visual']
  },
  {
    id: 'l3-whisper',
    title: 'L3: Whisper WASM Integration',
    description: 'Local-first speech-to-text processing for secure voice commands.',
    status: 'completed',
    level: 'L3',
    tags: ['Voice', 'WASM', 'Privacy']
  },
  {
    id: 'l4-global',
    title: 'L4: Global Mesh Sync',
    description: 'Distributed atom synchronization across multiple nodes and tenants.',
    status: 'planned',
    level: 'L4',
    tags: ['Sync', 'Mesh', 'Distributed']
  },
  {
    id: 'l4-autonomous',
    title: 'L4: Autonomous Agency',
    description: 'Self-correcting atoms capable of independent goal pursuit and repair.',
    status: 'planned',
    level: 'L4',
    tags: ['Agents', 'Autonomy', 'Self-Repair']
  }
];

export const RoadmapApp: React.FC = () => {
  return (
    <div className="flex flex-col h-full bg-[var(--background)] text-[var(--text-primary)] overflow-hidden">
      {/* Header */}
      <div className="p-8 border-b border-white/5 bg-white/5 backdrop-blur-md">
        <div className="flex items-center gap-4 mb-2">
          <div className="w-12 h-12 rounded-2xl bg-[var(--ghost-blue)]/20 flex items-center justify-center text-[var(--ghost-blue)]">
            <Milestone size={28} />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Ghost OS Roadmap</h1>
            <p className="text-sm text-[var(--text-muted)] font-medium uppercase tracking-[0.2em]">Atomic Evolution v15.4</p>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
        <div className="max-w-4xl mx-auto space-y-12">
          {/* Summary Stats */}
          <div className="grid grid-cols-3 gap-6">
            <div className="glass-thin p-6 rounded-3xl border border-white/10 flex flex-col gap-2">
              <span className="text-[10px] font-bold uppercase tracking-widest text-[var(--text-muted)]">Complété</span>
              <span className="text-3xl font-bold text-[var(--ghost-blue)]">62%</span>
              <div className="w-full h-1 bg-white/5 rounded-full mt-2 overflow-hidden">
                <div className="h-full bg-[var(--ghost-blue)]" style={{ width: '62%' }} />
              </div>
            </div>
            <div className="glass-thin p-6 rounded-3xl border border-white/10 flex flex-col gap-2">
              <span className="text-[10px] font-bold uppercase tracking-widest text-[var(--text-muted)]">Niveau Actuel</span>
              <span className="text-3xl font-bold text-[var(--phantom-purple)]">L3</span>
              <div className="flex gap-1 mt-2">
                {[0, 1, 2, 3, 4].map(l => (
                  <div key={l} className={`h-1 flex-1 rounded-full ${l <= 3 ? 'bg-[var(--phantom-purple)]' : 'bg-white/5'}`} />
                ))}
              </div>
            </div>
            <div className="glass-thin p-6 rounded-3xl border border-white/10 flex flex-col gap-2">
              <span className="text-[10px] font-bold uppercase tracking-widest text-[var(--text-muted)]">Atomes Actifs</span>
              <span className="text-3xl font-bold text-[var(--emerald)]">142</span>
              <div className="flex items-center gap-1 text-[10px] text-[var(--emerald)] mt-2 font-bold">
                <Zap size={10} /> +12% vs hier
              </div>
            </div>
          </div>

          {/* Timeline */}
          <div className="relative space-y-8">
            <div className="absolute left-6 top-0 bottom-0 w-px bg-gradient-to-b from-[var(--ghost-blue)] via-[var(--phantom-purple)] to-transparent opacity-20" />
            
            {ROADMAP_DATA.map((item, index) => (
              <motion.div 
                key={item.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.1 }}
                className="relative pl-16 group"
              >
                {/* Status Icon */}
                <div className={`absolute left-0 w-12 h-12 rounded-full flex items-center justify-center z-10 transition-all duration-300 ${
                  item.status === 'completed' ? 'bg-[var(--ghost-blue)] text-white shadow-[0_0_20px_rgba(66,133,244,0.4)]' :
                  item.status === 'in-progress' ? 'bg-[var(--phantom-purple)] text-white animate-pulse shadow-[0_0_20px_rgba(138,43,226,0.4)]' :
                  'bg-white/5 text-[var(--text-muted)] border border-white/10'
                }`}>
                  {item.status === 'completed' && <CheckCircle2 size={24} />}
                  {item.status === 'in-progress' && <Zap size={24} />}
                  {item.status === 'planned' && < MilestonesIcon size={24} />}
                </div>

                {/* Card */}
                <div className={`p-6 rounded-[32px] border transition-all duration-300 ${
                  item.status === 'in-progress' ? 'bg-white/5 border-[var(--phantom-purple)]/30 shadow-xl' :
                  'bg-white/5 border-white/5 hover:border-white/20'
                }`}>
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <div className="flex items-center gap-3 mb-1">
                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-widest ${
                          item.level === 'L0' ? 'bg-blue-500/20 text-blue-400' :
                          item.level === 'L1' ? 'bg-emerald-500/20 text-emerald-400' :
                          item.level === 'L2' ? 'bg-amber-500/20 text-amber-400' :
                          item.level === 'L3' ? 'bg-purple-500/20 text-purple-400' :
                          'bg-rose-500/20 text-rose-400'
                        }`}>
                          {item.level}
                        </span>
                        <h3 className="text-lg font-bold">{item.title}</h3>
                      </div>
                      <p className="text-[var(--text-muted)] text-sm leading-relaxed max-w-xl">
                        {item.description}
                      </p>
                    </div>
                    
                    <div className="flex flex-col items-end gap-2">
                      <div className={`text-[10px] font-bold uppercase tracking-widest px-3 py-1 rounded-full ${
                        item.status === 'completed' ? 'text-[var(--ghost-blue)]' :
                        item.status === 'in-progress' ? 'text-[var(--phantom-purple)]' :
                        'text-[var(--text-muted)]'
                      }`}>
                        {item.status === 'completed' ? 'Terminé' :
                         item.status === 'in-progress' ? 'En cours' : 'Planifié'}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {item.tags.map(tag => (
                      <span key={tag} className="px-3 py-1 rounded-full bg-white/5 border border-white/5 text-[10px] font-medium text-[var(--text-muted)]">
                        #{tag}
                      </span>
                    ))}
                  </div>
                </div>
              </motion.div>
            ))}
          </div>

          {/* Vision Section */}
          <div className="p-10 rounded-[40px] bg-gradient-to-br from-[var(--ghost-blue)]/10 to-[var(--phantom-purple)]/10 border border-white/10 relative overflow-hidden group">
            <div className="absolute top-0 right-0 p-12 opacity-10 group-hover:scale-110 transition-transform duration-700">
              <Sparkles size={120} />
            </div>
            <div className="relative z-10 max-w-2xl">
              <h2 className="text-2xl font-bold mb-4 flex items-center gap-3">
                <Milestone className="text-[var(--ghost-blue)]" />
                La Vision Ghost OS
              </h2>
              <p className="text-[var(--text-muted)] leading-relaxed mb-6">
                Ghost OS n'est pas seulement un système d'exploitation, c'est un organisme numérique en constante évolution. 
                Notre objectif est de créer une symbiose parfaite entre l'intelligence artificielle et l'interface utilisateur, 
                où chaque interaction nourrit le génome du système.
              </p>
              <button className="px-6 py-3 bg-white text-black rounded-2xl font-bold text-sm flex items-center gap-2 hover:scale-105 transition-all">
                Rejoindre l'évolution <ArrowRight size={18} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const MilestonesIcon = ({ size }: { size: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6H5a2 2 0 0 0-2 2v3a2 2 0 0 0 2 2h13l4-3.5L18 6Z"/><path d="M12 13v8"/><path d="M12 3v3"/></svg>
);
