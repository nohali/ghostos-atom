import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Clock, Calendar, Cpu, Activity, Wifi, Battery, Thermometer, Zap, TrendingUp, FileText, ChevronRight } from 'lucide-react';
import { GhostAtomRegistry } from '../core/GhostAtomRegistry';
import { SignalBus } from '../core/SignalBus';
import { IVE_SPRINGS } from '../config/designTokens';

interface Widget {
  id: string;
  type: 'clock' | 'calendar' | 'system-stats' | 'quick-notes' | 'weather' | 'fitness-monitor';
  size: 'small' | 'medium' | 'large';
}

const ClockWidget: React.FC<{ size: string }> = ({ size }) => {
  const [time, setTime] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  if (size === 'small') {
    return (
      <div className="flex flex-col items-center justify-center h-full">
        <div className="text-3xl font-black tracking-tight tabular-nums">
          {time.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
        </div>
        <div className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-widest mt-1">
          {time.toLocaleDateString('fr-FR', { weekday: 'short' })}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center h-full gap-2">
      <div className="text-5xl font-black tracking-tighter tabular-nums">
        {time.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
      </div>
      <div className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-widest">
        {time.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}
      </div>
      <div className="flex gap-4 mt-3">
        {[...Array(12)].map((_, i) => {
          const angle = (i * 30 - 90) * (Math.PI / 180);
          const isHour = time.getHours() % 12 === i;
          return (
            <div key={i} className={`w-1.5 h-1.5 rounded-full ${isHour ? 'bg-[var(--ghost-blue)]' : 'bg-white/10'}`} />
          );
        })}
      </div>
    </div>
  );
};

const CalendarWidget: React.FC = () => {
  const now = new Date();
  const day = now.getDate();
  const month = now.toLocaleDateString('fr-FR', { month: 'long' });
  const weekday = now.toLocaleDateString('fr-FR', { weekday: 'long' });

  const events = [
    { time: '09:00', title: 'Sprint Review', color: 'var(--ghost-blue)' },
    { time: '14:00', title: 'Architecture IA', color: 'var(--phantom-purple)' },
    { time: '16:30', title: 'Deploy v15.1', color: 'var(--bio-green)' },
  ];

  return (
    <div className="flex flex-col h-full">
      <div className="text-center pb-3 border-b border-white/5">
        <div className="text-[10px] font-bold uppercase tracking-widest text-[var(--alert-coral)]">{weekday}</div>
        <div className="text-4xl font-black">{day}</div>
        <div className="text-[10px] font-bold uppercase tracking-widest text-[var(--text-muted)] capitalize">{month}</div>
      </div>
      <div className="flex-1 mt-3 space-y-2">
        {events.map((e, i) => (
          <div key={i} className="flex items-center gap-2 px-1">
            <div className="w-1 h-6 rounded-full" style={{ backgroundColor: e.color }} />
            <div className="flex-1">
              <div className="text-[10px] font-bold text-[var(--text-muted)]">{e.time}</div>
              <div className="text-[11px] font-semibold truncate">{e.title}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

const SystemStatsWidget: React.FC = () => {
  const [atomCount, setAtomCount] = useState(0);
  const [avgFitness, setAvgFitness] = useState(0);

  useEffect(() => {
    const registry = GhostAtomRegistry.getInstance();
    const update = () => {
      const atoms = registry.getAll();
      setAtomCount(atoms.length);
      if (atoms.length > 0) {
        setAvgFitness(atoms.reduce((sum, a) => sum + (a.fitness || 0), 0) / atoms.length);
      }
    };
    update();
    const i = setInterval(update, 5000);
    return () => clearInterval(i);
  }, []);

  const stats = [
    { icon: <Cpu size={12} />, label: 'CPU', value: '34%', color: 'var(--ghost-blue)' },
    { icon: <Activity size={12} />, label: 'Atomes', value: String(atomCount), color: 'var(--phantom-purple)' },
    { icon: <TrendingUp size={12} />, label: 'Fitness', value: `${(avgFitness * 100).toFixed(0)}%`, color: 'var(--bio-green)' },
    { icon: <Thermometer size={12} />, label: 'Temp', value: '42°C', color: 'var(--amber)' },
  ];

  return (
    <div className="grid grid-cols-2 gap-2 h-full">
      {stats.map((s, i) => (
        <div key={i} className="flex flex-col items-center justify-center p-2 rounded-xl bg-white/[0.03] border border-white/5">
          <div className="mb-1" style={{ color: s.color }}>{s.icon}</div>
          <div className="text-lg font-black tabular-nums">{s.value}</div>
          <div className="text-[8px] font-bold uppercase tracking-widest text-[var(--text-muted)]">{s.label}</div>
        </div>
      ))}
    </div>
  );
};

const QuickNotesWidget: React.FC = () => {
  const [notes] = useState([
    { title: 'Architecture GhostAtom', preview: 'Modele acteur bio-inspire avec genome evolvable...' },
    { title: 'Pipeline v15', preview: 'Normalize > Classify > Route > Plan > HITL...' },
    { title: 'Sprint Backlog', preview: 'Widgets, Lock Screen, Tiling, iPhone Mirror...' },
  ]);

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-2 pb-2 border-b border-white/5">
        <FileText size={12} className="text-[var(--amber)]" />
        <span className="text-[10px] font-bold uppercase tracking-widest text-[var(--text-muted)]">Notes Rapides</span>
      </div>
      <div className="flex-1 mt-2 space-y-2">
        {notes.map((n, i) => (
          <div key={i} className="p-2 rounded-lg bg-white/[0.03] border border-white/5 cursor-pointer hover:bg-white/[0.06] transition-colors">
            <div className="text-[11px] font-bold truncate">{n.title}</div>
            <div className="text-[9px] text-[var(--text-muted)] truncate mt-0.5">{n.preview}</div>
          </div>
        ))}
      </div>
    </div>
  );
};

const WeatherWidget: React.FC = () => (
  <div className="flex flex-col items-center justify-center h-full">
    <div className="text-4xl mb-1">☀️</div>
    <div className="text-2xl font-black">22°</div>
    <div className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-widest">Paris</div>
    <div className="flex gap-3 mt-3">
      {[
        { h: '14h', t: '24°', icon: '☀️' },
        { h: '17h', t: '21°', icon: '⛅' },
        { h: '20h', t: '18°', icon: '🌙' },
      ].map((f, i) => (
        <div key={i} className="flex flex-col items-center gap-0.5">
          <div className="text-[9px] text-[var(--text-muted)]">{f.h}</div>
          <div className="text-sm">{f.icon}</div>
          <div className="text-[10px] font-bold">{f.t}</div>
        </div>
      ))}
    </div>
  </div>
);

const FitnessMonitorWidget: React.FC = () => {
  const [topAtoms, setTopAtoms] = useState<{ id: string; fitness: number }[]>([]);

  useEffect(() => {
    const update = () => {
      const registry = GhostAtomRegistry.getInstance();
      const atoms = registry.getAll()
        .map(a => ({ id: a.id, fitness: a.fitness || 0 }))
        .sort((a, b) => b.fitness - a.fitness)
        .slice(0, 5);
      setTopAtoms(atoms);
    };
    update();
    const i = setInterval(update, 5000);
    return () => clearInterval(i);
  }, []);

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-2 pb-2 border-b border-white/5">
        <Zap size={12} className="text-[var(--bio-green)]" />
        <span className="text-[10px] font-bold uppercase tracking-widest text-[var(--text-muted)]">Top Fitness</span>
      </div>
      <div className="flex-1 mt-2 space-y-1.5">
        {topAtoms.map((a, i) => (
          <div key={a.id} className="flex items-center gap-2">
            <span className="text-[9px] font-bold text-[var(--text-muted)] w-3">{i + 1}</span>
            <div className="flex-1 h-3 bg-white/5 rounded-full overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${a.fitness * 100}%` }}
                className="h-full rounded-full"
                style={{
                  background: a.fitness >= 0.8 ? 'var(--bio-green)' : a.fitness >= 0.5 ? 'var(--amber)' : 'var(--alert-coral)',
                }}
              />
            </div>
            <span className="text-[9px] font-mono text-[var(--text-muted)] w-8 text-right">{(a.fitness * 100).toFixed(0)}%</span>
          </div>
        ))}
      </div>
    </div>
  );
};

const WidgetCard: React.FC<{ widget: Widget; children: React.ReactNode }> = ({ widget, children }) => {
  const sizeClasses = {
    small: 'w-40 h-40',
    medium: 'w-40 h-[336px]',
    large: 'w-[336px] h-40',
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      whileHover={{ scale: 1.02, y: -2 }}
      transition={IVE_SPRINGS.gentle}
      className={`${sizeClasses[widget.size]} glass-thick rounded-[20px] p-4 cursor-default hover:border-white/20 transition-colors overflow-hidden`}
    >
      {children}
    </motion.div>
  );
};

export const DesktopWidgets: React.FC = () => {
  const [isEditMode, setIsEditMode] = useState(false);
  const [widgets] = useState<Widget[]>([
    { id: 'clock', type: 'clock', size: 'small' },
    { id: 'calendar', type: 'calendar', size: 'medium' },
    { id: 'system', type: 'system-stats', size: 'small' },
    { id: 'weather', type: 'weather', size: 'small' },
    { id: 'fitness', type: 'fitness-monitor', size: 'small' },
    { id: 'notes', type: 'quick-notes', size: 'medium' },
  ]);

  const renderWidget = (widget: Widget) => {
    switch (widget.type) {
      case 'clock': return <ClockWidget size={widget.size} />;
      case 'calendar': return <CalendarWidget />;
      case 'system-stats': return <SystemStatsWidget />;
      case 'quick-notes': return <QuickNotesWidget />;
      case 'weather': return <WeatherWidget />;
      case 'fitness-monitor': return <FitnessMonitorWidget />;
      default: return null;
    }
  };

  return (
    <div className="flex flex-wrap gap-4 content-start">
      {widgets.map(w => (
        <WidgetCard key={w.id} widget={w}>
          {renderWidget(w)}
        </WidgetCard>
      ))}
    </div>
  );
};
