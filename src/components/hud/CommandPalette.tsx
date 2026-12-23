import {
  Box,
  Compass,
  Download,
  Play,
  Plus,
  Redo2,
  Search,
  Sparkles,
  SquareStack,
  Undo2,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { t } from '../../i18n/translations';
import { useGraphStore } from '../../store/useGraphStore';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenNewNode: () => void;
  onExportJson: () => void;
}

export function CommandPalette({
  isOpen,
  onClose,
  onOpenNewNode,
  onExportJson,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');

  const nodes = useGraphStore((s) => s.nodes);
  const language = useGraphStore((s) => s.language);
  const viewMode = useGraphStore((s) => s.viewMode);
  const focusNode = useGraphStore((s) => s.focusNode);
  const setViewMode = useGraphStore((s) => s.setViewMode);
  const runAutoLayout = useGraphStore((s) => s.runAutoLayout);
  const resetCamera = useGraphStore((s) => s.resetCamera);
  const startTour = useGraphStore((s) => s.startTour);
  const undo = useGraphStore((s) => s.undo);
  const redo = useGraphStore((s) => s.redo);

  useEffect(() => {
    if (isOpen) setQuery('');
  }, [isOpen]);

  const actions = useMemo(
    () => [
      {
        id: 'act-new',
        label: t(language, 'newNode'),
        hint: 'N',
        icon: Plus,
        run: () => {
          onClose();
          onOpenNewNode();
        },
      },
      {
        id: 'act-tour',
        label: t(language, 'tour'),
        hint: '',
        icon: Play,
        run: () => {
          startTour();
          onClose();
        },
      },
      {
        id: 'act-layout',
        label: t(language, 'autoLayout'),
        hint: '',
        icon: Sparkles,
        run: () => {
          runAutoLayout();
          onClose();
        },
      },
      {
        id: 'act-mode',
        label: viewMode === '3d' ? '2D' : '3D',
        hint: '',
        icon: viewMode === '3d' ? SquareStack : Box,
        run: () => {
          setViewMode(viewMode === '3d' ? '2d' : '3d');
          onClose();
        },
      },
      {
        id: 'act-reset-cam',
        label: t(language, 'resetCamera'),
        hint: 'R',
        icon: Compass,
        run: () => {
          resetCamera();
          onClose();
        },
      },
      {
        id: 'act-undo',
        label: t(language, 'undo'),
        hint: 'Cmd+Z',
        icon: Undo2,
        run: () => {
          undo();
          onClose();
        },
      },
      {
        id: 'act-redo',
        label: t(language, 'redo'),
        hint: 'Cmd+Shift+Z',
        icon: Redo2,
        run: () => {
          redo();
          onClose();
        },
      },
      {
        id: 'act-export',
        label: t(language, 'exportJson'),
        hint: '.json',
        icon: Download,
        run: () => {
          onExportJson();
          onClose();
        },
      },
    ],
    [
      language,
      onClose,
      onExportJson,
      onOpenNewNode,
      redo,
      resetCamera,
      runAutoLayout,
      setViewMode,
      startTour,
      undo,
      viewMode,
    ],
  );

  const q = query.trim().toLowerCase();

  const filteredActions = useMemo(
    () =>
      q
        ? actions.filter(
            (a) =>
              a.label.toLowerCase().includes(q) || a.hint.toLowerCase().includes(q),
          )
        : actions,
    [actions, q],
  );

  const filteredNodes = useMemo(() => {
    const list = q
      ? nodes.filter(
          (n) =>
            n.title.toLowerCase().includes(q) ||
            n.category.toLowerCase().includes(q) ||
            n.notes.toLowerCase().includes(q),
        )
      : nodes;
    return list.slice(0, 8);
  }, [nodes, q]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 px-4 pt-24 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-2xl border border-white/15 bg-[#131722]/95 shadow-2xl backdrop-blur-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 border-b border-white/10 px-4 py-3">
          <Search className="h-4 w-4 text-slate-400" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t(language, 'cmdPlaceholder')}
            className="flex-1 bg-transparent text-sm text-white placeholder-slate-500 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto p-2 text-xs">
          {filteredNodes.length > 0 && (
            <div className="mb-2">
              <div className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                {t(language, 'cmdNodes')}
              </div>
              {filteredNodes.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => {
                    focusNode(n.id, true);
                    onClose();
                  }}
                  className="flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left transition hover:bg-white/10"
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: n.color }}
                    />
                    <span className="truncate font-medium text-slate-100">{n.title}</span>
                  </span>
                  <span className="ml-2 shrink-0 rounded bg-white/5 px-1.5 py-0.5 text-[10px] text-slate-400">
                    {n.category}
                  </span>
                </button>
              ))}
            </div>
          )}

          {filteredActions.length > 0 && (
            <div>
              <div className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                {t(language, 'cmdCommands')}
              </div>
              {filteredActions.map((act) => {
                const Icon = act.icon;
                return (
                  <button
                    key={act.id}
                    type="button"
                    onClick={act.run}
                    className="flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left transition hover:bg-white/10"
                  >
                    <span className="flex items-center gap-2.5 text-slate-200">
                      <Icon className="h-3.5 w-3.5 text-slate-400" />
                      <span>{act.label}</span>
                    </span>
                    <span className="font-mono text-[10px] text-slate-500">{act.hint}</span>
                  </button>
                );
              })}
            </div>
          )}

          {filteredNodes.length === 0 && filteredActions.length === 0 && (
            <div className="py-8 text-center text-slate-500">{t(language, 'cmdEmpty')}</div>
          )}
        </div>
      </div>
    </div>
  );
}
