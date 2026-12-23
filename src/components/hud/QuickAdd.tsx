import { useState } from 'react';
import { t } from '../../i18n/translations';
import { useGraphStore } from '../../store/useGraphStore';
import { useUiStore } from '../../store/useUiStore';
import { formatShortDate } from '../../utils/graphHelpers';
import { parseQuickAddInput } from '../../utils/nlpParser';

export function QuickAdd() {
  const isOpen = useUiStore((s) => s.quickAddOpen);
  const setOpen = useUiStore((s) => s.setQuickAddOpen);
  const language = useGraphStore((s) => s.language);
  const nodes = useGraphStore((s) => s.nodes);
  const categories = useGraphStore((s) => s.categories);
  const quickAdd = useGraphStore((s) => s.quickAdd);
  const [text, setText] = useState('');

  if (!isOpen) return null;

  const preview = text.trim() ? parseQuickAddInput(text, categories, nodes) : null;
  const close = () => {
    setText('');
    setOpen(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 px-4 pt-28"
      onClick={close}
    >
      <form
        onClick={(e) => e.stopPropagation()}
        onSubmit={(e) => {
          e.preventDefault();
          if (quickAdd(text)) close();
        }}
        className="w-full max-w-md rounded-2xl border border-white/15 bg-[#131722]/95 p-3 shadow-2xl backdrop-blur-xl"
      >
        <input
          type="text"
          autoFocus
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={t(language, 'quickAddPlaceholder')}
          className="w-full bg-transparent px-1 text-sm text-white placeholder-slate-500 focus:outline-none"
        />
        <div className="mt-2 flex min-h-[18px] flex-wrap gap-1.5 px-1 text-[10px] text-slate-400">
          {preview?.title ? (
            <>
              <span className="rounded bg-white/10 px-1.5 py-0.5">{preview.category}</span>
              {preview.dueDate && (
                <span className="rounded bg-white/10 px-1.5 py-0.5">
                  {formatShortDate(preview.dueDate, language)}
                </span>
              )}
              {preview.priority === 'high' && (
                <span className="rounded bg-rose-500/20 px-1.5 py-0.5 text-rose-300">
                  {t(language, 'priorityHigh')}
                </span>
              )}
              <span className="truncate text-slate-200">{preview.title}</span>
            </>
          ) : (
            <span>{t(language, 'quickAddHint')}</span>
          )}
        </div>
      </form>
    </div>
  );
}
