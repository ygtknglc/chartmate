import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Link2,
  Trash2,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { SpatialCanvas } from './components/canvas/SpatialCanvas';
import { CategoryBar } from './components/hud/CategoryBar';
import { CommandPalette } from './components/hud/CommandPalette';
import { ConfirmDialog } from './components/hud/ConfirmDialog';
import { FocusOverlay } from './components/hud/FocusOverlay';
import { ViewPanel } from './components/hud/ViewPanel';
import { MiniMap } from './components/hud/MiniMap';
import { QuickAdd } from './components/hud/QuickAdd';
import { TodayPanel } from './components/hud/TodayPanel';
import { NewNodeModal } from './components/hud/NewNodeModal';
import { NodeContextMenu } from './components/hud/NodeContextMenu';
import { NodeInspector } from './components/hud/NodeInspector';
import { TopBar } from './components/hud/TopBar';
import { ZoomControls } from './components/hud/ZoomControls';
import { t } from './i18n/translations';
import { useGraphStore } from './store/useGraphStore';
import { useUiStore } from './store/useUiStore';
import { downloadBlob } from './utils/download';
import { getReminders } from './utils/reminders';
import { getAncestorPath, toLocalIso } from './utils/graphHelpers';

declare global {
  interface Window {
    chartmateQuickAdd?: (text: string) => boolean;
    webkit?: { messageHandlers?: { reminders?: { postMessage: (body: unknown) => void }; localAI?: { postMessage: (body: unknown) => Promise<unknown> } } };
  }
}

export function App() {
  const searchInputRef = useRef<HTMLInputElement>(null);

  const [modalState, setModalState] = useState<{
    isOpen: boolean;
    parentId?: string;
    category?: string;
  }>({ isOpen: false });
  const [isPaletteOpen, setIsPaletteOpen] = useState(false);
  const [quickCreate, setQuickCreate] = useState<{
    position: [number, number, number];
    x: number;
    y: number;
  } | null>(null);
  const [quickCreateTitle, setQuickCreateTitle] = useState('');

  const language = useGraphStore((s) => s.language);
  const connectingFromId = useGraphStore((s) => s.connectingFromId);
  const pendingEdgeType = useGraphStore((s) => s.pendingEdgeType);
  const nodes = useGraphStore((s) => s.nodes);
  const edges = useGraphStore((s) => s.edges);
  const categories = useGraphStore((s) => s.categories);
  const selectedNodeId = useGraphStore((s) => s.selectedNodeId);
  const selectedNodeIds = useGraphStore((s) => s.selectedNodeIds);
  const isolatedRootId = useGraphStore((s) => s.isolatedRootId);
  const tourIndex = useGraphStore((s) => s.tourIndex);

  const addNode = useGraphStore((s) => s.addNode);
  const deleteNode = useGraphStore((s) => s.deleteNode);
  const duplicateSelectedNodes = useGraphStore((s) => s.duplicateSelectedNodes);
  const cancelConnecting = useGraphStore((s) => s.cancelConnecting);
  const clearSelection = useGraphStore((s) => s.clearSelection);
  const resetCamera = useGraphStore((s) => s.resetCamera);
  const undo = useGraphStore((s) => s.undo);
  const redo = useGraphStore((s) => s.redo);
  const bulkDeleteNodes = useGraphStore((s) => s.bulkDeleteNodes);
  const bulkUpdateStatus = useGraphStore((s) => s.bulkUpdateStatus);
  const isolateSubtree = useGraphStore((s) => s.isolateSubtree);
  const nextTourStep = useGraphStore((s) => s.nextTourStep);
  const prevTourStep = useGraphStore((s) => s.prevTourStep);
  const stopTour = useGraphStore((s) => s.stopTour);

  const connectingSourceNode = connectingFromId
    ? nodes.find((n) => n.id === connectingFromId)
    : null;

  const breadcrumbNodes = useMemo(
    () => (isolatedRootId ? getAncestorPath(isolatedRootId, nodes, edges) : []),
    [isolatedRootId, nodes, edges],
  );

  const tourNode = tourIndex !== null ? nodes[tourIndex] ?? null : null;

  const downloadJson = useCallback((data: unknown, prefix: string) => {
    const payload = JSON.stringify(data, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    downloadBlob(blob, `${prefix}-${toLocalIso(new Date())}.json`);
  }, []);

  const handleExportJson = useCallback(() => {
    downloadJson({ nodes, edges, categories }, 'chartmate-board');
  }, [downloadJson, nodes, edges, categories]);

  const handleExportAll = useCallback(() => {
    const { workspaces, activeWorkspaceId } = useGraphStore.getState();
    // The active board lives in the top-level fields until you switch away from it.
    const boards = workspaces.map((ws) =>
      ws.id === activeWorkspaceId ? { ...ws, nodes, edges, categories } : ws,
    );
    downloadJson({ version: 2, workspaces: boards }, 'chartmate-backup');
  }, [downloadJson, nodes, edges, categories]);

  // Entry point for the macOS global quick-note window (see macos/main.swift).
  useEffect(() => {
    window.chartmateQuickAdd = (text) => Boolean(useGraphStore.getState().quickAdd(text));
    return () => {
      delete window.chartmateQuickAdd;
    };
  }, []);

  // Due dates become macOS notifications (see macos/Reminders.swift); no-op in browsers.
  const workspaces = useGraphStore((s) => s.workspaces);
  const activeWorkspaceId = useGraphStore((s) => s.activeWorkspaceId);
  useEffect(() => {
    const bridge = window.webkit?.messageHandlers?.reminders;
    if (!bridge) return;
    const boards = workspaces.map((ws) => (ws.id === activeWorkspaceId ? { ...ws, nodes } : ws));
    const timer = window.setTimeout(() => bridge.postMessage(getReminders(boards, language)), 1000);
    return () => window.clearTimeout(timer);
  }, [nodes, workspaces, activeWorkspaceId, language]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT';

      if (e.key === 'Escape') {
        if (useUiStore.getState().quickAddOpen) {
          useUiStore.getState().setQuickAddOpen(false);
          return;
        }
        if (quickCreate) {
          setQuickCreate(null);
          return;
        }
        if (isPaletteOpen) {
          setIsPaletteOpen(false);
          return;
        }
        if (modalState.isOpen) {
          setModalState({ isOpen: false });
          return;
        }
        if (connectingFromId) {
          cancelConnecting();
          return;
        }
        if (tourIndex !== null) {
          stopTour();
          return;
        }
        clearSelection();
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsPaletteOpen((v) => !v);
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z' && !isTyping) {
        e.preventDefault();
        if (e.shiftKey) {
          redo();
        } else {
          undo();
        }
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'd' && !isTyping) {
        e.preventDefault();
        duplicateSelectedNodes();
        return;
      }

      if (!isTyping && (e.key === 'Backspace' || e.key === 'Delete')) {
        if (selectedNodeIds.length > 1) {
          e.preventDefault();
          bulkDeleteNodes();
          return;
        }
        if (selectedNodeId) {
          e.preventDefault();
          deleteNode(selectedNodeId);
          return;
        }
      }

      if (!isTyping && !e.metaKey && !e.ctrlKey && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        useUiStore.getState().setQuickAddOpen(true);
        return;
      }

      if (!isTyping && e.key === '/') {
        e.preventDefault();
        searchInputRef.current?.focus();
        return;
      }

      if (!isTyping && !e.metaKey && !e.ctrlKey && e.key.toLowerCase() === 'r') {
        resetCamera();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    quickCreate,
    isPaletteOpen,
    modalState.isOpen,
    connectingFromId,
    tourIndex,
    selectedNodeId,
    selectedNodeIds.length,
    cancelConnecting,
    clearSelection,
    resetCamera,
    stopTour,
    undo,
    redo,
    duplicateSelectedNodes,
    bulkDeleteNodes,
    deleteNode,
  ]);

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#090b12]">
      <SpatialCanvas
        onCanvasDoubleClick={(position, x, y) => {
          setQuickCreateTitle('');
          setQuickCreate({ position, x, y });
        }}
      />

      <TopBar
        searchInputRef={searchInputRef}
        onOpenNewNode={() => setModalState({ isOpen: true })}
        onOpenCommandPalette={() => setIsPaletteOpen(true)}
        onExportJson={handleExportJson}
        onExportAll={handleExportAll}
      />

      {/* Subtree Isolation Breadcrumb */}
      {isolatedRootId && (
        <div className="fixed left-4 top-16 z-30 flex items-center gap-1.5 rounded-xl border border-blue-500/30 bg-[#131722]/90 px-3 py-1.5 text-xs text-slate-200 shadow-xl backdrop-blur-xl">
          <button
            type="button"
            onClick={() => isolateSubtree(null)}
            className="text-slate-400 hover:text-white"
          >
            {t(language, 'all')}
          </button>
          {breadcrumbNodes.map((b) => (
            <span key={b.id} className="flex items-center gap-1.5">
              <ChevronRight className="h-3 w-3 text-slate-500" />
              <button
                type="button"
                onClick={() => isolateSubtree(b.id)}
                className={`font-medium ${
                  b.id === isolatedRootId ? 'text-blue-300' : 'text-slate-300 hover:text-white'
                }`}
              >
                {b.title}
              </button>
            </span>
          ))}
          <button
            type="button"
            onClick={() => isolateSubtree(null)}
            className="ml-2 rounded bg-white/10 px-1.5 py-0.5 text-[10px] text-slate-300 hover:bg-white/20 hover:text-white"
          >
            {t(language, 'exitIsolation')}
          </button>
        </div>
      )}

      {/* Guided Tour Floating Bar */}
      {tourNode && tourIndex !== null && (
        <div className="fixed bottom-16 left-1/2 z-40 flex -translate-x-1/2 items-center gap-3 rounded-full border border-emerald-400/30 bg-[#131722]/95 px-4 py-2 text-xs text-slate-200 shadow-2xl backdrop-blur-xl">
          <button
            type="button"
            onClick={prevTourStep}
            className="rounded-full p-1 text-slate-300 hover:bg-white/10 hover:text-white"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="font-mono text-[11px] text-emerald-300">
            {tourIndex + 1}/{nodes.length}
          </span>
          <span className="max-w-[200px] truncate font-medium text-white">
            {tourNode.title}
          </span>
          <button
            type="button"
            onClick={nextTourStep}
            className="rounded-full p-1 text-slate-300 hover:bg-white/10 hover:text-white"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={stopTour}
            className="rounded-full p-1 text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Interactive Edge-Linking Banner */}
      {connectingSourceNode && (
        <div className="fixed left-1/2 top-20 z-40 flex -translate-x-1/2 items-center gap-3 rounded-full border border-sky-400/30 bg-[#131722]/95 px-4 py-2 text-xs text-slate-200 shadow-2xl backdrop-blur-xl">
          <Link2 className="h-3.5 w-3.5 text-sky-400" />
          <span>
            {t(language, 'linkingFrom')} <strong className="text-white">{pendingEdgeType}</strong>{' '}
            <strong className="text-sky-300">{connectingSourceNode.title}</strong> —{' '}
            {t(language, 'clickTarget')}
          </span>
          <button
            type="button"
            onClick={cancelConnecting}
            className="rounded-full p-1 text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Multi-Select Bulk Action Bar */}
      {selectedNodeIds.length > 1 && !connectingSourceNode && (
        <div className="fixed left-1/2 top-20 z-40 flex -translate-x-1/2 items-center gap-2 rounded-full border border-white/15 bg-[#131722]/95 px-4 py-1.5 text-xs text-slate-200 shadow-2xl backdrop-blur-xl">
          <span className="font-semibold text-white">
            {selectedNodeIds.length} {t(language, 'selectedCount')}
          </span>
          <span className="h-3.5 w-px bg-white/15" />
          <button
            type="button"
            onClick={() => bulkUpdateStatus('done')}
            className="flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-1 text-[11px] font-medium text-emerald-300 hover:bg-emerald-500/25"
          >
            <CheckCircle2 className="h-3 w-3" />
            {t(language, 'markDone')}
          </button>
          <button
            type="button"
            onClick={() => bulkUpdateStatus('in_progress')}
            className="rounded-full bg-blue-500/15 px-2.5 py-1 text-[11px] font-medium text-blue-300 hover:bg-blue-500/25"
          >
            {t(language, 'setActive')}
          </button>
          <button
            type="button"
            onClick={bulkDeleteNodes}
            className="flex items-center gap-1 rounded-full bg-red-500/15 px-2.5 py-1 text-[11px] font-medium text-red-300 hover:bg-red-500/25"
          >
            <Trash2 className="h-3 w-3" />
            {t(language, 'deleteNode')}
          </button>
          <button
            type="button"
            onClick={clearSelection}
            className="rounded-full p-1 text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      <CategoryBar />
      <ZoomControls />

      <NodeInspector
        onAddChild={(parentId, category) =>
          setModalState({ isOpen: true, parentId, category })
        }
      />

      <NodeContextMenu
        onAddChild={(parentId, category) =>
          setModalState({ isOpen: true, parentId, category })
        }
      />

      <NewNodeModal
        isOpen={modalState.isOpen}
        initialParentId={modalState.parentId}
        initialCategory={modalState.category}
        onClose={() => setModalState({ isOpen: false })}
      />

      <CommandPalette
        isOpen={isPaletteOpen}
        onClose={() => setIsPaletteOpen(false)}
        onOpenNewNode={() => setModalState({ isOpen: true })}
        onExportJson={handleExportJson}
      />

      {/* Double-Click Empty Space Quick Create */}
      {quickCreate && (
        <div
          className="fixed inset-0 z-50"
          onClick={() => setQuickCreate(null)}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={(e) => {
              e.preventDefault();
              if (!quickCreateTitle.trim()) {
                setQuickCreate(null);
                return;
              }
              addNode({
                title: quickCreateTitle.trim(),
                position: quickCreate.position,
                type: 'task',
                status: 'todo',
              });
              setQuickCreate(null);
            }}
            style={{
              left: Math.min(Math.max(12, quickCreate.x - 100), window.innerWidth - 230),
              top: Math.min(Math.max(12, quickCreate.y - 22), window.innerHeight - 64),
            }}
            className="fixed flex w-56 items-center gap-1.5 rounded-xl border border-blue-500/40 bg-[#131722]/95 p-1.5 shadow-2xl backdrop-blur-xl"
          >
            <input
              type="text"
              autoFocus
              value={quickCreateTitle}
              onChange={(e) => setQuickCreateTitle(e.target.value)}
              placeholder={language === 'tr' ? 'Yeni kart başlığı...' : 'New card title...'}
              className="min-w-0 flex-1 bg-transparent px-2 py-1 text-xs text-white placeholder-slate-500 focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-lg bg-blue-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-blue-500"
            >
              {language === 'tr' ? 'Ekle' : 'Add'}
            </button>
          </form>
        </div>
      )}
      <TodayPanel />
      <MiniMap />
      <QuickAdd />
      <ViewPanel />
      <FocusOverlay />
      <ConfirmDialog />
    </main>
  );
}

export default App;
