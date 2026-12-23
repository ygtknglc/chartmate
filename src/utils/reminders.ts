import { Language, WorkspaceBoard } from '../types/graph';
import { toLocalIso } from './graphHelpers';

export interface Reminder {
  id: string;
  title: string;
  date: string;
  body: string;
}

export function getReminders(boards: WorkspaceBoard[], language: Language): Reminder[] {
  const today = toLocalIso(new Date());
  const body = language === 'tr' ? 'Bugün son gün' : 'Due today';
  return boards
    .flatMap((b) => b.nodes)
    .filter((n) => n.type !== 'category' && n.status !== 'done' && n.dueDate && n.dueDate >= today)
    .map((n) => ({ id: n.id, title: n.title, date: n.dueDate!, body }))
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 60); // macOS keeps at most 64 pending notifications per app
}
