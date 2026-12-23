import { CategoryMeta, GraphEdge, GraphNode, Language } from '../types/graph';
import { markdownToBoard } from '../utils/markdown';
import { toLocalIso } from '../utils/graphHelpers';
import { addDays } from '../utils/tasks';

/** First launch follows the system language; afterwards the saved choice wins. */
export const DEFAULT_LANGUAGE: Language =
  typeof navigator !== 'undefined' && navigator.language?.startsWith('tr') ? 'tr' : 'en';

// Dates are relative to the first launch so "Today" and the timeline are never empty or stale.
const today = toLocalIso(new Date());
const on = (days: number) => `📅 ${addDays(today, days)}`;

const DEMO: Record<Language, string> = {
  tr: `# Demo
## Projeler
- [/] Portfolyo sitesi ⏫ ${on(5)}
  > Çift tıkla: not, tarih ve öncelik burada.
  - [x] Tasarım taslağı
  - [ ] Yayına al ${on(9)}
## Okul
- [ ] Vize çalışması ⏫ ${on(0)}
- [ ] Ödev teslimi ${on(3)}
## Fikirler
- [ ] Sağ tıkla: tarih ver, tekrarla, odaklan
- [ ] n tuşu: "Okul: rapor yarın" yaz
## Kişisel
- [ ] Spor ${on(1)}
- [ ] Faturaları öde ${on(-1)}`,
  en: `# Demo
## Projects
- [/] Portfolio site ⏫ ${on(5)}
  > Double-click for notes, dates and priority.
  - [x] Design draft
  - [ ] Ship it ${on(9)}
## School
- [ ] Midterm prep ⏫ ${on(0)}
- [ ] Hand in assignment ${on(3)}
## Ideas
- [ ] Right-click: set a date, repeat, focus
- [ ] Press n and type "School: report tomorrow"
## Personal
- [ ] Workout ${on(1)}
- [ ] Pay the bills ${on(-1)}`,
};

const board = markdownToBoard(DEMO[DEFAULT_LANGUAGE], 'Demo')!;
// The demo is laid out by hand (one quadrant per category) so the first launch is readable.
const CENTERS = [[-7, 7], [7, 7], [-7, -3], [7, -3]];
const positions = new Map<string, [number, number, number]>();
const childrenOf = (id: string) => board.edges.filter((e) => e.source === id).map((e) => e.target);
const place = (id: string, x: number, y: number) => {
  positions.set(id, [x, y, -y * 0.5]); // some depth, so the radar (seen from above) shows every cluster
  const kids = childrenOf(id);
  kids.forEach((kid, i) => place(kid, x + (i - (kids.length - 1) / 2) * 6, y - 3));
};
board.nodes
  .filter((n) => n.type === 'category')
  .forEach((hub, i) => place(hub.id, CENTERS[i][0], CENTERS[i][1]));

export const DEFAULT_CATEGORIES: CategoryMeta[] = board.categories;
export const SEED_EDGES: GraphEdge[] = board.edges;
export const SEED_NODES: GraphNode[] = board.nodes.map((n) => ({
  ...n,
  position: positions.get(n.id) ?? n.position,
}));
