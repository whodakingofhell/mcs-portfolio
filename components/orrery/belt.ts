/** The asteroid belt up close: three lumps of rock made in code, drawn many times, each on its own orbit and turning around its own axis. */
import { base, pits } from "./shaders";

type V = readonly [number, number, number];
type Program = { p: WebGLProgram; u: Record<string, WebGLUniformLocation> };

const vert = `#version 300 es
precision highp float;
in vec3 a, n; in vec4 at, turn, kind; uniform mat4 uView; out vec3 q, m, w; flat out vec4 way, one; flat out float size;
vec3 spin(vec4 k, vec3 v){ return v + 2. * cross(k.xyz, cross(k.xyz, v) + k.w * v); }
void main(){ q = a; m = n; way = turn; one = kind; size = at.w; w = at.xyz + spin(turn, a) * at.w; gl_Position = uView * vec4(w, 1.); }`;

const frag = `#version 300 es
precision highp float;
in vec3 q, m, w; flat in vec4 way, one; flat in float size; out vec4 o;
uniform vec3 uCam, uSun; uniform vec4 uBall[10]; uniform float uGain, uPix;
${base}
${pits}
vec3 back(vec4 k, vec3 v){ return v + 2. * cross(-k.xyz, cross(-k.xyz, v) + k.w * v); }
void main(){
  vec3 v = w - uCam; float far = length(v), seen = 1.; vec3 d = v / far;
  for (int i = 0; i < 10; i++) { vec3 c = uBall[i].xyz - uCam; float r = uBall[i].w, b = dot(c, d), e = sqrt(max(0., dot(c, c) - b * b)); if (r > 0. && b > 0. && b - sqrt(max(0., r * r - e * e)) < far) seen *= smoothstep(r * .997, r * 1.003, e); }
  if (seen <= 0.) discard;
  // the rest happens in the rock's own space
  vec3 s = back(way, uSun), e = back(way, -d), g = normalize(m), n = g, x = q * 5. + one.x * 40.; float foot = uPix * far / size, near = smoothstep(.09, .02, foot);
  float a = vn(x), grain = .5, lit = 1.;
  if (near > 0.) {
    float f = min(1., .08 / foot), h = a * .6 + vn(x * 3.1) * .28 + f * vn(x * 9.) * .12; vec2 k = vec2(.12, 0.);
    vec3 up = vec3(vn(x + k.xyy) * .6 + vn((x + k.xyy) * 3.1) * .28 + f * vn((x + k.xyy) * 9.) * .12, vn(x + k.yxy) * .6 + vn((x + k.yxy) * 3.1) * .28 + f * vn((x + k.yxy) * 9.) * .12, vn(x + k.yyx) * .6 + vn((x + k.yyx) * 3.1) * .28 + f * vn((x + k.yyx) * 9.) * .12) - h;
    n = normalize(g - (up - g * dot(up, g)) * 2.6 * near); grain = h;
    vec3 r = normalize(q), t = s - r * dot(s, r); float z = dot(g, s);
    vec4 c = pits(r, normalize(t + 1e-4), max(z, .02) / sqrt(max(.02, 1. - z * z)), foot, .8, 3.2, 6); n = normalize(n - c.xyz * .8 * near); lit = mix(1., c.w, near);
  }
  float l = max(0., dot(n, s)), u = max(.1, dot(n, e)), day = 2. * l / (l + u) * smoothstep(-.03, .05, dot(g, s)) * lit;
  vec3 dust = mix(mix(vec3(.115, .108, .10), vec3(.20, .155, .115), one.y), vec3(.24, .215, .18), one.z * .55) * (.62 + .76 * grain);
  vec3 c = dust * day * 1.25; c = 1. - exp(-c * 1.55 * uGain); c = pow(c, vec3(1. / 2.2));
  float al = one.w * seen; o = vec4(c * al, al);
}`;

/** Round grid of 1,280 triangles, pushed and dented into a rock. */
const lump = (rnd: () => number) => {
  const t = (1 + Math.sqrt(5)) / 2, P: number[][] = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]];
  let I = [0, 11, 5, 0, 5, 1, 0, 1, 7, 0, 7, 10, 0, 10, 11, 1, 5, 9, 5, 11, 4, 11, 10, 2, 10, 7, 6, 7, 1, 8, 3, 9, 4, 3, 4, 2, 3, 2, 6, 3, 6, 8, 3, 8, 9, 4, 9, 5, 2, 4, 11, 6, 2, 10, 8, 6, 7, 9, 8, 1];
  for (let k = 0; k < 3; k++) {
    const mid = new Map<number, number>(), J: number[] = [];
    const half = (a: number, b: number) => { const key = Math.min(a, b) * 4096 + Math.max(a, b); let i = mid.get(key); if (i === undefined) { i = P.push(P[a].map((v, q) => (v + P[b][q]) / 2)) - 1; mid.set(key, i); } return i; };
    for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [I[i], I[i + 1], I[i + 2]], ab = half(a, b), bc = half(b, c), ca = half(c, a); J.push(a, ab, ca, b, bc, ab, c, ca, bc, ab, bc, ca); }
    I = J;
    P.forEach((v) => { const l = Math.hypot(...v); v.forEach((x, q) => { v[q] = x / l; }); });
  }
  const way = () => { const z = rnd() * 2 - 1, a = rnd() * 6.2832, r = Math.sqrt(1 - z * z); return [r * Math.cos(a), r * Math.sin(a), z]; };
  // broad swells give the potato, flat cuts are where a piece broke off, dents are old hits
  const swell = Array.from({ length: 9 }, (_, i) => ({ d: way(), f: 1.4 + i * 0.36, p: rnd() * 6.2832, a: 0.15 / (1 + i * 0.6) }));
  const cut = Array.from({ length: 5 }, () => ({ d: way(), h: 0.74 + rnd() * 0.2 })), dent = Array.from({ length: 9 }, (_, i) => ({ d: way(), r: i < 2 ? 0.5 + rnd() * 0.18 : 0.24 + rnd() * 0.2 }));
  const wide = [1, 0.66 + rnd() * 0.18, 0.56 + rnd() * 0.16];
  const dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const V = P.map((v) => {
    let r = 1;
    for (const s of swell) r += s.a * Math.sin(dot(v, s.d) * s.f * 2.2 + s.p);
    for (const c of cut) { const k = dot(v, c.d); if (k > 0.35) { const e = c.h / k, d = r - e, w = Math.min(1, Math.max(0, d / 0.16)); r -= Math.max(0, d) * 0.75 * w * (2 - w); }; }
    for (const c of dent) { const k = Math.acos(Math.min(1, dot(v, c.d))) / c.r; if (k < 1) r -= c.r * 0.26 * (1 - k * k) ** 2; }
    return v.map((x, q) => x * r * wide[q]);
  });
  const N = V.map(() => [0, 0, 0]);
  for (let i = 0; i < I.length; i += 3) {
    const [a, b, c] = [V[I[i]], V[I[i + 1]], V[I[i + 2]]], e = b.map((x, q) => x - a[q]), f = c.map((x, q) => x - a[q]), n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
    for (let k = 0; k < 3; k++) for (let q = 0; q < 3; q++) N[I[i + k]][q] += n[q];
  }
  return { data: new Float32Array(V.flatMap((v, i) => { const l = Math.hypot(...N[i]); return [...v, ...N[i].map((x) => x / l)]; })), faces: new Uint16Array(I) };
};

export function makeBelt(gl: WebGL2RenderingContext, link: (v: string, f: string, names?: readonly string[]) => Program, count: number) {
  const { p, u } = link(vert, frag, ["a", "n", "at", "turn", "kind"]);
  let seed = 4021;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const STEP = 12, room = new Float32Array(count * STEP), list = gl.createBuffer()!;
  gl.bindBuffer(gl.ARRAY_BUFFER, list);
  gl.bufferData(gl.ARRAY_BUFFER, room.byteLength, gl.DYNAMIC_DRAW);
  const shapes = [0, 1, 2].map(() => {
    const { data, faces } = lump(rnd), va = gl.createVertexArray()!;
    gl.bindVertexArray(va);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    for (const i of [0, 1]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 24, i * 12); }
    for (const i of [2, 3, 4]) { gl.enableVertexAttribArray(i); gl.vertexAttribDivisor(i, 1); }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, faces, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    return { va, n: faces.length };
  });
  const rocks = Array.from({ length: count }, () => {
    const g = (rnd() + rnd() + rnd()) / 3 - 0.5, z = rnd() * 2 - 1, a = rnd() * 6.2832, q = Math.sqrt(1 - z * z), size = Math.min(0.05, 0.0046 * Math.pow(1 - rnd() * 0.995, -0.48)); // many small, few large, as real belts are
    return { th: rnd() * 6.2832, r: 3.15 + g * 0.8, y: (rnd() + rnd() - 1) * 0.13, tip: rnd() * 6.2832, axis: [q * Math.cos(a), z, q * Math.sin(a)] as V, size, rate: (rnd() - 0.5) * Math.min(0.9, 0.004 / size), look: [rnd(), rnd() ** 2, rnd()] as V };
  });
  const soft = (a: number, b: number, x: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
  type Shot = { view: Float32Array; cam: V; balls: Float32Array; sun: V; time: number; gain: number; tall: boolean; lens: number; height: number };
  /** Draws every rock that is big enough on screen to have a shape. Needs the depth buffer; `lens` is half the height of the picture at distance 1. */
  const draw = ({ view: m, cam, balls, sun, time, gain, tall, lens, height }: Shot) => {
    const bins: number[][] = [[], [], []], close = height / (2 * lens);
    rocks.forEach((k, i) => {
      const t = k.th + time * 0.045 * Math.pow(k.r / 3, -1.5), r = k.r * (tall ? 0.6 : 1), x = Math.cos(t) * r, y = k.y + 0.05 * Math.sin(t * 2 + k.tip), z = Math.sin(t) * r, size = k.size * (tall ? 0.8 : 1);
      const w = m[3] * x + m[7] * y + m[11] * z + m[15];
      if (w < size * 2) return;
      const sx = (m[0] * x + m[4] * y + m[8] * z + m[12]) / w, sy = (m[1] * x + m[5] * y + m[9] * z + m[13]) / w, wide = (size / w) * close, edge = 1.05 + wide / 200;
      if (wide < 0.9 || Math.abs(sx) > edge || Math.abs(sy) > edge) return;
      // none in front of the words, and none so close that it would be a wall
      const words = tall ? soft(0.08, -0.08, sy) : soft(0.12, -0.06, sx) * soft(0.34, 0.12, sy), show = (1 - words) * soft(0.9, 1.6, wide) * soft(0.075, 0.05, wide / height);
      if (show <= 0.01) return;
      const h = (k.tip + time * k.rate) / 2, s = Math.sin(h);
      bins[i % 3].push(x, y, z, size, k.axis[0] * s, k.axis[1] * s, k.axis[2] * s, Math.cos(h), k.look[0], k.look[1], k.look[2], show);
    });
    const all = bins.flat();
    if (!all.length) return;
    room.set(all);
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.enable(gl.CULL_FACE);
    gl.useProgram(p);
    gl.uniformMatrix4fv(u.uView, false, m);
    gl.uniform3f(u.uCam, ...cam); gl.uniform3f(u.uSun, ...sun);
    gl.uniform4fv(u["uBall[0]"], balls);
    gl.uniform1f(u.uGain, gain); gl.uniform1f(u.uPix, 1 / close);
    gl.bindBuffer(gl.ARRAY_BUFFER, list);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, room, 0, all.length);
    let from = 0;
    bins.forEach((b, i) => {
      if (!b.length) return;
      gl.bindVertexArray(shapes[i].va);
      gl.bindBuffer(gl.ARRAY_BUFFER, list);
      for (const q of [2, 3, 4]) gl.vertexAttribPointer(q, 4, gl.FLOAT, false, STEP * 4, from * 4 + (q - 2) * 16);
      gl.drawElementsInstanced(gl.TRIANGLES, shapes[i].n, gl.UNSIGNED_SHORT, 0, b.length / STEP);
      from += b.length;
    });
    gl.bindVertexArray(null);
    gl.disable(gl.CULL_FACE); gl.disable(gl.DEPTH_TEST);
  };
  return { draw };
}
