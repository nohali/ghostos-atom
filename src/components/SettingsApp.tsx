import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Monitor, Wifi, Shield, Lock, Key, Volume2, Maximize, MousePointer2, 
  Hand, Layout, Grid, Keyboard, Layers, Power, Mic, Accessibility, 
  Eye, Database, Trash2, Cloud, Share2, Globe, History, LayoutPanelLeft, 
  Zap, Settings, Activity, Flag, Cpu, Link, User, ChevronRight, 
  Moon, Sun, Check, Download, Upload, AlertTriangle, Search, CheckCircle2,
  ShieldCheck, Globe2, Fingerprint, EyeOff, MessageSquare, VolumeX, Sliders,
  Sparkles, Wand2, Brain, Languages, FileJson, Type
} from 'lucide-react';
import { useSettings, SettingsTab } from '../hooks/useSettings';
import { AuthGateway } from '../core/AuthGateway';
import { IVE_SPRINGS, Z_INDEX, MAC_OS, GLASS } from '../config/designTokens';

// --- Shared Components ---

const SidebarItem: React.FC<{ 
  id: SettingsTab; 
  active: boolean; 
  icon: React.ReactNode; 
  label: string; 
  onClick: () => void;
}> = ({ id, active, icon, label, onClick }) => (
  <button
    onClick={onClick}
    className={`w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg transition-all group ${
      active ? 'bg-[var(--ghost-blue)] text-white shadow-sm' : 'hover:bg-black/5 text-[var(--text-primary)]'
    }`}
  >
    <div className={`transition-transform duration-300 ${active ? 'scale-110 text-white' : 'text-[var(--ghost-blue)] group-hover:text-[var(--text-primary)]'}`}>
      {icon}
    </div>
    <span className={`text-[13px] truncate ${active ? 'font-medium' : 'font-normal'}`}>{label}</span>
  </button>
);

const Section: React.FC<{ title?: string; children: React.ReactNode }> = ({ title, children }) => (
  <div className="space-y-2 mb-6">
    {title && <h3 className="text-[11px] font-bold uppercase tracking-widest text-[var(--text-muted)] ml-1 opacity-60">{title}</h3>}
    <div className="rounded-xl border border-black/5 overflow-hidden bg-white/[0.03] backdrop-blur-md shadow-sm">
      {children}
    </div>
  </div>
);

const ToggleRow: React.FC<{ 
  icon: React.ReactNode; 
  label: string; 
  description?: string; 
  active: boolean; 
  onToggle: () => void;
}> = ({ icon, label, description, active, onToggle }) => (
  <div className="flex items-center justify-between p-3 hover:bg-white/5 transition-colors border-b border-black/5 last:border-0">
    <div className="flex items-center gap-3">
      <div className="w-7 h-7 rounded-lg bg-white/5 flex items-center justify-center text-[var(--text-muted)]">
        {icon}
      </div>
      <div className="flex flex-col">
        <span className="text-[13px] font-bold">{label}</span>
        {description && <span className="text-[10px] text-[var(--text-muted)]">{description}</span>}
      </div>
    </div>
    <button 
      onClick={onToggle}
      className={`w-9 h-5 rounded-full relative transition-all duration-300 ${active ? 'bg-[var(--bio-green)]' : 'bg-white/10'}`}
    >
      <motion.div 
        animate={{ x: active ? 18 : 2 }}
        className="absolute top-1 left-0 w-3 h-3 rounded-full bg-white shadow-sm"
      />
    </button>
  </div>
);

const SliderRow: React.FC<{ 
  icon: React.ReactNode; 
  label: string; 
  value: number; 
  min: number; 
  max: number; 
  onChange: (val: number) => void;
}> = ({ icon, label, value, min, max, onChange }) => (
  <div className="flex flex-col gap-2 p-3 hover:bg-white/5 transition-colors border-b border-black/5 last:border-0">
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-3">
        <div className="w-7 h-7 rounded-lg bg-white/5 flex items-center justify-center text-[var(--text-muted)]">
          {icon}
        </div>
        <span className="text-[13px] font-bold">{label}</span>
      </div>
      <span className="text-[10px] font-mono opacity-50">{value}</span>
    </div>
    <input 
      type="range" 
      min={min} 
      max={max} 
      value={value} 
      onChange={(e) => onChange(Number(e.target.value))}
      className="w-full h-1 bg-white/10 rounded-full appearance-none cursor-pointer accent-[var(--ghost-blue)]"
    />
  </div>
);

// --- Main App Component ---

export const SettingsApp: React.FC = () => {
  const settings = useSettings();
  const auth = AuthGateway.getInstance();
  const user = auth.getUser();
  const [searchQuery, setSearchQuery] = useState('');

  const categories = [
    {
      title: 'Apparence',
      items: [
        { id: 'appearance', icon: <Monitor size={14} />, label: 'Apparence' },
        { id: 'wallpaper', icon: <LayoutPanelLeft size={14} />, label: 'Fond d\'écran' },
        { id: 'displays', icon: <Maximize size={14} />, label: 'Affichage' },
        { id: 'dock', icon: <Grid size={14} />, label: 'Dock' },
        { id: 'hot-corners', icon: <MousePointer2 size={14} />, label: 'Coins Actifs' },
        { id: 'snapping', icon: <Maximize size={14} />, label: 'Snapping' },
        { id: 'workspaces', icon: <LayoutPanelLeft size={14} />, label: 'Espaces' },
      ]
    },
    {
      title: 'Son',
      items: [
        { id: 'sound', icon: <Volume2 size={14} />, label: 'Son' },
      ]
    },
    {
      title: 'Fichiers',
      items: [
        { id: 'finder', icon: <Search size={14} />, label: 'Finder' },
        { id: 'trash', icon: <Trash2 size={14} />, label: 'Corbeille' },
      ]
    },
    {
      title: 'Réseau & Sécurité',
      items: [
        { id: 'network', icon: <Wifi size={14} />, label: 'Réseau' },
        { id: 'privacy', icon: <Shield size={14} />, label: 'Sécurité' },
        { id: 'sovereignty', icon: <Lock size={14} />, label: 'Souveraineté' },
        { id: 'vault', icon: <Key size={14} />, label: 'Credential Vault' },
      ]
    },
    {
      title: 'Interaction',
      items: [
        { id: 'gestures', icon: <Hand size={14} />, label: 'Gestes' },
        { id: 'shortcuts', icon: <Keyboard size={14} />, label: 'Raccourcis' },
        { id: 'voice', icon: <Mic size={14} />, label: 'Voix' },
      ]
    },
    {
      title: 'Accessibilité',
      items: [
        { id: 'accessibility', icon: <Accessibility size={14} />, label: 'Accessibilité' },
        { id: 'audit-a11y', icon: <CheckCircle2 size={14} />, label: 'Audit A11y' },
      ]
    },
    {
      title: 'Système',
      items: [
        { id: 'startup', icon: <Power size={14} />, label: 'Démarrage' },
        { id: 'performance', icon: <Activity size={14} />, label: 'Performance' },
        { id: 'kernel', icon: <Cpu size={14} />, label: 'Kernel Core' },
        { id: 'intelligence', icon: <Zap size={14} />, label: 'Intelligence' },
        { id: 'pipelines', icon: <Layers size={14} />, label: 'AI Pipelines' },
      ]
    },
    {
      title: 'Données',
      items: [
        { id: 'backup', icon: <Database size={14} />, label: 'Sauvegarde' },
        { id: 'cloud-sync', icon: <Cloud size={14} />, label: 'Cloud Sync' },
        { id: 'p2p-sync', icon: <Share2 size={14} />, label: 'P2P Sync' },
        { id: 'trash', icon: <Trash2 size={14} />, label: 'Corbeille' },
      ]
    },
    {
      title: 'Monitoring',
      items: [
        { id: 'audit-logs', icon: <History size={14} />, label: 'Audit Logs' },
        { id: 'tab-behavior', icon: <LayoutPanelLeft size={14} />, label: 'Onglets' },
      ]
    }
  ];

  const renderAppearance = () => (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <Section title="Mode">
        <div className="grid grid-cols-3 gap-4 p-4">
          <button 
            onClick={() => { settings.setTheme('light'); settings.playSfx('click'); }}
            className={`flex flex-col items-center gap-2 p-2 rounded-xl border-2 transition-all ${settings.theme === 'light' ? 'border-[var(--ghost-blue)] bg-white/5' : 'border-transparent hover:bg-white/5'}`}
          >
            <div className="w-full aspect-video rounded-lg bg-white shadow-inner border border-black/5" />
            <span className="text-[11px] font-medium">Clair</span>
          </button>
          <button 
            onClick={() => { settings.setTheme('dark'); settings.playSfx('click'); }}
            className={`flex flex-col items-center gap-2 p-2 rounded-xl border-2 transition-all ${settings.theme === 'dark' ? 'border-[var(--ghost-blue)] bg-white/5' : 'border-transparent hover:bg-white/5'}`}
          >
            <div className="w-full aspect-video rounded-lg bg-zinc-900 shadow-inner border border-white/5" />
            <span className="text-[11px] font-medium">Sombre</span>
          </button>
          <button 
            onClick={() => { settings.setTheme('auto'); settings.playSfx('click'); }}
            className={`flex flex-col items-center gap-2 p-2 rounded-xl border-2 transition-all ${settings.theme === 'auto' ? 'border-[var(--ghost-blue)] bg-white/5' : 'border-transparent hover:bg-white/5'}`}
          >
            <div className="w-full aspect-video rounded-lg bg-gradient-to-br from-white to-zinc-900 shadow-inner border border-white/5" />
            <span className="text-[11px] font-medium">Automatique</span>
          </button>
        </div>
      </Section>

      <Section title="Personnalisation">
        <SliderRow 
          icon={<Maximize size={16} />} 
          label="Intensité du flou" 
          value={80} 
          min={0} 
          max={120} 
          onChange={(v) => settings.updateKernelConfig('ui_blur_intensity', v)} 
        />
        <SliderRow 
          icon={<Layers size={16} />} 
          label="Opacité du verre" 
          value={70} 
          min={30} 
          max={95} 
          onChange={(v) => settings.updateKernelConfig('ui_glass_opacity', v)} 
        />
      </Section>
    </motion.div>
  );

  const renderWallpaper = () => (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <Section title="Fonds d'écran Ghost OS">
        <div className="p-4 space-y-4">
          <div className="grid grid-cols-4 gap-2">
            {[
              'https://picsum.photos/seed/sequoia1/200/120',
              'https://picsum.photos/seed/sequoia2/200/120',
              'https://picsum.photos/seed/sequoia3/200/120',
              'https://picsum.photos/seed/sequoia4/200/120',
              'https://picsum.photos/seed/sequoia5/200/120',
              'https://picsum.photos/seed/sequoia6/200/120',
              'https://picsum.photos/seed/sequoia7/200/120',
              'https://picsum.photos/seed/sequoia8/200/120',
            ].map((url, i) => (
              <button 
                key={i}
                className="aspect-video rounded-md overflow-hidden border border-black/10 hover:border-[var(--ghost-blue)] transition-all"
              >
                <img src={url} alt="Wallpaper" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
              </button>
            ))}
          </div>
          <button className="w-full py-2 text-[12px] text-[var(--ghost-blue)] hover:underline">
            Ajouter un fond d'écran...
          </button>
        </div>
      </Section>
    </motion.div>
  );

  const renderNetwork = () => (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <Section title="Connectivité">
        <ToggleRow 
          icon={<Wifi size={16} />} 
          label="Wi-Fi" 
          description="Connecté à GhostNet_5G" 
          active={settings.wifiEnabled} 
          onToggle={() => settings.setWifiEnabled(!settings.wifiEnabled)} 
        />
        <ToggleRow 
          icon={<Share2 size={16} />} 
          label="Bluetooth" 
          description="Découvrable en tant que GhostOS-Atomic" 
          active={settings.bluetoothEnabled} 
          onToggle={() => settings.setBluetoothEnabled(!settings.bluetoothEnabled)} 
        />
      </Section>
      
      <Section title="Réseaux Connus">
        <div className="p-4 flex items-center justify-between hover:bg-white/5 transition-colors cursor-pointer">
          <div className="flex items-center gap-3">
            <Wifi size={14} className="text-[var(--bio-green)]" />
            <span className="text-sm font-medium">GhostNet_5G</span>
          </div>
          <Check size={14} className="text-[var(--ghost-blue)]" />
        </div>
        <div className="p-4 flex items-center justify-between hover:bg-white/5 transition-colors cursor-pointer opacity-50">
          <div className="flex items-center gap-3">
            <Wifi size={14} />
            <span className="text-sm font-medium">Getlood_HQ</span>
          </div>
        </div>
      </Section>
    </motion.div>
  );

  const renderPrivacy = () => (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <Section title="Confidentialité">
        <ToggleRow 
          icon={<Fingerprint size={16} />} 
          label="Biométrie" 
          description="Utiliser TouchID / FaceID pour déverrouiller" 
          active={true} 
          onToggle={() => {}} 
        />
        <ToggleRow 
          icon={<EyeOff size={16} />} 
          label="Mode Privé" 
          description="Masquer l'activité des atoms dans l'Observatory" 
          active={false} 
          onToggle={() => {}} 
        />
      </Section>
      <Section title="Sécurité">
        <div className="p-4 flex items-center justify-between hover:bg-white/5 transition-colors cursor-pointer">
          <div className="flex items-center gap-3">
            <ShieldCheck size={14} className="text-[var(--bio-green)]" />
            <span className="text-sm font-medium">Pare-feu Cognitif Actif</span>
          </div>
          <ChevronRight size={14} className="text-[var(--text-muted)]" />
        </div>
      </Section>
    </motion.div>
  );

  const renderAccessibility = () => (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <Section title="Vision">
        <ToggleRow 
          icon={<Activity size={16} />} 
          label="Réduire les animations" 
          description="Désactive les effets de flou et de mouvement" 
          active={false} 
          onToggle={() => {}} 
        />
        <ToggleRow 
          icon={<Sun size={16} />} 
          label="Augmenter le contraste" 
          active={false} 
          onToggle={() => {}} 
        />
      </Section>
      <Section title="Calm Mode">
        <ToggleRow 
          icon={<Moon size={16} />} 
          label="Mode Calme" 
          description="Réduit les stimuli visuels et regroupe les notifications" 
          active={false} 
          onToggle={() => {}} 
        />
      </Section>
    </motion.div>
  );

  const renderIntelligence = () => (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-8">
      <div className="flex items-center gap-6 mb-12">
        <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 flex items-center justify-center text-white shadow-2xl relative overflow-hidden group">
          <div className="absolute inset-0 bg-white/20 opacity-0 group-hover:opacity-100 transition-opacity" />
          <Sparkles size={40} className="relative z-10 animate-pulse" />
        </div>
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Ghost Intelligence</h2>
          <p className="text-[var(--text-muted)] text-sm mt-1">L'intelligence artificielle, intégrée au cœur du système.</p>
        </div>
      </div>

      <Section title="Traitement">
        <ToggleRow 
          icon={<Brain size={16} />} 
          label="Activer Ghost Intelligence" 
          description="Permet au système d'utiliser des modèles de langage pour vous aider."
          active={true} 
          onToggle={() => {}} 
        />
        <div className="flex items-center justify-between p-4 hover:bg-white/5 transition-colors border-b border-white/5 last:border-0">
          <div className="flex items-center gap-4">
            <div className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center text-[var(--text-muted)]">
              <Cpu size={16} />
            </div>
            <div className="flex flex-col">
              <span className="text-sm font-bold">Modèle par défaut</span>
              <span className="text-[11px] text-[var(--text-muted)]">Gemini 3.1 Pro (Local)</span>
            </div>
          </div>
          <button className="px-3 py-1 bg-white/5 hover:bg-white/10 rounded-md text-[11px] font-bold transition-all">Modifier</button>
        </div>
      </Section>

      <Section title="Fonctionnalités">
        <ToggleRow 
          icon={<Wand2 size={16} />} 
          label="Writing Tools" 
          description="Aide à la rédaction, au résumé et à la correction dans toutes les apps."
          active={true} 
          onToggle={() => {}} 
        />
        <ToggleRow 
          icon={<Languages size={16} />} 
          label="Traduction Intelligente" 
          description="Traduisez instantanément du texte dans n'importe quelle application."
          active={false} 
          onToggle={() => {}} 
        />
        <ToggleRow 
          icon={<MessageSquare size={16} />} 
          label="Siri (Nouvelle génération)" 
          description="Une interface plus naturelle et contextuelle."
          active={true} 
          onToggle={() => {}} 
        />
      </Section>
    </motion.div>
  );

  const renderFinder = () => (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <Section title="Préférences Finder">
        <ToggleRow 
          icon={<LayoutPanelLeft size={16} />} 
          label="Afficher les extensions" 
          active={true} 
          onToggle={() => {}} 
        />
        <ToggleRow 
          icon={<Monitor size={16} />} 
          label="Afficher les disques sur le bureau" 
          active={false} 
          onToggle={() => {}} 
        />
      </Section>
      <Section title="Barre Latérale">
        <div className="p-4 space-y-2">
          {['Favoris', 'iCloud', 'Emplacements', 'Tags'].map(item => (
            <div key={item} className="flex items-center gap-3">
              <input type="checkbox" defaultChecked className="rounded border-black/10 accent-[var(--ghost-blue)]" />
              <span className="text-[13px]">{item}</span>
            </div>
          ))}
        </div>
      </Section>
    </motion.div>
  );

  const renderDisplays = () => (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <Section title="Moniteur">
        <div className="p-6 flex flex-col items-center gap-6 bg-gradient-to-b from-white/5 to-transparent">
          <div className="w-48 h-32 rounded-xl border-4 border-zinc-800 bg-zinc-900 shadow-2xl relative overflow-hidden flex items-center justify-center">
            <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/20 to-purple-500/20" />
            <Monitor size={48} className="text-white/20" />
            <div className="absolute bottom-2 left-1/2 -translate-x-1/2 w-12 h-1 bg-white/10 rounded-full" />
          </div>
          <div className="text-center">
            <h4 className="text-sm font-bold">Écran Intégré Retina</h4>
            <p className="text-[10px] text-[var(--text-muted)] mt-1">2880 x 1800 @ 120Hz (ProMotion)</p>
          </div>
        </div>
      </Section>

      <Section title="Luminosité & Couleur">
        <SliderRow 
          icon={<Sun size={16} />} 
          label="Luminosité" 
          value={85} 
          min={0} 
          max={100} 
          onChange={() => {}} 
        />
        <ToggleRow 
          icon={<Sparkles size={16} />} 
          label="True Tone" 
          description="Adapte automatiquement les couleurs de l'écran à l'éclairage ambiant."
          active={true} 
          onToggle={() => {}} 
        />
        <ToggleRow 
          icon={<Moon size={16} />} 
          label="Night Shift" 
          description="Réduit la lumière bleue pour un meilleur sommeil."
          active={false} 
          onToggle={() => {}} 
        />
      </Section>
    </motion.div>
  );

  const renderDock = () => (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <Section title="Taille & Position">
        <SliderRow 
          icon={<Maximize size={16} />} 
          label="Taille du Dock" 
          value={48} 
          min={32} 
          max={128} 
          onChange={() => {}} 
        />
        <SliderRow 
          icon={<Zap size={16} />} 
          label="Agrandissement" 
          value={64} 
          min={0} 
          max={128} 
          onChange={() => {}} 
        />
        <div className="p-3 flex items-center justify-between border-b border-black/5">
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 rounded-lg bg-white/5 flex items-center justify-center text-[var(--text-muted)]">
              <LayoutPanelLeft size={16} />
            </div>
            <span className="text-[13px] font-bold">Position à l'écran</span>
          </div>
          <div className="flex bg-black/10 rounded-lg p-1">
            {['Gauche', 'Bas', 'Droite'].map(pos => (
              <button 
                key={pos}
                className={`px-3 py-1 rounded-md text-[11px] transition-all ${pos === 'Bas' ? 'bg-white/10 shadow-sm font-bold' : 'hover:bg-white/5 opacity-60'}`}
              >
                {pos}
              </button>
            ))}
          </div>
        </div>
      </Section>

      <Section title="Comportement">
        <ToggleRow 
          icon={<EyeOff size={16} />} 
          label="Masquer automatiquement le Dock" 
          active={false} 
          onToggle={() => {}} 
        />
        <ToggleRow 
          icon={<Activity size={16} />} 
          label="Animer les applications à l'ouverture" 
          active={true} 
          onToggle={() => {}} 
        />
        <ToggleRow 
          icon={<CheckCircle2 size={16} />} 
          label="Afficher les indicateurs des apps ouvertes" 
          active={true} 
          onToggle={() => {}} 
        />
      </Section>
    </motion.div>
  );

  const renderHotCorners = () => (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <Section title="Configuration des Coins Actifs">
        <div className="p-8 flex items-center justify-center">
          <div className="w-64 h-40 rounded-xl border-2 border-dashed border-black/10 relative bg-black/5">
            {/* Top Left */}
            <div className="absolute -top-4 -left-4 w-24">
              <select className="w-full bg-white/10 border border-black/5 rounded-md text-[10px] p-1 outline-none">
                <option>Aucune action</option>
                <option>Mission Control</option>
                <option>Bureau</option>
              </select>
            </div>
            {/* Top Right */}
            <div className="absolute -top-4 -right-4 w-24 text-right">
              <select className="w-full bg-white/10 border border-black/5 rounded-md text-[10px] p-1 outline-none">
                <option>Mission Control</option>
                <option>Aucune action</option>
                <option>Bureau</option>
              </select>
            </div>
            {/* Bottom Left */}
            <div className="absolute -bottom-4 -left-4 w-24">
              <select className="w-full bg-white/10 border border-black/5 rounded-md text-[10px] p-1 outline-none">
                <option>Bureau</option>
                <option>Mission Control</option>
                <option>Aucune action</option>
              </select>
            </div>
            {/* Bottom Right */}
            <div className="absolute -bottom-4 -right-4 w-24 text-right">
              <select className="w-full bg-white/10 border border-black/5 rounded-md text-[10px] p-1 outline-none">
                <option>Aucune action</option>
                <option>Mission Control</option>
                <option>Bureau</option>
              </select>
            </div>
            <div className="absolute inset-0 flex items-center justify-center opacity-20">
              <MousePointer2 size={32} />
            </div>
          </div>
        </div>
        <p className="p-4 text-[11px] text-[var(--text-muted)] text-center">
          Déplacez le pointeur vers un coin de l'écran pour déclencher une action.
        </p>
      </Section>
    </motion.div>
  );

  const renderKernel = () => (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <Section title="État du Kernel">
        <div className="p-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-[var(--bio-green)]/10 flex items-center justify-center text-[var(--bio-green)]">
              <Cpu size={24} />
            </div>
            <div>
              <h4 className="text-sm font-bold">Ghost Kernel v2.5.0-atomic</h4>
              <p className="text-[10px] text-[var(--text-muted)]">Uptime: 14 jours, 2 heures, 33 minutes</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-[var(--bio-green)] animate-pulse" />
            <span className="text-[10px] font-bold text-[var(--bio-green)] uppercase tracking-widest">Stable</span>
          </div>
        </div>
      </Section>

      <Section title="Paramètres Avancés">
        <ToggleRow 
          icon={<Zap size={16} />} 
          label="Overclocking Dynamique" 
          description="Augmente les performances lors des tâches intensives."
          active={true} 
          onToggle={() => {}} 
        />
        <ToggleRow 
          icon={<Shield size={16} />} 
          label="Isolation des Atoms" 
          description="Chaque atom s'exécute dans un environnement sandboxé strict."
          active={true} 
          onToggle={() => {}} 
        />
        <ToggleRow 
          icon={<Database size={16} />} 
          label="Garbage Collection Agressif" 
          description="Libère la mémoire dès qu'un atom devient inactif."
          active={false} 
          onToggle={() => {}} 
        />
      </Section>

      <Section title="Ressources">
        <div className="p-4 space-y-4">
          <div className="space-y-1">
            <div className="flex justify-between text-[11px] font-bold">
              <span>Utilisation CPU</span>
              <span>12%</span>
            </div>
            <div className="w-full h-1.5 bg-black/10 rounded-full overflow-hidden">
              <motion.div initial={{ width: 0 }} animate={{ width: '12%' }} className="h-full bg-[var(--ghost-blue)]" />
            </div>
          </div>
          <div className="space-y-1">
            <div className="flex justify-between text-[11px] font-bold">
              <span>Utilisation Mémoire</span>
              <span>4.2 GB / 16 GB</span>
            </div>
            <div className="w-full h-1.5 bg-black/10 rounded-full overflow-hidden">
              <motion.div initial={{ width: 0 }} animate={{ width: '26%' }} className="h-full bg-[var(--phantom-purple)]" />
            </div>
          </div>
        </div>
      </Section>
    </motion.div>
  );

  const renderStartup = () => (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <Section title="Options de Démarrage">
        <ToggleRow 
          icon={<Zap size={16} />} 
          label="Sauter l'animation de démarrage" 
          description="Accélère le temps de boot en désactivant le logo animé."
          active={settings.skipBoot} 
          onToggle={settings.toggleSkipBoot} 
        />
        <ToggleRow 
          icon={<History size={16} />} 
          label="Réouvrir les fenêtres à la connexion" 
          active={true} 
          onToggle={() => {}} 
        />
      </Section>
      <Section title="Mode Éphémère">
        <ToggleRow 
          icon={<Trash2 size={16} />} 
          label="Démarrage Éphémère" 
          description="Toutes les modifications sont effacées au redémarrage."
          active={false} 
          onToggle={() => {}} 
        />
      </Section>
    </motion.div>
  );

  const renderBackup = () => (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <Section title="Sauvegarde Système">
        <div className="p-6 flex flex-col items-center gap-4 text-center">
          <div className="w-16 h-16 rounded-2xl bg-[var(--ghost-blue)]/10 flex items-center justify-center text-[var(--ghost-blue)]">
            <Database size={32} />
          </div>
          <div>
            <h4 className="text-sm font-bold">Dernière sauvegarde</h4>
            <p className="text-[11px] text-[var(--text-muted)] mt-1">Aujourd'hui à 14:20 (Locale)</p>
          </div>
          <button 
            onClick={settings.exportBackup}
            className="px-6 py-2 bg-[var(--ghost-blue)] text-white rounded-lg text-xs font-bold shadow-lg shadow-blue-500/20 hover:scale-105 transition-transform"
          >
            Sauvegarder maintenant
          </button>
        </div>
      </Section>

      <Section title="Restauration">
        <div className="p-4 flex items-center justify-between hover:bg-white/5 transition-colors cursor-pointer">
          <div className="flex items-center gap-3">
            <Upload size={14} className="text-[var(--phantom-purple)]" />
            <span className="text-sm font-medium">Importer une sauvegarde...</span>
          </div>
          <ChevronRight size={14} className="text-[var(--text-muted)]" />
        </div>
      </Section>
    </motion.div>
  );

  const renderSovereignty = () => (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <Section title="Contrôle de l'Identité">
        <div className="p-6 flex flex-col items-center gap-4 text-center">
          <div className="w-16 h-16 rounded-full bg-gradient-to-tr from-amber-500 to-orange-500 flex items-center justify-center text-white shadow-xl">
            <Shield size={32} />
          </div>
          <div>
            <h4 className="text-sm font-bold">Identité Souveraine Active</h4>
            <p className="text-[11px] text-[var(--text-muted)] mt-1">Vos clés privées ne quittent jamais ce kernel.</p>
          </div>
        </div>
        <ToggleRow 
          icon={<Lock size={16} />} 
          label="Chiffrement de bout en bout" 
          description="Toutes les communications inter-atoms sont chiffrées."
          active={true} 
          onToggle={() => {}} 
        />
      </Section>
      <Section title="Gouvernance">
        <div className="p-4 flex items-center justify-between hover:bg-white/5 transition-colors cursor-pointer">
          <div className="flex items-center gap-3">
            <Globe size={14} className="text-[var(--ghost-blue)]" />
            <span className="text-sm font-medium">Configuration du Noeud P2P</span>
          </div>
          <ChevronRight size={14} className="text-[var(--text-muted)]" />
        </div>
      </Section>
    </motion.div>
  );

  const renderVault = () => (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <Section title="Mots de passe & Clés">
        <div className="p-4 flex items-center justify-between hover:bg-white/5 transition-colors cursor-pointer border-b border-black/5">
          <div className="flex items-center gap-3">
            <Key size={14} className="text-amber-500" />
            <span className="text-sm font-medium">Mots de passe enregistrés</span>
          </div>
          <span className="text-[10px] bg-white/5 px-2 py-0.5 rounded-full">124</span>
        </div>
        <div className="p-4 flex items-center justify-between hover:bg-white/5 transition-colors cursor-pointer">
          <div className="flex items-center gap-3">
            <Fingerprint size={14} className="text-blue-500" />
            <span className="text-sm font-medium">Clés de sécurité (Passkeys)</span>
          </div>
          <ChevronRight size={14} className="text-[var(--text-muted)]" />
        </div>
      </Section>
      <Section title="Options du Vault">
        <ToggleRow 
          icon={<Zap size={16} />} 
          label="Saisie automatique" 
          active={true} 
          onToggle={() => {}} 
        />
        <ToggleRow 
          icon={<ShieldCheck size={16} />} 
          label="Vérification de sécurité" 
          description="Alerte si vos mots de passe sont compromis."
          active={true} 
          onToggle={() => {}} 
        />
      </Section>
    </motion.div>
  );

  const renderGestures = () => (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <Section title="Trackpad & Souris">
        <ToggleRow 
          icon={<Hand size={16} />} 
          label="Clic forcé et retour haptique" 
          active={true} 
          onToggle={() => {}} 
        />
        <SliderRow 
          icon={<MousePointer2 size={16} />} 
          label="Vitesse du pointeur" 
          value={70} 
          min={0} 
          max={100} 
          onChange={() => {}} 
        />
      </Section>
      <Section title="Gestes Multitouch">
        <div className="p-4 space-y-4">
          {[
            { label: 'Balayer entre les pages', desc: 'Faire défiler avec deux doigts' },
            { label: 'Mission Control', desc: 'Balayer vers le haut avec trois doigts' },
            { label: 'Exposé de l\'application', desc: 'Balayer vers le bas avec trois doigts' },
          ].map((g, i) => (
            <div key={i} className="flex items-center justify-between">
              <div className="flex flex-col">
                <span className="text-[13px] font-bold">{g.label}</span>
                <span className="text-[10px] text-[var(--text-muted)]">{g.desc}</span>
              </div>
              <input type="checkbox" defaultChecked className="rounded border-black/10 accent-[var(--ghost-blue)]" />
            </div>
          ))}
        </div>
      </Section>
    </motion.div>
  );

  const renderShortcuts = () => (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <Section title="Raccourcis Système">
        <div className="p-2">
          {[
            { key: '⌘ + Space', action: 'Recherche Ghost' },
            { key: '⌘ + Tab', action: 'Changer d\'application' },
            { key: '⌘ + Shift + 5', action: 'Capture d\'écran' },
            { key: 'Ctrl + ⌘ + Q', action: 'Verrouiller l\'écran' },
          ].map((s, i) => (
            <div key={i} className="flex items-center justify-between p-2 hover:bg-white/5 rounded-lg transition-colors">
              <span className="text-[13px]">{s.action}</span>
              <kbd className="px-2 py-1 bg-black/20 rounded border border-white/5 text-[10px] font-mono">{s.key}</kbd>
            </div>
          ))}
        </div>
      </Section>
      <button className="w-full py-2 text-[12px] text-[var(--ghost-blue)] hover:underline">
        Personnaliser les raccourcis...
      </button>
    </motion.div>
  );

  const renderVoice = () => (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <Section title="Dictée & Voix">
        <ToggleRow 
          icon={<Mic size={16} />} 
          label="Dictée Vocale" 
          description="Appuyez deux fois sur ⌘ pour dicter du texte."
          active={false} 
          onToggle={() => {}} 
        />
        <div className="p-4 flex items-center justify-between border-b border-black/5">
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 rounded-lg bg-white/5 flex items-center justify-center text-[var(--text-muted)]">
              <Globe2 size={16} />
            </div>
            <span className="text-[13px] font-bold">Langue de dictée</span>
          </div>
          <span className="text-[11px] font-medium opacity-60">Français (France)</span>
        </div>
      </Section>
      <Section title="Synthèse Vocale">
        <div className="p-4 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-[13px] font-bold">Voix du système</span>
            <select className="bg-white/10 border border-black/5 rounded-md text-[11px] p-1 outline-none">
              <option>Thomas (Naturelle)</option>
              <option>Audrey (Naturelle)</option>
              <option>Siri (Voix 1)</option>
            </select>
          </div>
          <SliderRow 
            icon={<Volume2 size={16} />} 
            label="Vitesse de lecture" 
            value={50} 
            min={0} 
            max={100} 
            onChange={() => {}} 
          />
        </div>
      </Section>
    </motion.div>
  );

  const renderAuditA11y = () => (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <Section title="Score d'Accessibilité">
        <div className="p-8 flex flex-col items-center gap-4">
          <div className="relative w-32 h-32">
            <svg className="w-full h-full" viewBox="0 0 36 36">
              <path className="text-white/5 stroke-current" strokeWidth="3" fill="none" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
              <path className="text-[var(--bio-green)] stroke-current" strokeWidth="3" strokeDasharray="92, 100" strokeLinecap="round" fill="none" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-2xl font-bold">92</span>
              <span className="text-[10px] uppercase tracking-widest opacity-50">Excellent</span>
            </div>
          </div>
          <p className="text-[11px] text-[var(--text-muted)] text-center max-w-xs">
            Votre interface Ghost OS est hautement accessible. Quelques optimisations de contraste sont possibles.
          </p>
        </div>
      </Section>
      <Section title="Recommandations">
        <div className="p-4 space-y-3">
          <div className="flex items-start gap-3 p-3 bg-amber-500/10 rounded-lg border border-amber-500/20">
            <AlertTriangle size={14} className="text-amber-500 mt-0.5" />
            <div className="flex flex-col">
              <span className="text-[12px] font-bold">Contraste insuffisant</span>
              <span className="text-[10px] opacity-70">Le texte gris sur fond blanc dans l'Observatory est difficile à lire.</span>
            </div>
          </div>
          <div className="flex items-start gap-3 p-3 bg-[var(--bio-green)]/10 rounded-lg border border-[var(--bio-green)]/20">
            <CheckCircle2 size={14} className="text-[var(--bio-green)] mt-0.5" />
            <div className="flex flex-col">
              <span className="text-[12px] font-bold">Navigation clavier</span>
              <span className="text-[10px] opacity-70">Tous les éléments interactifs sont correctement indexés.</span>
            </div>
          </div>
        </div>
      </Section>
    </motion.div>
  );

  const renderPerformance = () => (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <Section title="Profil d'Énergie">
        <div className="grid grid-cols-3 gap-3 p-4">
          {[
            { id: 'eco', label: 'Éco', icon: <Sun size={14} />, color: 'text-emerald-500' },
            { id: 'balanced', label: 'Équilibré', icon: <Zap size={14} />, color: 'text-blue-500' },
            { id: 'turbo', label: 'Turbo', icon: <Activity size={14} />, color: 'text-orange-500' },
          ].map(p => (
            <button 
              key={p.id}
              className={`flex flex-col items-center gap-2 p-3 rounded-xl border transition-all ${p.id === 'balanced' ? 'border-[var(--ghost-blue)] bg-white/5' : 'border-black/5 hover:bg-white/5'}`}
            >
              <div className={`${p.color}`}>{p.icon}</div>
              <span className="text-[11px] font-bold">{p.label}</span>
            </button>
          ))}
        </div>
      </Section>
      <Section title="Optimisation">
        <ToggleRow 
          icon={<Cpu size={16} />} 
          label="Accélération GPU" 
          active={true} 
          onToggle={() => {}} 
        />
        <ToggleRow 
          icon={<Database size={16} />} 
          label="Compression de la RAM" 
          active={true} 
          onToggle={() => {}} 
        />
      </Section>
    </motion.div>
  );

  const renderTrash = () => (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <Section title="Gestion de la Corbeille">
        <div className="p-8 flex flex-col items-center gap-4">
          <div className="w-20 h-20 rounded-3xl bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center text-zinc-400 shadow-inner">
            <Trash2 size={40} />
          </div>
          <div className="text-center">
            <h4 className="text-sm font-bold">La corbeille est vide</h4>
            <p className="text-[11px] text-[var(--text-muted)] mt-1">Libérez de l'espace en supprimant les fichiers inutiles.</p>
          </div>
        </div>
      </Section>
      <Section title="Automatisation">
        <ToggleRow 
          icon={<History size={16} />} 
          label="Vider automatiquement" 
          description="Supprime les éléments après 30 jours."
          active={true} 
          onToggle={() => {}} 
        />
        <ToggleRow 
          icon={<AlertTriangle size={16} />} 
          label="Avertir avant de vider" 
          active={true} 
          onToggle={() => {}} 
        />
      </Section>
    </motion.div>
  );

  const renderCloudSync = () => (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <Section title="Ghost Cloud">
        <div className="p-6 flex flex-col items-center gap-4 text-center">
          <div className="w-16 h-16 rounded-2xl bg-blue-500/10 flex items-center justify-center text-blue-500">
            <Cloud size={32} />
          </div>
          <div>
            <h4 className="text-sm font-bold">Synchronisation Active</h4>
            <p className="text-[11px] text-[var(--text-muted)] mt-1">50 GB / 2 TB utilisés</p>
          </div>
          <div className="w-full h-1.5 bg-black/10 rounded-full overflow-hidden max-w-[200px]">
            <div className="h-full bg-blue-500 w-[2.5%]" />
          </div>
        </div>
      </Section>
      <Section title="Éléments à synchroniser">
        <ToggleRow icon={<Monitor size={16} />} label="Bureau & Documents" active={true} onToggle={() => {}} />
        <ToggleRow icon={<LayoutPanelLeft size={16} />} label="Réglages Système" active={true} onToggle={() => {}} />
        <ToggleRow icon={<Key size={16} />} label="Trousseau d'accès" active={true} onToggle={() => {}} />
      </Section>
    </motion.div>
  );

  const renderP2PSync = () => (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <Section title="Ghost P2P Mesh">
        <div className="p-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-purple-500/10 flex items-center justify-center text-purple-500">
              <Share2 size={24} />
            </div>
            <div>
              <h4 className="text-sm font-bold">Réseau Maillé Local</h4>
              <p className="text-[10px] text-[var(--text-muted)]">3 appareils à proximité</p>
            </div>
          </div>
          <ToggleRow label="" icon={null} active={true} onToggle={() => {}} />
        </div>
      </Section>
      <Section title="Appareils de confiance">
        <div className="p-4 space-y-4">
          {['iPad de Rachid', 'Ghost-Server-01', 'MacBook Pro de Sarah'].map(device => (
            <div key={device} className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Monitor size={14} className="text-[var(--text-muted)]" />
                <span className="text-sm">{device}</span>
              </div>
              <span className="text-[10px] text-[var(--bio-green)] font-bold uppercase tracking-widest">Connecté</span>
            </div>
          ))}
        </div>
      </Section>
    </motion.div>
  );

  const renderAuditLogs = () => (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <Section title="Activité Récente">
        <div className="p-2">
          {[
            { time: '14:22', event: 'Connexion réussie', user: 'Rachid', icon: <CheckCircle2 size={12} className="text-[var(--bio-green)]" /> },
            { time: '14:15', event: 'Modification Kernel Config', user: 'System', icon: <Sliders size={12} className="text-blue-500" /> },
            { time: '13:50', event: 'Tentative de connexion bloquée', user: 'Unknown', icon: <AlertTriangle size={12} className="text-red-500" /> },
            { time: '12:30', event: 'Sauvegarde automatique', user: 'System', icon: <Database size={12} className="text-[var(--text-muted)]" /> },
          ].map((log, i) => (
            <div key={i} className="flex items-center gap-4 p-3 hover:bg-white/5 rounded-lg transition-colors border-b border-black/5 last:border-0">
              <span className="text-[10px] font-mono opacity-40 w-10">{log.time}</span>
              <div className="flex-1 flex flex-col">
                <span className="text-[12px] font-bold">{log.event}</span>
                <span className="text-[10px] text-[var(--text-muted)]">Par {log.user}</span>
              </div>
              {log.icon}
            </div>
          ))}
        </div>
      </Section>
      <button className="w-full py-2 text-[12px] text-[var(--ghost-blue)] hover:underline">
        Exporter les logs complets...
      </button>
    </motion.div>
  );

  const renderTabBehavior = () => (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <Section title="Gestion des Onglets">
        <ToggleRow 
          icon={<LayoutPanelLeft size={16} />} 
          label="Regroupement intelligent" 
          description="Groupe automatiquement les onglets par contexte atomique."
          active={true} 
          onToggle={() => {}} 
        />
        <ToggleRow 
          icon={<Maximize size={16} />} 
          label="Aperçu au survol" 
          active={true} 
          onToggle={() => {}} 
        />
      </Section>
      <Section title="Fermeture">
        <ToggleRow 
          icon={<Trash2 size={16} />} 
          label="Fermer les onglets inactifs" 
          description="Après 24 heures d'inactivité."
          active={false} 
          onToggle={() => {}} 
        />
      </Section>
    </motion.div>
  );

  const renderPipelines = () => (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <Section title="Pipelines AI Actifs">
        <div className="p-4 space-y-4">
          {[
            { name: 'Vision Pipeline', status: 'Running', load: '14%', color: 'bg-blue-500' },
            { name: 'NLP Core', status: 'Idle', load: '0.2%', color: 'bg-zinc-500' },
            { name: 'Audio Processing', status: 'Running', load: '8%', color: 'bg-purple-500' },
          ].map(p => (
            <div key={p.name} className="flex items-center justify-between p-3 bg-white/5 rounded-xl border border-white/5">
              <div className="flex items-center gap-3">
                <div className={`w-2 h-2 rounded-full ${p.status === 'Running' ? 'bg-[var(--bio-green)] animate-pulse' : 'bg-zinc-500'}`} />
                <div className="flex flex-col">
                  <span className="text-[13px] font-bold">{p.name}</span>
                  <span className="text-[10px] text-[var(--text-muted)]">{p.status}</span>
                </div>
              </div>
              <div className="flex flex-col items-end">
                <span className="text-[11px] font-mono">{p.load}</span>
                <div className="w-16 h-1 bg-black/20 rounded-full mt-1 overflow-hidden">
                  <div className={`h-full ${p.color}`} style={{ width: p.load }} />
                </div>
              </div>
            </div>
          ))}
        </div>
      </Section>
      <button className="w-full py-2 text-[12px] text-[var(--ghost-blue)] hover:underline">
        Gérer les modèles...
      </button>
    </motion.div>
  );

  const renderSound = () => (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <Section title="Sortie">
        <div className="p-4 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Volume2 size={16} className="text-[var(--ghost-blue)]" />
              <span className="text-sm font-bold">Haut-parleurs Ghost</span>
            </div>
            <Check size={14} className="text-[var(--ghost-blue)]" />
          </div>
          <SliderRow 
            icon={settings.mute ? <VolumeX size={16} /> : <Volume2 size={16} />} 
            label="Volume de sortie" 
            value={settings.mute ? 0 : 75} 
            min={0} 
            max={100} 
            onChange={() => {}} 
          />
          <ToggleRow 
            icon={<VolumeX size={16} />} 
            label="Silence" 
            active={settings.mute} 
            onToggle={() => settings.setMute(!settings.mute)} 
          />
        </div>
      </Section>
      <Section title="Effets Sonores">
        <ToggleRow 
          icon={<MessageSquare size={16} />} 
          label="Émettre un son lors des notifications" 
          active={true} 
          onToggle={() => {}} 
        />
        <ToggleRow 
          icon={<CheckCircle2 size={16} />} 
          label="Sons de l'interface" 
          active={true} 
          onToggle={() => {}} 
        />
      </Section>
    </motion.div>
  );

  const renderSnapping = () => (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <Section title="Fenêtres Magnétiques">
        <ToggleRow 
          icon={<Maximize size={16} />} 
          label="Activer le snapping" 
          description="Affiche des zones de dépôt lors du déplacement des fenêtres."
          active={true} 
          onToggle={() => {}} 
        />
        <div className="p-4 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-[13px] font-bold">Marge entre les fenêtres</span>
            <span className="text-[10px] font-mono opacity-50">8px</span>
          </div>
          <input type="range" min="0" max="32" defaultValue="8" className="w-full h-1 bg-white/10 rounded-full appearance-none cursor-pointer accent-[var(--ghost-blue)]" />
        </div>
      </Section>
    </motion.div>
  );

  const renderWorkspaces = () => (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <Section title="Espaces de Travail">
        <div className="p-4 space-y-4">
          {[
            { name: 'Développement', icon: <FileJson size={14} /> },
            { name: 'Design', icon: <LayoutPanelLeft size={14} /> },
            { name: 'Communication', icon: <MessageSquare size={14} /> },
          ].map((w, i) => (
            <div key={i} className="flex items-center justify-between p-3 bg-white/5 rounded-xl border border-white/5">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center text-[var(--ghost-blue)]">
                  {w.icon}
                </div>
                <span className="text-sm font-bold">{w.name}</span>
              </div>
              <button className="text-[10px] text-red-500 hover:underline">Supprimer</button>
            </div>
          ))}
          <button className="w-full py-2 border-2 border-dashed border-black/10 rounded-xl text-[12px] text-[var(--text-muted)] hover:border-[var(--ghost-blue)] hover:text-[var(--ghost-blue)] transition-all">
            + Nouvel espace
          </button>
        </div>
      </Section>
    </motion.div>
  );

  const renderContent = () => {
    switch (settings.activeTab) {
      case 'appearance': return renderAppearance();
      case 'wallpaper': return renderWallpaper();
      case 'displays': return renderDisplays();
      case 'dock': return renderDock();
      case 'hot-corners': return renderHotCorners();
      case 'snapping': return renderSnapping();
      case 'workspaces': return renderWorkspaces();
      case 'sound': return renderSound();
      case 'finder': return renderFinder();
      case 'trash': return renderTrash();
      case 'network': return renderNetwork();
      case 'privacy': return renderPrivacy();
      case 'sovereignty': return renderSovereignty();
      case 'vault': return renderVault();
      case 'gestures': return renderGestures();
      case 'shortcuts': return renderShortcuts();
      case 'voice': return renderVoice();
      case 'accessibility': return renderAccessibility();
      case 'audit-a11y': return renderAuditA11y();
      case 'startup': return renderStartup();
      case 'performance': return renderPerformance();
      case 'kernel': return renderKernel();
      case 'intelligence': return renderIntelligence();
      case 'pipelines': return renderPipelines();
      case 'backup': return renderBackup();
      case 'cloud-sync': return renderCloudSync();
      case 'p2p-sync': return renderP2PSync();
      case 'audit-logs': return renderAuditLogs();
      case 'tab-behavior': return renderTabBehavior();
      default:
        return (
          <div className="h-full flex flex-col items-center justify-center text-[var(--text-muted)] opacity-50 p-12 text-center">
            <div className="w-16 h-16 rounded-2xl bg-white/5 flex items-center justify-center mb-4">
              <AlertTriangle size={32} />
            </div>
            <h3 className="text-sm font-bold uppercase tracking-widest mb-2">Module en développement</h3>
            <p className="text-xs max-w-xs leading-relaxed">
              Le module <strong>{settings.activeTab}</strong> est en cours d'implémentation génétique.
            </p>
          </div>
        );
    }
  };

  return (
    <div className="flex h-full overflow-hidden select-none text-[var(--text-primary)] font-sans">
      {/* Sidebar */}
      <div 
        className={`w-[240px] flex flex-col border-r border-black/5 ${MAC_OS.sidebar}`}
      >
        {/* User Profile */}
        <div className="p-4 pt-8 flex items-center gap-3 mb-2">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[var(--ghost-blue)] to-[var(--phantom-purple)] flex items-center justify-center text-white text-lg font-bold shadow-lg">
            {user?.name?.[0] || 'R'}
          </div>
          <div className="flex flex-col overflow-hidden">
            <span className="text-[13px] font-bold truncate">{user?.name || 'Rachid'}</span>
            <span className="text-[10px] text-[var(--text-muted)] uppercase tracking-widest truncate">Admin Local</span>
          </div>
        </div>

        {/* Search */}
        <div className="px-3 mb-4">
          <div className="relative group">
            <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] opacity-50 group-focus-within:text-[var(--ghost-blue)] transition-colors" />
            <input 
              type="text" 
              placeholder="Rechercher"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-black/5 border-none rounded-md py-1.5 pl-8 pr-3 text-[12px] focus:ring-1 focus:ring-[var(--ghost-blue)] outline-none placeholder:text-[var(--text-muted)] placeholder:opacity-40"
            />
          </div>
        </div>

        {/* Navigation */}
        <div className="flex-1 overflow-y-auto px-2 pb-6 space-y-4 custom-scrollbar">
          {categories.map((cat, idx) => (
            <div key={idx} className="space-y-0.5">
              <h4 className="px-2 text-[10px] font-bold uppercase tracking-widest text-[var(--text-muted)] mb-1 opacity-50">{cat.title}</h4>
              {cat.items.map(item => (
                <SidebarItem 
                  key={item.id}
                  id={item.id as SettingsTab}
                  active={settings.activeTab === item.id}
                  icon={item.icon}
                  label={item.label}
                  onClick={() => settings.setActiveTab(item.id as SettingsTab)}
                />
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* Main Content */}
      <div 
        className="flex-1 overflow-y-auto custom-scrollbar"
        style={{ 
          background: settings.theme === 'light' ? 'rgba(255,255,255,0.8)' : 'transparent'
        }}
      >
        <div className="max-w-[700px] mx-auto p-10 pt-12">
          <AnimatePresence mode="wait">
            <motion.div
              key={settings.activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={IVE_SPRINGS.gentle}
            >
              <header className="mb-8">
                <h2 className="text-[24px] font-bold tracking-tight text-[var(--text-primary)]">
                  {categories.flatMap(c => c.items).find(i => i.id === settings.activeTab)?.label || 'Réglages'}
                </h2>
              </header>
              {renderContent()}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};
