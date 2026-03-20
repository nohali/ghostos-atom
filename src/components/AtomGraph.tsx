import React, { useEffect, useRef, useState, useMemo } from 'react';
import * as d3 from 'd3';
import { GhostAtom } from '../types/atom';
import { Search, Filter, Eye, Activity, Zap, Cpu, Cloud } from 'lucide-react';

interface AtomGraphProps {
  atoms: GhostAtom[];
}

interface Node extends d3.SimulationNodeDatum {
  id: string;
  label: string;
  category: string;
  fitness: number;
  status: string;
  traits: string[];
}

interface Link extends d3.SimulationLinkDatum<Node> {
  source: string;
  target: string;
  type: 'dependency' | 'data-flow' | 'parent-child' | 'observer' | 'peer';
}

export const AtomGraph: React.FC<AtomGraphProps> = ({ atoms }) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState<string | null>(null);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);

  const categories = useMemo(() => {
    const cats = new Set(atoms.map(a => a.category));
    return Array.from(cats);
  }, [atoms]);

  const filteredAtoms = useMemo(() => {
    return atoms.filter(a => {
      const matchesSearch = a.label.toLowerCase().includes(searchTerm.toLowerCase()) || 
                           a.id.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCategory = !filterCategory || a.category === filterCategory;
      return matchesSearch && matchesCategory;
    });
  }, [atoms, searchTerm, filterCategory]);

  useEffect(() => {
    if (!svgRef.current || filteredAtoms.length === 0) return;

    const width = svgRef.current.clientWidth || 800;
    const height = svgRef.current.clientHeight || 600;

    d3.select(svgRef.current).selectAll('*').remove();

    const nodes: Node[] = filteredAtoms.map(a => ({
      id: a.id,
      label: a.label,
      category: a.category,
      fitness: a.fitness,
      status: a.status,
      traits: a.traits
    }));

    const links: Link[] = [];
    filteredAtoms.forEach(a => {
      a.edges.forEach(edgeStr => {
        let type: Link['type'] = 'dependency';
        let targetId = edgeStr;
        
        if (edgeStr.includes(':')) {
          const parts = edgeStr.split(':');
          const prefix = parts[0] as Link['type'];
          if (['dependency', 'data-flow', 'parent-child', 'observer', 'peer'].includes(prefix)) {
            type = prefix;
            targetId = parts.slice(1).join(':');
          }
        }

        if (filteredAtoms.some(at => at.id === targetId)) {
          links.push({ source: a.id, target: targetId, type });
        }
      });
    });

    const svg = d3.select(svgRef.current)
      .attr('viewBox', [0, 0, width, height])
      .call(d3.zoom<SVGSVGElement, unknown>()
        .scaleExtent([0.1, 8])
        .on('zoom', (event) => {
          container.attr('transform', event.transform);
        }) as any);

    const container = svg.append('g');

    // Arrow marker for links
    svg.append('defs').append('marker')
      .attr('id', 'arrowhead')
      .attr('viewBox', '-0 -5 10 10')
      .attr('refX', 20)
      .attr('refY', 0)
      .attr('orient', 'auto')
      .attr('markerWidth', 6)
      .attr('markerHeight', 6)
      .attr('xoverflow', 'visible')
      .append('svg:path')
      .attr('d', 'M 0,-5 L 10 ,0 L 0,5')
      .attr('fill', 'var(--border)')
      .style('stroke', 'none');

    const simulation = d3.forceSimulation<Node>(nodes)
      .force('link', d3.forceLink<Node, Link>(links).id(d => d.id).distance(120))
      .force('charge', d3.forceManyBody().strength(-400))
      .force('center', d3.forceCenter(width / 2, height / 2))
      .force('collision', d3.forceCollide().radius(50));

    const link = container.append('g')
      .attr('stroke-opacity', 0.2)
      .selectAll('line')
      .data(links)
      .join('line')
      .attr('stroke', d => {
        switch (d.type) {
          case 'dependency': return 'var(--ghost-blue)';
          case 'data-flow': return 'var(--phantom-purple)';
          case 'parent-child': return 'var(--amber)';
          case 'observer': return 'var(--bio-green)';
          case 'peer': return 'var(--text-muted)';
          default: return 'var(--border)';
        }
      })
      .attr('stroke-width', 1.5)
      .attr('marker-end', 'url(#arrowhead)')
      .attr('stroke-dasharray', d => d.type === 'data-flow' ? '4,4' : d.type === 'observer' ? '2,2' : 'none');

    // Data flow particles
    const particles = container.append('g')
      .selectAll('circle')
      .data(links.filter(l => l.type === 'data-flow' || l.type === 'dependency'))
      .join('circle')
      .attr('r', 2)
      .attr('fill', d => d.type === 'data-flow' ? 'var(--phantom-purple)' : 'var(--ghost-blue)')
      .attr('opacity', 0.8);

    function animateParticles() {
      particles
        .transition()
        .duration(d => 1000 + Math.random() * 2000)
        .ease(d3.easeLinear)
        .attrTween('transform', function(d) {
          const source = d.source as any;
          const target = d.target as any;
          return function(t) {
            const x = source.x + (target.x - source.x) * t;
            const y = source.y + (target.y - source.y) * t;
            return `translate(${x},${y})`;
          };
        })
        .on('end', animateParticles);
    }
    animateParticles();

    link.append('title')
      .text(d => `Type: ${d.type}\nSource: ${d.source}\nTarget: ${d.target}`);

    const node = container.append('g')
      .selectAll('g')
      .data(nodes)
      .join('g')
      .attr('cursor', 'pointer')
      .on('click', (event, d) => {
        setSelectedNodeId(prev => prev === d.id ? null : d.id);
      })
      .call(d3.drag<SVGGElement, Node>()
        .on('start', dragstarted)
        .on('drag', dragged)
        .on('end', dragended) as any);

    // Node background circle
    node.append('circle')
      .attr('r', 12)
      .attr('fill', 'var(--surface)')
      .attr('stroke', d => {
        if (d.status === 'ACTIVE') {
          return d.fitness > 0.8 ? 'var(--bio-green)' : 
                 d.fitness > 0.5 ? 'var(--amber)' : 
                 'var(--alert-coral)';
        }
        return 'var(--text-muted)';
      })
      .attr('stroke-width', 2)
      .attr('class', 'node-circle');

    // Category icon (simplified as colored dot for now)
    node.append('circle')
      .attr('r', 4)
      .attr('fill', d => {
        switch (d.category) {
          case 'orchestrator': return 'var(--phantom-purple)';
          case 'service': return 'var(--ghost-blue)';
          case 'agent': return 'var(--amber)';
          default: return 'var(--text-muted)';
        }
      });

    node.append('text')
      .attr('dx', 16)
      .attr('dy', '.35em')
      .text(d => d.label)
      .attr('font-size', '11px')
      .attr('font-weight', '500')
      .attr('fill', 'var(--text-primary)')
      .attr('pointer-events', 'none');

    simulation.on('tick', () => {
      link
        .attr('x1', d => (d.source as any).x)
        .attr('y1', d => (d.source as any).y)
        .attr('x2', d => (d.target as any).x)
        .attr('y2', d => (d.target as any).y);

      node
        .attr('transform', d => `translate(${d.x},${d.y})`);
    });

    // Highlight logic
    if (selectedNodeId) {
      const dependents = new Set<string>();
      const dependencies = new Set<string>();
      const connectedLinkIds = new Map<string, Link['type']>();

      links.forEach(l => {
        const sourceId = (l.source as any).id || l.source;
        const targetId = (l.target as any).id || l.target;
        
        if (sourceId === selectedNodeId) {
          dependencies.add(targetId);
          connectedLinkIds.set(`${sourceId}-${targetId}`, l.type);
        }
        
        if (targetId === selectedNodeId) {
          dependents.add(sourceId);
          connectedLinkIds.set(`${sourceId}-${targetId}`, l.type);
        }
      });

      node.style('opacity', d => (d.id === selectedNodeId || dependents.has(d.id) || dependencies.has(d.id)) ? 1 : 0.1);
      
      node.select('.node-circle')
        .attr('stroke-width', d => d.id === selectedNodeId ? 4 : 2)
        .attr('r', d => d.id === selectedNodeId ? 14 : 12);

      link
        .style('opacity', l => {
          const sourceId = (l.source as any).id || l.source;
          const targetId = (l.target as any).id || l.target;
          return connectedLinkIds.has(`${sourceId}-${targetId}`) ? 1 : 0.05;
        })
        .attr('stroke-width', l => {
          const sourceId = (l.source as any).id || l.source;
          const targetId = (l.target as any).id || l.target;
          return connectedLinkIds.has(`${sourceId}-${targetId}`) ? 3 : 1.5;
        });
    } else {
      node.style('opacity', 1);
      node.select('.node-circle')
        .attr('stroke-width', 2)
        .attr('r', 12);
      link
        .style('opacity', 0.2)
        .attr('stroke-width', 1.5);
    }

    function dragstarted(event: any) {
      if (!event.active) simulation.alphaTarget(0.3).restart();
      event.subject.fx = event.subject.x;
      event.subject.fy = event.subject.y;
    }

    function dragged(event: any) {
      event.subject.fx = event.x;
      event.subject.fy = event.y;
    }

    function dragended(event: any) {
      if (!event.active) simulation.alphaTarget(0);
      event.subject.fx = null;
      event.subject.fy = null;
    }

    return () => {
      simulation.stop();
    };
  }, [filteredAtoms, selectedNodeId]);

  return (
    <div className="w-full h-full flex flex-col bg-black/10 rounded-2xl overflow-hidden border border-white/5">
      <div className="p-3 bg-white/5 border-b border-white/5 flex items-center gap-4">
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" size={14} />
          <input 
            type="text" 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Rechercher un atom..."
            className="w-full bg-black/20 border border-white/10 rounded-lg pl-9 pr-3 py-1.5 text-xs outline-none focus:border-[var(--ghost-blue)]/50 transition-colors"
          />
        </div>
        
        <div className="flex items-center gap-2">
          <Filter size={14} className="text-[var(--text-muted)]" />
          <select 
            value={filterCategory || ''} 
            onChange={(e) => setFilterCategory(e.target.value || null)}
            className="bg-black/20 border border-white/10 rounded-lg px-3 py-1.5 text-xs outline-none focus:border-[var(--ghost-blue)]/50 transition-colors cursor-pointer"
          >
            <option value="">Toutes catégories</option>
            {categories.map(cat => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
        </div>

        <div className="ml-auto flex items-center gap-4 text-[10px] font-bold uppercase tracking-widest text-[var(--text-muted)]">
          <div className="flex items-center gap-1.5">
            <div className="w-2 h-2 rounded-full bg-[var(--phantom-purple)]" />
            <span>Orchestrator</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-2 h-2 rounded-full bg-[var(--ghost-blue)]" />
            <span>Service</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-2 h-2 rounded-full bg-[var(--amber)]" />
            <span>Agent</span>
          </div>
        </div>
      </div>

      <div className="flex-1 relative">
        <svg ref={svgRef} className="w-full h-full" />
        
        {selectedNodeId && (
          <div className="absolute top-4 right-4 w-64 glass rounded-2xl p-4 ghost-shadow-lg border border-white/10 animate-in fade-in slide-in-from-right-4">
            <div className="flex items-center justify-between mb-3">
              <div className="text-[10px] font-bold uppercase tracking-widest text-[var(--text-muted)]">Atom Details</div>
              <button onClick={() => setSelectedNodeId(null)} className="text-[var(--text-muted)] hover:text-white transition-colors">
                <Zap size={14} className="rotate-45" />
              </button>
            </div>
            
            {atoms.find(a => a.id === selectedNodeId) && (
              <div className="space-y-3">
                <div>
                  <div className="text-lg font-semibold tracking-tight">{atoms.find(a => a.id === selectedNodeId)?.label}</div>
                  <div className="text-[10px] font-mono text-[var(--text-muted)]">{selectedNodeId}</div>
                </div>
                
                <div className="grid grid-cols-2 gap-2">
                  <div className="p-2 rounded-xl bg-white/5 border border-white/5">
                    <div className="text-[8px] font-bold uppercase text-[var(--text-muted)] mb-1">Fitness</div>
                    <div className="text-sm font-mono" style={{ color: atoms.find(a => a.id === selectedNodeId)!.fitness > 0.8 ? 'var(--bio-green)' : 'var(--amber)' }}>
                      {(atoms.find(a => a.id === selectedNodeId)!.fitness * 100).toFixed(1)}%
                    </div>
                  </div>
                  <div className="p-2 rounded-xl bg-white/5 border border-white/5">
                    <div className="text-[8px] font-bold uppercase text-[var(--text-muted)] mb-1">Status</div>
                    <div className="text-sm font-bold">{atoms.find(a => a.id === selectedNodeId)?.status}</div>
                  </div>
                </div>

                <div>
                  <div className="text-[8px] font-bold uppercase text-[var(--text-muted)] mb-1.5">Traits</div>
                  <div className="flex flex-wrap gap-1">
                    {atoms.find(a => a.id === selectedNodeId)?.traits.map(t => (
                      <span key={t} className="px-1.5 py-0.5 rounded bg-[var(--ghost-blue)]/10 text-[var(--ghost-blue)] text-[9px] font-bold">
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        <div className="absolute bottom-4 left-4 p-3 glass rounded-xl border border-white/10 text-[9px] text-[var(--text-muted)] space-y-1">
          <div className="flex items-center gap-2">
            <kbd className="bg-white/10 px-1 rounded">Drag</kbd> <span>Déplacer</span>
          </div>
          <div className="flex items-center gap-2">
            <kbd className="bg-white/10 px-1 rounded">Scroll</kbd> <span>Zoom</span>
          </div>
          <div className="flex items-center gap-2">
            <kbd className="bg-white/10 px-1 rounded">Click</kbd> <span>Focus & Dépendances</span>
          </div>
        </div>
      </div>
    </div>
  );
};
