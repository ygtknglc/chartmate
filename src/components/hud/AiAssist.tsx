import { Loader2, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { t } from '../../i18n/translations';
import { useGraphStore } from '../../store/useGraphStore';
import { GraphNode } from '../../types/graph';
import { AI_MODEL, suggestDescription, suggestSubtasks } from '../../utils/localAI';

/** Suggestions only: nothing is written to the board until the user picks it. */
export function AiAssist({ node }: { node: GraphNode }) {
  const language = useGraphStore((s) => s.language);
  const about = useGraphStore((s) => s.aiAbout);
  const setAbout = useGraphStore((s) => s.setAiAbout);
  const addNode = useGraphStore((s) => s.addNode);
  const updateNode = useGraphStore((s) => s.updateNode);
  const parent = useGraphStore((s) => {
    const edge = s.edges.find((e) => e.type === 'hierarchy' && e.target === node.id);
    return s.nodes.find((n) => n.id === edge?.source && n.type !== 'category')?.title;
  });

  const [hint, setHint] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [description, setDescription] = useState('');
  const [tasks, setTasks] = useState<{ title: string; picked: boolean }[]>([]);

  const info = [hint.trim(), node.notes.trim()].filter(Boolean).join('\n');

  const run = async (kind: 'description' | 'tasks') => {
    // A bare title only makes the model guess, so ask first.
    if (!info) {
      setError(t(language, 'aiNeedsInfo'));
      return;
    }
    setBusy(true);
    setError('');
    const context = { title: node.title, category: node.category, parent, info, about };
    const answerIn = language === 'tr' ? 'Turkish' : 'English';
    try {
      if (kind === 'description') setDescription(await suggestDescription(context, answerIn));
      else {
        const list = await suggestSubtasks(context, answerIn);
        setTasks(list.map((title) => ({ title, picked: false })));
      }
    } catch (e) {
      const reason = e instanceof Error ? e.message : String(e);
      setError(`${t(language, 'aiFailed')} ollama pull ${AI_MODEL} (${reason})`);
    } finally {
      setBusy(false);
    }
  };

  const button = 'flex-1 rounded-lg bg-violet-500/15 py-1.5 font-medium text-violet-200 hover:bg-violet-500/25 disabled:opacity-40';

  return (
    <div className="space-y-2 rounded-xl border border-violet-400/20 p-2.5">
      <div className="flex items-center gap-1.5 text-[10px] font-medium text-violet-300">
        <Sparkles className="h-3 w-3" />
        {t(language, 'aiTitle')}
        {busy && <Loader2 className="h-3 w-3 animate-spin" />}
      </div>
      <input
        value={hint}
        onChange={(e) => setHint(e.target.value)}
        placeholder={t(language, node.notes.trim() ? 'aiHintOptional' : 'aiHint')}
        className="w-full rounded-lg border border-white/10 bg-black/30 px-2 py-1.5 text-slate-200 placeholder-slate-500 focus:border-violet-400/50 focus:outline-none"
      />
      <div className="flex gap-1.5">
        <button type="button" disabled={busy} onClick={() => run('description')} className={button}>
          {t(language, 'aiDescribe')}
        </button>
        <button type="button" disabled={busy} onClick={() => run('tasks')} className={button}>
          {t(language, 'aiSubtasks')}
        </button>
      </div>

      {error && <p className="text-amber-300">{error}</p>}

      {description && (
        <div className="space-y-1.5">
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full resize-none rounded-lg bg-white/5 p-2 text-slate-200 focus:outline-none"
          />
          <button
            type="button"
            onClick={() => {
              const notes = [node.notes.trim(), description.trim()].filter(Boolean).join('\n');
              updateNode(node.id, { notes }, true);
              setDescription('');
              setHint('');
            }}
            className={`w-full ${button}`}
          >
            {t(language, 'aiAddNote')}
          </button>
        </div>
      )}

      {tasks.length > 0 && (
        <div className="space-y-1">
          {tasks.map((task, i) => (
            <label key={i} className="flex cursor-pointer items-start gap-1.5 text-slate-200">
              <input
                type="checkbox"
                checked={task.picked}
                onChange={() =>
                  setTasks(tasks.map((x, j) => (j === i ? { ...x, picked: !x.picked } : x)))
                }
                className="mt-0.5"
              />
              {task.title}
            </label>
          ))}
          <button
            type="button"
            disabled={!tasks.some((x) => x.picked)}
            onClick={() => {
              for (const task of tasks.filter((x) => x.picked)) {
                addNode({ title: task.title, parentId: node.id, category: node.category, color: node.color });
              }
              setTasks([]);
            }}
            className={`w-full ${button}`}
          >
            {t(language, 'aiAddTasks')}
          </button>
        </div>
      )}

      <details className="text-slate-500">
        <summary className="cursor-pointer text-[10px]">{t(language, 'aiAbout')}</summary>
        <textarea
          rows={3}
          value={about}
          onChange={(e) => setAbout(e.target.value)}
          placeholder={t(language, 'aiAboutHint')}
          className="mt-1 w-full resize-none rounded-lg bg-white/5 p-2 text-slate-200 placeholder-slate-600 focus:outline-none"
        />
      </details>
    </div>
  );
}
