import { Grid } from '@react-three/drei';
import { Canvas } from '@react-three/fiber';
import { useMemo } from 'react';
import { useGraphStore } from '../../store/useGraphStore';
import {
  getChildStatsMap,
  getNeighborhood,
  getSubtreeNodeIds,
} from '../../utils/graphHelpers';
import { CameraRig } from './CameraRig';
import { SpatialEdge } from './SpatialEdge';
import { SpatialNode } from './SpatialNode';

interface SpatialCanvasProps {
  onCanvasDoubleClick?: (
    worldPos: [number, number, number],
    screenX: number,
    screenY: number,
  ) => void;
}

function getTodayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function SpatialCanvas({ onCanvasDoubleClick }: SpatialCanvasProps) {
  const nodes = useGraphStore((s) => s.nodes);
  const edges = useGraphStore((s) => s.edges);
  const selectedNodeId = useGraphStore((s) => s.selectedNodeId);
  const selectedNodeIds = useGraphStore((s) => s.selectedNodeIds);
  const hoveredNodeId = useGraphStore((s) => s.hoveredNodeId);
  const isolatedRootId = useGraphStore((s) => s.isolatedRootId);
  const viewMode = useGraphStore((s) => s.viewMode);
  const searchQuery = useGraphStore((s) => s.searchQuery);
  const categoryFilter = useGraphStore((s) => s.categoryFilter);
  const statusFilter = useGraphStore((s) => s.statusFilter);
  const priorityFilter = useGraphStore((s) => s.priorityFilter);
  const dueFilter = useGraphStore((s) => s.dueFilter);
  const connectingFromId = useGraphStore((s) => s.connectingFromId);

  const clearSelection = useGraphStore((s) => s.clearSelection);
  const cancelConnecting = useGraphStore((s) => s.cancelConnecting);

  const visibleSubtreeIds = useMemo(
    () => (isolatedRootId ? getSubtreeNodeIds(isolatedRootId, edges) : null),
    [isolatedRootId, edges],
  );

  const visibleNodes = useMemo(
    () =>
      visibleSubtreeIds ? nodes.filter((n) => visibleSubtreeIds.has(n.id)) : nodes,
    [nodes, visibleSubtreeIds],
  );

  const visibleEdges = useMemo(
    () =>
      visibleSubtreeIds
        ? edges.filter(
            (e) => visibleSubtreeIds.has(e.source) && visibleSubtreeIds.has(e.target),
          )
        : edges,
    [edges, visibleSubtreeIds],
  );

  // 1-hop dimming only activates while hovering a node so selecting/creating never darkens the canvas
  const focalId = hoveredNodeId;

  const neighborhood = useMemo(
    () => getNeighborhood(focalId, visibleEdges),
    [focalId, visibleEdges],
  );

  const childStatsMap = useMemo(
    () => getChildStatsMap(visibleNodes, visibleEdges),
    [visibleNodes, visibleEdges],
  );

  const nodeMap = useMemo(
    () => new Map(visibleNodes.map((n) => [n.id, n])),
    [visibleNodes],
  );

  // Collect all connected parent category colors & names for multi-category nodes
  const nodeCategoriesMap = useMemo(() => {
    const map = new Map<string, { colors: string[]; names: string[] }>();
    for (const edge of visibleEdges) {
      if (edge.type !== 'hierarchy') continue;
      const src = nodeMap.get(edge.source);
      if (!src || src.type !== 'category') continue;
      const entry = map.get(edge.target) ?? { colors: [], names: [] };
      if (!entry.colors.includes(src.color)) entry.colors.push(src.color);
      if (!entry.names.includes(src.title)) entry.names.push(src.title);
      map.set(edge.target, entry);
    }
    return map;
  }, [visibleEdges, nodeMap]);

  const selectedSet = useMemo(() => new Set(selectedNodeIds), [selectedNodeIds]);

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const hasFilter = Boolean(
    normalizedQuery ||
      categoryFilter ||
      statusFilter ||
      priorityFilter ||
      dueFilter !== 'all',
  );

  const matchingNodeIds = useMemo(() => {
    if (!hasFilter) return null;
    const today = getTodayIso();
    const soon = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
    const set = new Set<string>();

    for (const node of visibleNodes) {
      const matchesQuery =
        !normalizedQuery ||
        node.title.toLowerCase().includes(normalizedQuery) ||
        node.notes.toLowerCase().includes(normalizedQuery) ||
        node.category.toLowerCase().includes(normalizedQuery);
      const matchesCat = !categoryFilter || node.category === categoryFilter;
      const matchesStatus = !statusFilter || node.status === statusFilter;
      const matchesPriority =
        !priorityFilter || (node.priority ?? 'medium') === priorityFilter;

      let matchesDue = true;
      if (dueFilter === 'overdue') {
        matchesDue = Boolean(node.dueDate && node.dueDate < today && node.status !== 'done');
      } else if (dueFilter === 'upcoming') {
        matchesDue = Boolean(
          node.dueDate && node.dueDate >= today && node.dueDate <= soon && node.status !== 'done',
        );
      }

      if (matchesQuery && matchesCat && matchesStatus && matchesPriority && matchesDue) {
        set.add(node.id);
      }
    }
    return set;
  }, [
    visibleNodes,
    hasFilter,
    normalizedQuery,
    categoryFilter,
    statusFilter,
    priorityFilter,
    dueFilter,
  ]);

  return (
    <div className="relative h-full w-full bg-[#090b12]">
      <Canvas
        dpr={[1, 1.5]}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
        onPointerMissed={() => {
          if (connectingFromId) {
            cancelConnecting();
          } else if (selectedNodeIds.length > 0 || selectedNodeId) {
            clearSelection();
          }
        }}
      >
        <color attach="background" args={['#090b12']} />
        <fog attach="fog" args={['#090b12', 65, 220]} />

        <ambientLight intensity={0.7} />
        <hemisphereLight args={['#cbd5e1', '#090b12', 0.45]} />
        <pointLight position={[18, 22, 18]} intensity={0.55} color="#60a5fa" />
        <pointLight position={[-18, 12, -16]} intensity={0.35} color="#94a3b8" />

        {viewMode === '3d' && (
          <Grid
            position={[0, -6, 0]}
            args={[240, 240]}
            cellSize={2}
            cellThickness={0.6}
            cellColor="#1c2235"
            sectionSize={10}
            sectionThickness={1.1}
            sectionColor="#28314b"
            fadeDistance={140}
            fadeStrength={1.1}
            infiniteGrid
          />
        )}

        <CameraRig />

        {/* Invisible raycast plane for double-click empty space to quick-create */}
        {onCanvasDoubleClick && (
          <mesh
            position={viewMode === '2d' ? [0, 0, -0.5] : [0, 0, 0]}
            rotation={viewMode === '2d' ? [0, 0, 0] : [-Math.PI / 2, 0, 0]}
            onDoubleClick={(e) => {
              e.stopPropagation();
              const pt = e.point;
              onCanvasDoubleClick(
                [
                  Number(pt.x.toFixed(2)),
                  Number((viewMode === '2d' ? pt.y : 0).toFixed(2)),
                  viewMode === '2d' ? 0 : Number(pt.z.toFixed(2)),
                ],
                e.nativeEvent.clientX,
                e.nativeEvent.clientY,
              );
            }}
          >
            <planeGeometry args={[240, 240]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
        )}

        {visibleEdges.map((edge) => {
          const sourceNode = nodeMap.get(edge.source);
          const targetNode = nodeMap.get(edge.target);
          if (!sourceNode || !targetNode) return null;

          const inNeighborhood = neighborhood ? neighborhood.edgeIds.has(edge.id) : false;
          const inFilter = matchingNodeIds
            ? matchingNodeIds.has(edge.source) && matchingNodeIds.has(edge.target)
            : true;

          const isHighlighted = Boolean(neighborhood && inNeighborhood);
          const isDimmed = Boolean(
            (neighborhood && !inNeighborhood) || (matchingNodeIds && !inFilter),
          );

          return (
            <SpatialEdge
              key={edge.id}
              edge={edge}
              sourceNode={sourceNode}
              targetNode={targetNode}
              viewMode={viewMode}
              isHighlighted={isHighlighted}
              isDimmed={isDimmed}
            />
          );
        })}

        {visibleNodes.map((node) => {
          const inNeighborhood = neighborhood ? neighborhood.nodeIds.has(node.id) : true;
          const inFilter = matchingNodeIds ? matchingNodeIds.has(node.id) : true;
          const isDimmed = !inNeighborhood || !inFilter;
          const catMeta = nodeCategoriesMap.get(node.id);

          return (
            <SpatialNode
              key={node.id}
              node={node}
              viewMode={viewMode}
              isSelected={selectedSet.has(node.id) || selectedNodeId === node.id}
              isHovered={hoveredNodeId === node.id}
              isDimmed={isDimmed}
              isMatch={Boolean(matchingNodeIds && inFilter)}
              isConnectingSource={connectingFromId === node.id}
              isConnectingMode={Boolean(connectingFromId)}
              childStats={childStatsMap.get(node.id)}
              accentColors={catMeta?.colors}
              linkedCategoryNames={catMeta?.names}
            />
          );
        })}
      </Canvas>
    </div>
  );
}
