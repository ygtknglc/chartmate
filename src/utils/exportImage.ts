import { GraphEdge, GraphNode } from '../types/graph';

// The cards are HTML on top of WebGL, so a canvas screenshot would miss them.
// The picture is drawn from the data instead, using each card's x/y position.
export function renderBoardImage(title: string, nodes: GraphNode[], edges: GraphEdge[]): Promise<Blob | null> {
  if (nodes.length === 0) return Promise.resolve(null);
  const UNIT_X = 46;
  const UNIT_Y = 56;
  const PAD = 140;
  const xs = nodes.map((n) => n.position[0]);
  const ys = nodes.map((n) => n.position[1]);
  const [minX, maxX, minY, maxY] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const width = Math.max(800, Math.round((maxX - minX) * UNIT_X + PAD * 2));
  const height = Math.max(500, Math.round((maxY - minY) * UNIT_Y + PAD * 2));
  const scale = Math.min(2, 6000 / Math.max(width, height));

  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) return Promise.resolve(null);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#090b12';
  ctx.fillRect(0, 0, width, height);

  const offsetX = (width - (maxX - minX) * UNIT_X) / 2;
  const offsetY = (height - (maxY - minY) * UNIT_Y) / 2;
  const at = (n: GraphNode): [number, number] => [
    (n.position[0] - minX) * UNIT_X + offsetX,
    (maxY - n.position[1]) * UNIT_Y + offsetY,
  ];
  const byId = new Map(nodes.map((n) => [n.id, n]));

  for (const e of edges) {
    const a = byId.get(e.source);
    const b = byId.get(e.target);
    if (!a || !b) continue;
    ctx.beginPath();
    ctx.setLineDash(e.type === 'reference' ? [5, 5] : []);
    ctx.strokeStyle = e.type === 'reference' ? '#64748b' : a.color;
    ctx.globalAlpha = 0.6;
    ctx.lineWidth = 1.5;
    ctx.moveTo(...at(a));
    ctx.lineTo(...at(b));
    ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';

  for (const n of nodes) {
    const [x, y] = at(n);
    const isCategory = n.type === 'category';
    ctx.font = `${isCategory ? 'bold 15px' : '13px'} -apple-system, system-ui, sans-serif`;
    let label = n.title;
    while (label.length > 3 && ctx.measureText(label).width > 200) label = `${label.slice(0, -2)}…`;
    const w = Math.max(110, ctx.measureText(label).width + 30);
    const h = isCategory ? 40 : 32;
    ctx.fillStyle = '#131722';
    ctx.strokeStyle = isCategory ? n.color : '#ffffff22';
    ctx.beginPath();
    ctx.rect(x - w / 2, y - h / 2, w, h);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = n.color;
    ctx.fillRect(x - w / 2, y - h / 2, 4, h);
    ctx.fillStyle = n.status === 'done' ? '#64748b' : '#f1f5f9';
    ctx.fillText(label, x + 2, y);
    if (n.status === 'done') ctx.fillRect(x + 2 - ctx.measureText(label).width / 2, y, ctx.measureText(label).width, 1);
  }

  ctx.textAlign = 'left';
  ctx.fillStyle = '#94a3b8';
  ctx.font = '12px -apple-system, system-ui, sans-serif';
  ctx.fillText(`${title} · ChartMate`, 20, height - 20);
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
}
