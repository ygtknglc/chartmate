import { Check, Pencil, Plus, X } from 'lucide-react';
import { useState } from 'react';
import { t } from '../../i18n/translations';
import { useGraphStore } from '../../store/useGraphStore';
import { useUiStore } from '../../store/useUiStore';

const PRESET_COLORS = [
  '#3b82f6',
  '#84cc16',
  '#f59e0b',
  '#a855f7',
  '#ec4899',
  '#06b6d4',
];

export function CategoryBar() {
  const categories = useGraphStore((s) => s.categories);
  const categoryFilter = useGraphStore((s) => s.categoryFilter);
  const language = useGraphStore((s) => s.language);
  const setCategoryFilter = useGraphStore((s) => s.setCategoryFilter);
  const addCategory = useGraphStore((s) => s.addCategory);
  const updateCategoryColor = useGraphStore((s) => s.updateCategoryColor);
  const renameCategory = useGraphStore((s) => s.renameCategory);
  const deleteCategory = useGraphStore((s) => s.deleteCategory);

  const [isAdding, setIsAdding] = useState(false);
  const [newName, setNewName] = useState('');
  const [newColor, setNewColor] = useState('#06b6d4');
  const [editingCat, setEditingCat] = useState<string | null>(null);
  const [editingCatName, setEditingCatName] = useState('');

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    addCategory(newName.trim(), newColor);
    setNewName('');
    setIsAdding(false);
  };

  return (
    <div className="pointer-events-none fixed bottom-4 left-4 z-30 flex flex-col items-start gap-2">
      {isAdding && (
        <form
          onSubmit={handleCreate}
          className="pointer-events-auto flex flex-col gap-2 rounded-xl border border-white/10 bg-[#131722]/95 p-2.5 shadow-2xl backdrop-blur-xl"
        >
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={newColor}
              onChange={(e) => setNewColor(e.target.value)}
              title={t(language, 'color')}
              className="h-7 w-7 cursor-pointer rounded border-0 bg-transparent p-0"
            />
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder={t(language, 'categoryNamePlaceholder')}
              autoFocus
              className="h-7 w-36 rounded-lg border border-white/10 bg-black/30 px-2 text-xs text-slate-100 placeholder-slate-500 focus:border-blue-500/60 focus:outline-none"
            />
            <button
              type="submit"
              className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-600 text-white hover:bg-blue-500"
            >
              <Check className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setIsAdding(false)}
              className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-1.5 px-0.5">
            {PRESET_COLORS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setNewColor(preset)}
                style={{ backgroundColor: preset }}
                className={`h-4 w-4 rounded-full transition ${
                  newColor.toLowerCase() === preset.toLowerCase()
                    ? 'scale-110 ring-2 ring-white/80'
                    : 'opacity-75 hover:opacity-100'
                }`}
              />
            ))}
          </div>
        </form>
      )}

      <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 rounded-xl border border-white/10 bg-[#131722]/85 p-1.5 shadow-xl backdrop-blur-xl">
        <button
          type="button"
          onClick={() => setCategoryFilter(null)}
          className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition ${
            categoryFilter === null
              ? 'bg-white/15 text-white'
              : 'text-slate-400 hover:bg-white/5 hover:text-slate-200'
          }`}
        >
          {t(language, 'all')}
        </button>

        {categories.map((cat) => {
          const active = categoryFilter === cat.name;
          const isEditing = editingCat === cat.name;
          return (
            <div
              key={cat.name}
              className={`group flex items-center gap-1.5 rounded-lg px-2 py-1 text-[11px] font-medium transition ${
                active
                  ? 'bg-white/15 text-white ring-1 ring-white/20'
                  : 'text-slate-300 hover:bg-white/5 hover:text-white'
              }`}
            >
              <label
                onClick={(e) => e.stopPropagation()}
                title={t(language, 'color')}
                className="relative flex h-3 w-3 cursor-pointer items-center justify-center"
              >
                <span
                  className="h-2.5 w-2.5 rounded-full transition hover:scale-125"
                  style={{ backgroundColor: cat.color }}
                />
                <input
                  type="color"
                  value={cat.color}
                  onChange={(e) => updateCategoryColor(cat.name, e.target.value)}
                  className="sr-only"
                />
              </label>

              {isEditing ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    renameCategory(cat.name, editingCatName);
                    setEditingCat(null);
                  }}
                >
                  <input
                    type="text"
                    autoFocus
                    value={editingCatName}
                    onChange={(e) => setEditingCatName(e.target.value)}
                    onBlur={() => {
                      renameCategory(cat.name, editingCatName);
                      setEditingCat(null);
                    }}
                    className="w-20 rounded bg-black/50 px-1 py-0.5 text-[11px] text-white focus:outline-none"
                  />
                </form>
              ) : (
                <button
                  type="button"
                  onClick={() => setCategoryFilter(active ? null : cat.name)}
                  onDoubleClick={(e) => {
                    e.stopPropagation();
                    setEditingCat(cat.name);
                    setEditingCatName(cat.name);
                  }}
                  className="text-left"
                >
                  {cat.name}
                </button>
              )}

              {!isEditing && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setEditingCat(cat.name);
                    setEditingCatName(cat.name);
                  }}
                  title={t(language, 'edit')}
                  className="hidden rounded p-0.5 text-slate-500 transition hover:bg-white/10 hover:text-white group-hover:inline-flex"
                >
                  <Pencil className="h-2.5 w-2.5" />
                </button>
              )}

              {!isEditing && categories.length > 1 && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    useUiStore.getState().askConfirm({
                      message: `"${cat.name}" — ${t(language, 'confirmDeleteCategory')}`,
                      confirmLabel: t(language, 'deleteNode'),
                      onConfirm: () => deleteCategory(cat.name),
                    });
                  }}
                  title={t(language, 'deleteNode')}
                  className="hidden rounded p-0.5 text-slate-500 transition hover:bg-red-500/20 hover:text-red-300 group-hover:inline-flex"
                >
                  <X className="h-2.5 w-2.5" />
                </button>
              )}
            </div>
          );
        })}

        <button
          type="button"
          onClick={() => setIsAdding((v) => !v)}
          className="flex h-6 w-6 items-center justify-center rounded-lg text-slate-400 transition hover:bg-white/10 hover:text-white"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
