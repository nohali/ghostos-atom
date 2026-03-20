import React from 'react';
import { TrendingUp, TrendingDown } from 'lucide-react';

interface StatCardProps {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  color: string;
  trend?: number;
}

export const StatCard: React.FC<StatCardProps> = ({ icon, label, value, color, trend }) => (
  <div className="p-4 rounded-2xl bg-white/5 border border-white/10 flex flex-col gap-2">
    <div className="flex items-center justify-between">
      <div className="p-2 rounded-lg bg-white/5" style={{ color }}>
        {icon}
      </div>
      {trend !== undefined && (
        <div className={`flex items-center gap-1 text-[10px] font-bold ${trend >= 0 ? 'text-[var(--bio-green)]' : 'text-[var(--alert-coral)]'}`}>
          {trend >= 0 ? <TrendingUp size={10} /> : <TrendingDown size={10} />}
          {Math.abs(trend)}%
        </div>
      )}
    </div>
    <div className="space-y-0.5">
      <div className="text-[10px] font-bold uppercase tracking-widest text-[var(--text-muted)] opacity-50">{label}</div>
      <div className="text-xl font-bold tracking-tight">{value}</div>
    </div>
  </div>
);
