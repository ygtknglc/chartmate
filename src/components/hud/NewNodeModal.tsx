import { Calendar, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { t } from '../../i18n/translations';
import { useGraphStore } from '../../store/useGraphStore';
import { NodeType, TaskPriority, TaskStatus } from '../../types/graph';
import { formatShortDate } from '../../utils/graphHelpers';

interface NewNodeModalProps {
  isOpen: boolean;
  initialParentId?: string;
  initialCategory?: string;
  onClose: () => void;
}

export function NewNodeModal({
  isOpen,
  initialParentId,
  initialCategory,
  onClose,
}: NewNodeModalProps) {
  const categories = useGraphStore((s) => s.categories);
  const nodes = useGraphStore((s) => s.nodes);
  const language = useGraphStore((s) => s.language);
  const addNode = useGraphStore((s) => s.addNode);
  const addEdge = useGraphStore((s) => s.addEdge);

  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [type, setType] = useState<NodeType>('task');
  const [status, setStatus] = useState<TaskStatus>('todo');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>([]);
  const [dueDate, setDueDate] = useState('');
  const [editingDate, setEditingDate] = useState(false);

  const categoryNodes = nodes.filter((n) => n.type === 'category');

  useEffect(() => {
    if (!isOpen) return;
    setTitle('');
    setNotes('');
    setType('task');
    setStatus('todo');
    setPriority('medium');
    setDueDate('');
    setEditingDate(false);

    if (initialParentId) {
      const parentIsCat = nodes.some(
        (n) => n.id === initialParentId && n.type === 'category',
      );
      setSelectedCategoryIds(parentIsCat ? [initialParentId] : []);
    } else if (initialCategory) {
      const match = nodes.find(
        (n) => n.type === 'category' && n.category === initialCategory,
      );
      setSelectedCategoryIds(match ? [match.id] : []);
    } else {
      setSelectedCategoryIds([]);
    }
  }, [isOpen, initialCategory, initialParentId, nodes]);

  if (!isOpen) return null;

  const firstSelectedCat = categoryNodes.find((c) =>
    selectedCategoryIds.includes(c.id),
  );
  const accentColor =
    firstSelectedCat?.color ??
    categories.find((c) => c.name === initialCategory)?.color ??
    categories[0]?.color ??
    '#3b82f6';
  const primaryCategory =
    firstSelectedCat?.category ??
    initialCategory ??
    categories[0]?.name ??
    'Projects';

  const shortDue = formatShortDate(dueDate || undefined, language);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const primaryParent = initialParentId ?? selectedCategoryIds[0];
    const created = addNode({
      title: title.trim(),
      type,
      category: primaryCategory,
      color: accentColor,
      status,
      priority,
      parentId: primaryParent || undefined,
      dueDate: dueDate || undefined,
      notes,
    });

    for (const catNodeId of selectedCategoryIds) {
      if (catNodeId !== primaryParent) {
        addEdge(catNodeId, created.id, 'hierarchy');
      }
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md overflow-hidden rounded-2xl border border-white/10 bg-[#111520]/95 shadow-2xl backdrop-blur-xl"
      >
        <div className="h-[3px] w-full" style={{ backgroundColor: accentColor }} />
        <div className="flex items-center justify-between border-b border-white/[0.06] px-4 py-3">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
            {t(language, 'createNodeTitle')}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5 p-4 text-xs">
          {/* Title */}
          <input
            type="text"
            required
            autoFocus
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={language === 'tr' ? 'Kart başlığı...' : 'Card title...'}
            className="w-full border-b border-white/10 bg-transparent pb-2 text-[15px] font-semibold text-white placeholder-slate-500 focus:border-blue-500/60 focus:outline-none"
          />

          {/* Notes */}
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={t(language, 'notesPlaceholder')}
            className="w-full resize-none rounded-xl border border-white/[0.06] bg-white/[0.03] p-2.5 text-xs text-slate-200 placeholder-slate-500 focus:border-white/15 focus:outline-none"
          />

          {/* Type + Status + Optional Date */}
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={type}
              onChange={(e) => setType(e.target.value as NodeType)}
              className="cursor-pointer rounded-lg border border-white/10 bg-[#0d1018] px-2.5 py-1.5 text-[11px] text-slate-200 focus:outline-none"
            >
              <option value="task">{t(language, 'typeTask')}</option>
              <option value="project">{t(language, 'typeProject')}</option>
              <option value="note">{t(language, 'typeNote')}</option>
              <option value="category">{t(language, 'typeCategory')}</option>
            </select>

            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as TaskStatus)}
              className="cursor-pointer rounded-lg border border-white/10 bg-[#0d1018] px-2.5 py-1.5 text-[11px] text-slate-200 focus:outline-none"
            >
              <option value="todo">{t(language, 'statusTodo')}</option>
              <option value="in_progress">{t(language, 'statusInProgress')}</option>
              <option value="done">{t(language, 'statusDone')}</option>
            </select>

            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as TaskPriority)}
              className="cursor-pointer rounded-lg border border-white/10 bg-[#0d1018] px-2.5 py-1.5 text-[11px] text-slate-200 focus:outline-none"
            >
              <option value="low">{t(language, 'priorityLow')}</option>
              <option value="medium">{t(language, 'priorityMedium')}</option>
              <option value="high">{t(language, 'priorityHigh')}</option>
            </select>

            {editingDate ? (
              <input
                type="date"
                autoFocus
                value={dueDate}
                onChange={(e) => {
                  setDueDate(e.target.value);
                  setEditingDate(false);
                }}
                onBlur={() => setEditingDate(false)}
                className="rounded-lg border border-white/15 bg-white/[0.05] px-2 py-1 font-mono text-[11px] text-slate-200 focus:outline-none"
              />
            ) : shortDue ? (
              <div className="flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.04] px-2 py-1 text-[11px] text-slate-200">
                <button
                  type="button"
                  onClick={() => setEditingDate(true)}
                  className="flex items-center gap-1"
                >
                  <Calendar className="h-3 w-3 text-slate-400" />
                  <span className="font-mono">{shortDue}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDueDate('')}
                  className="text-slate-500 hover:text-white"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setEditingDate(true)}
                title={t(language, 'dueDate')}
                className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] text-slate-400 transition hover:border-white/25 hover:text-white"
              >
                <Calendar className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Single Unified Multi-Category Picker */}
          {type !== 'category' && categoryNodes.length > 0 && (
            <div>
              <div className="mb-1.5 text-[10px] font-medium text-slate-400">
                {language === 'tr' ? 'Kategorilere Bağla (isteğe bağlı)' : 'Link to Categories (optional)'}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {categoryNodes.map((catNode) => {
                  const selected = selectedCategoryIds.includes(catNode.id);
                  return (
                    <button
                      key={catNode.id}
                      type="button"
                      onClick={() => {
                        setSelectedCategoryIds((prev) =>
                          prev.includes(catNode.id)
                            ? prev.filter((id) => id !== catNode.id)
                            : [...prev, catNode.id],
                        );
                      }}
                      style={{
                        borderColor: selected ? catNode.color : 'rgba(255,255,255,0.08)',
                        backgroundColor: selected ? `${catNode.color}22` : 'rgba(255,255,255,0.02)',
                      }}
                      className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition ${
                        selected ? 'text-white' : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: catNode.color }}
                      />
                      {catNode.title}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl px-3.5 py-1.5 text-xs font-medium text-slate-400 hover:bg-white/5 hover:text-white"
            >
              {t(language, 'cancel')}
            </button>
            <button
              type="submit"
              className="rounded-xl bg-blue-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-blue-500"
            >
              {t(language, 'create')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
