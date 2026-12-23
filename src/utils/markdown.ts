import { CategoryMeta, GraphEdge, GraphNode, WorkspaceBoard } from '../types/graph';
import { toLocalIso } from './graphHelpers';

const COLORS = ['#3b82f6', '#84cc16', '#f59e0b', '#a855f7', '#ec4899', '#14b8a6', '#ef4444'];

/**
 * One Markdown file per board, readable in Obsidian: categories are headings, cards are
 * task-list items (📅 date and ⏫ priority follow the Obsidian Tasks plugin).
 */
export function boardToMarkdown(
  name: string,
  nodes: GraphNode[],
  edges: GraphEdge[],
  categories: CategoryMeta[],
): string {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const children = new Map<string, GraphNode[]>();
  const hasCardParent = new Set<string>();
  for (const e of edges) {
    const parent = byId.get(e.source);
    const child = byId.get(e.target);
    if (e.type !== 'hierarchy' || !parent || !child || parent.type === 'category') continue;
    children.set(parent.id, [...(children.get(parent.id) ?? []), child]);
    hasCardParent.add(child.id);
  }

  const lines = [`# ${name}`, ''];
  const written = new Set<string>();
  const write = (node: GraphNode, depth: number) => {
    if (written.has(node.id)) return;
    written.add(node.id);
    const pad = '  '.repeat(depth);
    const mark = node.status === 'done' ? 'x' : node.status === 'in_progress' ? '/' : ' ';
    const priority = node.priority === 'high' ? ' ⏫' : node.priority === 'low' ? ' 🔽' : '';
    const due = node.dueDate ? ` 📅 ${node.dueDate}` : '';
    lines.push(`${pad}- [${mark}] ${node.title.replace(/\n/g, ' ')}${priority}${due}`);
    for (const note of node.notes.split('\n')) {
      if (note.trim()) lines.push(`${pad}  > ${note}`);
    }
    (children.get(node.id) ?? []).forEach((c) => write(c, depth + 1));
  };

  for (const category of categories) {
    lines.push(`## ${category.name}`, '');
    nodes
      .filter((n) => n.type !== 'category' && n.category === category.name && !hasCardParent.has(n.id))
      .forEach((n) => write(n, 0));
    lines.push('');
  }
  return lines.join('\n');
}

/** Reads the format above, and plain "## heading + bullet list" notes. */
export function markdownToBoard(text: string, fallbackName: string): WorkspaceBoard | null {
  let name = fallbackName;
  const categories: CategoryMeta[] = [];
  const nodes: GraphNode[] = [];
  const edges: GraphEdge[] = [];
  const now = new Date().toISOString();
  let hub: GraphNode | null = null;
  let stack: { indent: number; node: GraphNode }[] = [];
  let count = 0;
  const id = (prefix: string) => `${prefix}-md-${Date.now().toString(36)}-${count++}`;

  const openCategory = (title: string): GraphNode => {
    const existing = nodes.find((n) => n.type === 'category' && n.title === title);
    if (existing) return existing;
    const color = COLORS[categories.length % COLORS.length];
    categories.push({ name: title, color });
    const node: GraphNode = {
      id: id('cat'),
      title,
      type: 'category',
      category: title,
      color,
      status: 'in_progress',
      position: [0, 0, 0],
      notes: '',
      createdAt: now,
      updatedAt: now,
    };
    nodes.push(node);
    return node;
  };

  for (const line of text.split(/\r?\n/)) {
    const title = /^#\s+(.+)$/.exec(line);
    if (title) {
      name = title[1].trim();
      continue;
    }
    const heading = /^#{2,}\s+(.+)$/.exec(line);
    if (heading) {
      hub = openCategory(heading[1].trim());
      stack = [];
      continue;
    }
    const note = /^\s*>\s?(.*)$/.exec(line);
    if (note && stack.length) {
      const last = stack[stack.length - 1].node;
      last.notes = last.notes ? `${last.notes}\n${note[1]}` : note[1];
      continue;
    }
    const item = /^(\s*)[-*+]\s+(?:\[(.)\]\s+)?(.+)$/.exec(line);
    if (!item) continue;

    const [, space, mark, raw] = item;
    const indent = space.replace(/\t/g, '  ').length;
    const due = /📅\s*(\d{4}-\d{2}-\d{2})/u.exec(raw)?.[1];
    const priority = /⏫|🔺/u.test(raw) ? 'high' : raw.includes('🔽') ? 'low' : 'medium';
    const cardTitle = raw.replace(/📅\s*\d{4}-\d{2}-\d{2}/u, '').replace(/⏫|🔺|🔼|🔽/gu, '').trim();
    if (!cardTitle) continue;

    hub = hub ?? openCategory(name);
    while (stack.length && stack[stack.length - 1].indent >= indent) stack.pop();
    const node: GraphNode = {
      id: id('node'),
      title: cardTitle,
      type: 'task',
      category: hub.category,
      color: hub.color,
      status: mark?.toLowerCase() === 'x' ? 'done' : mark === '/' ? 'in_progress' : 'todo',
      priority,
      dueDate: due,
      position: [0, 0, 0],
      notes: '',
      createdAt: now,
      updatedAt: now,
    };
    nodes.push(node);
    const parent = stack.length ? stack[stack.length - 1].node : hub;
    edges.push({ id: id('edge'), source: parent.id, target: node.id, type: 'hierarchy' });
    stack.push({ indent, node });
  }

  if (nodes.length === 0) return null;
  return { id: id('ws'), name: name || toLocalIso(new Date()), nodes, edges, categories };
}
