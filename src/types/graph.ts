export type NodeType = 'category' | 'project' | 'task' | 'note';
export type EdgeType = 'hierarchy' | 'reference';
export type TaskStatus = 'todo' | 'in_progress' | 'done';
export type TaskPriority = 'low' | 'medium' | 'high';
export type ViewMode = '3d' | '2d';
export type Language = 'tr' | 'en';
export type Repeat = 'daily' | 'weekly' | 'monthly';

export interface GraphNode {
  id: string;
  title: string;
  type: NodeType;
  category: string; // e.g., 'Projects', 'Learning', etc.
  color: string; // hex color
  status: TaskStatus;
  priority?: TaskPriority;
  position: [number, number, number]; // [x, y, z]
  notes: string; // markdown/plain text notes
  dueDate?: string; // ISO YYYY-MM-DD
  repeat?: Repeat;
  completions?: string[]; // local ISO days on which the card was finished
  createdAt: string;
  updatedAt: string;
}

export interface GraphEdge {
  id: string;
  source: string; // node id
  target: string; // node id
  type: EdgeType;
  label?: string;
}

export interface CameraTarget {
  position: [number, number, number];
  lookAt: [number, number, number];
  zoom?: number;
}

export interface CategoryMeta {
  name: string;
  color: string;
}

export interface WorkspaceBoard {
  id: string;
  name: string;
  nodes: GraphNode[];
  edges: GraphEdge[];
  categories: CategoryMeta[];
}
