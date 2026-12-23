import { CategoryMeta, GraphNode, TaskPriority } from '../types/graph';
import { toLocalIso } from './graphHelpers';

export interface ParsedQuickNode {
  title: string;
  category: string;
  parentId?: string;
  dueDate?: string;
  priority?: TaskPriority;
}

function inDays(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return toLocalIso(d);
}

// Case-insensitive for Turkish and English alike: "HIZLI", "hızlı" and "IDEA", "idea" match.
function fold(value: string): string {
  return value.toLocaleLowerCase('tr').replace(/ı/g, 'i');
}

// \b does not understand Turkish letters, so words are delimited by whitespace/punctuation.
function word(alternatives: string): RegExp {
  return new RegExp(`(?<![\\p{L}\\p{N}])(?:${alternatives})(?![\\p{L}\\p{N}])`, 'iu');
}

const DATE_WORDS: [RegExp, number][] = [
  [word('bugün|bugun|today'), 0],
  [word('yarın|yarin|tomorrow'), 1],
  [word('haftaya|next week'), 7],
];

/**
 * Parses one-line quick-add input in Turkish or English, e.g.:
 * - "Okul: rapor yarın"
 * - "Projects altına Auth API ekle, haftaya !"
 * - "Learning WebGPU shaders 2027-01-10"
 */
export function parseQuickAddInput(
  raw: string,
  categories: CategoryMeta[],
  nodes: GraphNode[],
): ParsedQuickNode {
  let text = raw.trim();
  let dueDate: string | undefined;
  let priority: TaskPriority | undefined;

  if (/\s*!+$/.test(text)) {
    priority = 'high';
    text = text.replace(/\s*!+$/, '');
  }

  const iso = /(?<!\d)\d{4}-\d{2}-\d{2}(?!\d)/.exec(text);
  if (iso) {
    dueDate = iso[0];
    text = text.replace(iso[0], '');
  } else {
    const hit = DATE_WORDS.find(([pattern]) => pattern.test(text));
    if (hit) {
      dueDate = inDays(hit[1]);
      text = text.replace(hit[0], '');
    }
  }

  // Only trailing filler is dropped, so titles like "Add login" or "Son rapor" survive.
  text = text
    .replace(/\s+/g, ' ')
    .replace(/(?:[\s,]+(?:son|ekle|oluştur|olustur|due))?[\s,]*$/i, '')
    .trim();

  let category = categories[0]?.name ?? 'Projects';
  let parentId: string | undefined;

  // A prefix may name a card ("Kart altına x") or a category ("Okul: x").
  const resolve = (prefix: string, rest: string): boolean => {
    const key = fold(prefix.trim());
    const card = nodes.find((n) => n.type !== 'category' && fold(n.title) === key);
    const cat = categories.find((c) => fold(c.name) === key);
    if (cat) {
      category = cat.name;
      parentId = nodes.find((n) => n.type === 'category' && n.category === cat.name)?.id;
    } else if (card) {
      category = card.category;
      parentId = card.id;
    } else {
      return false;
    }
    text = rest.trim();
    return true;
  };

  const under = /^(.+?)\s+(?:altına|altina|under)\s+(.+)$/i.exec(text);
  const colon = /^([^:]+):\s*(.+)$/.exec(text);
  const matched =
    (under && resolve(under[1], under[2])) || (colon && resolve(colon[1], colon[2]));

  if (!matched) {
    // Bare leading category name, longest first so "Hızlı Yap x" works.
    const byLength = [...categories].sort((a, b) => b.name.length - a.name.length);
    const cat = byLength.find((c) => fold(text).startsWith(`${fold(c.name)} `));
    if (cat) resolve(cat.name, text.slice(cat.name.length));
  }

  return { title: text, category, parentId, dueDate, priority };
}
