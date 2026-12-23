import type { RefObject } from "react";

/** A small stage for machined parts: rings, links, blocks, balls and a disc, lit by two softboxes and by whatever glows. No library, no textures to load. */

export type V3 = readonly [number, number, number];
/** Three rows of four: turn, size and place. */
export type M = readonly number[];
export const I: M = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
export const mul = (a: M, b: M): M => {
  const o = new Array<number>(12);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) o[r * 4 + c] = a[r * 4] * b[c] + a[r * 4 + 1] * b[4 + c] + a[r * 4 + 2] * b[8 + c] + (c === 3 ? a[r * 4 + 3] : 0);
  return o;
};
export const move = (x: number, y = 0, z = 0): M => [1, 0, 0, x, 0, 1, 0, y, 0, 0, 1, z];
export const size = (x: number, y = x, z = x): M => [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0];
export const rx = (a: number): M => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, -s, 0, 0, s, c, 0]; };
export const ry = (a: number): M => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, s, 0, 0, 1, 0, 0, -s, 0, c, 0]; };
export const rz = (a: number): M => { const c = Math.cos(a), s = Math.sin(a); return [c, -s, 0, 0, s, c, 0, 0, 0, 0, 1, 0]; };
export const all = (...m: M[]) => m.reduce(mul);
export const spot = (m: M, [x, y, z]: V3 = [0, 0, 0]): V3 => [0, 4, 8].map((r) => m[r] * x + m[r + 1] * y + m[r + 2] * z + m[r + 3]) as unknown as V3;

export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const ease = (x: number, a = 0, b = 1) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
export const blend = (a: V3, b: V3, k: number): V3 => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];

type Look = { color: V3; /** own light */ lit?: V3; rough?: number; /** 0 metal, 1 the shine of a disc */ kind?: number };
export type Kit = {
  /** Width over height of the stage. */ wide: number;
  block: (m: M, l: Look, round?: number) => void;
  ball: (m: M, l: Look) => void;
  /** Part of a ring in the x-y plane: angles from and to, radius, half width and half depth. */
  arc: (m: M, l: Look, a: V3, half: readonly [number, number]) => void;
  /** Chain link along x. `cut` keeps one half: -1 or 1. */
  link: (m: M, l: Look, cut?: number) => void;
  disc: (m: M, l: Look) => void;
  /** Lettering lying in the plane of m, centred. */
  text: (m: M, s: string, light: V3) => void;
  glow: (p: V3, r: number, light: V3) => void;
  streak: (a: V3, b: V3, r: number, light: V3) => void;
  /** The one lamp that lights the parts. */
  lamp: (p: V3, light: V3) => void;
};
/** Draws one frame. `t` is time in seconds. */
export type Machine = { half: (wide: number) => readonly [number, number]; tilt?: readonly [number, number]; draw: (k: Kit, t: number, dt: number) => void };

const partVert = `#version 300 es
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN;
layout(location=2) in vec4 m0; layout(location=3) in vec4 m1; layout(location=4) in vec4 m2;
layout(location=5) in vec4 iC; layout(location=6) in vec4 iE; layout(location=7) in vec4 iA; layout(location=8) in vec2 iB;
uniform mat4 uVP; uniform highp int uMesh;
out vec3 P, N, C, E, L; out float R, K, cut;
void main(){
  vec3 p = aP, n = aN; cut = 1.;
  if (uMesh == 2) { // bend the bar into its arc
    float a = mix(iA.x, iA.y, p.x), r = iA.z + p.y * iB.x; vec2 u = vec2(cos(a), sin(a)), v = vec2(-u.y, u.x);
    L = vec3(a * iA.z, p.y * iB.x, p.z * iB.y);
    p = vec3(u * r, p.z * iB.y); n = vec3(u * n.y + v * n.x * sign(iA.y - iA.x), n.z);
  } else L = p;
  if (uMesh == 0) { vec3 q = p * iB.x; p = q + n * (1. - iB.x); L = p; } // rounded corners
  if (uMesh == 3 && iA.w != 0.) cut = p.x * iA.w;
  vec4 w = vec4(p, 1.); P = vec3(dot(m0, w), dot(m1, w), dot(m2, w));
  vec3 s = vec3(dot(vec3(m0.x, m1.x, m2.x), vec3(m0.x, m1.x, m2.x)), dot(vec3(m0.y, m1.y, m2.y), vec3(m0.y, m1.y, m2.y)), dot(vec3(m0.z, m1.z, m2.z), vec3(m0.z, m1.z, m2.z)));
  n /= max(s, 1e-6); N = vec3(dot(m0.xyz, n), dot(m1.xyz, n), dot(m2.xyz, n));
  C = iC.rgb; R = iC.a; E = iE.rgb; K = iE.a;
  gl_Position = uVP * vec4(P, 1.);
}`;
const partFrag = `#version 300 es
precision highp float;
in vec3 P, N, C, E, L; in float R, K, cut; out vec4 o;
uniform vec3 uEye, uTint, uLampAt, uLamp; uniform highp int uMesh;
float h(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
  return mix(mix(mix(h(i), h(i + vec3(1,0,0)), f.x), mix(h(i + vec3(0,1,0)), h(i + vec3(1,1,0)), f.x), f.y), mix(mix(h(i + vec3(0,0,1)), h(i + vec3(1,0,1)), f.x), mix(h(i + vec3(0,1,1)), h(i + vec3(1,1,1)), f.x), f.y), f.z); }
float box(vec3 d, vec3 at, vec2 s, float r){ vec3 f = normalize(at), x = normalize(cross(vec3(0,1,.01), f)), y = cross(f, x); float z = dot(d, f); if (z < .02) return 0.;
  vec2 q = abs(vec2(dot(d, x), dot(d, y)) / z) - s; float e = .03 + r * 1.1; return smoothstep(e, -e, q.x) * smoothstep(e, -e, q.y) / (1. + r * 2.2); }
// a dark studio: one long softbox above, a coloured one to the left, a thin cold edge behind on the right
vec3 studio(vec3 d, float r){ vec3 c = vec3(.012, .014, .018) + uTint * .035 * smoothstep(.3, -1., d.y);
  c += vec3(1., .97, .93) * 3.2 * box(d, vec3(.25, 1., .45), vec2(1.1, .16), r);
  c += uTint * 2.4 * box(d, vec3(-1., .15, .25), vec2(.12, 1.3), r);
  c += vec3(.72, .84, 1.) * 1.7 * box(d, vec3(1., .3, -.55), vec2(.07, 1.1), r);
  return c + vec3(.5) * box(d, vec3(.3, .2, 1.), vec2(.5, .05), r + .1) ; }
vec3 rainbow(float w){ vec3 x = (w - vec3(.65, .53, .44)) / vec3(.075, .06, .045); return exp(-x * x); }
void main(){
  if (cut < 0.) discard;
  vec3 n = normalize(N), v = normalize(uEye - P); if (dot(n, v) < 0.) n = -n;
  float grit = n3(L * vec3(9., 9., 9.)), sharp = 1. - smoothstep(.15, .7, length(fwidth(L)) * 60.), fine = mix(.5, n3(L * vec3(14., 170., 170.)), sharp), r = clamp(R + (grit - .5) * .22 + (fine - .5) * .12, .04, 1.);
  float groove = 0.;
  if (uMesh == 2) { float s = abs(fract(L.x * 7.) - .5); groove = smoothstep(.06, .02, s) * step(.2, abs(N.z)) * (.35 + .65 * sharp); } // engraved marks on the faces of a ring
  if (K < .5) n = normalize(n + sharp * (vec3(n3(L * 60.), n3(L * 60. + 9.), n3(L * 60. + 19.)) - .5) * .035);
  vec3 q = reflect(-v, n); float f = pow(1. - max(dot(n, v), 0.), 5.);
  vec3 spec = mix(C, vec3(1.), f * .75), c = studio(q, r) * spec * (1. - .75 * groove);
  vec3 l = uLampAt - P; float d2 = dot(l, l); l /= sqrt(d2); vec3 hv = normalize(l + v);
  float gloss = mix(90., 6., r); c += uLamp / (1. + d2 * 1.6) * (max(dot(n, l), 0.) * C * .5 + pow(max(dot(n, hv), 0.), gloss) * (gloss + 8.) * .06 * spec);
  c += C * (.03 + .05 * max(n.y, 0.));
  if (K > .5) { // the tracks of a disc split white light into colours
    vec2 u = L.xy; float a = length(u); vec3 t = normalize(dFdx(P) * dFdy(a) - dFdy(P) * dFdx(a)); vec3 across = normalize(cross(n, t));
    vec3 lights[3] = vec3[3](normalize(vec3(.25, 1., .45)), normalize(vec3(-1., .15, .25)), normalize(vec3(1., .3, -.2)));
    float track = smoothstep(.33, .36, a) * smoothstep(.985, .965, a);
    for (int i = 0; i < 3; i++) { float w = abs(dot(lights[i] + v, across)), along = dot(lights[i] + v, t); for (float k = 1.; k < 4.; k++) c += rainbow(1.5 * w / k) * exp(-along * along * 26.) * track * (i == 1 ? .9 : 1.25); }
    c *= mix(.55, 1., track); c += studio(q, .02) * .35;
    c *= 1. - .7 * smoothstep(.012, .0, abs(a - .345));
  }
  float shine = .35 + .65 * max(dot(n, v), 0.);
  if (uMesh == 0) { vec3 a = abs(L); float e = a.x + a.y + a.z - max(a.x, max(a.y, a.z)) - min(a.x, min(a.y, a.z)); shine = .4 + 1.5 * pow(smoothstep(.45, 1., e), 2.); } // a lit block glows along its edges, like cut glass
  c += E * shine;
  c = c * (2.51 * c + .03) / (c * (2.43 * c + .59) + .14);
  o = vec4(pow(clamp(c, 0., 1.), vec3(1. / 2.2)), 1.);
}`;
const lightVert = `#version 300 es
layout(location=0) in vec2 q; layout(location=2) in vec4 iA; layout(location=3) in vec4 iB; layout(location=4) in vec3 iC;
uniform mat4 uVP; uniform vec3 uEye; out vec2 uv; out vec3 C; out float len, core;
void main(){ vec3 a = iA.xyz, b = iB.xyz, m = mix(a, b, q.x), d = b - a; float l = length(d), r = iA.w; vec3 f = normalize(uEye - m);
  vec3 x = l > 1e-4 ? normalize(d - f * dot(d, f)) : normalize(cross(vec3(0, 1, 0), f)), y = cross(f, x);
  uv = vec2(q.x * 2. - 1., q.y * 2. - 1.); len = l / r; core = step(r, 3.); C = iC;
  gl_Position = uVP * vec4(m + x * uv.x * r + y * uv.y * r, 1.); uv.x = (q.x < .5 ? -1. : 1. + len); }`;
const lightFrag = `#version 300 es
precision highp float; in vec2 uv; in vec3 C; in float len, core; out vec4 o;
void main(){ float x = uv.x < 0. ? uv.x : max(uv.x - len, 0.), along = len > .01 ? clamp(uv.x / len, 0., 1.) : 1., d = length(vec2(x, uv.y)); float g = max(0., 1. - d); g = g * g * g * .5 + exp(-d * d * 90.) * 1.4 * core; o = vec4(C * g * along * along, 0.); }`;
const textVert = `#version 300 es
layout(location=0) in vec2 q; layout(location=2) in vec4 m0; layout(location=3) in vec4 m1; layout(location=4) in vec4 m2; layout(location=5) in vec4 iC;
uniform mat4 uVP; out vec2 uv; out vec3 C;
void main(){ vec4 p = vec4(q.x - .5, q.y - .5, 0., 1.); C = iC.rgb; uv = vec2((iC.a + q.x) / 20., 1. - q.y); gl_Position = uVP * vec4(dot(m0, p), dot(m1, p), dot(m2, p), 1.); }`;
const textFrag = `#version 300 es
precision highp float; in vec2 uv; in vec3 C; uniform sampler2D uT; out vec4 o; void main(){ float a = texture(uT, uv).a; o = vec4(C * a, a * .9); }`;

const letters = "0123456789ABCDEF₱:";
type Shape = { verts: number[]; tris: number[] };
/** Surface from a grid: f gives a point and its normal. */
const grid = (nu: number, nv: number, f: (u: number, v: number) => number[]): Shape => {
  const verts: number[] = [], tris: number[] = [];
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) verts.push(...f(i / nu, j / nv));
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; tris.push(a, b, a + 1, b, b + 1, a + 1); }
  return { verts, tris };
};
const join = (...s: Shape[]): Shape => { const o: Shape = { verts: [], tris: [] }; for (const p of s) { const at = o.verts.length / 6; o.verts.push(...p.verts); o.tris.push(...p.tris.map((t) => t + at)); } return o; };
const ball = (n: number): Shape => grid(n * 2, n, (u, v) => { const a = u * Math.PI * 2, b = v * Math.PI, p = [Math.cos(a) * Math.sin(b), Math.cos(b), Math.sin(a) * Math.sin(b)]; return [...p, ...p]; });
/** A cube whose corners are pushed out along a ball in the shader. */
const cube = (): Shape => {
  const n = 3, s: Shape[] = [];
  for (let ax = 0; ax < 3; ax++) for (const d of [-1, 1]) s.push(grid(n * 2 + 1, n * 2 + 1, (u, v) => {
    // half of each side belongs to its corner, so the flat part stays flat
    const side = (x: number) => { const i = Math.round(x * (n * 2 + 1)); return i <= n ? [-1, -(1 - i / n)] : [1, (i - n - 1) / n]; };
    const [cu, nu] = side(u), [cv, nv] = side(v), c = [0, 0, 0], q = [0, 0, 0], m = Math.tan;
    c[ax] = d; c[(ax + 1) % 3] = cu; c[(ax + 2) % 3] = cv;
    q[ax] = d; q[(ax + 1) % 3] = m(nu * Math.PI / 4); q[(ax + 2) % 3] = m(nv * Math.PI / 4);
    const l = Math.hypot(...q);
    return [...c, ...q.map((x) => x / l)];
  }));
  return join(...s);
};
/** A bar along x from 0 to 1 with a softened square profile, and its two ends. */
const bar = (): Shape => {
  const n = 24, e = 0.36, prof = Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), p = (x: number) => Math.sign(x) * Math.abs(x) ** e; const m = [Math.sign(c) * Math.abs(c) ** (2 - e), Math.sign(s) * Math.abs(s) ** (2 - e)], l = Math.hypot(...m); return [p(c), p(s), m[0] / l, m[1] / l]; });
  const wall = grid(72, n, (u, v) => { const q = prof[Math.round(v * n)]; return [u, q[0], q[1], 0, q[2], q[3]]; });
  const end = (x: number) => grid(1, n, (u, v) => { const q = prof[Math.round(v * n)]; return [x, q[0] * u, q[1] * u, x * 2 - 1, 0, 0]; });
  return join(wall, end(0), end(1));
};
/** A chain link along x: two straight sides and two round ends. */
const link = (): Shape => {
  const half = 0.42, R = 0.34, r = 0.125, total = 4 * half + 2 * Math.PI * R;
  return grid(72, 16, (u, v) => {
    let s = u * total, c: number[], n: number[];
    if (s < 2 * half) { c = [-half + s, -R]; n = [0, -1]; }
    else if ((s -= 2 * half) < Math.PI * R) { const a = -Math.PI / 2 + s / R; n = [Math.cos(a), Math.sin(a)]; c = [half + R * n[0], R * n[1]]; }
    else if ((s -= Math.PI * R) < 2 * half) { c = [half - s, R]; n = [0, 1]; }
    else { const a = Math.PI / 2 + (s - 2 * half) / R; n = [Math.cos(a), Math.sin(a)]; c = [-half + R * n[0], R * n[1]]; }
    const b = v * Math.PI * 2, x = Math.cos(b), z = Math.sin(b);
    return [c[0] + n[0] * x * r, c[1] + n[1] * x * r, z * r, n[0] * x, n[1] * x, z];
  });
};
const disc = (): Shape => join(...[1, -1].map((d) => grid(96, 24, (u, v) => { const a = u * Math.PI * 2, r = 0.125 + v * 0.875; return [Math.cos(a) * r, Math.sin(a) * r, d * 0.01, 0, 0, d]; })), grid(96, 1, (u, v) => { const a = u * Math.PI * 2; return [Math.cos(a), Math.sin(a), (v - 0.5) * 0.02, Math.cos(a), Math.sin(a), 0]; }));

type Args = { canvas: HTMLCanvasElement; make: () => Machine; tint: V3; signal: AbortSignal; still: boolean; /** set to ask for a new picture when nothing moves */ poke: RefObject<() => void>; onReady: () => void };

/** Resolves to false when this browser can't draw the machine. The page then shows the answer in words only. */
export async function stage({ canvas, make, tint, signal, still, poke, onReady }: Args): Promise<boolean> {
  const host = canvas.parentElement!, gl = canvas.getContext("webgl2", { alpha: false, antialias: true, powerPreference: "low-power" });
  if (!gl) return false;
  const program = (v: string, f: string) => {
    const p = gl.createProgram()!;
    for (const [type, src] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]] as const) { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); }
    gl.linkProgram(p);
    return p;
  };
  const part = program(partVert, partFrag), light = program(lightVert, lightFrag), type = program(textVert, textFrag), wait = gl.getExtension("KHR_parallel_shader_compile");
  for (const p of [part, light, type]) {
    while (wait && !gl.getProgramParameter(p, wait.COMPLETION_STATUS_KHR)) { await new Promise((r) => setTimeout(r, 30)); if (signal.aborted) return true; }
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.warn("Proof:", gl.getProgramInfoLog(p), gl.getAttachedShaders(p)?.map((s) => gl.getShaderInfoLog(s))); return false; }
  }
  await document.fonts.ready;
  if (signal.aborted) return true;

  const instances = (stride: number, sizes: number[]) => {
    const buf = gl.createBuffer(); let data = new Float32Array(stride * 64), n = 0;
    return {
      push: (v: number[]) => { if ((n + 1) * stride > data.length) { const d = new Float32Array(data.length * 2); d.set(data); data = d; } data.set(v, n++ * stride); },
      attach: () => { gl.bindBuffer(gl.ARRAY_BUFFER, buf); let at = 0; sizes.forEach((s, i) => { gl.enableVertexAttribArray(i + 2); gl.vertexAttribPointer(i + 2, s, gl.FLOAT, false, stride * 4, at * 4); gl.vertexAttribDivisor(i + 2, 1); at += s; }); },
      flush: () => { gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, data.subarray(0, n * stride), gl.DYNAMIC_DRAW); const c = n; n = 0; return c; },
    };
  };
  const mesh = (s: Shape) => {
    const vao = gl.createVertexArray(), inst = instances(26, [4, 4, 4, 4, 4, 4, 2]);
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(s.verts), gl.STATIC_DRAW);
    for (const i of [0, 1]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 24, i * 12); }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(s.tris), gl.STATIC_DRAW);
    inst.attach();
    return { vao, inst, count: s.tris.length };
  };
  const parts = [cube(), ball(18), bar(), link(), disc()].map(mesh);
  const quads = (stride: number, sizes: number[]) => {
    const vao = gl.createVertexArray(), inst = instances(stride, sizes);
    gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); inst.attach();
    return { vao, inst };
  };
  const lights = quads(11, [4, 4, 3]), types = quads(16, [4, 4, 4, 4]);
  const sheet = document.createElement("canvas"), pen = sheet.getContext("2d")!;
  sheet.width = 20 * 96; sheet.height = 128;
  pen.font = `500 104px ${getComputedStyle(document.body).fontFamily}`; pen.textAlign = "center"; pen.textBaseline = "middle"; pen.fillStyle = "#fff";
  [...letters].forEach((c, i) => pen.fillText(c, i * 96 + 48, 68, 90));
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sheet); gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);

  let lampAt: V3 = [0, 0, 2], lamp: V3 = [0, 0, 0];
  const put = (i: number, m: M, { color, lit = [0, 0, 0], rough = 0.3, kind = 0 }: Look, a: readonly number[] = [0, 0, 0, 0], b: readonly number[] = [0, 0]) => parts[i].inst.push([...m, ...color, rough, ...lit, kind, ...a, ...b]);
  const kit: Kit = {
    wide: 1,
    block: (m, l, round = 0.14) => put(0, m, l, undefined, [1 - round, 0]),
    ball: (m, l) => put(1, m, l),
    arc: (m, l, a, half) => put(2, m, l, [...a, 0], half),
    link: (m, l, cut = 0) => put(3, m, l, [0, 0, 0, cut]),
    disc: (m, l) => put(4, m, { ...l, kind: 1 }),
    text: (m, s, c) => { const w = 0.56; [...s].forEach((ch, i) => { const at = letters.indexOf(ch); if (at >= 0) types.inst.push([...all(m, move((i - (s.length - 1) / 2) * w), size(0.75, 1)), ...c, at]); }); },
    glow: (p, r, c) => lights.inst.push([...p, r, ...p, 0, ...c]),
    streak: (a, b, r, c) => lights.inst.push([...a, r, ...b, 0, ...c]),
    lamp: (p, c) => { lampAt = p; lamp = c; },
  };
  const machine = make(), dust = Array.from({ length: 46 }, (_, i) => [((i * 0.618) % 1) * 9 - 4.5, ((i * 0.381) % 1) * 5 - 2.5, ((i * 0.273) % 1) * 5 - 3, 0.4 + ((i * 0.77) % 1)] as const);
  const coarse = matchMedia("(pointer: coarse)").matches, look = [0, 0], to = [0, 0], fov = Math.tan(0.24);
  let raf = 0, on = false, last = 0, time = 0, scale = 1, slow = 0, n = 0, ready = false;
  const loc = (p: WebGLProgram, s: string) => gl.getUniformLocation(p, s);
  const at = { vp: [part, light, type].map((p) => loc(p, "uVP")), eye: [part, light].map((p) => loc(p, "uEye")), tint: loc(part, "uTint"), lampAt: loc(part, "uLampAt"), lamp: loc(part, "uLamp"), mesh: loc(part, "uMesh") };
  const fit = () => {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    const dpr = Math.min(devicePixelRatio || 1, 2), k = Math.min(1, Math.sqrt((coarse ? 0.9e6 : 2.4e6) / (w * h * dpr * dpr))) * dpr * scale;
    canvas.width = Math.round(w * k); canvas.height = Math.round(h * k); kit.wide = w / h;
  };
  const draw = (now: number) => {
    raf = 0;
    if (!on || signal.aborted || gl.isContextLost()) return;
    const gap = now - last; last = now;
    if (!still && gap < 400) { slow += gap; if (++n === 24) { if (slow / n > 26 && scale > 0.7) { scale *= 0.8; fit(); } slow = n = 0; } }
    const dt = still ? 9 : Math.min(gap, 80) / 1000;
    if (!still) time += dt;
    for (const i of [0, 1]) look[i] += (to[i] - look[i]) * (still ? 1 : 0.05);
    const [hw, hh] = machine.half(kit.wide), far = Math.max(hh / fov, hw / (fov * kit.wide)) + 0.8, [ta, te] = machine.tilt ?? [0.32, 0.2];
    const az = ta + look[0] * 0.22 + (still ? 0 : 0.05 * Math.sin(time * 0.21)), el = te - look[1] * 0.14 + (still ? 0 : 0.025 * Math.sin(time * 0.16));
    const F = [-Math.sin(az) * Math.cos(el), -Math.sin(el), -Math.cos(az) * Math.cos(el)], S = [Math.cos(az), 0, -Math.sin(az)], U = [S[1] * F[2] - S[2] * F[1], S[2] * F[0] - S[0] * F[2], S[0] * F[1] - S[1] * F[0]], eye = F.map((v) => -v * far);
    const dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], a = 1 / (fov * kit.wide), b = 1 / fov, zn = 1, zf = far + 12, A = (zf + zn) / (zn - zf), B = (2 * zf * zn) / (zn - zf);
    const vp = [0, 1, 2].flatMap((i) => [a * S[i], b * U[i], -A * F[i], F[i]]).concat([-a * dot(S, eye), -b * dot(U, eye), A * dot(F, eye) + B, -dot(F, eye)]);
    lamp = [0, 0, 0];
    machine.draw(kit, time, dt);
    for (let i = 0; i < 7; i++) { // slow clouds in the planet's colour, far behind the machine
      const w = i * 2.1 + time * 0.03, c = i % 3 === 2 ? [0.5, 0.28, 0.9] : tint, b = 0.11 + 0.04 * Math.sin(time * 0.17 + i);
      kit.glow([Math.cos(w) * (1.2 + i * 0.55) * Math.min(1.5, kit.wide), Math.sin(w * 1.3) * 1.3, -5], 3.4 + (i % 3), [c[0] * b, c[1] * b, c[2] * b]);
    }
    for (const [x, y, z, s] of dust) kit.glow([((((x + time * 0.03 * s + 4.5) % 9) + 9) % 9) - 4.5, y + 0.2 * Math.sin(time * 0.2 * s + x * 9), z], 0.02 + 0.045 * s, [0.12 + tint[0] * 0.3, 0.12 + tint[1] * 0.3, 0.12 + tint[2] * 0.3]);

    gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 1); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    gl.useProgram(part);
    gl.uniformMatrix4fv(at.vp[0], false, vp); gl.uniform3fv(at.eye[0], eye); gl.uniform3fv(at.tint, tint); gl.uniform3fv(at.lampAt, lampAt); gl.uniform3fv(at.lamp, lamp);
    parts.forEach((m, i) => { const c = m.inst.flush(); if (!c) return; gl.uniform1i(at.mesh, i); gl.bindVertexArray(m.vao); gl.drawElementsInstanced(gl.TRIANGLES, m.count, gl.UNSIGNED_SHORT, 0, c); });
    gl.depthMask(false); gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(type); gl.uniformMatrix4fv(at.vp[2], false, vp); gl.bindVertexArray(types.vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, types.inst.flush());
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.useProgram(light); gl.uniformMatrix4fv(at.vp[1], false, vp); gl.uniform3fv(at.eye[1], eye); gl.bindVertexArray(lights.vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, lights.inst.flush());
    if (!ready) { ready = true; onReady(); }
    if (!still) raf = requestAnimationFrame(draw);
  };
  const wake = () => { if (on && !raf && !document.hidden) { last = performance.now(); slow = n = 0; raf = requestAnimationFrame(draw); } };
  poke.current = wake;
  fit();
  const io = new IntersectionObserver(([e]) => { on = e.isIntersecting; wake(); }), ro = new ResizeObserver(() => { fit(); wake(); });
  io.observe(host); ro.observe(host);
  document.addEventListener("visibilitychange", () => { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else wake(); }, { signal });
  if (!still) addEventListener("pointermove", (e) => { to[0] = (e.clientX / innerWidth) * 2 - 1; to[1] = 1 - (e.clientY / innerHeight) * 2; }, { signal, passive: true });
  signal.addEventListener("abort", () => { cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); });
  return true;
}
