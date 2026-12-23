import {
  forceCenter,
  forceCollide,
  forceLink,
  forceManyBody,
  forceSimulation,
  SimulationLinkDatum3D,
  SimulationNodeDatum3D,
} from 'd3-force-3d';
import { GraphEdge, GraphNode, ViewMode } from '../types/graph';

interface LayoutNode extends SimulationNodeDatum3D {
  id: string;
  isCategory: boolean;
  clusterIndex: number;
  clusterCount: number;
}

interface LayoutLink extends SimulationLinkDatum3D<LayoutNode> {
  isHierarchy: boolean;
}

/**
 * Custom category-clustering force so nodes in the same category naturally
 * gravitate toward distinct spatial sectors while preserving link structure.
 */
function createClusterForce(nodes: LayoutNode[], is2D: boolean, strength = 0.08) {
  return (alpha: number) => {
    for (const node of nodes) {
      const angle = (node.clusterIndex / Math.max(1, node.clusterCount)) * Math.PI * 2;
      const radius = 11;
      const targetX = Math.cos(angle) * radius;
      const targetY = node.isCategory ? 4 : 0;
      const targetZ = is2D ? 0 : Math.sin(angle) * radius;

      node.vx = (node.vx ?? 0) + (targetX - (node.x ?? 0)) * strength * alpha;
      node.vy = (node.vy ?? 0) + (targetY - (node.y ?? 0)) * strength * 0.6 * alpha;
      if (!is2D) {
        node.vz = (node.vz ?? 0) + (targetZ - (node.z ?? 0)) * strength * alpha;
      }
    }
  };
}

/**
 * Runs a 3D (or 2D when viewMode === '2d') force-directed layout using d3-force-3d,
 * with category cluster gravity so topics stay visually distinct.
 */
export function computeForceLayout(
  nodes: GraphNode[],
  edges: GraphEdge[],
  viewMode: ViewMode,
  ticks = 180,
): Map<string, [number, number, number]> {
  const result = new Map<string, [number, number, number]>();
  if (nodes.length === 0) return result;

  const is2D = viewMode === '2d';
  const categories = Array.from(new Set(nodes.map((n) => n.category)));
  const catIndexMap = new Map(categories.map((c, idx) => [c, idx]));

  const simNodes: LayoutNode[] = nodes.map((n) => ({
    id: n.id,
    isCategory: n.type === 'category',
    clusterIndex: catIndexMap.get(n.category) ?? 0,
    clusterCount: categories.length,
    x: n.position[0],
    y: n.position[1],
    z: is2D ? 0 : n.position[2],
  }));

  const nodeIdSet = new Set(nodes.map((n) => n.id));
  const simLinks: LayoutLink[] = edges
    .filter((e) => nodeIdSet.has(e.source) && nodeIdSet.has(e.target))
    .map((e) => ({
      source: e.source,
      target: e.target,
      isHierarchy: e.type === 'hierarchy',
    }));

  const simulation = forceSimulation<LayoutNode, LayoutLink>(simNodes, is2D ? 2 : 3)
    .force(
      'link',
      forceLink<LayoutNode, LayoutLink>(simLinks)
        .id((d) => d.id)
        .distance((l) => (l.isHierarchy ? 6.2 : 12.0))
        .strength((l) => (l.isHierarchy ? 0.65 : 0.14)),
    )
    .force(
      'charge',
      forceManyBody<LayoutNode>()
        .strength((d) => (d.isCategory ? -80 : -40))
        .distanceMax(45),
    )
    .force('collide', forceCollide<LayoutNode>(2.9).strength(0.85))
    .force('center', forceCenter<LayoutNode>(0, 0, 0).strength(0.05))
    .force('cluster', createClusterForce(simNodes, is2D, 0.12));

  simulation.tick(ticks);
  simulation.stop();

  for (const node of simNodes) {
    const x = Number.isFinite(node.x) ? Number((node.x ?? 0).toFixed(2)) : 0;
    const y = Number.isFinite(node.y) ? Number((node.y ?? 0).toFixed(2)) : 0;
    const z = is2D ? 0 : Number.isFinite(node.z) ? Number((node.z ?? 0).toFixed(2)) : 0;
    result.set(node.id, [x, y, z]);
  }

  return result;
}
