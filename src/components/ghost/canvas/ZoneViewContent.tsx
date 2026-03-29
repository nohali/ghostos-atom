/**
 * ZoneViewContent — Routes the active ZoneViewMode to its corresponding view component.
 */

import React from 'react';
import type { ZoneContext } from '../../../types/zoneContext';
import { ZoneWhiteboardView } from './ZoneWhiteboardView';
import { ZoneEdgelessView } from './ZoneEdgelessView';
import { ZoneGraphView } from './ZoneGraphView';

interface ZoneViewContentProps {
  zone: ZoneContext;
  onZoneChange: (zone: ZoneContext) => void;
}

const PlaceholderView: React.FC<{ mode: string; color: string }> = ({ mode, color }) => (
  <div className="flex-1 flex items-center justify-center text-[var(--text-muted)]">
    <div className="text-center space-y-2">
      <div
        className="w-12 h-12 rounded-2xl mx-auto flex items-center justify-center text-lg font-bold"
        style={{ background: `${color}20`, color }}
      >
        {mode[0].toUpperCase()}
      </div>
      <p className="text-sm font-medium capitalize">{mode} View</p>
      <p className="text-xs opacity-60">Coming soon</p>
    </div>
  </div>
);

export const ZoneViewContent: React.FC<ZoneViewContentProps> = ({ zone, onZoneChange }) => {
  const { viewMode, color } = zone;

  switch (viewMode) {
    case 'whiteboard':
      return <ZoneWhiteboardView zone={zone} onZoneChange={onZoneChange} />;
    case 'edgeless':
      return <ZoneEdgelessView zone={zone} onZoneChange={onZoneChange} />;
    case 'graph':
      return <ZoneGraphView zone={zone} onZoneChange={onZoneChange} />;
    default:
      return <PlaceholderView mode={viewMode} color={color} />;
  }
};
