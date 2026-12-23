import { GraphNode, Repeat, TaskStatus } from '../types/graph';
import { toLocalIso } from './graphHelpers';

export function addDays(iso: string, days: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  return toLocalIso(new Date(y, m - 1, d + days));
}

// Monthly keeps the day of month, clamped so Jan 31 gives Feb 28/29 instead of March.
function addMonth(iso: string, anchorDay: number): string {
  const [y, m] = iso.split('-').map(Number);
  const last = new Date(y, m + 1, 0).getDate();
  return toLocalIso(new Date(y, m, Math.min(anchorDay, last)));
}

/** First date of the series that is after both the current due date and today. */
export function nextDueDate(due: string | undefined, repeat: Repeat, today: string): string {
  let next = due ?? today;
  const anchorDay = Number(next.split('-')[2]);
  do {
    if (repeat === 'daily') next = addDays(next, 1);
    else if (repeat === 'weekly') next = addDays(next, 7);
    else next = addMonth(next, anchorDay);
  } while (next <= today);
  return next;
}

/**
 * Every status change goes through here: finishing is logged for the weekly summary,
 * and a repeating card moves on to its next date instead of staying done.
 */
export function withStatus(node: GraphNode, status: TaskStatus, now = new Date()): GraphNode {
  if (status === node.status) return node;
  const today = toLocalIso(now);
  const log = node.completions ?? [];
  if (status !== 'done') {
    return { ...node, status, completions: log.filter((day) => day !== today) };
  }
  const completions = [...log, today].slice(-60);
  if (!node.repeat) return { ...node, status, completions };
  return {
    ...node,
    status: 'todo',
    completions,
    dueDate: nextDueDate(node.dueDate, node.repeat, today),
  };
}
