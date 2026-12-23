import { CheckCircle2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { t } from '../../i18n/translations';
import { useGraphStore } from '../../store/useGraphStore';
import { useUiStore } from '../../store/useUiStore';

function clock(totalSeconds: number): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  return `${h ? `${h}:` : ''}${pad(m)}:${pad(totalSeconds % 60)}`;
}

export function FocusOverlay() {
  const session = useUiStore((s) => s.focusSession);
  const endFocus = useUiStore((s) => s.endFocus);
  const node = useGraphStore((s) => s.nodes.find((n) => n.id === session?.nodeId));
  const language = useGraphStore((s) => s.language);
  const updateNode = useGraphStore((s) => s.updateNode);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    if (!session) return;
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 500);
    // Capture phase: app shortcuts (delete, undo…) must not reach the hidden board.
    const onKey = (e: KeyboardEvent) => {
      e.stopPropagation();
      if (e.key === 'Escape') endFocus();
    };
    window.addEventListener('keydown', onKey, true);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('keydown', onKey, true);
    };
  }, [session, endFocus]);

  if (!session || !node) return null;

  return (
    <div className="fixed inset-0 z-[55] flex flex-col items-center justify-center gap-6 bg-[#090b12]/95 p-6">
      <span className="h-3 w-3 rounded-full" style={{ backgroundColor: node.color }} />
      <h2 className="max-w-xl text-center text-3xl font-bold text-white">{node.title}</h2>
      <span className="font-mono text-6xl tabular-nums text-slate-200">
        {clock(Math.max(0, Math.floor((now - session.startedAt) / 1000)))}
      </span>
      {node.notes.trim() && (
        <p className="max-h-40 max-w-md overflow-y-auto whitespace-pre-wrap text-center text-sm text-slate-400">
          {node.notes}
        </p>
      )}
      <div className="flex gap-3 text-sm">
        <button
          type="button"
          onClick={() => {
            updateNode(node.id, { status: 'done' }, true);
            endFocus();
          }}
          className="flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2 font-semibold text-white hover:bg-emerald-500"
        >
          <CheckCircle2 className="h-4 w-4" />
          {t(language, 'markDone')}
        </button>
        <button
          type="button"
          onClick={endFocus}
          className="flex items-center gap-2 rounded-xl border border-white/15 px-5 py-2 text-slate-300 hover:bg-white/10"
        >
          <X className="h-4 w-4" />
          {t(language, 'close')}
        </button>
      </div>
    </div>
  );
}
