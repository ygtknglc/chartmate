import { CubicBezierLine, Html } from '@react-three/drei';
import { useMemo } from 'react';
import { GraphEdge, GraphNode, ViewMode } from '../../types/graph';

interface SpatialEdgeProps {
  edge: GraphEdge;
  sourceNode: GraphNode;
  targetNode: GraphNode;
  viewMode: ViewMode;
  isHighlighted: boolean;
  isDimmed: boolean;
}

export function SpatialEdge({
  edge,
  sourceNode,
  targetNode,
  viewMode,
  isHighlighted,
  isDimmed,
}: SpatialEdgeProps) {
  const is2D = viewMode === '2d';
  const isHierarchy = edge.type === 'hierarchy';

  const { start, end, midA, midB, labelPos } = useMemo(() => {
    const sx = sourceNode.position[0];
    const sy = sourceNode.position[1];
    const sz = is2D ? 0 : sourceNode.position[2];

    const tx = targetNode.position[0];
    const ty = targetNode.position[1];
    const tz = is2D ? 0 : targetNode.position[2];

    const dx = tx - sx;
    const dy = ty - sy;
    const dz = tz - sz;
    const dist = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;

    if (isHierarchy) {
      // Smooth vertical/depth S-curve for hierarchy flow
      const drop = Math.min(2.6, dist * 0.25);
      const a: [number, number, number] = [
        sx + dx * 0.25,
        sy - drop * 0.5 + dy * 0.2,
        sz + dz * 0.25,
      ];
      const b: [number, number, number] = [
        tx - dx * 0.25,
        ty + drop * 0.5 - dy * 0.2,
        tz - dz * 0.25,
      ];
      const mid: [number, number, number] = [
        (sx + tx) / 2,
        (sy + ty) / 2,
        (sz + tz) / 2,
      ];
      return { start: [sx, sy, sz] as [number, number, number], end: [tx, ty, tz] as [number, number, number], midA: a, midB: b, labelPos: mid };
    }

    // Reference edge: subtle elevated arc
    const arcLift = Math.min(3.5, Math.max(1.2, dist * 0.18));
    const a: [number, number, number] = [
      sx + dx * 0.33,
      sy + dy * 0.33 + arcLift,
      sz + dz * 0.33 + (is2D ? 0 : arcLift * 0.35),
    ];
    const b: [number, number, number] = [
      sx + dx * 0.66,
      sy + dy * 0.66 + arcLift,
      sz + dz * 0.66 + (is2D ? 0 : arcLift * 0.35),
    ];
    const mid: [number, number, number] = [
      (sx + tx) / 2,
      (sy + ty) / 2 + arcLift * 0.78,
      (sz + tz) / 2 + (is2D ? 0 : arcLift * 0.28),
    ];
    return {
      start: [sx, sy, sz] as [number, number, number],
      end: [tx, ty, tz] as [number, number, number],
      midA: a,
      midB: b,
      labelPos: mid,
    };
  }, [sourceNode.position, targetNode.position, is2D, isHierarchy]);

  const color = isHierarchy ? sourceNode.color : '#94a3b8';

  const opacity = isDimmed
    ? 0.12
    : isHighlighted
      ? isHierarchy
        ? 1.0
        : 0.9
      : isHierarchy
        ? 0.85
        : 0.4;

  const lineWidth = isHighlighted ? (isHierarchy ? 3.0 : 2.0) : isHierarchy ? 2.2 : 1.15;

  return (
    <group>
      <CubicBezierLine
        start={start}
        end={end}
        midA={midA}
        midB={midB}
        color={color}
        lineWidth={lineWidth}
        transparent
        opacity={opacity}
        dashed={!isHierarchy}
        dashSize={0.35}
        gapSize={0.25}
      />

      {isHighlighted && edge.label && !isDimmed && (
        <Html position={labelPos} center distanceFactor={undefined} zIndexRange={[10, 0]}>
          <div className="pointer-events-none whitespace-nowrap rounded-full border border-white/10 bg-[#0d111a]/90 px-2 py-0.5 text-[10px] font-medium tracking-wide text-slate-300 shadow-lg backdrop-blur-md">
            {edge.label}
          </div>
        </Html>
      )}
    </group>
  );
}
