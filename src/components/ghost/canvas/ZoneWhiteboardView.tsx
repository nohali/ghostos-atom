/**
 * ZoneWhiteboardView — Figma-like whiteboard canvas with drawing primitives.
 *
 * Uses native SVG with internal pan/zoom. Shapes are stored as ZoneContentNode
 * entries with `data.shape`, so they benefit from memory, agents, and favorites.
 */

import React, { useState, useRef, useCallback, useEffect, useMemo } from 'react';
import { motion } from 'motion/react';
import {
  MousePointer2,
  Pencil,
  Square,
  Circle,
  Type,
  ArrowRight,
  StickyNote,
  Eraser,
  Minus,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Trash2,
} from 'lucide-react';
import type { ZoneContext, ZoneContentNode, WhiteboardShapeData } from '../../../types/zoneContext';

// ─── Tool Types ──────────────────────────────────────────────────────────────

type WhiteboardTool =
  | 'select'
  | 'draw'
  | 'rect'
  | 'ellipse'
  | 'text'
  | 'arrow'
  | 'sticky'
  | 'line'
  | 'eraser';

interface ToolEntry {
  tool: WhiteboardTool;
  icon: React.FC<{ size?: number; className?: string }>;
  label: string;
  shortcut?: string;
}

const TOOLS: ToolEntry[] = [
  { tool: 'select',  icon: MousePointer2, label: 'Select',  shortcut: 'V' },
  { tool: 'rect',    icon: Square,        label: 'Rectangle', shortcut: 'R' },
  { tool: 'ellipse', icon: Circle,        label: 'Ellipse',   shortcut: 'O' },
  { tool: 'line',    icon: Minus,         label: 'Line',      shortcut: 'L' },
  { tool: 'arrow',   icon: ArrowRight,    label: 'Arrow',     shortcut: 'A' },
  { tool: 'text',    icon: Type,          label: 'Text',      shortcut: 'T' },
  { tool: 'sticky',  icon: StickyNote,    label: 'Sticky Note', shortcut: 'S' },
  { tool: 'draw',    icon: Pencil,        label: 'Freehand',  shortcut: 'P' },
  { tool: 'eraser',  icon: Eraser,        label: 'Eraser',    shortcut: 'E' },
];

const SHAPE_COLORS = [
  '#007AFF', '#5856D6', '#28CD41', '#FF9500', '#FF3B30',
  '#5AC8FA', '#FF2D55', '#AF52DE', '#FFD60A', '#ffffff',
];

// ─── Helpers ─────────────────────────────────────────────────────────────────

function generateId(): string {
  return `wb_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function getShapeNodes(zone: ZoneContext): ZoneContentNode[] {
  return zone.contentTree.filter(n => n.type === 'widget' && n.data.shape);
}

// ─── Component ───────────────────────────────────────────────────────────────

interface Props {
  zone: ZoneContext;
  onZoneChange: (zone: ZoneContext) => void;
}

export const ZoneWhiteboardView: React.FC<Props> = ({ zone, onZoneChange }) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const [activeTool, setActiveTool] = useState<WhiteboardTool>('select');
  const [selectedShapeId, setSelectedShapeId] = useState<string | null>(null);
  const [fillColor, setFillColor] = useState('#007AFF');
  const [strokeColor, setStrokeColor] = useState('#ffffff');

  // Pan / Zoom state
  const [viewBox, setViewBox] = useState({ x: 0, y: 0, w: 1200, h: 800 });
  const [isPanning, setIsPanning] = useState(false);
  const panStart = useRef({ x: 0, y: 0, vx: 0, vy: 0 });

  // Drawing state
  const [isDrawing, setIsDrawing] = useState(false);
  const drawOrigin = useRef({ x: 0, y: 0 });
  const [drawPreview, setDrawPreview] = useState<WhiteboardShapeData | null>(null);
  const [freehandPoints, setFreehandPoints] = useState<{ x: number; y: number }[]>([]);

  const shapes = useMemo(() => getShapeNodes(zone), [zone]);

  // ─── Keyboard shortcuts ────────────────────────────────────────────────

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).tagName === 'INPUT' || (e.target as HTMLElement).tagName === 'TEXTAREA') return;
      const key = e.key.toUpperCase();
      const tool = TOOLS.find(t => t.shortcut === key);
      if (tool) {
        setActiveTool(tool.tool);
        e.preventDefault();
      }
      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedShapeId) {
          deleteShape(selectedShapeId);
          setSelectedShapeId(null);
        }
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [selectedShapeId]);

  // ─── SVG coordinate helpers ────────────────────────────────────────────

  const svgPoint = useCallback((clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return { x: 0, y: 0 };
    const rect = svg.getBoundingClientRect();
    const scaleX = viewBox.w / rect.width;
    const scaleY = viewBox.h / rect.height;
    return {
      x: viewBox.x + (clientX - rect.left) * scaleX,
      y: viewBox.y + (clientY - rect.top) * scaleY,
    };
  }, [viewBox]);

  // ─── Mutations ─────────────────────────────────────────────────────────

  const addShapeNode = useCallback((shape: WhiteboardShapeData) => {
    const newNode: ZoneContentNode = {
      id: generateId(),
      type: 'widget',
      label: `${shape.shapeType} shape`,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      data: { shape },
    };
    onZoneChange({
      ...zone,
      contentTree: [...zone.contentTree, newNode],
      updatedAt: Date.now(),
    });
    return newNode.id;
  }, [zone, onZoneChange]);

  const deleteShape = useCallback((id: string) => {
    onZoneChange({
      ...zone,
      contentTree: zone.contentTree.filter(n => n.id !== id),
      updatedAt: Date.now(),
    });
  }, [zone, onZoneChange]);

  const updateShapePosition = useCallback((id: string, dx: number, dy: number) => {
    onZoneChange({
      ...zone,
      contentTree: zone.contentTree.map(n => {
        if (n.id !== id || !n.data.shape) return n;
        return {
          ...n,
          updatedAt: Date.now(),
          data: {
            ...n.data,
            shape: { ...n.data.shape, x: n.data.shape.x + dx, y: n.data.shape.y + dy },
          },
        };
      }),
      updatedAt: Date.now(),
    });
  }, [zone, onZoneChange]);

  // ─── Mouse Handlers ───────────────────────────────────────────────────

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (e.button === 1 || (e.button === 0 && e.altKey)) {
      // Middle click or Alt+click → pan
      setIsPanning(true);
      panStart.current = { x: e.clientX, y: e.clientY, vx: viewBox.x, vy: viewBox.y };
      return;
    }

    if (activeTool === 'select') {
      setSelectedShapeId(null);
      return;
    }

    if (activeTool === 'eraser') return;

    const pt = svgPoint(e.clientX, e.clientY);
    drawOrigin.current = pt;
    setIsDrawing(true);

    if (activeTool === 'draw') {
      setFreehandPoints([pt]);
    }
  }, [activeTool, svgPoint, viewBox]);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (isPanning) {
      const dx = e.clientX - panStart.current.x;
      const dy = e.clientY - panStart.current.y;
      const svg = svgRef.current;
      if (!svg) return;
      const rect = svg.getBoundingClientRect();
      const scaleX = viewBox.w / rect.width;
      const scaleY = viewBox.h / rect.height;
      setViewBox(v => ({ ...v, x: panStart.current.vx - dx * scaleX, y: panStart.current.vy - dy * scaleY }));
      return;
    }

    if (!isDrawing) return;

    const pt = svgPoint(e.clientX, e.clientY);
    const ox = drawOrigin.current.x;
    const oy = drawOrigin.current.y;

    if (activeTool === 'draw') {
      setFreehandPoints(prev => [...prev, pt]);
      return;
    }

    const x = Math.min(ox, pt.x);
    const y = Math.min(oy, pt.y);
    const w = Math.abs(pt.x - ox);
    const h = Math.abs(pt.y - oy);

    if (activeTool === 'rect') {
      setDrawPreview({ shapeType: 'rect', x, y, width: w, height: h, fill: fillColor, stroke: strokeColor, strokeWidth: 2 });
    } else if (activeTool === 'ellipse') {
      setDrawPreview({ shapeType: 'ellipse', x, y, width: w, height: h, fill: fillColor, stroke: strokeColor, strokeWidth: 2 });
    } else if (activeTool === 'line' || activeTool === 'arrow') {
      setDrawPreview({
        shapeType: activeTool === 'arrow' ? 'arrow' : 'line',
        x: ox, y: oy, width: 0, height: 0,
        stroke: strokeColor, strokeWidth: 2,
        points: [{ x: ox, y: oy }, { x: pt.x, y: pt.y }],
      });
    } else if (activeTool === 'sticky') {
      setDrawPreview({ shapeType: 'sticky', x, y, width: Math.max(w, 120), height: Math.max(h, 100), fill: '#FFD60A', text: '' });
    } else if (activeTool === 'text') {
      setDrawPreview({ shapeType: 'text', x: ox, y: oy, width: w, height: h, text: 'Text', fill: '#ffffff', fontSize: 18 });
    }
  }, [isPanning, isDrawing, activeTool, svgPoint, fillColor, strokeColor, viewBox]);

  const handleMouseUp = useCallback(() => {
    if (isPanning) {
      setIsPanning(false);
      return;
    }

    if (!isDrawing) return;
    setIsDrawing(false);

    if (activeTool === 'draw' && freehandPoints.length > 1) {
      const xs = freehandPoints.map(p => p.x);
      const ys = freehandPoints.map(p => p.y);
      const minX = Math.min(...xs);
      const minY = Math.min(...ys);
      addShapeNode({
        shapeType: 'line',
        x: minX, y: minY,
        width: Math.max(...xs) - minX,
        height: Math.max(...ys) - minY,
        stroke: strokeColor, strokeWidth: 2,
        points: freehandPoints,
      });
      setFreehandPoints([]);
      return;
    }

    if (drawPreview) {
      if (drawPreview.width > 5 || drawPreview.height > 5 || (drawPreview.points && drawPreview.points.length >= 2)) {
        addShapeNode(drawPreview);
      }
      setDrawPreview(null);
    }
  }, [isPanning, isDrawing, activeTool, freehandPoints, drawPreview, addShapeNode, strokeColor]);

  // ─── Wheel → Zoom ─────────────────────────────────────────────────────

  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    const factor = e.deltaY > 0 ? 1.1 : 0.9;
    const pt = svgPoint(e.clientX, e.clientY);
    setViewBox(v => {
      const nw = v.w * factor;
      const nh = v.h * factor;
      return {
        x: pt.x - (pt.x - v.x) * factor,
        y: pt.y - (pt.y - v.y) * factor,
        w: nw,
        h: nh,
      };
    });
  }, [svgPoint]);

  const zoomIn = () => setViewBox(v => ({ x: v.x + v.w * 0.1, y: v.y + v.h * 0.1, w: v.w * 0.8, h: v.h * 0.8 }));
  const zoomOut = () => setViewBox(v => ({ x: v.x - v.w * 0.125, y: v.y - v.h * 0.125, w: v.w * 1.25, h: v.h * 1.25 }));
  const zoomFit = () => setViewBox({ x: 0, y: 0, w: 1200, h: 800 });

  // ─── Render Shapes ────────────────────────────────────────────────────

  const renderShape = (shape: WhiteboardShapeData, id: string, isSelected: boolean) => {
    const commonProps = {
      key: id,
      className: 'cursor-pointer',
      onClick: (e: React.MouseEvent) => {
        e.stopPropagation();
        if (activeTool === 'select') setSelectedShapeId(id);
        if (activeTool === 'eraser') deleteShape(id);
      },
      style: isSelected ? { filter: 'drop-shadow(0 0 6px rgba(0,122,255,0.6))' } : undefined,
    };

    switch (shape.shapeType) {
      case 'rect':
        return (
          <rect
            {...commonProps}
            x={shape.x} y={shape.y}
            width={shape.width} height={shape.height}
            rx={4}
            fill={shape.fill || 'transparent'}
            stroke={shape.stroke || '#fff'}
            strokeWidth={shape.strokeWidth || 2}
            opacity={0.9}
          />
        );
      case 'ellipse':
        return (
          <ellipse
            {...commonProps}
            cx={shape.x + shape.width / 2}
            cy={shape.y + shape.height / 2}
            rx={shape.width / 2}
            ry={shape.height / 2}
            fill={shape.fill || 'transparent'}
            stroke={shape.stroke || '#fff'}
            strokeWidth={shape.strokeWidth || 2}
            opacity={0.9}
          />
        );
      case 'line':
      case 'arrow': {
        if (!shape.points || shape.points.length < 2) return null;
        const pathD = shape.points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
        return (
          <g {...commonProps}>
            <path
              d={pathD}
              fill="none"
              stroke={shape.stroke || '#fff'}
              strokeWidth={shape.strokeWidth || 2}
              strokeLinecap="round"
              strokeLinejoin="round"
              markerEnd={shape.shapeType === 'arrow' ? 'url(#wb-arrowhead)' : undefined}
            />
          </g>
        );
      }
      case 'sticky':
        return (
          <g {...commonProps}>
            <rect
              x={shape.x} y={shape.y}
              width={shape.width} height={shape.height}
              rx={6}
              fill={shape.fill || '#FFD60A'}
              opacity={0.9}
            />
            <text
              x={shape.x + 10} y={shape.y + 24}
              fill="#1a1a1a"
              fontSize={14}
              fontFamily="Inter, sans-serif"
            >
              {shape.text || 'Sticky'}
            </text>
          </g>
        );
      case 'text':
        return (
          <text
            {...commonProps}
            x={shape.x} y={shape.y + (shape.fontSize || 18)}
            fill={shape.fill || '#fff'}
            fontSize={shape.fontSize || 18}
            fontFamily="Inter, sans-serif"
            fontWeight={500}
          >
            {shape.text || 'Text'}
          </text>
        );
      default:
        return null;
    }
  };

  const renderPreview = () => {
    if (activeTool === 'draw' && freehandPoints.length > 1) {
      const d = freehandPoints.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
      return <path d={d} fill="none" stroke={strokeColor} strokeWidth={2} strokeLinecap="round" opacity={0.6} />;
    }
    if (!drawPreview) return null;
    return renderShape(drawPreview, '__preview__', false);
  };

  // ─── Render ────────────────────────────────────────────────────────────

  return (
    <div ref={containerRef} className="flex-1 flex flex-col relative overflow-hidden bg-black/20">
      {/* Floating Toolbar */}
      <motion.div
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="absolute top-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-0.5 p-1 rounded-xl bg-black/60 backdrop-blur-xl border border-white/10 shadow-2xl"
      >
        {TOOLS.map(({ tool, icon: Icon, label, shortcut }) => (
          <button
            key={tool}
            onClick={() => setActiveTool(tool)}
            title={`${label}${shortcut ? ` (${shortcut})` : ''}`}
            className={`
              p-2 rounded-lg transition-all duration-100
              ${activeTool === tool
                ? 'bg-[var(--ghost-blue)]/30 text-[var(--ghost-blue)]'
                : 'text-white/60 hover:text-white hover:bg-white/10'
              }
            `}
          >
            <Icon size={16} />
          </button>
        ))}

        <div className="w-px h-5 bg-white/10 mx-1" />

        {/* Color pickers */}
        <div className="flex items-center gap-1 px-1">
          <div className="relative">
            <div
              className="w-5 h-5 rounded-md border-2 border-white/20 cursor-pointer"
              style={{ background: fillColor }}
              title="Fill color"
            />
            <input
              type="color"
              value={fillColor}
              onChange={e => setFillColor(e.target.value)}
              className="absolute inset-0 opacity-0 cursor-pointer w-5 h-5"
            />
          </div>
          <div className="relative">
            <div
              className="w-5 h-5 rounded-md border-2 border-white/20 cursor-pointer"
              style={{ background: strokeColor }}
              title="Stroke color"
            />
            <input
              type="color"
              value={strokeColor}
              onChange={e => setStrokeColor(e.target.value)}
              className="absolute inset-0 opacity-0 cursor-pointer w-5 h-5"
            />
          </div>
        </div>
      </motion.div>

      {/* Zoom controls */}
      <div className="absolute bottom-3 right-3 z-20 flex items-center gap-1 p-1 rounded-xl bg-black/60 backdrop-blur-xl border border-white/10">
        <button onClick={zoomIn} className="p-1.5 rounded-lg text-white/60 hover:text-white hover:bg-white/10 transition-colors" title="Zoom in">
          <ZoomIn size={14} />
        </button>
        <button onClick={zoomOut} className="p-1.5 rounded-lg text-white/60 hover:text-white hover:bg-white/10 transition-colors" title="Zoom out">
          <ZoomOut size={14} />
        </button>
        <button onClick={zoomFit} className="p-1.5 rounded-lg text-white/60 hover:text-white hover:bg-white/10 transition-colors" title="Fit to view">
          <Maximize2 size={14} />
        </button>
      </div>

      {/* Selected shape actions */}
      {selectedShapeId && (
        <motion.div
          initial={{ y: 10, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 px-3 py-2 rounded-xl bg-black/60 backdrop-blur-xl border border-white/10"
        >
          <span className="text-xs text-white/40 font-medium">Selected</span>
          <button
            onClick={() => { deleteShape(selectedShapeId); setSelectedShapeId(null); }}
            className="flex items-center gap-1 px-2 py-1 rounded-lg text-red-400 hover:bg-red-500/20 text-xs font-medium transition-colors"
          >
            <Trash2 size={12} /> Delete
          </button>
        </motion.div>
      )}

      {/* Keyboard hints */}
      <div className="absolute bottom-3 left-3 z-10 text-[9px] text-white/20 space-y-0.5">
        <div>Alt+Drag or Middle-click to pan</div>
        <div>Scroll to zoom</div>
      </div>

      {/* SVG Canvas */}
      <svg
        ref={svgRef}
        className="flex-1 w-full h-full"
        viewBox={`${viewBox.x} ${viewBox.y} ${viewBox.w} ${viewBox.h}`}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onWheel={handleWheel}
        style={{ cursor: isPanning ? 'grabbing' : activeTool === 'select' ? 'default' : 'crosshair' }}
      >
        {/* Defs */}
        <defs>
          <marker
            id="wb-arrowhead"
            viewBox="0 -5 10 10"
            refX="8" refY="0"
            orient="auto"
            markerWidth={8}
            markerHeight={8}
          >
            <path d="M 0,-4 L 10,0 L 0,4" fill="currentColor" stroke="none" />
          </marker>
          <pattern id="wb-grid" width={40} height={40} patternUnits="userSpaceOnUse">
            <circle cx={1} cy={1} r={0.5} fill="rgba(255,255,255,0.05)" />
          </pattern>
        </defs>

        {/* Grid background */}
        <rect x={viewBox.x - 1000} y={viewBox.y - 1000} width={viewBox.w + 2000} height={viewBox.h + 2000} fill="url(#wb-grid)" />

        {/* Existing shapes */}
        {shapes.map(node => {
          const shape = node.data.shape!;
          return renderShape(shape, node.id, node.id === selectedShapeId);
        })}

        {/* Draw preview */}
        {renderPreview()}
      </svg>
    </div>
  );
};
