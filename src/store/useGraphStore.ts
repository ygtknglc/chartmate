import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { DEFAULT_CATEGORIES, DEFAULT_LANGUAGE, SEED_EDGES, SEED_NODES } from '../data/seedData';
import {
  CameraTarget,
  CategoryMeta,
  EdgeType,
  GraphEdge,
  GraphNode,
  Language,
  NodeType,
  TaskPriority,
  TaskStatus,
  ViewMode,
  WorkspaceBoard,
} from '../types/graph';
import { nextTaskStatus } from '../utils/graphHelpers';
import { computeForceLayout } from '../utils/layout3d';
import { markdownToBoard } from '../utils/markdown';
import { parseQuickAddInput } from '../utils/nlpParser';
import { withStatus } from '../utils/tasks';

export type DueFilter = 'all' | 'upcoming' | 'overdue';

interface GraphSnapshot {
  nodes: GraphNode[];
  edges: GraphEdge[];
  categories: CategoryMeta[];
}

const MAX_HISTORY = 40;

// Typing and color dragging fire many updates; one undo step covers a burst.
const COALESCE_MS = 1500;
let lastEdit: { key: string; at: number } | null = null;

const DEFAULT_3D_CAMERA: CameraTarget = {
  position: [0, 14, 34],
  lookAt: [0, 0, 0],
};

const DEFAULT_2D_CAMERA: CameraTarget = {
  position: [0, 0, 40],
  lookAt: [0, 0, 0],
};

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function takeSnapshot(state: GraphSnapshot): GraphSnapshot {
  return {
    nodes: state.nodes.map((n) => ({
      ...n,
      position: [...n.position] as [number, number, number],
    })),
    edges: state.edges.map((e) => ({ ...e })),
    categories: state.categories.map((c) => ({ ...c })),
  };
}

export interface AddNodeInput {
  title: string;
  type?: NodeType;
  category?: string;
  color?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  position?: [number, number, number];
  notes?: string;
  dueDate?: string;
  parentId?: string;
}

interface GraphState {
  nodes: GraphNode[];
  edges: GraphEdge[];
  categories: CategoryMeta[];
  workspaces: WorkspaceBoard[];
  activeWorkspaceId: string;
  language: Language;
  aiAbout: string; // optional facts about the user, given to the local model
  setAiAbout: (text: string) => void;

  past: GraphSnapshot[];
  future: GraphSnapshot[];

  selectedNodeId: string | null;
  selectedNodeIds: string[];
  inspectorNodeId: string | null;
  contextMenu: { nodeId: string; x: number; y: number } | null;
  hoveredNodeId: string | null;
  draggingNodeId: string | null;
  isolatedRootId: string | null;
  tourIndex: number | null;

  viewMode: ViewMode;
  cameraTarget: CameraTarget | null;
  zoomRatio: number;
  requestedZoomRatio: number | null;

  searchQuery: string;
  categoryFilter: string | null;
  statusFilter: TaskStatus | null;
  priorityFilter: TaskPriority | null;
  dueFilter: DueFilter;

  connectingFromId: string | null;
  pendingEdgeType: EdgeType;

  setLanguage: (lang: Language) => void;

  // Selection, Inspector & Hover
  selectNode: (id: string | null, multi?: boolean) => void;
  openInspector: (id: string) => void;
  closeInspector: () => void;
  openContextMenu: (nodeId: string, x: number, y: number) => void;
  closeContextMenu: () => void;
  clearSelection: () => void;
  hoverNode: (id: string | null) => void;
  setDraggingNode: (id: string | null) => void;
  pushHistory: () => void;
  pushHistoryOnce: (key: string) => void;

  // Subtree Isolation & Guided Tour
  isolateSubtree: (rootId: string | null) => void;
  startTour: () => void;
  nextTourStep: () => void;
  prevTourStep: () => void;
  stopTour: () => void;

  // Undo / Redo
  undo: () => void;
  redo: () => void;

  // Workspaces
  switchWorkspace: (id: string) => void;
  createWorkspace: (name: string) => void;
  deleteWorkspace: (id: string) => void;

  // Node CRUD
  addNode: (input: AddNodeInput) => GraphNode;
  quickAdd: (text: string) => GraphNode | null;
  updateNode: (id: string, patch: Partial<GraphNode>, recordHistory?: boolean) => void;
  deleteNode: (id: string) => void;
  duplicateSelectedNodes: () => void;
  bulkDeleteNodes: () => void;
  bulkUpdateStatus: (status: TaskStatus) => void;
  updateNodePosition: (id: string, position: [number, number, number]) => void;
  cycleNodeStatus: (id: string) => void;
  cycleNodePriority: (id: string) => void;

  // Edge CRUD
  addEdge: (source: string, target: string, type: EdgeType, label?: string) => void;
  updateEdge: (id: string, patch: Partial<GraphEdge>) => void;
  deleteEdge: (id: string) => void;

  // Interactive edge linking
  startConnecting: (fromId: string, type: EdgeType) => void;
  cancelConnecting: () => void;
  completeConnecting: (targetId: string) => void;

  // Categories
  addCategory: (name: string, color: string) => void;
  updateCategoryColor: (name: string, color: string, record?: boolean) => void;
  renameCategory: (oldName: string, newName: string, record?: boolean) => void;
  deleteCategory: (name: string) => void;

  // View & Camera
  setViewMode: (mode: ViewMode) => void;
  setCameraTarget: (target: CameraTarget | null) => void;
  setZoomRatio: (ratio: number) => void;
  requestZoomRatio: (ratio: number | null) => void;
  focusNode: (id: string, openPanel?: boolean) => void;
  fitAllToView: () => void;
  resetCamera: () => void;

  // Filters
  setSearchQuery: (q: string) => void;
  setCategoryFilter: (cat: string | null) => void;
  setStatusFilter: (status: TaskStatus | null) => void;
  setPriorityFilter: (priority: TaskPriority | null) => void;
  setDueFilter: (due: DueFilter) => void;

  // Layout, Import & Reset
  runAutoLayout: () => void;
  arrangeByPriority: () => void;
  importGraph: (data: Partial<GraphSnapshot>) => void;
  importBoards: (boards: WorkspaceBoard[]) => void;
  /** Adds a board built from Markdown (template or import) and arranges it. */
  importMarkdown: (markdown: string, fallbackName: string) => boolean;
  resetToSeed: () => void;
}

export const useGraphStore = create<GraphState>()(
  persist(
    (set, get) => ({
      nodes: SEED_NODES,
      edges: SEED_EDGES,
      categories: DEFAULT_CATEGORIES,
      workspaces: [
        {
          id: 'ws-main',
          name: DEFAULT_LANGUAGE === 'tr' ? 'Ana Pano' : 'Main Board',
          nodes: SEED_NODES,
          edges: SEED_EDGES,
          categories: DEFAULT_CATEGORIES,
        },
      ],
      activeWorkspaceId: 'ws-main',
      language: DEFAULT_LANGUAGE,
      aiAbout: '',
      setAiAbout: (aiAbout) => set({ aiAbout }),

      past: [],
      future: [],

      selectedNodeId: null,
      selectedNodeIds: [],
      inspectorNodeId: null,
      contextMenu: null,
      hoveredNodeId: null,
      draggingNodeId: null,
      isolatedRootId: null,
      tourIndex: null,

      viewMode: '3d',
      cameraTarget: DEFAULT_3D_CAMERA,
      zoomRatio: 78,
      requestedZoomRatio: null,

      searchQuery: '',
      categoryFilter: null,
      statusFilter: null,
      priorityFilter: null,
      dueFilter: 'all',

      connectingFromId: null,
      pendingEdgeType: 'hierarchy',

      setLanguage: (lang) => set({ language: lang }),

      pushHistoryOnce: (key) => {
        const now = Date.now();
        const sameBurst = lastEdit?.key === key && now - lastEdit.at < COALESCE_MS;
        if (!sameBurst) get().pushHistory();
        lastEdit = { key, at: now };
      },

      pushHistory: () => {
        lastEdit = null;
        const state = get();
        const snap = takeSnapshot(state);
        set({
          past: [...state.past.slice(-(MAX_HISTORY - 1)), snap],
          future: [],
        });
      },

      undo: () => {
        lastEdit = null;
        const state = get();
        if (state.past.length === 0) return;
        const previous = state.past[state.past.length - 1];
        const current = takeSnapshot(state);
        set({
          nodes: previous.nodes,
          edges: previous.edges,
          categories: previous.categories,
          past: state.past.slice(0, -1),
          future: [current, ...state.future.slice(0, MAX_HISTORY - 1)],
          selectedNodeId: null,
          selectedNodeIds: [],
          inspectorNodeId: null,
        });
      },

      redo: () => {
        lastEdit = null;
        const state = get();
        if (state.future.length === 0) return;
        const next = state.future[0];
        const current = takeSnapshot(state);
        set({
          nodes: next.nodes,
          edges: next.edges,
          categories: next.categories,
          past: [...state.past.slice(-(MAX_HISTORY - 1)), current],
          future: state.future.slice(1),
          selectedNodeId: null,
          selectedNodeIds: [],
          inspectorNodeId: null,
        });
      },

      selectNode: (id, multi = false) => {
        if (!id) {
          set({ selectedNodeId: null, selectedNodeIds: [] });
          return;
        }
        if (!multi) {
          set({ selectedNodeId: id, selectedNodeIds: [id] });
          return;
        }
        const current = get().selectedNodeIds;
        const exists = current.includes(id);
        const nextIds = exists ? current.filter((x) => x !== id) : [...current, id];
        set({
          selectedNodeIds: nextIds,
          selectedNodeId: nextIds.length > 0 ? nextIds[nextIds.length - 1] : null,
        });
      },

      openInspector: (id) => {
        set({
          inspectorNodeId: id,
          selectedNodeId: id,
          selectedNodeIds: [id],
          contextMenu: null,
        });
      },

      closeInspector: () => set({ inspectorNodeId: null }),
      openContextMenu: (nodeId, x, y) => {
        set({
          contextMenu: { nodeId, x, y },
          selectedNodeId: nodeId,
          selectedNodeIds: [nodeId],
        });
      },
      closeContextMenu: () => set({ contextMenu: null }),
      clearSelection: () =>
        set({
          selectedNodeId: null,
          selectedNodeIds: [],
          inspectorNodeId: null,
          contextMenu: null,
        }),
      hoverNode: (id) => set({ hoveredNodeId: id }),
      setDraggingNode: (id) => set({ draggingNodeId: id }),

      isolateSubtree: (rootId) => {
        set({ isolatedRootId: rootId });
        if (rootId) {
          get().focusNode(rootId, false);
        } else {
          get().resetCamera();
        }
      },

      startTour: () => {
        const nodes = get().nodes;
        if (nodes.length === 0) return;
        set({ tourIndex: 0 });
        get().focusNode(nodes[0].id, false);
      },

      nextTourStep: () => {
        const { tourIndex, nodes } = get();
        if (tourIndex === null || nodes.length === 0) return;
        const next = (tourIndex + 1) % nodes.length;
        set({ tourIndex: next });
        get().focusNode(nodes[next].id, false);
      },

      prevTourStep: () => {
        const { tourIndex, nodes } = get();
        if (tourIndex === null || nodes.length === 0) return;
        const prev = (tourIndex - 1 + nodes.length) % nodes.length;
        set({ tourIndex: prev });
        get().focusNode(nodes[prev].id, false);
      },

      stopTour: () => set({ tourIndex: null }),

      switchWorkspace: (id) => {
        const state = get();
        if (id === state.activeWorkspaceId) return;
        const savedWorkspaces = state.workspaces.map((ws) =>
          ws.id === state.activeWorkspaceId
            ? {
                ...ws,
                nodes: state.nodes,
                edges: state.edges,
                categories: state.categories,
              }
            : ws,
        );
        const target = savedWorkspaces.find((ws) => ws.id === id);
        if (!target) return;
        set({
          workspaces: savedWorkspaces,
          activeWorkspaceId: id,
          nodes: target.nodes,
          edges: target.edges,
          categories: target.categories,
          past: [],
          future: [],
          selectedNodeId: null,
          selectedNodeIds: [],
          inspectorNodeId: null,
          contextMenu: null,
          isolatedRootId: null,
          tourIndex: null,
        });
      },

      createWorkspace: (name) => {
        const trimmed = name.trim();
        if (!trimmed) return;
        const state = get();
        const savedWorkspaces = state.workspaces.map((ws) =>
          ws.id === state.activeWorkspaceId
            ? {
                ...ws,
                nodes: state.nodes,
                edges: state.edges,
                categories: state.categories,
              }
            : ws,
        );
        const newId = makeId('ws');
        const initialCat = DEFAULT_CATEGORIES[0];
        const starterNode: GraphNode = {
          id: makeId('node'),
          title: trimmed,
          type: 'category',
          category: initialCat.name,
          color: initialCat.color,
          status: 'in_progress',
          position: [0, 2, 0],
          notes: '',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        const newBoard: WorkspaceBoard = {
          id: newId,
          name: trimmed,
          nodes: [starterNode],
          edges: [],
          categories: DEFAULT_CATEGORIES,
        };
        set({
          workspaces: [...savedWorkspaces, newBoard],
          activeWorkspaceId: newId,
          nodes: newBoard.nodes,
          edges: [],
          categories: DEFAULT_CATEGORIES,
          past: [],
          future: [],
          selectedNodeId: null,
          selectedNodeIds: [],
          inspectorNodeId: null,
          contextMenu: null,
          isolatedRootId: null,
          tourIndex: null,
        });
      },

      deleteWorkspace: (id) => {
        const state = get();
        if (state.workspaces.length <= 1) return;
        const remaining = state.workspaces.filter((ws) => ws.id !== id);
        if (state.activeWorkspaceId === id) {
          const next = remaining[0];
          set({
            workspaces: remaining,
            activeWorkspaceId: next.id,
            nodes: next.nodes,
            edges: next.edges,
            categories: next.categories,
            past: [],
            future: [],
            selectedNodeId: null,
            selectedNodeIds: [],
            inspectorNodeId: null,
            contextMenu: null,
            isolatedRootId: null,
            tourIndex: null,
          });
        } else {
          set({ workspaces: remaining });
        }
      },

      quickAdd: (text) => {
        const { categories, nodes, addNode } = get();
        const parsed = parseQuickAddInput(text, categories, nodes);
        if (!parsed.title) return null;
        return addNode(parsed);
      },

      addNode: (input) => {
        get().pushHistory();
        const state = get();
        const now = new Date().toISOString();
        const category = input.category ?? state.categories[0]?.name ?? 'Projects';
        const catMeta = state.categories.find((c) => c.name === category);
        const color = input.color ?? catMeta?.color ?? '#3b82f6';

        let position: [number, number, number] = input.position ?? [
          Number(((Math.random() - 0.5) * 12).toFixed(2)),
          Number(((Math.random() - 0.5) * 6).toFixed(2)),
          state.viewMode === '2d' ? 0 : Number(((Math.random() - 0.5) * 12).toFixed(2)),
        ];

        if (!input.position && input.parentId) {
          const parent = state.nodes.find((n) => n.id === input.parentId);
          if (parent) {
            position = [
              Number((parent.position[0] + (Math.random() - 0.5) * 6).toFixed(2)),
              Number((parent.position[1] - 3.2).toFixed(2)),
              state.viewMode === '2d'
                ? 0
                : Number((parent.position[2] + (Math.random() - 0.5) * 6).toFixed(2)),
            ];
          }
        }

        const newNode: GraphNode = {
          id: makeId('node'),
          title: input.title.trim() || 'Untitled Node',
          type: input.type ?? 'task',
          category,
          color,
          status: input.status ?? 'todo',
          priority: input.priority ?? 'medium',
          position,
          notes: input.notes ?? '',
          dueDate: input.dueDate,
          createdAt: now,
          updatedAt: now,
        };

        const nextEdges = [...state.edges];
        if (input.parentId && state.nodes.some((n) => n.id === input.parentId)) {
          nextEdges.push({
            id: makeId('edge'),
            source: input.parentId,
            target: newNode.id,
            type: 'hierarchy',
          });
        }

        set({
          nodes: [...state.nodes, newNode],
          edges: nextEdges,
          selectedNodeId: newNode.id,
          selectedNodeIds: [newNode.id],
        });

        return newNode;
      },

      updateNode: (id, patch, recordHistory = false) => {
        if (recordHistory) {
          get().pushHistory();
        } else {
          get().pushHistoryOnce(`node:${id}:${Object.keys(patch).join(',')}`);
        }
        const now = new Date().toISOString();
        const state = get();
        const target = state.nodes.find((n) => n.id === id);

        // Sync category name/color if editing a category root node
        if (target?.type === 'category') {
          if (patch.color && patch.color !== target.color) {
            state.updateCategoryColor(target.category, patch.color, false);
          }
          if (patch.title && patch.title.trim() && patch.title.trim() !== target.title) {
            state.renameCategory(target.category, patch.title.trim(), false);
          }
        }

        set((s) => ({
          nodes: s.nodes.map((node) => {
            if (node.id !== id) return node;
            const { status, ...rest } = patch;
            const next = { ...node, ...rest, updatedAt: now };
            return status ? withStatus(next, status) : next;
          }),
        }));
      },

      deleteNode: (id) => {
        get().pushHistory();
        set((state) => {
          const nextIds = state.selectedNodeIds.filter((x) => x !== id);
          return {
            nodes: state.nodes.filter((n) => n.id !== id),
            edges: state.edges.filter((e) => e.source !== id && e.target !== id),
            selectedNodeIds: nextIds,
            selectedNodeId:
              state.selectedNodeId === id
                ? nextIds[nextIds.length - 1] ?? null
                : state.selectedNodeId,
            inspectorNodeId: state.inspectorNodeId === id ? null : state.inspectorNodeId,
            hoveredNodeId: state.hoveredNodeId === id ? null : state.hoveredNodeId,
            connectingFromId: state.connectingFromId === id ? null : state.connectingFromId,
            isolatedRootId: state.isolatedRootId === id ? null : state.isolatedRootId,
          };
        });
      },

      duplicateSelectedNodes: () => {
        const state = get();
        const ids =
          state.selectedNodeIds.length > 0
            ? state.selectedNodeIds
            : state.selectedNodeId
              ? [state.selectedNodeId]
              : [];
        if (ids.length === 0) return;

        get().pushHistory();
        const now = new Date().toISOString();
        const idSet = new Set(ids);
        const copies: GraphNode[] = [];
        for (const n of state.nodes) {
          if (!idSet.has(n.id)) continue;
          copies.push({
            ...n,
            id: makeId('node'),
            title: `${n.title} (2)`,
            completions: [],
            position: [
              Number((n.position[0] + 2.4).toFixed(2)),
              Number((n.position[1] - 1.2).toFixed(2)),
              state.viewMode === '2d'
                ? 0
                : Number((n.position[2] + 1.6).toFixed(2)),
            ],
            createdAt: now,
            updatedAt: now,
          });
        }
        const newIds = copies.map((c) => c.id);
        set({
          nodes: [...state.nodes, ...copies],
          selectedNodeIds: newIds,
          selectedNodeId: newIds[newIds.length - 1] ?? null,
        });
      },

      bulkDeleteNodes: () => {
        const ids = get().selectedNodeIds;
        if (ids.length === 0) return;
        get().pushHistory();
        const idSet = new Set(ids);
        set((state) => ({
          nodes: state.nodes.filter((n) => !idSet.has(n.id)),
          edges: state.edges.filter((e) => !idSet.has(e.source) && !idSet.has(e.target)),
          selectedNodeId: null,
          selectedNodeIds: [],
          inspectorNodeId:
            state.inspectorNodeId && idSet.has(state.inspectorNodeId) ? null : state.inspectorNodeId,
          hoveredNodeId:
            state.hoveredNodeId && idSet.has(state.hoveredNodeId) ? null : state.hoveredNodeId,
          connectingFromId:
            state.connectingFromId && idSet.has(state.connectingFromId)
              ? null
              : state.connectingFromId,
        }));
      },

      bulkUpdateStatus: (status) => {
        const ids = get().selectedNodeIds;
        if (ids.length === 0) return;
        get().pushHistory();
        const idSet = new Set(ids);
        const now = new Date().toISOString();
        set((state) => ({
          nodes: state.nodes.map((n) =>
            idSet.has(n.id) ? withStatus({ ...n, updatedAt: now }, status) : n,
          ),
        }));
      },

      updateNodePosition: (id, position) => {
        const now = new Date().toISOString();
        set((state) => ({
          nodes: state.nodes.map((node) =>
            node.id === id ? { ...node, position, updatedAt: now } : node,
          ),
        }));
      },

      cycleNodeStatus: (id) => {
        get().pushHistory();
        const now = new Date().toISOString();
        set((state) => ({
          nodes: state.nodes.map((node) =>
            node.id === id
              ? withStatus({ ...node, updatedAt: now }, nextTaskStatus(node.status))
              : node,
          ),
        }));
      },

      cycleNodePriority: (id) => {
        get().pushHistory();
        const now = new Date().toISOString();
        const order: TaskPriority[] = ['low', 'medium', 'high'];
        set((state) => ({
          nodes: state.nodes.map((node) => {
            if (node.id !== id) return node;
            const cur = node.priority ?? 'medium';
            const next = order[(order.indexOf(cur) + 1) % order.length];
            return { ...node, priority: next, updatedAt: now };
          }),
        }));
      },

      addEdge: (source, target, type, label) => {
        if (source === target) return;
        const state = get();
        const exists = state.edges.some(
          (e) =>
            e.type === type &&
            ((e.source === source && e.target === target) ||
              (type === 'reference' && e.source === target && e.target === source)),
        );
        if (exists) return;

        get().pushHistory();
        const newEdge: GraphEdge = {
          id: makeId('edge'),
          source,
          target,
          type,
          label: label?.trim() || undefined,
        };
        set({ edges: [...get().edges, newEdge] });
      },

      updateEdge: (id, patch) => {
        get().pushHistoryOnce(`edge:${id}:${Object.keys(patch).join(',')}`);
        set((state) => ({
          edges: state.edges.map((e) => (e.id === id ? { ...e, ...patch } : e)),
        }));
      },

      deleteEdge: (id) => {
        get().pushHistory();
        set((state) => ({
          edges: state.edges.filter((e) => e.id !== id),
        }));
      },

      startConnecting: (fromId, type) => {
        set({ connectingFromId: fromId, pendingEdgeType: type });
      },

      cancelConnecting: () => {
        set({ connectingFromId: null });
      },

      completeConnecting: (targetId) => {
        const { connectingFromId, pendingEdgeType, addEdge } = get();
        if (connectingFromId && connectingFromId !== targetId) {
          addEdge(connectingFromId, targetId, pendingEdgeType);
        }
        set({ connectingFromId: null });
      },

      addCategory: (name, color) => {
        const trimmed = name.trim();
        if (!trimmed) return;
        const state = get();
        if (state.categories.some((c) => c.name.toLowerCase() === trimmed.toLowerCase())) {
          return;
        }
        get().pushHistory();
        const now = new Date().toISOString();
        const hasCatNode = state.nodes.some(
          (n) => n.type === 'category' && n.title.toLowerCase() === trimmed.toLowerCase(),
        );
        const newCatNode: GraphNode | null = hasCatNode
          ? null
          : {
              id: makeId('cat'),
              title: trimmed,
              type: 'category',
              category: trimmed,
              color,
              status: 'in_progress',
              position: [
                Number(((Math.random() - 0.5) * 16).toFixed(2)),
                4,
                state.viewMode === '2d' ? 0 : Number(((Math.random() - 0.5) * 16).toFixed(2)),
              ],
              notes: '',
              createdAt: now,
              updatedAt: now,
            };
        set((s) => ({
          categories: [...s.categories, { name: trimmed, color }],
          nodes: newCatNode ? [...s.nodes, newCatNode] : s.nodes,
        }));
      },

      updateCategoryColor: (name, color, record = true) => {
        if (record) get().pushHistoryOnce(`catcolor:${name}`);
        set((state) => {
          const prevCat = state.categories.find((c) => c.name === name);
          const prevColor = prevCat?.color;
          return {
            categories: state.categories.map((c) =>
              c.name === name ? { ...c, color } : c,
            ),
            nodes: state.nodes.map((n) =>
              n.category === name && (!prevColor || n.color === prevColor)
                ? { ...n, color }
                : n,
            ),
          };
        });
      },

      renameCategory: (oldName, newName, record = true) => {
        const trimmed = newName.trim();
        if (!trimmed || trimmed === oldName) return;
        const state = get();
        if (state.categories.some((c) => c.name.toLowerCase() === trimmed.toLowerCase())) {
          return;
        }
        if (record) get().pushHistory();
        set((s) => ({
          categories: s.categories.map((c) =>
            c.name === oldName ? { ...c, name: trimmed } : c,
          ),
          categoryFilter: s.categoryFilter === oldName ? trimmed : s.categoryFilter,
          nodes: s.nodes.map((n) => {
            if (n.category !== oldName) return n;
            return {
              ...n,
              category: trimmed,
              title: n.type === 'category' ? trimmed : n.title,
            };
          }),
        }));
      },

      deleteCategory: (name) => {
        const state = get();
        if (state.categories.length <= 1) return;
        get().pushHistory();
        const remaining = state.categories.filter((c) => c.name !== name);
        const fallback = remaining[0];
        // The category's own hub card goes with it; its cards move to the first category.
        const hubs = new Set(
          state.nodes.filter((n) => n.type === 'category' && n.category === name).map((n) => n.id),
        );
        set({
          categories: remaining,
          categoryFilter: state.categoryFilter === name ? null : state.categoryFilter,
          nodes: state.nodes
            .filter((n) => !hubs.has(n.id))
            .map((n) =>
              n.category === name ? { ...n, category: fallback.name, color: fallback.color } : n,
            ),
          edges: state.edges.filter((e) => !hubs.has(e.source) && !hubs.has(e.target)),
          selectedNodeId: null,
          selectedNodeIds: [],
          inspectorNodeId: null,
          isolatedRootId: null,
        });
      },

      setViewMode: (mode) => {
        set({
          viewMode: mode,
          cameraTarget: mode === '2d' ? DEFAULT_2D_CAMERA : DEFAULT_3D_CAMERA,
        });
      },

      setCameraTarget: (target) => set({ cameraTarget: target }),
      setZoomRatio: (ratio) => set({ zoomRatio: ratio }),
      requestZoomRatio: (ratio) => set({ requestedZoomRatio: ratio }),

      fitAllToView: () => {
        const { nodes, viewMode } = get();
        if (nodes.length === 0) {
          get().resetCamera();
          return;
        }

        let minX = Infinity;
        let maxX = -Infinity;
        let minY = Infinity;
        let maxY = -Infinity;
        let minZ = Infinity;
        let maxZ = -Infinity;

        for (const n of nodes) {
          if (n.position[0] < minX) minX = n.position[0];
          if (n.position[0] > maxX) maxX = n.position[0];
          if (n.position[1] < minY) minY = n.position[1];
          if (n.position[1] > maxY) maxY = n.position[1];
          const z = viewMode === '2d' ? 0 : n.position[2];
          if (z < minZ) minZ = z;
          if (z > maxZ) maxZ = z;
        }

        const cx = (minX + maxX) / 2;
        const cy = (minY + maxY) / 2;
        const cz = (minZ + maxZ) / 2;

        const spanX = Math.max(8, maxX - minX + 6);
        const spanY = Math.max(6, maxY - minY + 5);
        const spanZ = Math.max(6, maxZ - minZ + 6);

        if (viewMode === '2d') {
          const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
          const vh = typeof window !== 'undefined' ? window.innerHeight : 800;
          const fitZoom = Math.min((vw * 0.72) / spanX, (vh * 0.68) / spanY);
          const clampedZoom = Math.max(5, Math.min(48, Number(fitZoom.toFixed(1))));
          set({
            cameraTarget: {
              position: [cx, cy, 40],
              lookAt: [cx, cy, 0],
              zoom: clampedZoom,
            },
          });
          return;
        }

        const radius = Math.sqrt(spanX * spanX + spanY * spanY + spanZ * spanZ) * 0.5;
        const dist = Math.max(24, Math.min(115, radius / Math.tan((23 * Math.PI) / 180) * 1.05));
        set({
          cameraTarget: {
            position: [
              Number(cx.toFixed(2)),
              Number((cy + dist * 0.34).toFixed(2)),
              Number((cz + dist * 0.94).toFixed(2)),
            ],
            lookAt: [Number(cx.toFixed(2)), Number(cy.toFixed(2)), Number(cz.toFixed(2))],
          },
        });
      },

      focusNode: (id, openPanel = false) => {
        const state = get();
        const node = state.nodes.find((n) => n.id === id);
        if (!node) return;
        const [x, y, z] = node.position;
        const effectiveZ = state.viewMode === '2d' ? 0 : z;
        const target: CameraTarget =
          state.viewMode === '2d'
            ? { position: [x, y, 25], lookAt: [x, y, 0] }
            : { position: [x + 4, y + 3.5, effectiveZ + 14], lookAt: [x, y, effectiveZ] };

        set({
          selectedNodeId: id,
          selectedNodeIds: [id],
          inspectorNodeId: openPanel ? id : state.inspectorNodeId,
          cameraTarget: target,
        });
      },

      resetCamera: () => {
        const { viewMode } = get();
        set({
          cameraTarget: viewMode === '2d' ? DEFAULT_2D_CAMERA : DEFAULT_3D_CAMERA,
        });
      },

      setSearchQuery: (q) => set({ searchQuery: q }),
      setCategoryFilter: (cat) => set({ categoryFilter: cat }),
      setStatusFilter: (status) => set({ statusFilter: status }),
      setPriorityFilter: (priority) => set({ priorityFilter: priority }),
      setDueFilter: (due) => set({ dueFilter: due }),

      runAutoLayout: () => {
        get().pushHistory();
        const { nodes, edges, viewMode } = get();
        const positions = computeForceLayout(nodes, edges, viewMode);
        const now = new Date().toISOString();
        set({
          nodes: nodes.map((n) => ({
            ...n,
            position: positions.get(n.id) ?? n.position,
            updatedAt: now,
          })),
        });
      },

      arrangeByPriority: () => {
        get().pushHistory();
        const { nodes, viewMode } = get();
        const rank: Record<TaskPriority, number> = {
          high: 0,
          medium: 1,
          low: 2,
        };
        const catNodes = nodes.filter((n) => n.type === 'category');
        const otherNodes = nodes.filter((n) => n.type !== 'category');

        const updatedPositions = new Map<string, [number, number, number]>();
        const colSpacing = 13;
        const startX = -((catNodes.length - 1) * colSpacing) / 2;

        catNodes.forEach((cat, idx) => {
          const cx = Number((startX + idx * colSpacing).toFixed(2));
          updatedPositions.set(cat.id, [cx, 6, 0]);

          const children = otherNodes
            .filter((n) => n.category === cat.category)
            .sort((a, b) => rank[a.priority ?? 'medium'] - rank[b.priority ?? 'medium']);

          children.forEach((child, cIdx) => {
            const cy = Number((2.2 - cIdx * 3.1).toFixed(2));
            const cz = viewMode === '2d' ? 0 : Number(((cIdx % 2 === 0 ? 1 : -1) * 1.2).toFixed(2));
            updatedPositions.set(child.id, [cx, cy, cz]);
          });
        });

        const now = new Date().toISOString();
        set({
          nodes: nodes.map((n) => ({
            ...n,
            position: updatedPositions.get(n.id) ?? n.position,
            updatedAt: now,
          })),
        });
      },

      importGraph: (data) => {
        if (!Array.isArray(data.nodes) || !Array.isArray(data.edges)) return;
        get().pushHistory();
        set({
          nodes: data.nodes,
          edges: data.edges,
          categories:
            Array.isArray(data.categories) && data.categories.length > 0
              ? data.categories
              : DEFAULT_CATEGORIES,
          selectedNodeId: null,
          selectedNodeIds: [],
          inspectorNodeId: null,
          hoveredNodeId: null,
          connectingFromId: null,
          isolatedRootId: null,
        });
      },

      // Restoring a full backup only ever adds boards, so nothing existing is lost.
      importBoards: (boards) => {
        const valid = boards.filter(
          (b) => b && Array.isArray(b.nodes) && Array.isArray(b.edges),
        );
        if (valid.length === 0) return;
        const taken = new Set(get().workspaces.map((w) => w.name));
        const added = valid.map((b) => {
          const base = String(b.name || 'Board');
          let name = base;
          for (let i = 2; taken.has(name); i += 1) name = `${base} (${i})`;
          taken.add(name);
          return {
            id: makeId('ws'),
            name,
            nodes: b.nodes,
            edges: b.edges,
            categories: b.categories?.length ? b.categories : DEFAULT_CATEGORIES,
          };
        });
        set((s) => ({ workspaces: [...s.workspaces, ...added] }));
        get().switchWorkspace(added[0].id);
      },

      importMarkdown: (markdown, fallbackName) => {
        const board = markdownToBoard(markdown, fallbackName);
        if (!board) return false;
        const positions = computeForceLayout(board.nodes, board.edges, get().viewMode);
        board.nodes = board.nodes.map((n) => ({ ...n, position: positions.get(n.id) ?? n.position }));
        get().importBoards([board]);
        get().fitAllToView();
        return true;
      },

      resetToSeed: () => {
        get().pushHistory();
        set({
          nodes: SEED_NODES,
          edges: SEED_EDGES,
          categories: DEFAULT_CATEGORIES,
          selectedNodeId: null,
          selectedNodeIds: [],
          inspectorNodeId: null,
          hoveredNodeId: null,
          searchQuery: '',
          categoryFilter: null,
          statusFilter: null,
          priorityFilter: null,
          dueFilter: 'all',
          isolatedRootId: null,
          tourIndex: null,
          connectingFromId: null,
          cameraTarget: get().viewMode === '2d' ? DEFAULT_2D_CAMERA : DEFAULT_3D_CAMERA,
        });
      },
    }),
    {
      name: 'spatial-knowledge-graph-v1',
      partialize: (state) => ({
        nodes: state.nodes,
        edges: state.edges,
        categories: state.categories,
        workspaces: state.workspaces,
        activeWorkspaceId: state.activeWorkspaceId,
        viewMode: state.viewMode,
        language: state.language,
        aiAbout: state.aiAbout,
      }),
    },
  ),
);
