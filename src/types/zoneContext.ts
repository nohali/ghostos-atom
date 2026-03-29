/**
 * Ghost OS — Zone Context Types
 * Defines the universal workspace zone model with 11 view modes.
 */

// ─── View Modes ──────────────────────────────────────────────────────────────

export type ZoneViewMode =
  | 'default'
  | 'kanban'
  | 'timeline'
  | 'grid'
  | 'document'
  | 'desktop'
  | 'atom'
  | 'flow'
  | 'whiteboard'
  | 'edgeless'
  | 'graph';

// ─── Content Node ────────────────────────────────────────────────────────────

export type ContentNodeType =
  | 'folder'
  | 'document'
  | 'note'
  | 'widget'
  | 'embed'
  | 'link'
  | 'agent'
  | 'workflow'
  | 'dataset';

export interface EdgelessPosition {
  x: number;
  y: number;
  width: number;
  height: number;
  collapsed?: boolean;
}

export interface WhiteboardShapeData {
  shapeType: 'rect' | 'ellipse' | 'arrow' | 'text' | 'sticky' | 'image' | 'line';
  x: number;
  y: number;
  width: number;
  height: number;
  rotation?: number;
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  text?: string;
  fontSize?: number;
  points?: { x: number; y: number }[];
}

export interface ZoneContentNode {
  id: string;
  type: ContentNodeType;
  label: string;
  parentId?: string;
  children?: string[];
  tags?: string[];
  isFavorite?: boolean;
  createdAt: number;
  updatedAt: number;
  connectedTo?: string[];
  data: {
    content?: string;
    url?: string;
    icon?: string;
    color?: string;
    edgeless?: EdgelessPosition;
    shape?: WhiteboardShapeData;
    [key: string]: any;
  };
}

// ─── Memory ──────────────────────────────────────────────────────────────────

export type MemoryLevel = 'working' | 'shortTerm' | 'longTerm';

export interface MemoryEntry {
  id: string;
  level: MemoryLevel;
  content: string;
  source?: string;
  timestamp: number;
  tags?: string[];
  relevance?: number;
}

// ─── Zone Agent ──────────────────────────────────────────────────────────────

export interface ZoneAgent {
  id: string;
  name: string;
  role: string;
  status: 'idle' | 'active' | 'suspended';
  capabilities?: string[];
}

// ─── Zone Flow ───────────────────────────────────────────────────────────────

export interface ZoneFlow {
  id: string;
  name: string;
  status: 'idle' | 'running' | 'paused' | 'completed' | 'error';
  steps?: { id: string; label: string; status: string }[];
}

// ─── Zone Context (root) ─────────────────────────────────────────────────────

export interface ZoneBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ZoneContext {
  id: string;
  label: string;
  emoji?: string;
  color: string;
  coverUrl?: string;
  viewMode: ZoneViewMode;
  bounds: ZoneBounds;
  contentTree: ZoneContentNode[];
  selectedContentNodeId?: string;
  memory: MemoryEntry[];
  agents: ZoneAgent[];
  flows: ZoneFlow[];
  tags?: string[];
  breadcrumbs?: { id: string; label: string }[];
  createdAt: number;
  updatedAt: number;
}
