import { CategoryMeta, GraphNode } from '../types/graph';
import { toLocalIso } from './graphHelpers';
import { addDays } from './tasks';

export const TIMELINE_KEYS = ['overdue', 'today', 'thisWeek', 'later', 'noDate'] as const;
export type TimelineKey = (typeof TIMELINE_KEYS)[number];

export function getTimeline(nodes: GraphNode[], today = toLocalIso(new Date())) {
  const groups: Record<TimelineKey, GraphNode[]> = {
    overdue: [],
    today: [],
    thisWeek: [],
    later: [],
    noDate: [],
  };
  const weekEnd = addDays(today, 7);
  for (const n of nodes) {
    if (n.type === 'category' || n.status === 'done') continue;
    if (!n.dueDate) groups.noDate.push(n);
    else if (n.dueDate < today) groups.overdue.push(n);
    else if (n.dueDate === today) groups.today.push(n);
    else if (n.dueDate <= weekEnd) groups.thisWeek.push(n);
    else groups.later.push(n);
  }
  for (const list of Object.values(groups)) {
    list.sort((a, b) => (a.dueDate ?? '').localeCompare(b.dueDate ?? ''));
  }
  return groups;
}

export function getWeeklySummary(
  nodes: GraphNode[],
  categories: CategoryMeta[],
  today = toLocalIso(new Date()),
) {
  const since = addDays(today, -6);
  const quietSince = addDays(today, -13);
  const cards = nodes.filter((n) => n.type !== 'category');
  const finished = cards.flatMap((n) =>
    (n.completions ?? []).filter((day) => day >= since && day <= today).map((day) => ({ node: n, day })),
  );
  finished.sort((a, b) => b.day.localeCompare(a.day));

  const branches = categories.map((category) => {
    const own = cards.filter((n) => n.category === category.name);
    const active = own.some(
      (n) =>
        toLocalIso(new Date(n.createdAt)) >= quietSince ||
        (n.completions ?? []).some((day) => day >= quietSince),
    );
    return {
      category,
      done: finished.filter((f) => f.node.category === category.name).length,
      open: own.filter((n) => n.status !== 'done').length,
      quiet: own.length > 0 && !active,
    };
  });
  return { finished, branches };
}
