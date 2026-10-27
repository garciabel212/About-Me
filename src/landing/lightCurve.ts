// The light path's geometry and progress (named apart from LightPath.tsx: Windows paths ignore case).
export interface Node {
  x: number;
  y: number;
  /** A scene's exit: where the light leaves for the next stop. */
  exit?: boolean;
}

export interface Sample {
  x: number;
  y: number;
  len: number;
}

const f = (n: number) => n.toFixed(1);

/** Control points for the segment a to b: vertical tangents at both ends. */
function controls(a: Node, b: Node): [Node, Node] {
  const d = (b.y - a.y) / 2;
  return [{ x: a.x, y: a.y + d }, { x: b.x, y: b.y - d }];
}

function cubic(a: Node, c1: Node, c2: Node, b: Node, t: number): Node {
  const u = 1 - t;
  const w0 = u * u * u;
  const w1 = 3 * u * u * t;
  const w2 = 3 * u * t * t;
  const w3 = t * t * t;
  return { x: w0 * a.x + w1 * c1.x + w2 * c2.x + w3 * b.x, y: w0 * a.y + w1 * c1.y + w2 * c2.y + w3 * b.y };
}

/** One smooth S-curve through the nodes, top to bottom. */
export function pathD(nodes: Node[]): string {
  if (nodes.length < 2) return '';
  let d = `M${f(nodes[0].x)} ${f(nodes[0].y)}`;
  for (let i = 0; i + 1 < nodes.length; i += 1) {
    const [c1, c2] = controls(nodes[i], nodes[i + 1]);
    d += `C${f(c1.x)} ${f(c1.y)} ${f(c2.x)} ${f(c2.y)} ${f(nodes[i + 1].x)} ${f(nodes[i + 1].y)}`;
  }
  return d;
}

/** The path as points with running length, for finding how much is drawn at a given height. */
export function samplePath(nodes: Node[], steps = 32): Sample[] {
  if (nodes.length === 0) return [];
  const out: Sample[] = [{ ...nodes[0], len: 0 }];
  for (let i = 0; i + 1 < nodes.length; i += 1) {
    const [c1, c2] = controls(nodes[i], nodes[i + 1]);
    for (let s = 1; s <= steps; s += 1) {
      const p = cubic(nodes[i], c1, c2, nodes[i + 1], s / steps);
      const prev = out[out.length - 1];
      out.push({ ...p, len: prev.len + Math.hypot(p.x - prev.x, p.y - prev.y) });
    }
  }
  return out;
}

/** The point a share of the way along the path, by length (0 = start, 1 = end). */
export function pointAt(samples: Sample[], fraction: number): Node {
  if (samples.length === 0) return { x: 0, y: 0 };
  const total = samples[samples.length - 1].len;
  const want = Math.min(1, Math.max(0, fraction)) * total;
  const i = samples.findIndex((s) => s.len >= want);
  if (i <= 0) return { x: samples[0].x, y: samples[0].y };
  const a = samples[i - 1];
  const b = samples[i];
  const t = b.len === a.len ? 1 : (want - a.len) / (b.len - a.len);
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}
