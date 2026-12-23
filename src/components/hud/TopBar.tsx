import {
  ArrowUpDown,
  Box,
  CalendarClock,
  CheckCircle2,
  Command,
  Compass,
  Download,
  MoreHorizontal,
  Network,
  Play,
  Plus,
  Redo2,
  RotateCcw,
  Search,
  Sparkles,
  Square,
  SquareStack,
  Undo2,
  Upload,
  X,
} from 'lucide-react';
import { RefObject, useEffect, useRef, useState } from 'react';
import { TEMPLATE_IDS, TEMPLATES } from '../../data/templates';
import { t } from '../../i18n/translations';
import { DueFilter, useGraphStore } from '../../store/useGraphStore';
import { useUiStore } from '../../store/useUiStore';
import { downloadBlob } from '../../utils/download';
import { renderBoardImage } from '../../utils/exportImage';
import { getTodayGroups } from '../../utils/graphHelpers';
import { boardToMarkdown } from '../../utils/markdown';
import { TaskPriority, TaskStatus } from '../../types/graph';

interface TopBarProps {
  searchInputRef: RefObject<HTMLInputElement>;
  onOpenNewNode: () => void;
  onOpenCommandPalette: () => void;
  onExportJson: () => void;
  onExportAll: () => void;
}

export function TopBar({
  searchInputRef,
  onOpenNewNode,
  onOpenCommandPalette,
  onExportJson,
  onExportAll,
}: TopBarProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [newBoardName, setNewBoardName] = useState('');

  const language = useGraphStore((s) => s.language);
  const workspaces = useGraphStore((s) => s.workspaces);
  const activeWorkspaceId = useGraphStore((s) => s.activeWorkspaceId);
  const viewMode = useGraphStore((s) => s.viewMode);
  const searchQuery = useGraphStore((s) => s.searchQuery);
  const statusFilter = useGraphStore((s) => s.statusFilter);
  const priorityFilter = useGraphStore((s) => s.priorityFilter);
  const dueFilter = useGraphStore((s) => s.dueFilter);
  const tourIndex = useGraphStore((s) => s.tourIndex);
  const canUndo = useGraphStore((s) => s.past.length > 0);
  const canRedo = useGraphStore((s) => s.future.length > 0);

  const setLanguage = useGraphStore((s) => s.setLanguage);
  const setViewMode = useGraphStore((s) => s.setViewMode);
  const setSearchQuery = useGraphStore((s) => s.setSearchQuery);
  const setStatusFilter = useGraphStore((s) => s.setStatusFilter);
  const setPriorityFilter = useGraphStore((s) => s.setPriorityFilter);
  const setDueFilter = useGraphStore((s) => s.setDueFilter);
  const runAutoLayout = useGraphStore((s) => s.runAutoLayout);
  const arrangeByPriority = useGraphStore((s) => s.arrangeByPriority);
  const resetCamera = useGraphStore((s) => s.resetCamera);
  const resetToSeed = useGraphStore((s) => s.resetToSeed);
  const undo = useGraphStore((s) => s.undo);
  const redo = useGraphStore((s) => s.redo);
  const importGraph = useGraphStore((s) => s.importGraph);
  const importBoards = useGraphStore((s) => s.importBoards);
  const startTour = useGraphStore((s) => s.startTour);
  const stopTour = useGraphStore((s) => s.stopTour);
  const switchWorkspace = useGraphStore((s) => s.switchWorkspace);
  const createWorkspace = useGraphStore((s) => s.createWorkspace);
  const deleteWorkspace = useGraphStore((s) => s.deleteWorkspace);

  const nodes = useGraphStore((s) => s.nodes);
  const toggleToday = useUiStore((s) => s.toggleToday);
  const todayOpen = useUiStore((s) => s.todayOpen);
  const { overdue, today: dueToday } = getTodayGroups(nodes);
  const todayCount = overdue.length + dueToday.length;

  const activeWorkspace = workspaces.find((w) => w.id === activeWorkspaceId);

  useEffect(() => {
    if (!menuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    window.addEventListener('mousedown', handleOutside);
    return () => window.removeEventListener('mousedown', handleOutside);
  }, [menuOpen]);

  const statusOptions: { value: TaskStatus | null; label: string }[] = [
    { value: null, label: t(language, 'all') },
    { value: 'todo', label: t(language, 'todo') },
    { value: 'in_progress', label: t(language, 'active') },
    { value: 'done', label: t(language, 'done') },
  ];

  const priorityOptions: { value: TaskPriority; label: string; dot: string }[] = [
    { value: 'low', label: t(language, 'priorityLow'), dot: '#64748b' },
    { value: 'medium', label: t(language, 'priorityMedium'), dot: '#f59e0b' },
    { value: 'high', label: t(language, 'priorityHigh'), dot: '#f43f5e' },
  ];

  const exportMarkdown = () => {
    const { nodes: list, edges, categories } = useGraphStore.getState();
    const name = activeWorkspace?.name ?? 'ChartMate';
    const text = boardToMarkdown(name, list, edges, categories);
    downloadBlob(new Blob([text], { type: 'text/markdown' }), `${name}.md`);
  };

  const exportImage = async () => {
    const { nodes: list, edges } = useGraphStore.getState();
    const name = activeWorkspace?.name ?? 'ChartMate';
    const blob = await renderBoardImage(name, list, edges);
    if (blob) downloadBlob(blob, `${name}.png`);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (/\.(md|markdown)$/i.test(file.name)) {
        useGraphStore.getState().importMarkdown(String(reader.result), file.name.replace(/\.[^.]+$/, ''));
        return;
      }
      try {
        const parsed = JSON.parse(String(reader.result));
        if (Array.isArray(parsed.workspaces)) importBoards(parsed.workspaces);
        else importGraph(parsed);
      } catch {
        // Ignore malformed JSON
      }
    };
    reader.readAsText(file);
    e.target.value = '';
    setMenuOpen(false);
  };

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-30 flex items-center justify-between gap-3 p-4">
      {/* Left: Brand + Search + Simple Filters */}
      <div className="pointer-events-auto flex items-center gap-2">
        <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#131722]/90 px-3 py-1.5 shadow-lg backdrop-blur-xl">
          <Network className="h-4 w-4 text-blue-400" />
          <span className="text-xs font-semibold tracking-tight text-white">
            {t(language, 'appName')}
          </span>
          {workspaces.length > 1 && activeWorkspace && (
            <span className="rounded-md bg-white/10 px-1.5 py-0.5 text-[10px] font-medium text-slate-300">
              {activeWorkspace.name}
            </span>
          )}
        </div>

        <div className="relative flex items-center">
          <Search className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-slate-400" />
          <input
            ref={searchInputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t(language, 'searchPlaceholder')}
            className="h-8 w-40 rounded-xl border border-white/10 bg-[#131722]/90 pl-8 pr-6 text-xs text-slate-100 placeholder-slate-500 shadow-lg backdrop-blur-xl transition focus:w-52 focus:border-blue-500/60 focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2 rounded p-0.5 text-slate-400 hover:text-slate-200"
            >
              <X className="h-3 w-3" />
            </button>
          )}
        </div>

        <div className="hidden items-center gap-0.5 rounded-xl border border-white/10 bg-[#131722]/90 p-1 shadow-lg backdrop-blur-xl whitespace-nowrap lg:flex">
          {statusOptions.map((opt) => {
            const active = statusFilter === opt.value;
            return (
              <button
                key={opt.label}
                type="button"
                onClick={() => setStatusFilter(opt.value)}
                className={`rounded-lg px-2 py-0.5 text-[11px] font-medium transition ${
                  active
                    ? 'bg-white/15 text-white'
                    : 'text-slate-400 hover:bg-white/5 hover:text-slate-200'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {/* Priority Filter + Sort */}
        <div className="hidden items-center gap-0.5 rounded-xl border border-white/10 bg-[#131722]/90 p-1 shadow-lg backdrop-blur-xl whitespace-nowrap min-[1100px]:flex">
          {priorityOptions.map((opt) => {
            const active = priorityFilter === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                title={opt.label}
                onClick={() => setPriorityFilter(active ? null : opt.value)}
                className={`flex items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] font-medium transition ${
                  active
                    ? 'bg-white/15 text-white'
                    : 'text-slate-400 hover:bg-white/5 hover:text-slate-200'
                }`}
              >
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: opt.dot }}
                />
                {/* Narrow windows keep the dots, so the filter never disappears. */}
                <span className="hidden min-[1280px]:inline">{opt.label}</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={arrangeByPriority}
            title={t(language, 'arrangeByPriority')}
            className="ml-0.5 rounded-lg p-1 text-slate-400 transition hover:bg-white/10 hover:text-white"
          >
            <ArrowUpDown className="h-3 w-3" />
          </button>
        </div>
      </div>

      {/* Right: View Switcher + New Node + Menu */}
      <div className="pointer-events-auto flex items-center gap-2">
        <button
          type="button"
          onClick={toggleToday}
          className={`flex h-8 items-center gap-1.5 whitespace-nowrap rounded-xl border border-white/10 px-3 text-xs font-medium shadow-lg backdrop-blur-xl ${
            todayOpen ? 'bg-white/15 text-white' : 'bg-[#131722]/90 text-slate-300 hover:text-white'
          }`}
        >
          <CalendarClock className="h-3.5 w-3.5" />
          {t(language, 'today')}
          {todayCount > 0 && (
            <span className="rounded-full bg-rose-500/25 px-1.5 text-[10px] text-rose-200">
              {todayCount}
            </span>
          )}
        </button>

        <div className="flex items-center rounded-xl border border-white/10 bg-[#131722]/90 p-0.5 shadow-lg backdrop-blur-xl">
          <button
            type="button"
            onClick={() => setViewMode('3d')}
            className={`flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-medium transition ${
              viewMode === '3d' ? 'bg-blue-500/20 text-blue-300' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Box className="h-3.5 w-3.5" />
            3D
          </button>
          <button
            type="button"
            onClick={() => setViewMode('2d')}
            className={`flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-medium transition ${
              viewMode === '2d' ? 'bg-blue-500/20 text-blue-300' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <SquareStack className="h-3.5 w-3.5" />
            2D
          </button>
        </div>

        <button
          type="button"
          onClick={onOpenNewNode}
          className="whitespace-nowrap flex h-8 items-center gap-1 rounded-xl bg-blue-600 px-3 text-xs font-semibold text-white transition hover:bg-blue-500"
        >
          <Plus className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">{t(language, 'newNode')}</span>
        </button>

        {/* Unified Menu */}
        <div ref={menuRef} className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            title={t(language, 'menu')}
            className={`flex h-8 w-8 items-center justify-center rounded-xl border shadow-lg backdrop-blur-xl transition ${
              menuOpen
                ? 'border-white/25 bg-[#1a2030] text-white'
                : 'border-white/10 bg-[#131722]/90 text-slate-300 hover:border-white/20 hover:text-white'
            }`}
          >
            <MoreHorizontal className="h-4 w-4" />
          </button>

          {menuOpen && (
            <div className="absolute right-0 top-10 z-50 max-h-[calc(100vh-72px)] w-60 overflow-y-auto rounded-xl border border-white/10 bg-[#131722]/95 p-1.5 text-xs text-slate-200 shadow-2xl backdrop-blur-xl">
              {/* Workspaces */}
              <div className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                {language === 'tr' ? 'Panolar' : 'Workspaces'}
              </div>
              <div className="max-h-28 space-y-0.5 overflow-y-auto px-1">
                {workspaces.map((ws) => {
                  const active = ws.id === activeWorkspaceId;
                  return (
                    <div
                      key={ws.id}
                      className={`flex items-center justify-between rounded-lg px-2 py-1 ${
                        active ? 'bg-blue-500/20 text-blue-200' : 'hover:bg-white/5'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          switchWorkspace(ws.id);
                          setMenuOpen(false);
                        }}
                        className="flex-1 truncate text-left text-[11px] font-medium"
                      >
                        {ws.name}
                      </button>
                      {workspaces.length > 1 && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setMenuOpen(false);
                            useUiStore.getState().askConfirm({
                              message: `"${ws.name}" — ${t(language, 'confirmDeleteBoard')}`,
                              confirmLabel: t(language, 'deleteNode'),
                              onConfirm: () => deleteWorkspace(ws.id),
                            });
                          }}
                          className="ml-1 rounded p-0.5 text-slate-500 hover:bg-red-500/20 hover:text-red-300"
                        >
                          <X className="h-2.5 w-2.5" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!newBoardName.trim()) return;
                  createWorkspace(newBoardName.trim());
                  setNewBoardName('');
                  setMenuOpen(false);
                }}
                className="mt-1 flex items-center gap-1 px-1 pb-1"
              >
                <input
                  type="text"
                  value={newBoardName}
                  onChange={(e) => setNewBoardName(e.target.value)}
                  placeholder={language === 'tr' ? 'Yeni pano adı...' : 'New board name...'}
                  className="h-6 min-w-0 flex-1 rounded-md border border-white/10 bg-black/30 px-2 text-[10px] text-white placeholder-slate-500 focus:border-blue-500/50 focus:outline-none"
                />
                <button
                  type="submit"
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-white/10 text-slate-200 hover:bg-blue-600 hover:text-white"
                >
                  <Plus className="h-3 w-3" />
                </button>
              </form>

              <div className="flex flex-wrap items-center gap-1 px-1 pb-1 text-[10px]">
                <span className="text-slate-500">{t(language, 'templates')}</span>
                {TEMPLATE_IDS.map((id) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      useGraphStore.getState().importMarkdown(TEMPLATES[id][language], id);
                      setMenuOpen(false);
                    }}
                    className="rounded-md bg-white/5 px-1.5 py-0.5 text-slate-200 hover:bg-white/15"
                  >
                    {t(language, id)}
                  </button>
                ))}
              </div>

              <div className="my-1 h-px bg-white/10" />

              <div className="flex items-center justify-between rounded-lg px-2.5 py-1.5">
                <span className="text-[11px] text-slate-400">
                  {t(language, 'languageLabel')}
                </span>
                <div className="flex items-center rounded-lg border border-white/10 bg-black/30 p-0.5 text-[10px] font-semibold">
                  <button
                    type="button"
                    onClick={() => setLanguage('tr')}
                    className={`rounded px-2 py-0.5 transition ${
                      language === 'tr' ? 'bg-white/15 text-white' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    TR
                  </button>
                  <button
                    type="button"
                    onClick={() => setLanguage('en')}
                    className={`rounded px-2 py-0.5 transition ${
                      language === 'en' ? 'bg-white/15 text-white' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    EN
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between rounded-lg px-2.5 py-1.5">
                <span className="flex items-center gap-1.5 text-[11px] text-slate-400">
                  <CalendarClock className="h-3.5 w-3.5" />
                  {t(language, 'dueDate')}
                </span>
                <select
                  value={dueFilter}
                  onChange={(e) => setDueFilter(e.target.value as DueFilter)}
                  className="rounded border border-white/10 bg-[#0d1018] px-1.5 py-0.5 text-[10px] text-slate-200 focus:outline-none"
                >
                  <option value="all">{t(language, 'anyDue')}</option>
                  <option value="upcoming">{t(language, 'dueSoon')}</option>
                  <option value="overdue">{t(language, 'overdue')}</option>
                </select>
              </div>

              <div className="my-1 h-px bg-white/10" />

              <div className="grid grid-cols-2 gap-1 px-1 py-0.5">
                <button
                  type="button"
                  onClick={() => {
                    undo();
                    setMenuOpen(false);
                  }}
                  disabled={!canUndo}
                  className="flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-[11px] text-slate-200 hover:bg-white/10 disabled:opacity-35"
                >
                  <Undo2 className="h-3 w-3" />
                  {t(language, 'undo')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    redo();
                    setMenuOpen(false);
                  }}
                  disabled={!canRedo}
                  className="flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-[11px] text-slate-200 hover:bg-white/10 disabled:opacity-35"
                >
                  <Redo2 className="h-3 w-3" />
                  {t(language, 'redo')}
                </button>
              </div>

              <div className="my-1 h-px bg-white/10" />

              <button
                type="button"
                onClick={() => {
                  useUiStore.getState().setView('timeline');
                  setMenuOpen(false);
                }}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left hover:bg-white/10"
              >
                <CalendarClock className="h-3.5 w-3.5 text-slate-400" />
                {t(language, 'timeline')}
              </button>

              <button
                type="button"
                onClick={() => {
                  useUiStore.getState().setView('summary');
                  setMenuOpen(false);
                }}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left hover:bg-white/10"
              >
                <CheckCircle2 className="h-3.5 w-3.5 text-slate-400" />
                {t(language, 'weeklySummary')}
              </button>

              <button
                type="button"
                onClick={() => {
                  runAutoLayout();
                  setMenuOpen(false);
                }}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left hover:bg-white/10"
              >
                <Sparkles className="h-3.5 w-3.5 text-slate-400" />
                {t(language, 'autoLayout')}
              </button>

              <button
                type="button"
                onClick={() => {
                  arrangeByPriority();
                  setMenuOpen(false);
                }}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left hover:bg-white/10"
              >
                <ArrowUpDown className="h-3.5 w-3.5 text-slate-400" />
                {t(language, 'arrangeByPriority')}
              </button>

              <button
                type="button"
                onClick={() => {
                  if (tourIndex !== null) stopTour();
                  else startTour();
                  setMenuOpen(false);
                }}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left hover:bg-white/10"
              >
                {tourIndex !== null ? (
                  <Square className="h-3.5 w-3.5 text-emerald-400" />
                ) : (
                  <Play className="h-3.5 w-3.5 text-slate-400" />
                )}
                {tourIndex !== null ? t(language, 'tourStop') : t(language, 'tour')}
              </button>

              <button
                type="button"
                onClick={() => {
                  onOpenCommandPalette();
                  setMenuOpen(false);
                }}
                className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left hover:bg-white/10"
              >
                <span className="flex items-center gap-2">
                  <Command className="h-3.5 w-3.5 text-slate-400" />
                  {t(language, 'commandPalette')}
                </span>
                <span className="font-mono text-[10px] text-slate-500">⌘K</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  resetCamera();
                  setMenuOpen(false);
                }}
                className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left hover:bg-white/10"
              >
                <span className="flex items-center gap-2">
                  <Compass className="h-3.5 w-3.5 text-slate-400" />
                  {t(language, 'resetCamera')}
                </span>
                <span className="font-mono text-[10px] text-slate-500">R</span>
              </button>

              <div className="my-1 h-px bg-white/10" />

              <button
                type="button"
                onClick={() => {
                  onExportJson();
                  setMenuOpen(false);
                }}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left hover:bg-white/10"
              >
                <Download className="h-3.5 w-3.5 text-slate-400" />
                {t(language, 'exportJson')}
              </button>

              <button
                type="button"
                onClick={() => {
                  onExportAll();
                  setMenuOpen(false);
                }}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left hover:bg-white/10"
              >
                <Download className="h-3.5 w-3.5 text-slate-400" />
                {t(language, 'exportAll')}
              </button>

              <button
                type="button"
                onClick={() => {
                  exportMarkdown();
                  setMenuOpen(false);
                }}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left hover:bg-white/10"
              >
                <Download className="h-3.5 w-3.5 text-slate-400" />
                {t(language, 'exportMarkdown')}
              </button>

              <button
                type="button"
                onClick={() => {
                  exportImage();
                  setMenuOpen(false);
                }}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left hover:bg-white/10"
              >
                <Download className="h-3.5 w-3.5 text-slate-400" />
                {t(language, 'exportImage')}
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left hover:bg-white/10"
              >
                <Upload className="h-3.5 w-3.5 text-slate-400" />
                {t(language, 'importFile')}
              </button>

              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  useUiStore.getState().askConfirm({
                    message: t(language, 'confirmReset'),
                    confirmLabel: t(language, 'resetSeed'),
                    onConfirm: resetToSeed,
                  });
                }}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {t(language, 'resetSeed')}
              </button>
            </div>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.md,.markdown,text/markdown"
            onChange={handleFileChange}
            className="hidden"
          />
        </div>
      </div>
    </header>
  );
}
