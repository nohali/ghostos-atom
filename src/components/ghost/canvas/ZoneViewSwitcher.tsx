/**
 * ZoneViewSwitcher — Toolbar to switch between 11 zone view modes.
 */

import React from 'react';
import {
  Layout,
  Columns3,
  Clock,
  Grid3X3,
  FileText,
  Monitor,
  Atom,
  Workflow,
  Pen,
  Frame,
  Network,
} from 'lucide-react';
import type { ZoneViewMode } from '../../../types/zoneContext';

interface ViewModeEntry {
  mode: ZoneViewMode;
  icon: React.FC<{ size?: number; className?: string }>;
  label: string;
}

const VIEW_MODES: ViewModeEntry[] = [
  { mode: 'default',    icon: Layout,    label: 'Default' },
  { mode: 'kanban',     icon: Columns3,  label: 'Kanban' },
  { mode: 'timeline',   icon: Clock,     label: 'Timeline' },
  { mode: 'grid',       icon: Grid3X3,   label: 'Grid' },
  { mode: 'document',   icon: FileText,  label: 'Document' },
  { mode: 'desktop',    icon: Monitor,   label: 'Desktop' },
  { mode: 'atom',       icon: Atom,      label: 'Atom' },
  { mode: 'flow',       icon: Workflow,  label: 'Flow' },
  { mode: 'whiteboard', icon: Pen,       label: 'Whiteboard' },
  { mode: 'edgeless',   icon: Frame,     label: 'Edgeless' },
  { mode: 'graph',      icon: Network,   label: 'Graph' },
];

interface ZoneViewSwitcherProps {
  current: ZoneViewMode;
  onChange: (mode: ZoneViewMode) => void;
}

export const ZoneViewSwitcher: React.FC<ZoneViewSwitcherProps> = ({ current, onChange }) => {
  return (
    <div className="flex items-center gap-0.5 p-1 rounded-xl bg-white/5 border border-white/[0.08]">
      {VIEW_MODES.map(({ mode, icon: Icon, label }) => {
        const isActive = current === mode;
        return (
          <button
            key={mode}
            onClick={() => onChange(mode)}
            title={label}
            className={`
              relative p-1.5 rounded-lg transition-all duration-150
              ${isActive
                ? 'bg-[var(--ghost-blue)]/20 text-[var(--ghost-blue)] shadow-sm'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-white/5'
              }
            `}
          >
            <Icon size={14} />
            {isActive && (
              <div className="absolute -bottom-0.5 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-[var(--ghost-blue)]" />
            )}
          </button>
        );
      })}
    </div>
  );
};
