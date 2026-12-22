/** The five-point star lantern (parol) used by the drag demo and the plain-text view. Pure maths, no DOM. */
type V3 = [number, number, number];
const R = 1, IN = 0.43, H = 0.34;
const ring = (r: number, deg: number): V3 => [r * Math.sin((deg * Math.PI) / 180), r * Math.cos((deg * Math.PI) / 180), 0];

export const verts: V3[] = [[0, 0, H], [0, 0, -H]];
for (let k = 0; k < 5; k++) verts.push(ring(R, 72 * k), ring(IN, 72 * k + 36));

export const edges: [number, number][] = [];
const faces: [number, number, number][] = [];
for (let k = 0; k < 5; k++) {
  const tip = 2 + 2 * k, a = 3 + 2 * k, b = 3 + 2 * ((k + 4) % 5);
  edges.push([tip, a], [tip, b]);
  for (const c of [0, 1]) {
    edges.push([c, tip], [c, a]);
    faces.push([c, tip, a], [c, b, tip]);
  }
}

/** Surface samples: x, y, z, then the face normal, then 1 for points on an edge. */
export function sample(perFace: number, perEdge: number) {
  const out: number[] = [];
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (const [i, j, k] of faces) {
    const [A, B, C] = [verts[i], verts[j], verts[k]];
    const u = B.map((v, n) => v - A[n]), w = C.map((v, n) => v - A[n]);
    let N = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    const l = Math.hypot(...N) * (N[2] * (i === 0 ? 1 : -1) < 0 ? -1 : 1);
    N = N.map((v) => v / l);
    for (let n = 0; n < perFace; n++) {
      let p = rnd(), q = rnd();
      if (p + q > 1) { p = 1 - p; q = 1 - q; }
      out.push(A[0] + u[0] * p + w[0] * q, A[1] + u[1] * p + w[1] * q, A[2] + u[2] * p + w[2] * q, N[0], N[1], N[2], 0);
    }
  }
  for (const [i, j] of edges) {
    for (let n = 0; n < perEdge; n++) {
      const t = n / perEdge;
      out.push(...verts[i].map((v, m) => v + (verts[j][m] - v) * t), 0, 0, 1, 1);
    }
  }
  return new Float32Array(out);
}

/** Turn by yaw then pitch. */
export function turn(x: number, y: number, z: number, cy: number, sy: number, cp: number, sp: number): V3 {
  const X = x * cy + z * sy, Z = -x * sy + z * cy;
  return [X, y * cp - Z * sp, y * sp + Z * cp];
}

const RAMP = " .:-=+*#%@";

/** One frame of the star as text. */
export function ascii(pts: Float32Array, cols: number, rows: number, yaw: number, pitch: number) {
  const depth = new Float32Array(cols * rows).fill(-9), ch = new Uint8Array(cols * rows);
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  for (let i = 0; i < pts.length; i += 7) {
    const [x, y, z] = turn(pts[i], pts[i + 1], pts[i + 2], cy, sy, cp, sp);
    const s = 3.4 / (3.4 - z);
    const c = Math.round(cols / 2 + x * s * rows * 0.94), r = Math.round(rows * 0.53 - y * s * rows * 0.47);
    if (c < 0 || r < 0 || c >= cols || r >= rows) continue;
    const at = r * cols + c, zz = z + pts[i + 6] * 0.03;
    if (zz <= depth[at]) continue;
    depth[at] = zz;
    const n = turn(pts[i + 3], pts[i + 4], pts[i + 5], cy, sy, cp, sp);
    const lit = pts[i + 6] ? 0.95 : 0.08 + 0.8 * Math.max(0, n[0] * -0.55 + n[1] * 0.5 + n[2] * 0.67);
    ch[at] = 1 + Math.min(8, Math.floor(lit * 9));
  }
  let s = "";
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) s += RAMP[ch[r * cols + c]];
    s += "\n";
  }
  return s;
}
