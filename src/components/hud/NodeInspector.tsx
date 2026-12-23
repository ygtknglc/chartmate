import {
  Calendar,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  Crosshair,
  Eye,
  Focus,
  GitBranch,
  Link2,
  Pencil,
  Plus,
  Square,
  Trash2,
  Unlink,
  X,
} from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { t } from '../../i18n/translations';
import { AiAssist } from './AiAssist';
import { useGraphStore } from '../../store/useGraphStore';
import { EdgeType, NodeType, TaskPriority, TaskStatus } from '../../types/graph';
import { formatShortDate } from '../../utils/graphHelpers';

interface NodeInspectorProps {
  onAddChild: (parentId: string, category: string) => void;
}

export function NodeInspector({ onAddChild }: NodeInspectorProps) {
  const [notesMode, setNotesMode] = useState<'edit' | 'preview'>('edit');
  const [editingDate, setEditingDate] = useState(false);
  const [showCategories, setShowCategories] = useState(false);
  const [showConnections, setShowConnections] = useState(false);
  const dateInputRef = useRef<HTMLInputElement>(null);

  const inspectorNodeId = useGraphStore((s) => s.inspectorNodeId);
  const nodes = useGraphStore((s) => s.nodes);
  const edges = useGraphStore((s) => s.edges);
  const categories = useGraphStore((s) => s.categories);
  const language = useGraphStore((s) => s.language);
  const isolatedRootId = useGraphStore((s) => s.isolatedRootId);

  const closeInspector = useGraphStore((s) => s.closeInspector);
  const updateNode = useGraphStore((s) => s.updateNode);
  const deleteNode = useGraphStore((s) => s.deleteNode);
  const focusNode = useGraphStore((s) => s.focusNode);
  const isolateSubtree = useGraphStore((s) => s.isolateSubtree);
  const addEdge = useGraphStore((s) => s.addEdge);
  const updateEdge = useGraphStore((s) => s.updateEdge);
  const deleteEdge = useGraphStore((s) => s.deleteEdge);
  const startConnecting = useGraphStore((s) => s.startConnecting);

  const categoryNodes = useMemo(
    () => nodes.filter((n) => n.type === 'category' && n.id !== inspectorNodeId),
    [nodes, inspectorNodeId],
  );

  const node = useMemo(
    () => nodes.find((n) => n.id === inspectorNodeId) ?? null,
    [nodes, inspectorNodeId],
  );

  const connectedEdges = useMemo(() => {
    if (!node) return [];
    return edges
      .filter((e) => e.source === node.id || e.target === node.id)
      .map((e) => {
        const isOutgoing = e.source === node.id;
        const otherId = isOutgoing ? e.target : e.source;
        const otherNode = nodes.find((n) => n.id === otherId);
        return { edge: e, isOutgoing, otherNode };
      })
      .filter((item) => Boolean(item.otherNode));
  }, [edges, node, nodes]);

  if (!node) return null;

  const isIsolatedHere = isolatedRootId === node.id;
  const shortDue = formatShortDate(node.dueDate, language);

  const toggleChecklistLine = (lineIndex: number) => {
    const lines = node.notes.split('\n');
    const line = lines[lineIndex];
    if (line === undefined) return;
    if (/^\s*-\s*\[\s\]/.test(line)) {
      lines[lineIndex] = line.replace(/-\s*\[\s\]/, '- [x]');
    } else if (/^\s*-\s*\[[xX]\]/.test(line)) {
      lines[lineIndex] = line.replace(/-\s*\[[xX]\]/, '- [ ]');
    }
    updateNode(node.id, { notes: lines.join('\n') });
  };

  const statusChips: { value: TaskStatus; label: string; dot: string }[] = [
    { value: 'todo', label: t(language, 'todo'), dot: '#64748b' },
    { value: 'in_progress', label: t(language, 'active'), dot: node.color },
    { value: 'done', label: t(language, 'done'), dot: '#10b981' },
  ];

  const priorityChips: { value: TaskPriority; label: string; dot: string }[] = [
    { value: 'low', label: t(language, 'priorityLow'), dot: '#64748b' },
    { value: 'medium', label: t(language, 'priorityMedium'), dot: '#f59e0b' },
    { value: 'high', label: t(language, 'priorityHigh'), dot: '#f43f5e' },
  ];

  return (
    <aside className="fixed bottom-4 right-4 top-20 z-30 flex w-[272px] flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#111520]/95 shadow-2xl backdrop-blur-xl">
      {/* Slim accent line */}
      <div className="h-[3px] w-full shrink-0" style={{ backgroundColor: node.color }} />

      {/* Minimal Header Actions */}
      <div className="flex items-center justify-between border-b border-white/[0.06] px-3 py-2">
        <div className="flex items-center gap-1.5">
          <label
            title={t(language, 'color')}
            className="relative flex h-4 w-4 cursor-pointer items-center justify-center rounded-full hover:bg-white/10"
          >
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: node.color }}
            />
            <input
              type="color"
              value={node.color}
              onChange={(e) => updateNode(node.id, { color: e.target.value })}
              className="sr-only"
            />
          </label>
          <select
            value={node.category}
            onChange={(e) => {
              const nextCat = e.target.value;
              const catMeta = categories.find((c) => c.name === nextCat);
              updateNode(
                node.id,
                { category: nextCat, color: catMeta?.color ?? node.color },
                true,
              );
            }}
            className="cursor-pointer bg-transparent text-[11px] font-medium text-slate-300 focus:outline-none"
          >
            {categories.map((c) => (
              <option key={c.name} value={c.name} className="bg-[#111520]">
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={() => isolateSubtree(isIsolatedHere ? null : node.id)}
            title={isIsolatedHere ? t(language, 'exitIsolation') : t(language, 'isolateBranch')}
            className={`rounded-lg p-1 transition ${
              isIsolatedHere
                ? 'bg-blue-500/20 text-blue-300'
                : 'text-slate-400 hover:bg-white/10 hover:text-white'
            }`}
          >
            <Focus className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => focusNode(node.id, true)}
            title={t(language, 'focusCamera')}
            className="rounded-lg p-1 text-slate-400 transition hover:bg-white/10 hover:text-white"
          >
            <Crosshair className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onAddChild(node.id, node.category)}
            title={t(language, 'addChild')}
            className="rounded-lg p-1 text-slate-400 transition hover:bg-white/10 hover:text-blue-400"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => deleteNode(node.id)}
            title={t(language, 'deleteNode')}
            className="rounded-lg p-1 text-slate-400 transition hover:bg-red-500/15 hover:text-red-400"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={closeInspector}
            title={t(language, 'close')}
            className="rounded-lg p-1 text-slate-400 transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 space-y-3.5 overflow-y-auto p-3.5 text-[11px]">
        {/* Borderless Notion-like Title */}
        <input
          type="text"
          value={node.title}
          onChange={(e) => updateNode(node.id, { title: e.target.value })}
          placeholder={t(language, 'title')}
          className="w-full border-b border-transparent bg-transparent pb-1 text-[15px] font-semibold tracking-tight text-white placeholder-slate-600 transition focus:border-white/15 focus:outline-none"
        />

        {/* Notes directly below Title */}
        <div>
          <div className="mb-1 flex items-center justify-between">
            <span className="text-[10px] font-medium text-slate-500">
              {t(language, 'notes')}
            </span>
            <div className="flex items-center rounded-lg bg-white/[0.04] p-0.5">
              <button
                type="button"
                onClick={() => setNotesMode('edit')}
                title={t(language, 'edit')}
                className={`rounded-md p-1 transition ${
                  notesMode === 'edit' ? 'bg-white/15 text-white' : 'text-slate-500 hover:text-slate-200'
                }`}
              >
                <Pencil className="h-2.5 w-2.5" />
              </button>
              <button
                type="button"
                onClick={() => setNotesMode('preview')}
                title={t(language, 'view')}
                className={`rounded-md p-1 transition ${
                  notesMode === 'preview' ? 'bg-white/15 text-white' : 'text-slate-500 hover:text-slate-200'
                }`}
              >
                <Eye className="h-2.5 w-2.5" />
              </button>
            </div>
          </div>

          {notesMode === 'edit' ? (
            <textarea
              rows={3}
              value={node.notes}
              onChange={(e) => updateNode(node.id, { notes: e.target.value })}
              placeholder={t(language, 'notesPlaceholder')}
              className="w-full resize-none rounded-xl border border-white/[0.06] bg-white/[0.03] p-2.5 text-[11px] leading-relaxed text-slate-200 placeholder-slate-600 transition focus:border-white/15 focus:bg-white/[0.05] focus:outline-none"
            />
          ) : (
            <div className="min-h-[72px] space-y-1 rounded-xl border border-white/[0.06] bg-white/[0.02] p-2.5 text-[11px] leading-relaxed text-slate-300">
              {node.notes.trim() ? (
                node.notes.split('\n').map((line, i) => {
                  const isUnchecked = /^\s*-\s*\[\s\]\s*(.*)$/.exec(line);
                  const isChecked = /^\s*-\s*\[[xX]\]\s*(.*)$/.exec(line);
                  if (isUnchecked || isChecked) {
                    const checked = Boolean(isChecked);
                    const text = (isChecked ?? isUnchecked)?.[1] ?? '';
                    return (
                      <button
                        key={i}
                        type="button"
                        onClick={() => toggleChecklistLine(i)}
                        className="flex w-full items-start gap-1.5 text-left hover:text-white"
                      >
                        {checked ? (
                          <CheckSquare className="mt-0.5 h-3 w-3 shrink-0 text-emerald-400" />
                        ) : (
                          <Square className="mt-0.5 h-3 w-3 shrink-0 text-slate-500" />
                        )}
                        <span className={checked ? 'line-through text-slate-500' : ''}>
                          {text}
                        </span>
                      </button>
                    );
                  }
                  return (
                    <p key={i} className="whitespace-pre-wrap">
                      {line || '\u00A0'}
                    </p>
                  );
                })
              ) : (
                <span className="text-slate-600">{t(language, 'noNotes')}</span>
              )}
            </div>
          )}
        </div>

        {node.type !== 'category' && <AiAssist key={node.id} node={node} />}

        {/* Modern Segmented Status Pills */}
        <div className="grid grid-cols-3 gap-1 rounded-xl bg-white/[0.04] p-1">
          {statusChips.map((chip) => {
            const active = node.status === chip.value;
            return (
              <button
                key={chip.value}
                type="button"
                onClick={() => updateNode(node.id, { status: chip.value }, true)}
                className={`flex items-center justify-center gap-1.5 rounded-lg py-1 text-[10px] font-medium transition ${
                  active
                    ? 'bg-white/15 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: chip.dot }}
                />
                {chip.label}
              </button>
            );
          })}
        </div>

        {/* Modern Segmented Priority Pills (Low / Medium / High) */}
        {node.type !== 'category' && (
          <div className="grid grid-cols-3 gap-1 rounded-xl bg-white/[0.04] p-1">
            {priorityChips.map((chip) => {
              const active = (node.priority ?? 'medium') === chip.value;
              return (
                <button
                  key={chip.value}
                  type="button"
                  onClick={() => updateNode(node.id, { priority: chip.value }, true)}
                  className={`flex items-center justify-center gap-1.5 rounded-lg py-1 text-[10px] font-medium transition ${
                    active
                      ? 'bg-white/15 text-white shadow-sm'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: chip.dot }}
                  />
                  {chip.label}
                </button>
              );
            })}
          </div>
        )}

        {/* Compact Metadata Row: Type Pill + Optional Date Icon */}
        <div className="flex flex-wrap items-center gap-1.5">
          <select
            value={node.type}
            onChange={(e) => updateNode(node.id, { type: e.target.value as NodeType }, true)}
            className="cursor-pointer rounded-lg border border-white/[0.08] bg-white/[0.04] px-2 py-1 text-[10px] font-medium text-slate-300 focus:outline-none"
          >
            <option value="task" className="bg-[#111520]">{t(language, 'typeTask')}</option>
            <option value="project" className="bg-[#111520]">{t(language, 'typeProject')}</option>
            <option value="note" className="bg-[#111520]">{t(language, 'typeNote')}</option>
            <option value="category" className="bg-[#111520]">{t(language, 'typeCategory')}</option>
          </select>

          {editingDate ? (
            <div className="flex items-center gap-1 rounded-lg border border-white/15 bg-white/[0.05] px-2 py-0.5">
              <input
                ref={dateInputRef}
                type="date"
                autoFocus
                value={node.dueDate ?? ''}
                onChange={(e) => {
                  updateNode(node.id, { dueDate: e.target.value || undefined }, true);
                  setEditingDate(false);
                }}
                onBlur={() => setEditingDate(false)}
                className="bg-transparent font-mono text-[10px] text-slate-200 focus:outline-none"
              />
            </div>
          ) : shortDue ? (
            <div className="flex items-center gap-1 rounded-lg border border-white/[0.08] bg-white/[0.04] px-2 py-1 text-[10px] text-slate-200">
              <button
                type="button"
                onClick={() => setEditingDate(true)}
                className="flex items-center gap-1 hover:text-white"
              >
                <Calendar className="h-3 w-3 text-slate-400" />
                <span className="font-mono">{shortDue}</span>
              </button>
              <button
                type="button"
                onClick={() => updateNode(node.id, { dueDate: undefined }, true)}
                className="ml-0.5 rounded text-slate-500 hover:text-white"
              >
                <X className="h-2.5 w-2.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setEditingDate(true)}
              title={t(language, 'dueDate')}
              className="flex h-6 w-6 items-center justify-center rounded-lg border border-white/[0.06] bg-white/[0.02] text-slate-500 transition hover:border-white/20 hover:text-slate-200"
            >
              <Calendar className="h-3 w-3" />
            </button>
          )}
        </div>

        {/* Collapsible Linked Categories */}
        {node.type !== 'category' && categoryNodes.length > 0 && (
          <div className="rounded-xl border border-white/[0.06] bg-white/[0.02]">
            <button
              type="button"
              onClick={() => setShowCategories((v) => !v)}
              className="flex w-full items-center justify-between px-2.5 py-2 text-[10px] font-medium text-slate-400 hover:text-slate-200"
            >
              <span>
                {language === 'tr' ? 'Bağlı Kategoriler' : 'Linked Categories'}
              </span>
              {showCategories ? (
                <ChevronDown className="h-3.5 w-3.5" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5" />
              )}
            </button>

            {showCategories && (
              <div className="flex flex-wrap gap-1 border-t border-white/[0.05] p-2">
                {categoryNodes.map((catNode) => {
                  const link = edges.find(
                    (e) =>
                      e.type === 'hierarchy' &&
                      e.source === catNode.id &&
                      e.target === node.id,
                  );
                  const isLinked = Boolean(link);
                  return (
                    <button
                      key={catNode.id}
                      type="button"
                      onClick={() => {
                        if (link) {
                          deleteEdge(link.id);
                        } else {
                          addEdge(catNode.id, node.id, 'hierarchy');
                        }
                      }}
                      style={{
                        borderColor: isLinked ? catNode.color : 'rgba(255,255,255,0.08)',
                        backgroundColor: isLinked ? `${catNode.color}22` : 'rgba(255,255,255,0.02)',
                      }}
                      className={`flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[10px] font-medium transition ${
                        isLinked ? 'text-white' : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <span
                        className="h-1.5 w-1.5 rounded-full"
                        style={{ backgroundColor: catNode.color }}
                      />
                      {catNode.title}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Collapsible Connections with Icon-Only Hierarchy & Reference Buttons */}
        <div className="rounded-xl border border-white/[0.06] bg-white/[0.02]">
          <div className="flex items-center justify-between px-2.5 py-1.5">
            <button
              type="button"
              onClick={() => setShowConnections((v) => !v)}
              className="flex flex-1 items-center gap-1.5 text-left text-[10px] font-medium text-slate-400 hover:text-slate-200"
            >
              {showConnections ? (
                <ChevronDown className="h-3.5 w-3.5" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5" />
              )}
              <span>
                {t(language, 'connections')} ({connectedEdges.length})
              </span>
            </button>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => startConnecting(node.id, 'hierarchy')}
                title={t(language, 'addHierarchy')}
                className="rounded-lg p-1 text-blue-400 transition hover:bg-blue-500/15"
              >
                <GitBranch className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => startConnecting(node.id, 'reference')}
                title={t(language, 'addReference')}
                className="rounded-lg p-1 text-slate-400 transition hover:bg-white/10 hover:text-white"
              >
                <Link2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {showConnections && (
            <div className="border-t border-white/[0.05] p-2">
              {connectedEdges.length === 0 ? (
                <p className="py-2 text-center text-[10px] text-slate-600">
                  {t(language, 'noEdges')}
                </p>
              ) : (
                <div className="space-y-1.5">
                  {connectedEdges.map(({ edge, isOutgoing, otherNode }) => {
                    if (!otherNode) return null;
                    return (
                      <div
                        key={edge.id}
                        className="space-y-1 rounded-xl border border-white/[0.05] bg-white/[0.02] p-2"
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <button
                            type="button"
                            onClick={() => focusNode(otherNode.id, true)}
                            className="flex min-w-0 flex-1 items-center gap-1.5 text-left hover:text-white"
                          >
                            <span
                              className="h-2 w-2 shrink-0 rounded-full"
                              style={{ backgroundColor: otherNode.color }}
                            />
                            <span className="truncate text-[11px] font-medium text-slate-200">
                              {isOutgoing ? '→ ' : '← '}
                              {otherNode.title}
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() => deleteEdge(edge.id)}
                            className="rounded p-0.5 text-slate-500 transition hover:bg-red-500/15 hover:text-red-400"
                          >
                            <Unlink className="h-3 w-3" />
                          </button>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <select
                            value={edge.type}
                            onChange={(e) =>
                              updateEdge(edge.id, { type: e.target.value as EdgeType })
                            }
                            className="rounded-md bg-white/[0.04] px-1.5 py-0.5 text-[9px] text-slate-300 focus:outline-none"
                          >
                            <option value="hierarchy" className="bg-[#111520]">{t(language, 'hierarchy')}</option>
                            <option value="reference" className="bg-[#111520]">{t(language, 'reference')}</option>
                          </select>
                          <input
                            type="text"
                            value={edge.label ?? ''}
                            onChange={(e) =>
                              updateEdge(edge.id, {
                                label: e.target.value || undefined,
                              })
                            }
                            placeholder={t(language, 'edgeLabelPlaceholder')}
                            className="min-w-0 flex-1 rounded-md bg-white/[0.03] px-2 py-0.5 text-[9px] text-slate-200 placeholder-slate-600 focus:bg-white/[0.06] focus:outline-none"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
