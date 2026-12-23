import { useEffect } from 'react';
import { t } from '../../i18n/translations';
import { useGraphStore } from '../../store/useGraphStore';
import { useUiStore } from '../../store/useUiStore';

// window.confirm() is silently "false" inside the macOS WKWebView, so we draw our own.
export function ConfirmDialog() {
  const request = useUiStore((s) => s.confirmRequest);
  const close = useUiStore((s) => s.closeConfirm);
  const language = useGraphStore((s) => s.language);

  useEffect(() => {
    if (!request) return;
    // Capture phase: keep app shortcuts from acting behind the dialog.
    const onKey = (e: KeyboardEvent) => {
      e.stopPropagation();
      if (e.key === 'Escape') close();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [request, close]);

  if (!request) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      onClick={close}
    >
      <div
        role="alertdialog"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xs rounded-2xl border border-white/10 bg-[#111520] p-4 text-xs shadow-2xl"
      >
        <p className="leading-relaxed text-slate-200">{request.message}</p>
        <div className="mt-4 flex justify-end gap-2">
          <button
            type="button"
            autoFocus
            onClick={close}
            className="rounded-xl px-3.5 py-1.5 font-medium text-slate-300 hover:bg-white/10"
          >
            {t(language, 'cancel')}
          </button>
          <button
            type="button"
            onClick={() => {
              request.onConfirm();
              close();
            }}
            className="rounded-xl bg-red-600 px-3.5 py-1.5 font-semibold text-white hover:bg-red-500"
          >
            {request.confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
