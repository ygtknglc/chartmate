import { GraphEdge, GraphNode, Language, TaskStatus } from '../types/graph';

export interface Neighborhood {
  nodeIds: Set<string>;
  edgeIds: Set<string>;
}

/**
 * Computes the 1-hop neighborhood (the focal node, all directly connected nodes,
 * and all incident edges) for focus/dimming mode.
 */
export function getNeighborhood(
  focalNodeId: string | null,
  edges: GraphEdge[],
): Neighborhood | null {
  if (!focalNodeId) return null;

  const nodeIds = new Set<string>([focalNodeId]);
  const edgeIds = new Set<string>();

  for (const edge of edges) {
    if (edge.source === focalNodeId) {
      nodeIds.add(edge.target);
      edgeIds.add(edge.id);
    } else if (edge.target === focalNodeId) {
      nodeIds.add(edge.source);
      edgeIds.add(edge.id);
    }
  }

  return { nodeIds, edgeIds };
}

/**
 * Returns all node IDs in the hierarchy subtree rooted at rootId (including rootId).
 */
export function getSubtreeNodeIds(rootId: string, edges: GraphEdge[]): Set<string> {
  const result = new Set<string>([rootId]);
  const queue = [rootId];

  while (queue.length > 0) {
    const current = queue.shift()!;
    for (const edge of edges) {
      if (edge.type === 'hierarchy' && edge.source === current && !result.has(edge.target)) {
        result.add(edge.target);
        queue.push(edge.target);
      }
    }
  }

  return result;
}

/**
 * Returns the hierarchy ancestor chain from root down to nodeId for Breadcrumb navigation.
 */
export function getAncestorPath(
  nodeId: string,
  nodes: GraphNode[],
  edges: GraphEdge[],
): GraphNode[] {
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  const path: GraphNode[] = [];
  const visited = new Set<string>();

  let currentId: string | undefined = nodeId;
  while (currentId && !visited.has(currentId)) {
    visited.add(currentId);
    const node = nodeMap.get(currentId);
    if (!node) break;
    path.unshift(node);
    const parentEdge = edges.find(
      (e) => e.type === 'hierarchy' && e.target === currentId,
    );
    currentId = parentEdge?.source;
  }

  return path;
}

export interface ChildStats {
  total: number;
  done: number;
}

export function getChildStatsMap(
  nodes: GraphNode[],
  edges: GraphEdge[],
): Map<string, ChildStats> {
  const nodeMap = new Map<string, GraphNode>();
  for (const n of nodes) {
    nodeMap.set(n.id, n);
  }

  const stats = new Map<string, ChildStats>();
  for (const edge of edges) {
    if (edge.type !== 'hierarchy') continue;
    const child = nodeMap.get(edge.target);
    if (!child) continue;
    const prev = stats.get(edge.source) ?? { total: 0, done: 0 };
    stats.set(edge.source, {
      total: prev.total + 1,
      done: prev.done + (child.status === 'done' ? 1 : 0),
    });
  }

  return stats;
}

export function nextTaskStatus(current: TaskStatus): TaskStatus {
  if (current === 'todo') return 'in_progress';
  if (current === 'in_progress') return 'done';
  return 'todo';
}

export function formatShortDate(iso?: string, language: Language = 'en'): string | null {
  if (!iso) return null;
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return iso;
  return new Date(y, m - 1, d).toLocaleDateString(language === 'tr' ? 'tr-TR' : 'en-US', {
    month: 'short',
    day: 'numeric',
  });
}

/** Open cards that need attention: late, due today, then other high-priority ones. */
export function getTodayGroups(nodes: GraphNode[], today = toLocalIso(new Date())) {
  const open = nodes.filter((n) => n.type !== 'category' && n.status !== 'done');
  const overdue = open
    .filter((n) => n.dueDate && n.dueDate < today)
    .sort((a, b) => a.dueDate!.localeCompare(b.dueDate!));
  const dueToday = open.filter((n) => n.dueDate === today);
  const high = open.filter((n) => n.priority === 'high' && !(n.dueDate && n.dueDate <= today));
  return { overdue, today: dueToday, high };
}

/** YYYY-MM-DD in the user's own time zone (toISOString would shift the day). */
export function toLocalIso(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
