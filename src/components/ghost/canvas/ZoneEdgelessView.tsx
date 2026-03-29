/**
 * ZoneEdgelessView — AFFiNE-like block canvas.
 *
 * Content nodes from the zone's content tree are rendered as positioned blocks
 * on a pannable/zoomable 2D plane. Each block is editable inline.
 * Connections between blocks are drawn as SVG Bezier curves.
 */

import React, { useState, useRef, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  FileText,
  StickyNote,
  Folder,
  Globe,
  Link2,
  Plus,
  Trash2,
  ChevronDown,
  ChevronRight,
  GripVertical,
  Maximize2,
  ZoomIn,
  ZoomOut,
  LayoutGrid,
} from 'lucide-react';
import type {
  ZoneContext,
  ZoneContentNode,
  ContentNodeType,
  EdgelessPosition,
} from '../../../types/zoneContext';

// ─── Helpers ─────────────────────────────────────────────────────────────────

function generateId(): string {
  return `el_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

const NODE_ICONS: Record<ContentNodeType, React.FC<{ size?: number; className?: string }>> = {
  document: FileText,
  note: StickyNote,
  folder: Folder,
  embed: Globe,
  link: Link2,
  widget: Globe,
  agent: Globe,
  workflow: Globe,
  dataset: Globe,
};

const DEFAULT_BLOCK_SIZE = { width: 280, height: 180 };

function getEdgelessNodes(zone: ZoneContext): ZoneContentNode[] {
  return zone.contentTree.filter(n => n.data.edgeless);
}

function getConnections(zone: ZoneContext): { from: string; to: string }[] {
  const connections: { from: string; to: string }[] = [];
  const nodeIds = new Set(zone.contentTree.map(n => n.id));

  for (const node of zone.contentTree) {
    // Parent-child
    if (node.children) {
      for (const childId of node.children) {
        if (nodeIds.has(childId)) connections.push({ from: node.id, to: childId });
      }
    }
    // Explicit connections
    if (node.connectedTo) {
      for (const toId of node.connectedTo) {
        if (nodeIds.has(toId)) connections.push({ from: node.id, to: toId });
      }
    }
  }
  return connections;
}

// ─── Component ───────────────────────────────────────────────────────────────

interface Props {
  zone: ZoneContext;
  onZoneChange: (zone: ZoneContext) => void;
}

export const ZoneEdgelessView: React.FC<Props> = ({ zone, onZoneChange }) => {
  const containerRef = useRef<HTMLDivElement>(null);

  // Pan / Zoom
  const [camera, setCamera] = useState({ x: 0, y: 0, zoom: 1 });
  const [isPanning, setIsPanning] = useState(false);
  const panStart = useRef({ x: 0, y: 0, cx: 0, cy: 0 });

  // Drag
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const dragOffset = useRef({ x: 0, y: 0 });

  // Selection
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(null);

  const edgelessNodes = useMemo(() => getEdgelessNodes(zone), [zone]);
  const connections = useMemo(() => getConnections(zone), [zone]);

  // ─── Mutations ─────────────────────────────────────────────────────────

  const updateNode = useCallback((id: string, updater: (n: ZoneContentNode) => ZoneContentNode) => {
    onZoneChange({
      ...zone,
      contentTree: zone.contentTree.map(n => n.id === id ? updater(n) : n),
      updatedAt: Date.now(),
    });
  }, [zone, onZoneChange]);

  const addBlock = useCallback((type: ContentNodeType, x?: number, y?: number) => {
    const px = x ?? ((-camera.x + 400) / camera.zoom);
    const py = y ?? ((-camera.y + 300) / camera.zoom);
    const newNode: ZoneContentNode = {
      id: generateId(),
      type,
      label: type === 'note' ? 'New Note' : type === 'document' ? 'Untitled' : `New ${type}`,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      data: {
        content: '',
        edgeless: { x: px, y: py, ...DEFAULT_BLOCK_SIZE },
      },
    };
    onZoneChange({
      ...zone,
      contentTree: [...zone.contentTree, newNode],
      updatedAt: Date.now(),
    });
    setSelectedBlockId(newNode.id);
  }, [zone, onZoneChange, camera]);

  const deleteBlock = useCallback((id: string) => {
    onZoneChange({
      ...zone,
      contentTree: zone.contentTree.filter(n => n.id !== id),
      updatedAt: Date.now(),
    });
    if (selectedBlockId === id) setSelectedBlockId(null);
  }, [zone, onZoneChange, selectedBlockId]);

  // ─── Pan Handlers ─────────────────────────────────────────────────────

  const handleCanvasMouseDown = useCallback((e: React.MouseEvent) => {
    if (e.target !== containerRef.current && e.target !== (containerRef.current?.firstChild as Element)) return;
    setSelectedBlockId(null);
    setIsPanning(true);
    panStart.current = { x: e.clientX, y: e.clientY, cx: camera.x, cy: camera.y };
  }, [camera]);

  const handleCanvasMouseMove = useCallback((e: React.MouseEvent) => {
    if (isPanning) {
      const dx = e.clientX - panStart.current.x;
      const dy = e.clientY - panStart.current.y;
      setCamera(c => ({ ...c, x: panStart.current.cx + dx, y: panStart.current.cy + dy }));
      return;
    }

    if (draggingId) {
      const x = (e.clientX - camera.x) / camera.zoom - dragOffset.current.x;
      const y = (e.clientY - camera.y) / camera.zoom - dragOffset.current.y;
      updateNode(draggingId, n => ({
        ...n,
        updatedAt: Date.now(),
        data: { ...n.data, edgeless: { ...n.data.edgeless!, x, y } },
      }));
    }
  }, [isPanning, draggingId, camera, updateNode]);

  const handleCanvasMouseUp = useCallback(() => {
    setIsPanning(false);
    setDraggingId(null);
  }, []);

  const handleWheel = useCallback((e: React.WheelEvent) => {
    if (e.ctrlKey || e.metaKey) {
      // Zoom
      e.preventDefault();
      const factor = e.deltaY > 0 ? 0.95 : 1.05;
      setCamera(c => ({ ...c, zoom: Math.max(0.2, Math.min(3, c.zoom * factor)) }));
    } else {
      // Pan
      setCamera(c => ({ ...c, x: c.x - e.deltaX, y: c.y - e.deltaY }));
    }
  }, []);

  // ─── Block Drag ────────────────────────────────────────────────────────

  const handleBlockMouseDown = useCallback((e: React.MouseEvent, nodeId: string, edgeless: EdgelessPosition) => {
    e.stopPropagation();
    setSelectedBlockId(nodeId);
    setDraggingId(nodeId);
    const mx = (e.clientX - camera.x) / camera.zoom;
    const my = (e.clientY - camera.y) / camera.zoom;
    dragOffset.current = { x: mx - edgeless.x, y: my - edgeless.y };
  }, [camera]);

  // ─── Zoom controls ────────────────────────────────────────────────────

  const zoomIn = () => setCamera(c => ({ ...c, zoom: Math.min(3, c.zoom * 1.2) }));
  const zoomOut = () => setCamera(c => ({ ...c, zoom: Math.max(0.2, c.zoom / 1.2) }));
  const zoomFit = () => setCamera({ x: 0, y: 0, zoom: 1 });

  const autoArrange = useCallback(() => {
    const cols = Math.ceil(Math.sqrt(edgelessNodes.length));
    const gap = 20;
    let idx = 0;
    const updatedTree = zone.contentTree.map(n => {
      if (!n.data.edgeless) return n;
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      idx++;
      return {
        ...n,
        updatedAt: Date.now(),
        data: {
          ...n.data,
          edgeless: {
            ...n.data.edgeless,
            x: col * (DEFAULT_BLOCK_SIZE.width + gap) + 40,
            y: row * (DEFAULT_BLOCK_SIZE.height + gap) + 40,
          },
        },
      };
    });
    onZoneChange({ ...zone, contentTree: updatedTree, updatedAt: Date.now() });
  }, [zone, edgelessNodes, onZoneChange]);

  // ─── Connection SVG ────────────────────────────────────────────────────

  const renderConnections = () => {
    const nodeMap = new Map<string, ZoneContentNode>(zone.contentTree.map(n => [n.id, n]));
    return connections.map(({ from, to }, i) => {
      const fromNode = nodeMap.get(from);
      const toNode = nodeMap.get(to);
      if (!fromNode?.data.edgeless || !toNode?.data.edgeless) return null;
      const fe = fromNode.data.edgeless;
      const te = toNode.data.edgeless;
      const x1 = fe.x + fe.width / 2;
      const y1 = fe.y + fe.height;
      const x2 = te.x + te.width / 2;
      const y2 = te.y;
      const midY = (y1 + y2) / 2;
      return (
        <path
          key={`${from}-${to}-${i}`}
          d={`M ${x1} ${y1} C ${x1} ${midY}, ${x2} ${midY}, ${x2} ${y2}`}
          fill="none"
          stroke="rgba(255,255,255,0.12)"
          strokeWidth={1.5 / camera.zoom}
          strokeDasharray={`${4 / camera.zoom}`}
        />
      );
    });
  };

  // ─── Render Block ──────────────────────────────────────────────────────

  const renderBlock = (node: ZoneContentNode) => {
    const e = node.data.edgeless!;
    const Icon = NODE_ICONS[node.type] || FileText;
    const isSelected = selectedBlockId === node.id;

    return (
      <div
        key={node.id}
        className={`
          absolute group select-none
          rounded-xl border transition-shadow duration-150
          ${isSelected
            ? 'border-[var(--ghost-blue)]/60 shadow-[0_0_20px_rgba(0,122,255,0.15)]'
            : 'border-white/[0.08] hover:border-white/20'
          }
          bg-black/40 backdrop-blur-xl overflow-hidden
        `}
        style={{
          left: e.x,
          top: e.y,
          width: e.width,
          height: e.collapsed ? 40 : e.height,
        }}
        onMouseDown={(ev) => handleBlockMouseDown(ev, node.id, e)}
      >
        {/* Block header */}
        <div className="flex items-center gap-2 px-3 py-2 border-b border-white/[0.06] cursor-grab active:cursor-grabbing">
          <GripVertical size={12} className="text-white/20 opacity-0 group-hover:opacity-100 transition-opacity" />
          <Icon size={14} className="text-white/40" />
          <input
            type="text"
            value={node.label}
            onChange={(ev) => updateNode(node.id, n => ({ ...n, label: ev.target.value, updatedAt: Date.now() }))}
            onClick={e => e.stopPropagation()}
            onMouseDown={e => e.stopPropagation()}
            className="flex-1 bg-transparent text-xs font-semibold text-white/80 outline-none truncate"
          />
          <button
            onClick={(ev) => { ev.stopPropagation(); updateNode(node.id, n => ({ ...n, data: { ...n.data, edgeless: { ...n.data.edgeless!, collapsed: !n.data.edgeless!.collapsed } } })); }}
            className="text-white/20 hover:text-white/60 transition-colors"
          >
            {e.collapsed ? <ChevronRight size={12} /> : <ChevronDown size={12} />}
          </button>
          <button
            onClick={(ev) => { ev.stopPropagation(); deleteBlock(node.id); }}
            className="text-white/20 hover:text-red-400 transition-colors opacity-0 group-hover:opacity-100"
          >
            <Trash2 size={12} />
          </button>
        </div>

        {/* Block content */}
        {!e.collapsed && (
          <div className="p-3 h-[calc(100%-36px)]">
            {(node.type === 'document' || node.type === 'note') ? (
              <textarea
                value={node.data.content || ''}
                onChange={(ev) => updateNode(node.id, n => ({ ...n, data: { ...n.data, content: ev.target.value }, updatedAt: Date.now() }))}
                onClick={e => e.stopPropagation()}
                onMouseDown={e => e.stopPropagation()}
                className="w-full h-full bg-transparent text-xs text-white/70 outline-none resize-none leading-relaxed placeholder-white/20"
                placeholder={node.type === 'note' ? 'Write a note...' : 'Start writing...'}
              />
            ) : node.type === 'link' ? (
              <div className="space-y-2">
                <input
                  type="url"
                  value={node.data.url || ''}
                  onChange={(ev) => updateNode(node.id, n => ({ ...n, data: { ...n.data, url: ev.target.value }, updatedAt: Date.now() }))}
                  onClick={e => e.stopPropagation()}
                  onMouseDown={e => e.stopPropagation()}
                  className="w-full bg-white/5 border border-white/10 rounded-md px-2 py-1 text-xs text-white/70 outline-none"
                  placeholder="https://..."
                />
              </div>
            ) : (
              <div className="text-xs text-white/30 italic">
                {node.type} block
              </div>
            )}
          </div>
        )}

        {/* Tags */}
        {node.tags && node.tags.length > 0 && !e.collapsed && (
          <div className="absolute bottom-2 left-3 flex gap-1">
            {node.tags.map(tag => (
              <span key={tag} className="px-1.5 py-0.5 rounded bg-white/5 text-[8px] text-white/30 font-medium">
                {tag}
              </span>
            ))}
          </div>
        )}

        {/* Favorite indicator */}
        {node.isFavorite && (
          <div className="absolute top-2 right-2 w-1.5 h-1.5 rounded-full bg-[var(--amber)]" />
        )}
      </div>
    );
  };

  // ─── Render ────────────────────────────────────────────────────────────

  return (
    <div className="flex-1 flex flex-col relative overflow-hidden bg-black/20">
      {/* Top toolbar */}
      <motion.div
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="absolute top-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1 p-1 rounded-xl bg-black/60 backdrop-blur-xl border border-white/10 shadow-2xl"
      >
        <button
          onClick={() => addBlock('document')}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-white/60 hover:text-white hover:bg-white/10 transition-colors text-xs font-medium"
          title="Add Document block"
        >
          <FileText size={14} /> Doc
        </button>
        <button
          onClick={() => addBlock('note')}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-white/60 hover:text-white hover:bg-white/10 transition-colors text-xs font-medium"
          title="Add Sticky Note"
        >
          <StickyNote size={14} /> Note
        </button>
        <button
          onClick={() => addBlock('folder')}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-white/60 hover:text-white hover:bg-white/10 transition-colors text-xs font-medium"
          title="Add Folder block"
        >
          <Folder size={14} /> Folder
        </button>
        <button
          onClick={() => addBlock('link')}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-white/60 hover:text-white hover:bg-white/10 transition-colors text-xs font-medium"
          title="Add Link card"
        >
          <Link2 size={14} /> Link
        </button>

        <div className="w-px h-5 bg-white/10 mx-1" />

        <button
          onClick={autoArrange}
          className="p-1.5 rounded-lg text-white/60 hover:text-white hover:bg-white/10 transition-colors"
          title="Auto-arrange grid"
        >
          <LayoutGrid size={14} />
        </button>
      </motion.div>

      {/* Zoom controls */}
      <div className="absolute bottom-3 right-3 z-20 flex items-center gap-1 p-1 rounded-xl bg-black/60 backdrop-blur-xl border border-white/10">
        <button onClick={zoomIn} className="p-1.5 rounded-lg text-white/60 hover:text-white hover:bg-white/10 transition-colors">
          <ZoomIn size={14} />
        </button>
        <span className="text-[10px] text-white/40 font-mono w-10 text-center">{(camera.zoom * 100).toFixed(0)}%</span>
        <button onClick={zoomOut} className="p-1.5 rounded-lg text-white/60 hover:text-white hover:bg-white/10 transition-colors">
          <ZoomOut size={14} />
        </button>
        <button onClick={zoomFit} className="p-1.5 rounded-lg text-white/60 hover:text-white hover:bg-white/10 transition-colors">
          <Maximize2 size={14} />
        </button>
      </div>

      {/* Hints */}
      <div className="absolute bottom-3 left-3 z-10 text-[9px] text-white/20 space-y-0.5">
        <div>Click canvas to pan &middot; Ctrl+Scroll to zoom</div>
        <div>{edgelessNodes.length} blocks &middot; {connections.length} connections</div>
      </div>

      {/* Canvas */}
      <div
        ref={containerRef}
        className="flex-1 relative"
        onMouseDown={handleCanvasMouseDown}
        onMouseMove={handleCanvasMouseMove}
        onMouseUp={handleCanvasMouseUp}
        onMouseLeave={handleCanvasMouseUp}
        onWheel={handleWheel}
        style={{ cursor: isPanning ? 'grabbing' : 'default' }}
      >
        {/* Transform container */}
        <div
          className="absolute origin-top-left"
          style={{
            transform: `translate(${camera.x}px, ${camera.y}px) scale(${camera.zoom})`,
            width: '100%',
            height: '100%',
          }}
        >
          {/* SVG connections layer */}
          <svg className="absolute inset-0 w-full h-full pointer-events-none overflow-visible" style={{ zIndex: 0 }}>
            {renderConnections()}
          </svg>

          {/* Blocks layer */}
          {edgelessNodes.map(renderBlock)}
        </div>
      </div>
    </div>
  );
};
