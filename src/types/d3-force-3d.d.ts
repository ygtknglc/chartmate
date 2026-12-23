declare module 'd3-force-3d' {
  export interface SimulationNodeDatum3D {
    index?: number;
    x?: number;
    y?: number;
    z?: number;
    vx?: number;
    vy?: number;
    vz?: number;
    fx?: number | null;
    fy?: number | null;
    fz?: number | null;
  }

  export interface SimulationLinkDatum3D<NodeDatum extends SimulationNodeDatum3D> {
    source: NodeDatum | string | number;
    target: NodeDatum | string | number;
    index?: number;
  }

  export interface Force3D<NodeDatum extends SimulationNodeDatum3D> {
    (alpha: number): void;
    initialize?: (nodes: NodeDatum[], random: () => number) => void;
  }

  export interface ForceLink3D<
    NodeDatum extends SimulationNodeDatum3D,
    LinkDatum extends SimulationLinkDatum3D<NodeDatum>,
  > extends Force3D<NodeDatum> {
    links(): LinkDatum[];
    links(links: LinkDatum[]): this;
    id(): (node: NodeDatum, i: number, nodesData: NodeDatum[]) => string | number;
    id(id: (node: NodeDatum, i: number, nodesData: NodeDatum[]) => string | number): this;
    distance(): (link: LinkDatum, i: number, links: LinkDatum[]) => number;
    distance(distance: number | ((link: LinkDatum, i: number, links: LinkDatum[]) => number)): this;
    strength(): (link: LinkDatum, i: number, links: LinkDatum[]) => number;
    strength(strength: number | ((link: LinkDatum, i: number, links: LinkDatum[]) => number)): this;
  }

  export interface ForceManyBody3D<NodeDatum extends SimulationNodeDatum3D> extends Force3D<NodeDatum> {
    strength(): (d: NodeDatum, i: number, data: NodeDatum[]) => number;
    strength(strength: number | ((d: NodeDatum, i: number, data: NodeDatum[]) => number)): this;
    distanceMin(): number;
    distanceMin(distance: number): this;
    distanceMax(): number;
    distanceMax(distance: number): this;
  }

  export interface ForceCenter3D<NodeDatum extends SimulationNodeDatum3D> extends Force3D<NodeDatum> {
    x(): number;
    x(x: number): this;
    y(): number;
    y(y: number): this;
    z(): number;
    z(z: number): this;
    strength(): number;
    strength(strength: number): this;
  }

  export interface ForceCollide3D<NodeDatum extends SimulationNodeDatum3D> extends Force3D<NodeDatum> {
    radius(): (node: NodeDatum, i: number, nodesData: NodeDatum[]) => number;
    radius(radius: number | ((node: NodeDatum, i: number, nodesData: NodeDatum[]) => number)): this;
    strength(): number;
    strength(strength: number): this;
  }

  export interface Simulation3D<
    NodeDatum extends SimulationNodeDatum3D,
    LinkDatum extends SimulationLinkDatum3D<NodeDatum>,
  > {
    nodes(): NodeDatum[];
    nodes(nodesData: NodeDatum[]): this;
    force(name: string): Force3D<NodeDatum> | undefined;
    force(name: string, force: Force3D<NodeDatum> | null): this;
    numDimensions(): number;
    numDimensions(dimensions: 1 | 2 | 3): this;
    alpha(): number;
    alpha(alpha: number): this;
    alphaMin(): number;
    alphaMin(min: number): this;
    alphaDecay(): number;
    alphaDecay(decay: number): this;
    tick(iterations?: number): this;
    stop(): this;
  }

  export function forceSimulation<
    NodeDatum extends SimulationNodeDatum3D = SimulationNodeDatum3D,
    LinkDatum extends SimulationLinkDatum3D<NodeDatum> = SimulationLinkDatum3D<NodeDatum>,
  >(nodes?: NodeDatum[], numDimensions?: 1 | 2 | 3): Simulation3D<NodeDatum, LinkDatum>;

  export function forceLink<
    NodeDatum extends SimulationNodeDatum3D = SimulationNodeDatum3D,
    LinkDatum extends SimulationLinkDatum3D<NodeDatum> = SimulationLinkDatum3D<NodeDatum>,
  >(links?: LinkDatum[]): ForceLink3D<NodeDatum, LinkDatum>;

  export function forceManyBody<
    NodeDatum extends SimulationNodeDatum3D = SimulationNodeDatum3D,
  >(): ForceManyBody3D<NodeDatum>;

  export function forceCenter<
    NodeDatum extends SimulationNodeDatum3D = SimulationNodeDatum3D,
  >(x?: number, y?: number, z?: number): ForceCenter3D<NodeDatum>;

  export function forceCollide<
    NodeDatum extends SimulationNodeDatum3D = SimulationNodeDatum3D,
  >(radius?: number | ((node: NodeDatum, i: number, nodesData: NodeDatum[]) => number)): ForceCollide3D<NodeDatum>;
}
