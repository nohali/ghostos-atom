import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Settings, Monitor, Volume2, Wifi, Cpu, User, Shield, Zap, Layers, Activity, Heart, Eye } from 'lucide-react';
import { GhostAtomRegistry } from '../core/GhostAtomRegistry';
import { TenantAtom } from '../core/TenantAtom';
import { AuthGateway } from '../core/AuthGateway';

export const SystemPreferences: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'display' | 'sound' | 'network' | 'ai' | 'user' | 'security'>('display');
  const registry = GhostAtomRegistry.getInstance();
  const tenantService = TenantAtom.getInstance();
  const authGateway = AuthGateway.getInstance();
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    setUser(authGateway.getUser());
    const unsubscribe = authGateway.onChange(() => {
      setUser(authGateway.getUser());
    });
    return () => { unsubscribe(); };
  }, []);

  const tabs = [
    { id: 'display', label: 'Affichage', icon: <Monitor size={18} /> },
    { id: 'sound', label: 'Son', icon: <Volume2 size={18} /> },
    { id: 'network', label: 'Réseau', icon: <Wifi size={18} /> },
    { id: 'ai', label: 'AI Tiers', icon: <Cpu size={18} /> },
    { id: 'user', label: 'Profil Utilisateur', icon: <User size={18} /> },
    { id: 'security', label: 'Sécurité', icon: <Shield size={18} /> },
  ];

  return (
    <div className="flex h-full bg-[var(--background)] text-[var(--text-primary)]">
      {/* Sidebar */}
      <div className="w-64 border-r border-white/5 bg-black/10 flex flex-col">
        <div className="p-6">
          <h1 className="text-xl font-semibold tracking-tight">Réglages Système</h1>
          <p className="text-[10px] font-bold uppercase tracking-widest text-[var(--text-muted)] mt-1">Ghost OS v15</p>
        </div>
        
        <div className="flex-1 px-3 space-y-1">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all text-left ${
                activeTab === tab.id ? 'bg-[var(--ghost-blue)] text-white shadow-lg shadow-[var(--ghost-blue)]/20' : 'hover:bg-white/5 text-[var(--text-muted)] hover:text-white'
              }`}
            >
              <div className={activeTab === tab.id ? 'text-white' : 'text-[var(--ghost-blue)]'}>{tab.icon}</div>
              <span className="text-sm font-medium">{tab.label}</span>
            </button>
          ))}
        </div>

        <div className="p-4 border-t border-white/5">
          <div className="flex items-center gap-3 p-3 rounded-2xl bg-white/5 border border-white/5">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[var(--ghost-blue)] to-[var(--phantom-purple)] flex items-center justify-center text-white font-bold">
              {user?.name?.charAt(0) || 'U'}
            </div>
            <div className="flex-1 overflow-hidden">
              <div className="text-xs font-bold truncate">{user?.name || 'Utilisateur'}</div>
              <div className="text-[10px] text-[var(--text-muted)] truncate">{user?.email || 'ghost@getlood.com'}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-10">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="max-w-2xl space-y-8"
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-[var(--ghost-blue)]/10 flex items-center justify-center text-[var(--ghost-blue)]">
                {tabs.find(t => t.id === activeTab)?.icon}
              </div>
              <div>
                <h2 className="text-2xl font-semibold tracking-tight">{tabs.find(t => t.id === activeTab)?.label}</h2>
                <p className="text-sm text-[var(--text-muted)]">Gérez vos préférences de {tabs.find(t => t.id === activeTab)?.label.toLowerCase()}</p>
              </div>
            </div>

            {activeTab === 'display' && (
              <div className="space-y-6">
                <SettingGroup label="Apparence">
                  <div className="grid grid-cols-2 gap-4">
                    <AppearanceCard label="Clair" active={false} />
                    <AppearanceCard label="Sombre" active={true} />
                  </div>
                </SettingGroup>
                
                <SettingGroup label="Écran">
                  <RangeSetting label="Luminosité" value={80} />
                  <ToggleSetting label="Night Shift" active={true} />
                </SettingGroup>
              </div>
            )}

            {activeTab === 'ai' && (
              <div className="space-y-6">
                <SettingGroup label="Configuration des Tiers">
                  <div className="space-y-4">
                    <TierCard tier="T0" label="Local / Reflex" active={true} desc="Traitement instantané sur l'appareil" />
                    <TierCard tier="T3" label="Cloud / Mistral" active={true} desc="Raisonnement avancé via Mistral API" />
                    <TierCard tier="T4" label="Hybrid / Claude" active={false} desc="Intelligence maximale pour tâches complexes" />
                  </div>
                </SettingGroup>
                
                <SettingGroup label="Autonomie">
                  <ToggleSetting label="Auto-optimisation des atoms" active={true} />
                  <RangeSetting label="Seuil de mutation" value={30} />
                </SettingGroup>
              </div>
            )}

            {activeTab === 'user' && (
              <div className="space-y-6">
                <SettingGroup label="Profil">
                  <div className="flex items-center gap-6 p-6 rounded-3xl bg-white/5 border border-white/5">
                    <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-[var(--ghost-blue)] to-[var(--phantom-purple)] flex items-center justify-center text-3xl text-white font-bold shadow-2xl">
                      {user?.name?.charAt(0) || 'U'}
                    </div>
                    <div className="space-y-2">
                      <div className="text-xl font-bold">{user?.name || 'Utilisateur'}</div>
                      <div className="text-sm text-[var(--text-muted)]">{user?.email || 'ghost@getlood.com'}</div>
                      <button className="px-4 py-1.5 rounded-lg bg-white/5 border border-white/10 text-xs font-bold hover:bg-white/10 transition-colors">Modifier le profil</button>
                    </div>
                  </div>
                </SettingGroup>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
};

const SettingGroup = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className="space-y-4">
    <h3 className="text-[10px] font-bold uppercase tracking-widest text-[var(--text-muted)]">{label}</h3>
    {children}
  </div>
);

const AppearanceCard = ({ label, active }: { label: string; active: boolean }) => (
  <div className={`p-4 rounded-2xl border transition-all cursor-pointer ${active ? 'bg-[var(--ghost-blue)]/10 border-[var(--ghost-blue)]' : 'bg-white/5 border-white/5 hover:border-white/10'}`}>
    <div className={`w-full aspect-video rounded-lg mb-3 ${label === 'Clair' ? 'bg-white' : 'bg-black'}`} />
    <div className="text-sm font-medium text-center">{label}</div>
  </div>
);

const RangeSetting = ({ label, value }: { label: string; value: number }) => (
  <div className="flex items-center justify-between p-4 rounded-2xl bg-white/5 border border-white/5">
    <span className="text-sm font-medium">{label}</span>
    <div className="flex items-center gap-4 w-48">
      <div className="flex-1 h-1.5 bg-white/10 rounded-full overflow-hidden">
        <div className="h-full bg-[var(--ghost-blue)]" style={{ width: `${value}%` }} />
      </div>
      <span className="text-xs font-mono font-bold">{value}%</span>
    </div>
  </div>
);

const ToggleSetting = ({ label, active }: { label: string; active: boolean }) => (
  <div className="flex items-center justify-between p-4 rounded-2xl bg-white/5 border border-white/5">
    <span className="text-sm font-medium">{label}</span>
    <div className={`w-10 h-5 rounded-full transition-all relative cursor-pointer ${active ? 'bg-[var(--ghost-blue)]' : 'bg-white/10'}`}>
      <div className={`absolute top-1 w-3 h-3 rounded-full bg-white transition-all ${active ? 'left-6' : 'left-1'}`} />
    </div>
  </div>
);

const TierCard = ({ tier, label, active, desc }: { tier: string; label: string; active: boolean; desc: string }) => (
  <div className={`p-4 rounded-2xl border transition-all flex items-center gap-4 ${active ? 'bg-white/5 border-white/10' : 'opacity-50 grayscale border-white/5'}`}>
    <div className="w-12 h-12 rounded-xl bg-black/40 flex items-center justify-center text-[var(--phantom-purple)] font-bold text-lg">{tier}</div>
    <div className="flex-1">
      <div className="text-sm font-bold">{label}</div>
      <div className="text-[10px] text-[var(--text-muted)]">{desc}</div>
    </div>
    <div className={`w-2 h-2 rounded-full ${active ? 'bg-[var(--bio-green)] shadow-[0_0_8px_var(--bio-green)]' : 'bg-white/10'}`} />
  </div>
);
