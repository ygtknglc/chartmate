import { useMemo } from 'react';
import { t } from '../../i18n/translations';
import { useGraphStore } from '../../store/useGraphStore';

export function MiniMap() {
  const nodes = useGraphStore((s) => s.nodes);
  const edges = useGraphStore((s) => s.edges);
  const language = useGraphStore((s) => s.language);
  const selectedNodeId = useGraphStore((s) => s.selectedNodeId);
  const selectedNodeIds = useGraphStore((s) => s.selectedNodeIds);
  const inspectorNodeId = useGraphStore((s) => s.inspectorNodeId);
  const focusNode = useGraphStore((s) => s.focusNode);

  const viewMode = useGraphStore((s) => s.viewMode);
  const hasInspector = Boolean(inspectorNodeId);

  const points = useMemo(() => {
    if (nodes.length === 0) return [];
    // 3D is seen from above (x/z); 2D has no depth, so it uses x and flipped y.
    const depth = (p: [number, number, number]) => (viewMode === '2d' ? -p[1] : p[2]);

    let minX = Infinity;
    let maxX = -Infinity;
    let minZ = Infinity;
    let maxZ = -Infinity;

    for (const n of nodes) {
      if (n.position[0] < minX) minX = n.position[0];
      if (n.position[0] > maxX) maxX = n.position[0];
      const z = depth(n.position);
      if (z < minZ) minZ = z;
      if (z > maxZ) maxZ = z;
    }

    const padX = Math.max(4, (maxX - minX) * 0.15);
    const padZ = Math.max(4, (maxZ - minZ) * 0.15);
    minX -= padX;
    maxX += padX;
    minZ -= padZ;
    maxZ += padZ;

    const spanX = Math.max(1, maxX - minX);
    const spanZ = Math.max(1, maxZ - minZ);

    return nodes.map((n) => ({
      id: n.id,
      title: n.title,
      color: n.color,
      isCategory: n.type === 'category',
      cx: ((n.position[0] - minX) / spanX) * 124 + 8,
      cy: ((depth(n.position) - minZ) / spanZ) * 84 + 8,
    }));
  }, [nodes, viewMode]);

  const pointMap = useMemo(() => new Map(points.map((p) => [p.id, p])), [points]);
  const selectedSet = useMemo(() => new Set(selectedNodeIds), [selectedNodeIds]);

  return (
    <div
      className={`pointer-events-auto fixed bottom-4 z-20 hidden overflow-hidden rounded-xl border border-white/10 bg-[#131722]/85 p-2 shadow-xl backdrop-blur-xl transition-all sm:block ${
        hasInspector ? 'right-[18rem]' : 'right-4'
      }`}
    >
      <div className="mb-1 flex items-center justify-between px-1 text-[9px] font-semibold uppercase tracking-wider text-slate-500">
        <span>{t(language, 'radar')}</span>
        <span className="font-mono">{nodes.length}</span>
      </div>
      <svg width={140} height={100} className="block rounded-lg bg-[#090b12]/70">
        {edges.map((e) => {
          const s = pointMap.get(e.source);
          const tNode = pointMap.get(e.target);
          if (!s || !tNode) return null;
          return (
            <line
              key={e.id}
              x1={s.cx}
              y1={s.cy}
              x2={tNode.cx}
              y2={tNode.cy}
              stroke={e.type === 'hierarchy' ? s.color : '#64748b'}
              strokeOpacity={e.type === 'hierarchy' ? 0.35 : 0.2}
              strokeWidth={1}
              strokeDasharray={e.type === 'reference' ? '2 2' : undefined}
            />
          );
        })}

        {points.map((p) => {
          const isSel = selectedSet.has(p.id) || selectedNodeId === p.id;
          return (
            <g
              key={p.id}
              onClick={() => focusNode(p.id, false)}
              className="cursor-pointer"
            >
              <title>{p.title}</title>
              {isSel && (
                <circle
                  cx={p.cx}
                  cy={p.cy}
                  r={6}
                  fill="none"
                  stroke={p.color}
                  strokeWidth={1.2}
                  strokeOpacity={0.85}
                />
              )}
              <circle
                cx={p.cx}
                cy={p.cy}
                r={p.isCategory ? 3.5 : 2.3}
                fill={p.color}
                fillOpacity={isSel ? 1 : 0.85}
              />
            </g>
          );
        })}
      </svg>
    </div>
  );
}
