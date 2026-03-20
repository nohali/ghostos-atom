import React from 'react';
import { motion } from 'motion/react';
import { Cpu } from 'lucide-react';
import { GhostAtom } from '../../types/atom';

interface OrchestratorViewProps {
  atoms: GhostAtom[];
  onSelectOrchestrator: (id: string) => void;
}

export const OrchestratorView: React.FC<OrchestratorViewProps> = ({ atoms, onSelectOrchestrator }) => {
  const orchestrators = atoms.filter(a => a.category === 'orchestrator' || a.traits.includes('orchestrator'));
  
  return (
    <div className="h-full flex flex-col p-8 gap-8 overflow-hidden">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">{orchestrators.length} Orchestrateurs</h2>
          <p className="text-xs text-[var(--text-muted)] mt-1">Le cortex cognitif de Ghost OS v15.</p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-6 overflow-y-auto custom-scrollbar pr-2 pb-8">
        {orchestrators.map(orch => (
          <motion.div 
            key={orch.id}
            whileHover={{ scale: 1.02, backgroundColor: 'rgba(255, 255, 255, 0.05)' }}
            onClick={() => onSelectOrchestrator(orch.id)}
            className="p-6 rounded-3xl bg-white/5 border border-white/10 flex flex-col gap-4 cursor-pointer transition-all"
          >
            <div className="flex items-center justify-between">
              <div className="p-3 rounded-2xl bg-[var(--ghost-blue)]/10 text-[var(--ghost-blue)]">
                <Cpu size={24} />
              </div>
              <div className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase ${
                orch.status === 'ACTIVE' ? 'bg-[var(--bio-green)]/10 text-[var(--bio-green)]' : 'bg-white/5 text-[var(--text-muted)]'
              }`}>
                {orch.status}
              </div>
            </div>
            <div>
              <h3 className="text-lg font-bold tracking-tight">{orch.label}</h3>
              <p className="text-[10px] font-mono text-[var(--text-muted)] uppercase tracking-widest mt-1">{orch.id}</p>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex-1 h-1.5 bg-white/5 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-[var(--bio-green)]" 
                  style={{ width: `${orch.fitness * 100}%` }} 
                />
              </div>
              <span className="text-[10px] font-mono font-bold">{(orch.fitness * 100).toFixed(0)}%</span>
            </div>
            <div className="flex flex-wrap gap-1">
              {orch.traits.slice(0, 3).map(trait => (
                <span key={trait} className="px-2 py-0.5 rounded-md bg-white/5 text-[9px] font-bold text-[var(--text-muted)]">
                  {trait}
                </span>
              ))}
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
};
