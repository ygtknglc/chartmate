import { X } from 'lucide-react';
import { useEffect } from 'react';
import { t } from '../../i18n/translations';
import { useGraphStore } from '../../store/useGraphStore';
import { useUiStore } from '../../store/useUiStore';
import { GraphNode } from '../../types/graph';
import { formatShortDate } from '../../utils/graphHelpers';
import { getTimeline, getWeeklySummary, TIMELINE_KEYS } from '../../utils/overview';

export function ViewPanel() {
  const view = useUiStore((s) => s.view);
  const setView = useUiStore((s) => s.setView);
  const nodes = useGraphStore((s) => s.nodes);
  const categories = useGraphStore((s) => s.categories);
  const language = useGraphStore((s) => s.language);
  const focusNode = useGraphStore((s) => s.focusNode);

  useEffect(() => {
    if (!view) return;
    const onKey = (e: KeyboardEvent) => {
      e.stopPropagation();
      if (e.key === 'Escape') setView(null);
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [view, setView]);

  if (!view) return null;

  const card = (n: GraphNode, date?: string) => (
    <button
      key={`${n.id}-${date ?? ''}`}
      type="button"
      onClick={() => {
        setView(null);
        focusNode(n.id, true);
      }}
      className="block w-full rounded-lg border-l-2 bg-white/5 px-2 py-1.5 text-left hover:bg-white/10"
      style={{ borderColor: n.color }}
    >
      <span className="block text-slate-200">{n.title}</span>
      <span className="text-[10px] text-slate-500">
        {n.category}
        {date && ` · ${formatShortDate(date, language)}`}
      </span>
    </button>
  );

  let body;
  if (view === 'timeline') {
    const groups = getTimeline(nodes);
    body = (
      <div className="flex min-h-0 flex-1 gap-3 overflow-x-auto p-3">
        {TIMELINE_KEYS.map((key) => (
          <section key={key} className="flex min-w-[160px] flex-1 flex-col">
            <h3 className="pb-2 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              {t(language, key)} · {groups[key].length}
            </h3>
            <div className="min-h-0 flex-1 space-y-1.5 overflow-y-auto">
              {groups[key].map((n) => card(n, n.dueDate))}
            </div>
          </section>
        ))}
      </div>
    );
  } else {
    const { finished, branches } = getWeeklySummary(nodes, categories);
    body = (
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
        <p className="text-2xl font-bold text-white">
          {finished.length} <span className="text-sm font-normal text-slate-400">{t(language, 'finishedThisWeek')}</span>
        </p>
        <div className="space-y-1">
          {branches.map(({ category, done, open, quiet }) => (
            <div key={category.name} className="flex items-center gap-2">
              <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: category.color }} />
              <span className="flex-1 truncate text-slate-200">{category.name}</span>
              {quiet && <span className="text-amber-300/80">{t(language, 'quietBranch')}</span>}
              <span className="w-24 text-right text-emerald-300">{done} {t(language, 'done')}</span>
              <span className="w-24 text-right text-slate-500">{open} {t(language, 'openCards')}</span>
            </div>
          ))}
        </div>
        {finished.length === 0 ? (
          <p className="text-slate-500">{t(language, 'summaryEmpty')}</p>
        ) : (
          <div className="space-y-1.5">{finished.map((f) => card(f.node, f.day))}</div>
        )}
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-6 backdrop-blur-sm"
      onClick={() => setView(null)}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`flex max-h-full w-full flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#111520] text-xs shadow-2xl ${
          view === 'timeline' ? 'h-[80vh] max-w-5xl' : 'max-w-lg'
        }`}
      >
        <div className="flex items-center justify-between border-b border-white/[0.06] px-4 py-3">
          <h2 className="font-semibold text-white">
            {t(language, view === 'timeline' ? 'timeline' : 'weeklySummary')}
          </h2>
          <button
            type="button"
            onClick={() => setView(null)}
            className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        {body}
      </div>
    </div>
  );
}
