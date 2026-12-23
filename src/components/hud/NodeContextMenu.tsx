import {
  Calendar,
  CheckCircle2,
  Crosshair,
  Focus,
  GitBranch,
  Link2,
  Pencil,
  Plus,
  Repeat,
  Timer,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef } from 'react';
import { t } from '../../i18n/translations';
import { useGraphStore } from '../../store/useGraphStore';
import { useUiStore } from '../../store/useUiStore';
import { Repeat as RepeatKind } from '../../types/graph';
import { toLocalIso } from '../../utils/graphHelpers';
import { addDays } from '../../utils/tasks';

interface NodeContextMenuProps {
  onAddChild: (parentId: string, category: string) => void;
}

export function NodeContextMenu({ onAddChild }: NodeContextMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);

  const contextMenu = useGraphStore((s) => s.contextMenu);
  const nodes = useGraphStore((s) => s.nodes);
  const language = useGraphStore((s) => s.language);
  const isolatedRootId = useGraphStore((s) => s.isolatedRootId);

  const closeContextMenu = useGraphStore((s) => s.closeContextMenu);
  const openInspector = useGraphStore((s) => s.openInspector);
  const cycleNodeStatus = useGraphStore((s) => s.cycleNodeStatus);
  const startConnecting = useGraphStore((s) => s.startConnecting);
  const isolateSubtree = useGraphStore((s) => s.isolateSubtree);
  const focusNode = useGraphStore((s) => s.focusNode);
  const deleteNode = useGraphStore((s) => s.deleteNode);
  const updateNode = useGraphStore((s) => s.updateNode);
  const startFocus = useUiStore((s) => s.startFocus);

  const node = useMemo(
    () => (contextMenu ? nodes.find((n) => n.id === contextMenu.nodeId) ?? null : null),
    [contextMenu, nodes],
  );

  useEffect(() => {
    if (!contextMenu) return;
    const handleDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        closeContextMenu();
      }
    };
    window.addEventListener('mousedown', handleDown);
    return () => window.removeEventListener('mousedown', handleDown);
  }, [contextMenu, closeContextMenu]);

  if (!contextMenu || !node) return null;

  const menuWidth = 208;
  const menuHeight = 410;
  const left = Math.min(
    Math.max(12, contextMenu.x + 8),
    window.innerWidth - menuWidth - 12,
  );
  const top = Math.min(
    Math.max(12, contextMenu.y + 8),
    window.innerHeight - menuHeight - 12,
  );

  const isIsolatedHere = isolatedRootId === node.id;

  return (
    <div
      ref={menuRef}
      style={{ left, top }}
      className="fixed z-50 w-52 overflow-hidden rounded-xl border border-white/15 bg-[#131722]/95 p-1.5 text-xs text-slate-200 shadow-2xl backdrop-blur-xl"
    >
      {/* Header */}
      <div className="mb-1 flex items-center gap-2 border-b border-white/10 px-2.5 py-1.5">
        <span
          className="h-2.5 w-2.5 shrink-0 rounded-full"
          style={{ backgroundColor: node.color }}
        />
        <span className="truncate font-semibold text-white">{node.title}</span>
      </div>

      <button
        type="button"
        onClick={() => openInspector(node.id)}
        className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left hover:bg-white/10"
      >
        <Pencil className="h-3.5 w-3.5 text-blue-400" />
        {language === 'tr' ? 'Detay / Düzenle' : 'Edit Details'}
      </button>

      <button
        type="button"
        onClick={() => {
          onAddChild(node.id, node.category);
          closeContextMenu();
        }}
        className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left hover:bg-white/10"
      >
        <Plus className="h-3.5 w-3.5 text-slate-400" />
        {t(language, 'addChild')}
      </button>

      <button
        type="button"
        onClick={() => {
          cycleNodeStatus(node.id);
          closeContextMenu();
        }}
        className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left hover:bg-white/10"
      >
        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
        {language === 'tr' ? 'Durum Değiştir' : 'Cycle Status'}
      </button>

      {node.type !== 'category' && (
        <>
          <div className="my-1 h-px bg-white/10" />
          <div className="flex items-center gap-1 px-1.5 py-1">
            <Calendar className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            {(
              [
                ['today', 0],
                ['tomorrow', 1],
                ['nextWeek', 7],
              ] as const
            ).map(([label, days]) => (
              <button
                key={label}
                type="button"
                onClick={() => {
                  updateNode(node.id, { dueDate: addDays(toLocalIso(new Date()), days) }, true);
                  closeContextMenu();
                }}
                className="flex-1 whitespace-nowrap rounded-md bg-white/5 py-1 text-[10px] hover:bg-white/15"
              >
                {t(language, label)}
              </button>
            ))}
            {node.dueDate && (
              <button
                type="button"
                title={t(language, 'clearDate')}
                onClick={() => {
                  updateNode(node.id, { dueDate: undefined }, true);
                  closeContextMenu();
                }}
                className="rounded-md px-1 py-1 text-slate-400 hover:bg-white/15"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </div>
          <label className="flex items-center gap-2 px-2.5 py-1">
            <Repeat className="h-3.5 w-3.5 text-slate-400" />
            <select
              value={node.repeat ?? ''}
              onChange={(e) =>
                updateNode(node.id, { repeat: (e.target.value || undefined) as RepeatKind }, true)
              }
              className="flex-1 rounded border border-white/10 bg-[#0d1018] px-1 py-0.5 text-[10px] focus:outline-none"
            >
              <option value="">{t(language, 'noRepeat')}</option>
              <option value="daily">{t(language, 'daily')}</option>
              <option value="weekly">{t(language, 'weekly')}</option>
              <option value="monthly">{t(language, 'monthly')}</option>
            </select>
          </label>
          <button
            type="button"
            onClick={() => {
              startFocus(node.id);
              closeContextMenu();
            }}
            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left hover:bg-white/10"
          >
            <Timer className="h-3.5 w-3.5 text-amber-300" />
            {t(language, 'focusMode')}
          </button>
        </>
      )}

      <div className="my-1 h-px bg-white/10" />

      <button
        type="button"
        onClick={() => {
          startConnecting(node.id, 'hierarchy');
          closeContextMenu();
        }}
        className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left hover:bg-white/10"
      >
        <GitBranch className="h-3.5 w-3.5 text-blue-400" />
        {t(language, 'addHierarchy')}
      </button>

      <button
        type="button"
        onClick={() => {
          startConnecting(node.id, 'reference');
          closeContextMenu();
        }}
        className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left hover:bg-white/10"
      >
        <Link2 className="h-3.5 w-3.5 text-slate-400" />
        {t(language, 'addReference')}
      </button>

      <button
        type="button"
        onClick={() => {
          isolateSubtree(isIsolatedHere ? null : node.id);
          closeContextMenu();
        }}
        className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left hover:bg-white/10"
      >
        <Focus className="h-3.5 w-3.5 text-slate-400" />
        {isIsolatedHere ? t(language, 'exitIsolation') : t(language, 'isolateBranch')}
      </button>

      <button
        type="button"
        onClick={() => {
          focusNode(node.id, false);
          closeContextMenu();
        }}
        className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left hover:bg-white/10"
      >
        <Crosshair className="h-3.5 w-3.5 text-slate-400" />
        {t(language, 'focusCamera')}
      </button>

      <div className="my-1 h-px bg-white/10" />

      <button
        type="button"
        onClick={() => {
          deleteNode(node.id);
          closeContextMenu();
        }}
        className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-red-400 hover:bg-red-500/15"
      >
        <Trash2 className="h-3.5 w-3.5" />
        {t(language, 'deleteNode')}
      </button>
    </div>
  );
}
