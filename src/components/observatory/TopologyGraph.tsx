import React, { useEffect, useRef } from 'react';
import * as d3 from 'd3';
import { GhostAtom } from '../../types/atom';
import { OBSERVATORY } from '../../constants/ui';

interface TopologyGraphProps {
  atoms: GhostAtom[];
}

export const TopologyGraph: React.FC<TopologyGraphProps> = ({ atoms }) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!svgRef.current || !containerRef.current) return;

    const width = containerRef.current.clientWidth;
    const height = containerRef.current.clientHeight;
    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const g = svg.append('g');

    // Zoom behavior
    const zoom = d3.zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.1, 4])
      .on('zoom', (event) => {
        g.attr('transform', event.transform);
      });

    svg.call(zoom);

    // Prepare data
    const nodes = atoms.map(a => ({
      id: a.id,
      label: a.label,
      category: a.category,
      fitness: a.fitness,
      level: a.level
    }));

    const links: any[] = [];
    atoms.forEach(a => {
      a.edges.forEach(edge => {
        const [type, targetId] = edge.split(':');
        if (atoms.find(at => at.id === targetId)) {
          links.push({ source: a.id, target: targetId, type });
        }
      });
    });

    // Simulation
    const simulation = d3.forceSimulation(nodes as any)
      .force('link', d3.forceLink(links).id((d: any) => d.id).distance(OBSERVATORY.GRAPH.DISTANCE))
      .force('charge', d3.forceManyBody().strength(OBSERVATORY.GRAPH.STRENGTH))
      .force('center', d3.forceCenter(width / 2, height / 2))
      .force('collision', d3.forceCollide().radius(OBSERVATORY.GRAPH.RADIUS));

    // Draw links
    const link = g.append('g')
      .selectAll('line')
      .data(links)
      .join('line')
      .attr('stroke', 'rgba(255, 255, 255, 0.1)')
      .attr('stroke-width', 1)
      .attr('stroke-dasharray', (d: any) => d.type === 'dependency' ? '0' : '4,4');

    // Draw nodes
    const node = g.append('g')
      .selectAll('g')
      .data(nodes)
      .join('g')
      .call(d3.drag<SVGGElement, any>()
        .on('start', dragstarted)
        .on('drag', dragged)
        .on('end', dragended) as any);

    node.append('circle')
      .attr('r', OBSERVATORY.GRAPH.NODE_RADIUS)
      .attr('fill', (d: any) => d.category === 'service' ? 'rgba(74, 108, 247, 0.2)' : 
                         d.category === 'agent' ? 'rgba(108, 99, 255, 0.2)' : 
                         'rgba(0, 212, 170, 0.2)')
      .attr('stroke', (d: any) => d.category === 'service' ? '#4A6CF7' : 
                          d.category === 'agent' ? '#6C63FF' : 
                          '#00D4AA')
      .attr('stroke-width', 2);

    node.append('text')
      .text((d: any) => d.label)
      .attr('y', OBSERVATORY.GRAPH.LABEL_Y_OFFSET)
      .attr('text-anchor', 'middle')
      .attr('fill', 'rgba(255, 255, 255, 0.5)')
      .attr('font-size', OBSERVATORY.GRAPH.FONT_SIZE)
      .attr('font-weight', 'bold');

    simulation.on('tick', () => {
      link
        .attr('x1', (d: any) => d.source.x)
        .attr('y1', (d: any) => d.source.y)
        .attr('x2', (d: any) => d.target.x)
        .attr('y2', (d: any) => d.target.y);

      node
        .attr('transform', (d: any) => `translate(${d.x},${d.y})`);
    });

    function dragstarted(event: any) {
      if (!event.active) simulation.alphaTarget(OBSERVATORY.GRAPH.ALPHA_TARGET).restart();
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

    return () => { simulation.stop(); };
  }, [atoms]);

  return (
    <div ref={containerRef} className="h-full w-full relative overflow-hidden bg-black/40">
      <svg ref={svgRef} className="h-full w-full" />
      <div className="absolute bottom-8 left-8 p-4 rounded-2xl bg-black/60 border border-white/10 backdrop-blur-xl flex flex-col gap-2">
        <div className="text-[10px] font-bold uppercase tracking-widest text-[var(--text-muted)]">Légende du Graph</div>
        <div className="flex items-center gap-3">
          <div className="w-3 h-3 rounded-full bg-[var(--ghost-blue)]" />
          <span className="text-[10px] font-bold">Service</span>
        </div>
        <div className="flex items-center gap-3">
          <div className="w-3 h-3 rounded-full bg-[var(--phantom-purple)]" />
          <span className="text-[10px] font-bold">Agent</span>
        </div>
        <div className="flex items-center gap-3">
          <div className="w-3 h-3 rounded-full bg-[var(--bio-green)]" />
          <span className="text-[10px] font-bold">App / Orchestrator</span>
        </div>
      </div>
    </div>
  );
};
