/**
 * ZoneGraphView — Kosmik/Heptabase-like knowledge graph.
 *
 * Visualizes content nodes as an interactive force-directed graph using D3.
 * Nodes are preview cards; edges come from parent-child, connectedTo, and shared tags.
 */

import React, { useEffect, useRef, useState, useMemo, useCallback } from 'react';
import * as d3 from 'd3';
import { motion, AnimatePresence } from 'motion/react';
import {
  Search,
  Filter,
  FileText,
  StickyNote,
  Folder,
  Globe,
  Link2,
  Star,
  Users,
  Workflow,
  Database,
  Atom,
  X,
  ZoomIn,
  ZoomOut,
  Maximize2,
} from 'lucide-react';
import type { ZoneContext, ZoneContentNode, ContentNodeType } from '../../../types/zoneContext';

// ─── D3 Types ────────────────────────────────────────────────────────────────

interface GraphNode extends d3.SimulationNodeDatum {
  id: string;
  label: string;
  type: ContentNodeType;
  tags: string[];
  isFavorite: boolean;
  childCount: number;
  excerpt: string;
}

interface GraphLink extends d3.SimulationLinkDatum<GraphNode> {
  source: string;
  target: string;
  type: 'parent-child' | 'connected' | 'shared-tag';
}

// ─── Constants ───────────────────────────────────────────────────────────────

const NODE_COLORS: Record<ContentNodeType, string> = {
  folder: '#FF9500',
  document: '#007AFF',
  note: '#FFD60A',
  widget: '#5AC8FA',
  embed: '#AF52DE',
  link: '#5856D6',
  agent: '#FF2D55',
  workflow: '#28CD41',
  dataset: '#5AC8FA',
};

const NODE_ICONS: Record<ContentNodeType, React.FC<{ size?: number; className?: string }>> = {
  folder: Folder,
  document: FileText,
  note: StickyNote,
  widget: Globe,
  embed: Globe,
  link: Link2,
  agent: Users,
  workflow: Workflow,
  dataset: Database,
};

// ─── Graph Builder ───────────────────────────────────────────────────────────

function buildGraph(zone: ZoneContext): { nodes: GraphNode[]; links: GraphLink[] } {
  const nodeIds = new Set(zone.contentTree.map(n => n.id));
  const nodes: GraphNode[] = zone.contentTree.map(n => ({
    id: n.id,
    label: n.label,
    type: n.type,
    tags: n.tags || [],
    isFavorite: n.isFavorite || false,
    childCount: n.children?.length || 0,
    excerpt: (n.data.content || '').slice(0, 80),
  }));

  const linkSet = new Set<string>();
  const links: GraphLink[] = [];

  const addLink = (from: string, to: string, type: GraphLink['type']) => {
    const key = `${from}-${to}-${type}`;
    const rev = `${to}-${from}-${type}`;
    if (linkSet.has(key) || linkSet.has(rev)) return;
    if (!nodeIds.has(from) || !nodeIds.has(to)) return;
    if (from === to) return;
    linkSet.add(key);
    links.push({ source: from, target: to, type });
  };

  for (const node of zone.contentTree) {
    // Parent-child from children array
    if (node.children) {
      for (const cid of node.children) addLink(node.id, cid, 'parent-child');
    }
    // Parent-child from parentId
    if (node.parentId && nodeIds.has(node.parentId)) {
      addLink(node.parentId, node.id, 'parent-child');
    }
    // Explicit connections
    if (node.connectedTo) {
      for (const toId of node.connectedTo) addLink(node.id, toId, 'connected');
    }
  }

  // Shared tags (only for small graphs to avoid N^2 explosion)
  if (zone.contentTree.length <= 100) {
    const tagMap = new Map<string, string[]>();
    for (const node of zone.contentTree) {
      for (const tag of (node.tags || [])) {
        if (!tagMap.has(tag)) tagMap.set(tag, []);
        tagMap.get(tag)!.push(node.id);
      }
    }
    for (const [, ids] of tagMap) {
      if (ids.length > 1 && ids.length <= 10) {
        for (let i = 0; i < ids.length; i++) {
          for (let j = i + 1; j < ids.length; j++) {
            addLink(ids[i], ids[j], 'shared-tag');
          }
        }
      }
    }
  }

  return { nodes, links };
}

// ─── Component ───────────────────────────────────────────────────────────────

interface Props {
  zone: ZoneContext;
  onZoneChange: (zone: ZoneContext) => void;
}

export const ZoneGraphView: React.FC<Props> = ({ zone, onZoneChange }) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<ContentNodeType | null>(null);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);

  const { nodes: allNodes, links: allLinks } = useMemo(() => buildGraph(zone), [zone]);

  const filteredNodeIds = useMemo(() => {
    return new Set(
      allNodes
        .filter(n => {
          const matchSearch = !searchTerm || n.label.toLowerCase().includes(searchTerm.toLowerCase());
          const matchType = !filterType || n.type === filterType;
          return matchSearch && matchType;
        })
        .map(n => n.id)
    );
  }, [allNodes, searchTerm, filterType]);

  const nodeTypes = useMemo(() => {
    const types = new Set(allNodes.map(n => n.type));
    return Array.from(types);
  }, [allNodes]);

  const selectedNode = useMemo(() => {
    if (!selectedNodeId) return null;
    return zone.contentTree.find(n => n.id === selectedNodeId) || null;
  }, [selectedNodeId, zone]);

  // ─── D3 Simulation ─────────────────────────────────────────────────────

  useEffect(() => {
    if (!svgRef.current) return;

    const width = svgRef.current.clientWidth || 800;
    const height = svgRef.current.clientHeight || 600;

    d3.select(svgRef.current).selectAll('*').remove();

    const nodes = allNodes.filter(n => filteredNodeIds.has(n.id));
    const nodeIdSet = new Set(nodes.map(n => n.id));
    const links = allLinks.filter(l => nodeIdSet.has(l.source as string) && nodeIdSet.has(l.target as string));

    if (nodes.length === 0) return;

    const svg = d3.select(svgRef.current)
      .attr('viewBox', [0, 0, width, height])
      .call(d3.zoom<SVGSVGElement, unknown>()
        .scaleExtent([0.1, 6])
        .on('zoom', (event) => {
          container.attr('transform', event.transform);
        }) as any);

    const container = svg.append('g');

    // Simulation
    const simulation = d3.forceSimulation<GraphNode>(nodes)
      .force('link', d3.forceLink<GraphNode, GraphLink>(links).id(d => d.id).distance(d => d.type === 'shared-tag' ? 180 : 120))
      .force('charge', d3.forceManyBody().strength(-350))
      .force('center', d3.forceCenter(width / 2, height / 2))
      .force('collision', d3.forceCollide().radius(50));

    // Links
    const link = container.append('g')
      .selectAll('line')
      .data(links)
      .join('line')
      .attr('stroke', d => {
        if (d.type === 'parent-child') return 'rgba(255,255,255,0.15)';
        if (d.type === 'connected') return 'rgba(0,122,255,0.25)';
        return 'rgba(255,255,255,0.06)';
      })
      .attr('stroke-width', d => d.type === 'shared-tag' ? 0.5 : 1.5)
      .attr('stroke-dasharray', d => d.type === 'shared-tag' ? '3,3' : d.type === 'connected' ? '6,3' : 'none');

    // Nodes
    const node = container.append('g')
      .selectAll('g')
      .data(nodes)
      .join('g')
      .attr('cursor', 'pointer')
      .on('click', (_event, d) => {
        setSelectedNodeId(prev => prev === d.id ? null : d.id);
      })
      .on('mouseenter', (_event, d) => setHoveredNodeId(d.id))
      .on('mouseleave', () => setHoveredNodeId(null))
      .call(d3.drag<SVGGElement, GraphNode>()
        .on('start', (event) => {
          if (!event.active) simulation.alphaTarget(0.3).restart();
          event.subject.fx = event.subject.x;
          event.subject.fy = event.subject.y;
        })
        .on('drag', (event) => {
          event.subject.fx = event.x;
          event.subject.fy = event.y;
        })
        .on('end', (event) => {
          if (!event.active) simulation.alphaTarget(0);
          event.subject.fx = null;
          event.subject.fy = null;
        }) as any);

    // Node card background
    node.append('rect')
      .attr('x', -60)
      .attr('y', -22)
      .attr('width', 120)
      .attr('height', 44)
      .attr('rx', 10)
      .attr('fill', 'rgba(0,0,0,0.5)')
      .attr('stroke', d => NODE_COLORS[d.type] || '#fff')
      .attr('stroke-width', 1.5)
      .attr('stroke-opacity', 0.4)
      .attr('class', 'node-card');

    // Type color dot
    node.append('circle')
      .attr('cx', -46)
      .attr('cy', 0)
      .attr('r', 4)
      .attr('fill', d => NODE_COLORS[d.type] || '#fff');

    // Label
    node.append('text')
      .attr('x', -36)
      .attr('y', -4)
      .text(d => d.label.length > 14 ? d.label.slice(0, 13) + '...' : d.label)
      .attr('font-size', '10px')
      .attr('font-weight', '600')
      .attr('fill', 'rgba(255,255,255,0.85)')
      .attr('pointer-events', 'none');

    // Excerpt
    node.append('text')
      .attr('x', -36)
      .attr('y', 10)
      .text(d => {
        if (d.childCount > 0) return `${d.childCount} children`;
        if (d.excerpt) return d.excerpt.slice(0, 18) + (d.excerpt.length > 18 ? '...' : '');
        return d.type;
      })
      .attr('font-size', '8px')
      .attr('fill', 'rgba(255,255,255,0.35)')
      .attr('pointer-events', 'none');

    // Favorite star
    node.filter(d => d.isFavorite)
      .append('circle')
      .attr('cx', 50)
      .attr('cy', -14)
      .attr('r', 3)
      .attr('fill', '#FF9500');

    // Tick
    simulation.on('tick', () => {
      link
        .attr('x1', d => (d.source as any).x)
        .attr('y1', d => (d.source as any).y)
        .attr('x2', d => (d.target as any).x)
        .attr('y2', d => (d.target as any).y);

      node.attr('transform', d => `translate(${d.x},${d.y})`);
    });

    // Highlight on hover / selection
    const highlightNode = (nodeId: string | null) => {
      if (!nodeId) {
        node.style('opacity', 1);
        node.select('.node-card').attr('stroke-width', 1.5);
        link.style('opacity', 1);
        return;
      }
      const connected = new Set<string>();
      links.forEach(l => {
        const sid = (l.source as any).id || l.source;
        const tid = (l.target as any).id || l.target;
        if (sid === nodeId) connected.add(tid);
        if (tid === nodeId) connected.add(sid);
      });
      node.style('opacity', d => d.id === nodeId || connected.has(d.id) ? 1 : 0.12);
      node.select('.node-card')
        .attr('stroke-width', d => d.id === nodeId ? 3 : 1.5)
        .attr('stroke-opacity', d => d.id === nodeId || connected.has(d.id) ? 0.8 : 0.2);
      link.style('opacity', l => {
        const sid = (l.source as any).id || l.source;
        const tid = (l.target as any).id || l.target;
        return sid === nodeId || tid === nodeId ? 0.8 : 0.04;
      });
    };

    // React to external state changes
    highlightNode(selectedNodeId || hoveredNodeId);

    return () => { simulation.stop(); };
  }, [allNodes, allLinks, filteredNodeIds, selectedNodeId, hoveredNodeId]);

  // ─── Render ────────────────────────────────────────────────────────────

  return (
    <div className="flex-1 flex flex-col relative overflow-hidden bg-black/20 rounded-b-xl">
      {/* Top bar */}
      <div className="p-3 bg-white/[0.03] border-b border-white/5 flex items-center gap-3 z-10">
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30" size={13} />
          <input
            type="text"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            placeholder="Search nodes..."
            className="w-full bg-black/20 border border-white/10 rounded-lg pl-8 pr-3 py-1.5 text-xs outline-none focus:border-[var(--ghost-blue)]/50 transition-colors text-white/80 placeholder-white/20"
          />
        </div>

        <div className="flex items-center gap-1.5">
          <Filter size={13} className="text-white/30" />
          <select
            value={filterType || ''}
            onChange={e => setFilterType((e.target.value || null) as ContentNodeType | null)}
            className="bg-black/20 border border-white/10 rounded-lg px-2 py-1.5 text-xs outline-none cursor-pointer text-white/60"
          >
            <option value="">All types</option>
            {nodeTypes.map(t => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>

        {/* Legend */}
        <div className="ml-auto flex items-center gap-3 text-[9px] font-bold uppercase tracking-widest text-white/30">
          {nodeTypes.slice(0, 5).map(t => (
            <div key={t} className="flex items-center gap-1">
              <div className="w-2 h-2 rounded-full" style={{ background: NODE_COLORS[t] }} />
              <span>{t}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Graph */}
      <div className="flex-1 relative">
        <svg ref={svgRef} className="w-full h-full" />

        {/* Empty state */}
        {allNodes.length === 0 && (
          <div className="absolute inset-0 flex items-center justify-center text-white/20">
            <div className="text-center space-y-2">
              <Atom size={40} className="mx-auto opacity-30" />
              <p className="text-sm font-medium">No content nodes</p>
              <p className="text-xs opacity-60">Add content to the zone to see the graph</p>
            </div>
          </div>
        )}

        {/* Selected node detail panel */}
        <AnimatePresence>
          {selectedNode && (
            <motion.div
              initial={{ x: 20, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: 20, opacity: 0 }}
              className="absolute top-4 right-4 w-64 rounded-2xl p-4 bg-black/60 backdrop-blur-xl border border-white/10 shadow-2xl z-10"
            >
              <div className="flex items-center justify-between mb-3">
                <div className="text-[10px] font-bold uppercase tracking-widest text-white/40">Node Details</div>
                <button
                  onClick={() => setSelectedNodeId(null)}
                  className="text-white/30 hover:text-white transition-colors"
                >
                  <X size={14} />
                </button>
              </div>

              <div className="space-y-3">
                <div>
                  <div className="text-base font-semibold text-white/90 tracking-tight">{selectedNode.label}</div>
                  <div className="text-[10px] font-mono text-white/30 mt-0.5">{selectedNode.id}</div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="p-2 rounded-xl bg-white/5 border border-white/5">
                    <div className="text-[8px] font-bold uppercase text-white/30 mb-1">Type</div>
                    <div className="flex items-center gap-1.5">
                      <div className="w-2 h-2 rounded-full" style={{ background: NODE_COLORS[selectedNode.type] }} />
                      <span className="text-xs font-medium text-white/70">{selectedNode.type}</span>
                    </div>
                  </div>
                  <div className="p-2 rounded-xl bg-white/5 border border-white/5">
                    <div className="text-[8px] font-bold uppercase text-white/30 mb-1">Children</div>
                    <span className="text-xs font-mono text-white/70">{selectedNode.children?.length || 0}</span>
                  </div>
                </div>

                {selectedNode.tags && selectedNode.tags.length > 0 && (
                  <div>
                    <div className="text-[8px] font-bold uppercase text-white/30 mb-1.5">Tags</div>
                    <div className="flex flex-wrap gap-1">
                      {selectedNode.tags.map(t => (
                        <span key={t} className="px-1.5 py-0.5 rounded bg-[var(--ghost-blue)]/10 text-[var(--ghost-blue)] text-[9px] font-bold">
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {selectedNode.connectedTo && selectedNode.connectedTo.length > 0 && (
                  <div>
                    <div className="text-[8px] font-bold uppercase text-white/30 mb-1.5">Connected To</div>
                    <div className="space-y-1">
                      {selectedNode.connectedTo.map(cid => {
                        const target = zone.contentTree.find(n => n.id === cid);
                        return (
                          <button
                            key={cid}
                            onClick={() => setSelectedNodeId(cid)}
                            className="block text-xs text-[var(--ghost-blue)] hover:underline truncate w-full text-left"
                          >
                            {target?.label || cid}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {selectedNode.data.content && (
                  <div>
                    <div className="text-[8px] font-bold uppercase text-white/30 mb-1.5">Content</div>
                    <p className="text-[11px] text-white/50 leading-relaxed line-clamp-4">
                      {selectedNode.data.content}
                    </p>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Keyboard hints */}
        <div className="absolute bottom-4 left-4 p-3 rounded-xl bg-black/40 backdrop-blur-xl border border-white/10 text-[9px] text-white/20 space-y-1 z-10">
          <div className="flex items-center gap-2">
            <kbd className="bg-white/10 px-1 rounded">Drag</kbd> <span>Move node</span>
          </div>
          <div className="flex items-center gap-2">
            <kbd className="bg-white/10 px-1 rounded">Scroll</kbd> <span>Zoom</span>
          </div>
          <div className="flex items-center gap-2">
            <kbd className="bg-white/10 px-1 rounded">Click</kbd> <span>Select &amp; focus</span>
          </div>
        </div>
      </div>
    </div>
  );
};
