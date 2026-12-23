import { Html, Line } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import {
  Calendar,
  CheckCircle2,
  FileText,
  FolderKanban,
  Layers,
  Sparkles,
  StickyNote,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { t } from '../../i18n/translations';
import { useGraphStore } from '../../store/useGraphStore';
import { GraphNode, ViewMode } from '../../types/graph';
import { ChildStats, formatShortDate } from '../../utils/graphHelpers';

interface SpatialNodeProps {
  node: GraphNode;
  viewMode: ViewMode;
  isSelected: boolean;
  isHovered: boolean;
  isDimmed: boolean;
  isMatch: boolean;
  isConnectingSource: boolean;
  isConnectingMode: boolean;
  childStats?: ChildStats;
  accentColors?: string[];
  linkedCategoryNames?: string[];
}

const NODE_POS = new THREE.Vector3();

export function SpatialNode({
  node,
  viewMode,
  isSelected,
  isHovered,
  isDimmed,
  isMatch,
  isConnectingSource,
  isConnectingMode,
  childStats,
  accentColors,
  linkedCategoryNames,
}: SpatialNodeProps) {
  const groupRef = useRef<THREE.Group>(null);
  const cardWrapperRef = useRef<HTMLDivElement>(null);
  const { camera, gl } = useThree();

  const [isFarLOD, setIsFarLOD] = useState(false);
  const farRef = useRef(false);
  const lastScaleRef = useRef<number>(-1);
  const [isDragging, setIsDragging] = useState(false);

  const dragStateRef = useRef<{
    active: boolean;
    hasMoved: boolean;
    shiftLockY: boolean;
    startX: number;
    startY: number;
    startNodeY: number;
    plane: THREE.Plane;
    offset: THREE.Vector3;
    raycaster: THREE.Raycaster;
    ndc: THREE.Vector2;
    hit: THREE.Vector3;
  }>({
    active: false,
    hasMoved: false,
    shiftLockY: false,
    startX: 0,
    startY: 0,
    startNodeY: 0,
    plane: new THREE.Plane(),
    offset: new THREE.Vector3(),
    raycaster: new THREE.Raycaster(),
    ndc: new THREE.Vector2(),
    hit: new THREE.Vector3(),
  });
  const suppressNextClickRef = useRef(false);

  const language = useGraphStore((s) => s.language);
  const selectNode = useGraphStore((s) => s.selectNode);
  const hoverNode = useGraphStore((s) => s.hoverNode);
  const focusNode = useGraphStore((s) => s.focusNode);
  const openContextMenu = useGraphStore((s) => s.openContextMenu);
  const cycleNodeStatus = useGraphStore((s) => s.cycleNodeStatus);
  const cycleNodePriority = useGraphStore((s) => s.cycleNodePriority);
  const completeConnecting = useGraphStore((s) => s.completeConnecting);
  const updateNodePosition = useGraphStore((s) => s.updateNodePosition);
  const setDraggingNode = useGraphStore((s) => s.setDraggingNode);
  const pushHistory = useGraphStore((s) => s.pushHistory);

  const targetZ = viewMode === '2d' ? 0 : node.position[2];

  useEffect(() => {
    const getPlaneHit = (clientX: number, clientY: number, out: THREE.Vector3): boolean => {
      const rect = gl.domElement.getBoundingClientRect();
      const d = dragStateRef.current;
      d.ndc.set(
        ((clientX - rect.left) / rect.width) * 2 - 1,
        -((clientY - rect.top) / rect.height) * 2 + 1,
      );
      d.raycaster.setFromCamera(d.ndc, camera);
      return d.raycaster.ray.intersectPlane(d.plane, out) !== null;
    };

    const handlePointerMove = (e: PointerEvent) => {
      const d = dragStateRef.current;
      if (!d.active) return;

      if (!d.hasMoved) {
        const dx = e.clientX - d.startX;
        const dy = e.clientY - d.startY;
        if (dx * dx + dy * dy < 16) return;
        d.hasMoved = true;
        pushHistory();
        setIsDragging(true);
        setDraggingNode(node.id);
        selectNode(node.id);
      }

      if (d.shiftLockY && viewMode === '3d') {
        const deltaY = -(e.clientY - d.startY) * 0.045;
        const nextY = Number((d.startNodeY + deltaY).toFixed(2));
        updateNodePosition(node.id, [node.position[0], nextY, node.position[2]]);
        return;
      }

      if (getPlaneHit(e.clientX, e.clientY, d.hit)) {
        const nextX = Number((d.hit.x + d.offset.x).toFixed(2));
        const nextY = Number((d.hit.y + d.offset.y).toFixed(2));
        const nextZ =
          viewMode === '2d' ? 0 : Number((d.hit.z + d.offset.z).toFixed(2));
        updateNodePosition(node.id, [nextX, nextY, nextZ]);
      }
    };

    const handlePointerUp = () => {
      const d = dragStateRef.current;
      if (!d.active) return;
      if (d.hasMoved) {
        suppressNextClickRef.current = true;
      }
      d.active = false;
      d.hasMoved = false;
      setIsDragging(false);
      setDraggingNode(null);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [
    camera,
    gl.domElement,
    node.id,
    node.position,
    pushHistory,
    selectNode,
    setDraggingNode,
    updateNodePosition,
    viewMode,
  ]);

  const startDrag = (clientX: number, clientY: number, shiftKey: boolean) => {
    if (isConnectingMode) return;
    const d = dragStateRef.current;
    const currentPos = new THREE.Vector3(node.position[0], node.position[1], targetZ);

    if (viewMode === '2d') {
      d.plane.setFromNormalAndCoplanarPoint(new THREE.Vector3(0, 0, 1), currentPos);
    } else {
      const normal = new THREE.Vector3();
      camera.getWorldDirection(normal).negate();
      d.plane.setFromNormalAndCoplanarPoint(normal, currentPos);
    }

    const rect = gl.domElement.getBoundingClientRect();
    d.ndc.set(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1,
    );
    d.raycaster.setFromCamera(d.ndc, camera);
    if (d.raycaster.ray.intersectPlane(d.plane, d.hit)) {
      d.offset.copy(currentPos).sub(d.hit);
    } else {
      d.offset.set(0, 0, 0);
    }

    d.active = true;
    d.hasMoved = false;
    d.shiftLockY = shiftKey;
    d.startX = clientX;
    d.startY = clientY;
    d.startNodeY = node.position[1];
  };

  useFrame((_, delta) => {
    const group = groupRef.current;
    if (!group) return;

    NODE_POS.set(node.position[0], node.position[1], targetZ);
    const lerpAlpha = isDragging ? 1 : 1 - Math.exp(-10 * Math.min(delta, 0.05));
    if (group.position.distanceToSquared(NODE_POS) > 0.0001) {
      group.position.lerp(NODE_POS, lerpAlpha);
    } else {
      group.position.copy(NODE_POS);
    }

    const isOrtho = camera instanceof THREE.OrthographicCamera;
    const dist = camera.position.distanceTo(group.position);
    const nextFar = isOrtho ? camera.zoom < 10 : dist > 42;
    if (nextFar !== farRef.current) {
      farRef.current = nextFar;
      setIsFarLOD(nextFar);
    }

    if (cardWrapperRef.current) {
      const clamped = isOrtho
        ? THREE.MathUtils.clamp(camera.zoom / 24, 0.56, 1.18)
        : THREE.MathUtils.clamp(24 / Math.max(dist, 8), 0.56, 1.18);
      const rounded = Math.round(clamped * 200) / 200;
      if (Math.abs(rounded - lastScaleRef.current) >= 0.005) {
        lastScaleRef.current = rounded;
        cardWrapperRef.current.style.transform = `scale(${rounded.toFixed(3)})`;
      }
    }
  });

  const isCategory = node.type === 'category';
  const isProject = node.type === 'project';
  const isDone = node.status === 'done';
  const isInProgress = node.status === 'in_progress';
  const hasNotes = node.notes.trim().length > 0;
  const isMultiCategory = !isCategory && accentColors && accentColors.length > 1;
  const stripeBackground = isMultiCategory
    ? `linear-gradient(180deg, ${accentColors.join(', ')})`
    : node.color;
  const categoryLabel = isCategory
    ? t(language, 'typeCategory')
    : linkedCategoryNames && linkedCategoryNames.length > 1
      ? linkedCategoryNames.join(' · ')
      : node.category;

  const cardOpacity = isDimmed ? 0.4 : isDone && !isSelected && !isHovered ? 0.6 : 1;
  const showDetails = !isFarLOD || isSelected || isHovered;
  const shortDue = formatShortDate(node.dueDate, language);
  const floorOffsetY = -6 - node.position[1];

  const handleCardClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (suppressNextClickRef.current) {
      suppressNextClickRef.current = false;
      return;
    }
    if (isConnectingMode) {
      completeConnecting(node.id);
      return;
    }
    selectNode(node.id, e.shiftKey);
  };

  const handleCardPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    if ((e.target as HTMLElement).closest('button')) return;
    e.stopPropagation();
    startDrag(e.clientX, e.clientY, e.shiftKey);
  };

  const handleCardDoubleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    focusNode(node.id, true);
  };

  const handleCardContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    openContextMenu(node.id, e.clientX, e.clientY);
  };

  const handleStatusClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    cycleNodeStatus(node.id);
  };

  return (
    <group ref={groupRef} position={[node.position[0], node.position[1], targetZ]}>
      {/* Clean 3D Spatial Anchor Sphere + Category Hub Ring */}
      <mesh
        onClick={(e) => {
          e.stopPropagation();
          if (isConnectingMode) {
            completeConnecting(node.id);
          } else {
            selectNode(node.id, e.nativeEvent.shiftKey);
          }
        }}
        onDoubleClick={(e) => {
          e.stopPropagation();
          focusNode(node.id, true);
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          hoverNode(node.id);
        }}
        onPointerOut={(e) => {
          e.stopPropagation();
          hoverNode(null);
        }}
      >
        <sphereGeometry args={[isCategory ? 0.32 : 0.14, 16, 16]} />
        <meshStandardMaterial
          color={node.color}
          emissive={node.color}
          emissiveIntensity={isSelected || isHovered || isDragging ? 0.45 : isCategory ? 0.25 : 0.12}
          transparent
          opacity={isDimmed ? 0.2 : 0.95}
        />
      </mesh>

      {isCategory && (
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.55, 0.68, 36]} />
          <meshBasicMaterial
            color={node.color}
            transparent
            opacity={isDimmed ? 0.15 : 0.45}
            side={THREE.DoubleSide}
          />
        </mesh>
      )}

      {(isSelected || isHovered || isConnectingSource || isDragging) && (
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[isCategory ? 0.38 : 0.26, isCategory ? 0.46 : 0.32, 32]} />
          <meshBasicMaterial
            color={isConnectingSource ? '#38bdf8' : node.color}
            transparent
            opacity={0.55}
            side={THREE.DoubleSide}
          />
        </mesh>
      )}

      {/* 3D Depth Projection Drop-Line to y = -6 Grid Floor */}
      {viewMode === '3d' && (isSelected || isHovered || isDragging) && node.position[1] > -6 && (
        <group>
          <Line
            points={[
              [0, 0, 0],
              [0, floorOffsetY, 0],
            ]}
            color={node.color}
            lineWidth={1}
            dashed
            dashSize={0.28}
            gapSize={0.2}
            transparent
            opacity={isDragging ? 0.65 : 0.35}
          />
          <mesh position={[0, floorOffsetY + 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.14, 0.24, 24]} />
            <meshBasicMaterial
              color={node.color}
              transparent
              opacity={isDragging ? 0.65 : 0.35}
              side={THREE.DoubleSide}
            />
          </mesh>
        </group>
      )}

      {/* Crisp Matte HTML Card */}
      <Html
        center
        transform={false}
        zIndexRange={[isDragging ? 50 : isSelected ? 40 : isHovered ? 30 : 20, 0]}
        style={{ pointerEvents: 'auto' }}
      >
        <div
          ref={cardWrapperRef}
          onPointerDown={handleCardPointerDown}
          onClick={handleCardClick}
          onDoubleClick={handleCardDoubleClick}
          onContextMenu={handleCardContextMenu}
          onMouseEnter={() => hoverNode(node.id)}
          onMouseLeave={() => hoverNode(null)}
          style={{
            opacity: cardOpacity,
            transition: isDragging
              ? 'none'
              : 'opacity 180ms ease, border-color 180ms ease',
            backgroundColor: isCategory ? `${node.color}1e` : 'rgba(19, 23, 34, 0.95)',
            borderColor: isConnectingSource
              ? '#38bdf8'
              : isSelected || isDragging
                ? node.color
                : isCategory
                  ? `${node.color}88`
                  : isHovered
                    ? 'rgba(255,255,255,0.22)'
                    : isMatch
                      ? `${node.color}88`
                      : 'rgba(255,255,255,0.09)',
            boxShadow: '0 8px 20px rgba(0, 0, 0, 0.45)',
          }}
          className={`relative select-none overflow-hidden rounded-xl border ${
            isCategory ? 'bg-[#131722]/95 backdrop-blur-sm' : ''
          } ${
            isDragging ? 'cursor-grabbing' : 'cursor-grab'
          } ${
            isCategory
              ? 'min-w-[184px] max-w-[245px] px-4 py-3'
              : isProject
                ? 'min-w-[156px] max-w-[215px] px-3 py-2'
                : 'min-w-[140px] max-w-[195px] px-2.5 py-1.5'
          }`}
        >
          {/* Matte Left Accent Stripe (gradient when linked to multiple categories) */}
          <div
            className={`absolute inset-y-0 left-0 ${isCategory ? 'w-[5px]' : 'w-[3.5px]'}`}
            style={{ background: stripeBackground }}
          />

          <div className={isCategory ? 'pl-2' : 'pl-1.5'}>
            {showDetails && (
              <div className="mb-1 flex items-center justify-between gap-2 text-[10px] font-medium uppercase tracking-wider text-slate-400">
                <span className="flex items-center gap-1.5 truncate">
                  {node.type === 'category' && (
                    <span
                      className="flex h-4 w-4 shrink-0 items-center justify-center rounded-md"
                      style={{ backgroundColor: `${node.color}28` }}
                    >
                      <Layers className="h-2.5 w-2.5" style={{ color: node.color }} />
                    </span>
                  )}
                  {node.type === 'project' && (
                    <FolderKanban className="h-3 w-3 shrink-0" style={{ color: node.color }} />
                  )}
                  {node.type === 'note' && (
                    <FileText className="h-3 w-3 shrink-0" style={{ color: node.color }} />
                  )}
                  {node.type === 'task' && isMultiCategory ? (
                    <span className="flex shrink-0 items-center gap-0.5">
                      {accentColors.map((c) => (
                        <span
                          key={c}
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: c }}
                        />
                      ))}
                    </span>
                  ) : node.type === 'task' ? (
                    <Sparkles className="h-2.5 w-2.5 shrink-0 opacity-75" style={{ color: node.color }} />
                  ) : null}
                  <span
                    className="truncate"
                    style={isCategory ? { color: node.color } : undefined}
                  >
                    {categoryLabel}
                  </span>
                </span>

                <div className="flex items-center gap-1">
                  {!isCategory && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        cycleNodePriority(node.id);
                      }}
                      title={t(language, 'priority')}
                      className={`rounded px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide transition ${
                        node.priority === 'high'
                          ? 'bg-rose-500/20 text-rose-300 hover:bg-rose-500/30'
                          : node.priority === 'low'
                            ? 'bg-white/5 text-slate-400 hover:bg-white/10'
                            : 'bg-amber-500/15 text-amber-300 hover:bg-amber-500/25'
                      }`}
                    >
                      {t(language, node.priority === 'high' ? 'priorityHigh' : node.priority === 'low' ? 'priorityLow' : 'priorityMedium')}
                    </button>
                  )}
                  {hasNotes && <StickyNote className="h-2.5 w-2.5 shrink-0 text-slate-500" />}
                  {isConnectingMode && !isConnectingSource && (
                    <span className="rounded bg-sky-500/20 px-1.5 py-0.5 text-[9px] font-semibold text-sky-300">
                      {t(language, 'link')}
                    </span>
                  )}
                </div>
              </div>
            )}

            <div
              className={`leading-snug tracking-tight ${
                isCategory
                  ? 'text-[15px] font-bold text-white'
                  : isProject
                    ? 'text-[13px] font-semibold text-slate-100'
                    : 'text-[12px] font-medium text-slate-200'
              } ${isDone ? 'line-through decoration-slate-400/70 text-slate-400' : ''}`}
            >
              {node.title}
            </div>

            <div className="mt-1.5 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={handleStatusClick}
                title={t(language, 'status')}
                className="group flex items-center gap-1.5 whitespace-nowrap rounded-md py-0.5 pr-1 text-[10px] text-slate-400 transition hover:text-slate-200"
              >
                {isDone ? (
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                ) : isInProgress ? (
                  <span
                    className="inline-block h-2 w-2 rounded-full"
                    style={{ backgroundColor: node.color }}
                  />
                ) : (
                  <span className="inline-block h-2.5 w-2.5 rounded-full border border-slate-500/80 transition group-hover:border-slate-300" />
                )}

                {showDetails && (
                  <span>
                    {t(language, node.status === 'in_progress' ? 'active' : node.status)}
                  </span>
                )}
              </button>

              {showDetails && (
                <div className="flex items-center gap-1.5">
                  {shortDue && (
                    <span className="flex items-center gap-1 whitespace-nowrap rounded bg-white/5 px-1.5 py-0.5 font-mono text-[9px] text-slate-300">
                      <Calendar className="h-2.5 w-2.5 text-slate-400" />
                      {shortDue}
                    </span>
                  )}

                  {childStats && childStats.total > 0 && (
                    <span className="rounded bg-white/5 px-1.5 py-0.5 font-mono text-[9px] font-medium text-slate-300">
                      {childStats.done}/{childStats.total}
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Subtle progress bar for category / project cards with children */}
          {(isCategory || isProject) && childStats && childStats.total > 0 && (
            <div className="absolute inset-x-0 bottom-0 h-[2px] bg-white/[0.06]">
              <div
                className="h-full transition-all duration-300"
                style={{
                  width: `${Math.round((childStats.done / childStats.total) * 100)}%`,
                  backgroundColor: node.color,
                }}
              />
            </div>
          )}
        </div>
      </Html>
    </group>
  );
}
