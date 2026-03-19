import React, { useState, useEffect } from 'react';
import { GhostAtomRegistry } from '../core/GhostAtomRegistry';
import { AuthGateway } from '../core/AuthGateway';
import { Activity, Battery, Wifi, Search, Clock, LogOut, User } from 'lucide-react';

export const MenuBar: React.FC = () => {
  const [time, setTime] = useState(new Date());
  const [atomCount, setAtomCount] = useState(0);
  const [avgFitness, setAvgFitness] = useState(0);
  const authGateway = AuthGateway.getInstance();
  const user = authGateway.getUser();

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    
    const registry = GhostAtomRegistry.getInstance();
    const updateStats = () => {
      const atoms = registry.getAll();
      setAtomCount(atoms.length);
      const totalFitness = atoms.reduce((acc, a) => acc + (a.fitness || 0), 0);
      setAvgFitness(atoms.length > 0 ? totalFitness / atoms.length : 0);
    };

    updateStats();
    const unsubscribe = registry.subscribe(updateStats);

    return () => {
      clearInterval(timer);
      unsubscribe();
    };
  }, []);

  return (
    <div className="h-9 glass flex items-center justify-between px-4 fixed top-0 left-0 right-0 z-50 text-[13px] font-medium">
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-1.5 cursor-pointer hover:bg-[var(--text-primary)]/5 px-2 py-1 rounded-md transition-colors">
          <Activity size={14} className="text-[var(--ghost-blue)]" />
          <span className="font-bold">Ghost OS</span>
        </div>
        <div className="flex items-center gap-4 text-[var(--text-secondary)]">
          <span className="cursor-pointer hover:text-[var(--text-primary)]">Fichier</span>
          <span className="cursor-pointer hover:text-[var(--text-primary)]">Édition</span>
          <span className="cursor-pointer hover:text-[var(--text-primary)]">Vue</span>
          <span className="cursor-pointer hover:text-[var(--text-primary)]">Aller</span>
          <span className="cursor-pointer hover:text-[var(--text-primary)]">Fenêtre</span>
          <span className="cursor-pointer hover:text-[var(--text-primary)]">Aide</span>
        </div>
      </div>

      <div className="flex items-center gap-4 text-[var(--text-secondary)]">
        {user && (
          <div className="flex items-center gap-3 pr-4 border-r border-[var(--border)]/30">
            <div className="flex items-center gap-1.5 text-[var(--text-primary)]">
              <User size={14} className="text-[var(--ghost-blue)]" />
              <span className="font-bold text-[11px] uppercase tracking-wider">{user.name}</span>
            </div>
            <button 
              onClick={() => authGateway.logout()}
              className="hover:text-[var(--alert-coral)] transition-colors"
              title="Déconnexion"
            >
              <LogOut size={14} />
            </button>
          </div>
        )}
        <div className="flex items-center gap-1.5">
          <span className="text-[var(--text-muted)]">atoms:</span>
          <span className="text-[var(--text-primary)]">{atomCount}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className={`w-2 h-2 rounded-full ${avgFitness > 0.7 ? 'bg-[var(--bio-green)]' : avgFitness > 0.4 ? 'bg-[var(--amber)]' : 'bg-[var(--alert-coral)]'}`} />
          <span className="text-[var(--text-primary)]">{avgFitness.toFixed(2)}</span>
        </div>
        <div className="flex items-center gap-3">
          <Wifi size={14} />
          <Battery size={14} />
          <Search size={14} className="cursor-pointer hover:text-[var(--text-primary)]" />
          <div className="flex items-center gap-1.5 ml-1">
            <Clock size={14} />
            <span className="text-[var(--text-primary)]">
              {time.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
