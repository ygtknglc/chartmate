import { Plus, Timer, X } from 'lucide-react';
import { t, TranslationKey } from '../../i18n/translations';
import { useGraphStore } from '../../store/useGraphStore';
import { useUiStore } from '../../store/useUiStore';
import { formatShortDate, getTodayGroups } from '../../utils/graphHelpers';

export function TodayPanel() {
  const isOpen = useUiStore((s) => s.todayOpen);
  const toggle = useUiStore((s) => s.toggleToday);
  const openQuickAdd = useUiStore((s) => s.setQuickAddOpen);
  const startFocus = useUiStore((s) => s.startFocus);
  const nodes = useGraphStore((s) => s.nodes);
  const language = useGraphStore((s) => s.language);
  const inspectorNodeId = useGraphStore((s) => s.inspectorNodeId);
  const focusNode = useGraphStore((s) => s.focusNode);
  const updateNode = useGraphStore((s) => s.updateNode);

  // The inspector uses the same side; the panel comes back when it closes.
  if (!isOpen || inspectorNodeId) return null;

  const groups = getTodayGroups(nodes);
  const sections: [TranslationKey, typeof nodes][] = [
    ['overdue', groups.overdue],
    ['today', groups.today],
    ['highPriority', groups.high],
  ];
  const empty = sections.every(([, list]) => list.length === 0);

  return (
    <aside className="fixed bottom-44 right-4 top-20 z-30 flex w-[272px] flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#111520]/95 text-xs shadow-2xl backdrop-blur-xl">
      <div className="flex items-center justify-between border-b border-white/[0.06] px-3 py-2">
        <span className="font-semibold text-white">{t(language, 'today')}</span>
        <div className="flex items-center gap-0.5">
          <button
            type="button"
            title={t(language, 'quickAdd')}
            onClick={() => openQuickAdd(true)}
            className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            title={t(language, 'close')}
            onClick={toggle}
            className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto p-2">
        {empty && <p className="px-2 py-6 text-center text-slate-500">{t(language, 'todayEmpty')}</p>}
        {sections.map(([label, list]) =>
          list.length === 0 ? null : (
            <section key={label}>
              <h3 className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                {t(language, label)} · {list.length}
              </h3>
              {list.map((n) => (
                <div key={n.id} className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-white/10">
                  <button
                    type="button"
                    title={t(language, 'markDone')}
                    onClick={() => updateNode(n.id, { status: 'done' }, true)}
                    className="h-3 w-3 shrink-0 rounded-full border hover:bg-emerald-500/60"
                    style={{ borderColor: n.color }}
                  />
                  <button
                    type="button"
                    onClick={() => focusNode(n.id, true)}
                    className="min-w-0 flex-1 truncate text-left text-slate-200"
                  >
                    {n.title}
                  </button>
                  <button
                    type="button"
                    title={t(language, 'focusMode')}
                    onClick={() => startFocus(n.id)}
                    className="shrink-0 text-slate-500 hover:text-amber-300"
                  >
                    <Timer className="h-3 w-3" />
                  </button>
                  {n.dueDate && (
                    <span className="shrink-0 font-mono text-[9px] text-slate-500">
                      {formatShortDate(n.dueDate, language)}
                    </span>
                  )}
                </div>
              ))}
            </section>
          ),
        )}
      </div>
    </aside>
  );
}
