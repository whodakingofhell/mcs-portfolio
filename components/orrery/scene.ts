import { pace, pin, planets, played, type View } from "@/content/orrery";
import { makeBelt } from "./belt";
import { makeHole, type Hole, type HoleSpot, type HoleView } from "./hole";
import { crew, type Kind, type One } from "./life";
import { makeNova } from "./nova";
import { base, boxVert, orbFrag, orbitFrag, orbitVert, planetFrag, farFrag, rockVert, skyFrag, starFrag, starVert, sunsVert } from "./shaders";
import { makeSun } from "./sun";

type V = [number, number, number];
const add = (a: V, b: V, k = 1): V => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const sub = (a: V, b: V) => add(a, b, -1);
const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a: V) => Math.hypot(...a);
const unit = (a: V): V => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const clamp = (x: number) => Math.min(1, Math.max(0, x));
export const ss = (a: number, b: number, x: number) => { const k = clamp((x - a) / (b - a)); return k * k * k * (k * (k * 6 - 15) + 10); };
const rad = Math.PI / 180, N = planets.length, EARTH = planets.findIndex((p) => p.id === "earth");
/** Angle of the first view. */
const VIEW = -1.72;
/** The galaxy's axis: it leans towards the first view, so the arms show. */
const TILT = unit([Math.cos(VIEW) * 0.62, 0.72, Math.sin(VIEW) * 0.62]);
export const total = pace.hero + pace.stop * N + pace.out;

/** Where the camera is, as an angle, a distance and a height around the galaxy, with the point it looks at. */
type Pose = { th: number; rho: number; y: number; to: V; at: readonly [number, number]; roll: number; /** how much wider than usual the lens is */ lens?: number };
export type Disc = { x: number; y: number; r: number; seen: boolean };
export type Frame = { free: number; stop: number; p: number; discs: readonly Disc[]; core: { x: number; y: number; r: number }; pin: { x: number; y: number; tx: number; ty: number; on: number }; hole: HoleSpot | null };

/** Draws the system. `where` gives the scroll position in screens, or null once the opening has left the screen. */
export function mountOrrery(canvas: HTMLCanvasElement, stage: HTMLElement, where: () => { at: number; rest: boolean; hidden: boolean; dim?: number; /** how far the visitor has moved on towards the last scene */ leave?: number }, onFrame: (f: Frame) => void, onReady: () => void, onProbe: (r: number) => void) {
  const gl = canvas.getContext("webgl2", { antialias: true, alpha: false, powerPreference: "high-performance" });
  if (!gl) return null;
  const ac = new AbortController(), { signal } = ac;
  const link = (v: string, f: string, names: readonly string[] = ["a"]) => {
    const p = gl.createProgram()!;
    for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]] as const) {
      const sh = gl.createShader(t)!;
      gl.shaderSource(sh, s);
      gl.compileShader(sh);
      gl.attachShader(p, sh);
    }
    names.forEach((n, i) => gl.bindAttribLocation(p, i, n));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getAttachedShaders(p)!.map((s) => gl.getShaderInfoLog(s)).join("\n") + gl.getProgramInfoLog(p));
    const u: Record<string, WebGLUniformLocation> = {};
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i)!.name; u[n] = gl.getUniformLocation(p, n)!; }
    return { p, u };
  };
  let ball: ReturnType<typeof link>, orb: typeof ball, star: typeof ball, orbit: typeof ball, rock: typeof ball, suns: typeof ball, sky: typeof ball;
  try {
    ball = link(boxVert, planetFrag); orb = link(boxVert, orbFrag); star = link(starVert, farFrag); orbit = link(orbitVert, orbitFrag);
    rock = link(rockVert, starFrag); suns = link(sunsVert, starFrag); sky = link(boxVert, skyFrag);
  } catch (e) {
    console.error(e);
    return null;
  }
  const shape = (data: Float32Array, n: number) => {
    const va = gl.createVertexArray()!;
    gl.bindVertexArray(va);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, n, gl.FLOAT, false, 0, 0);
    return { va, count: data.length / n };
  };
  const quad = shape(new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), 2);
  const nova = makeNova(gl, link, boxVert, base, quad.va);
  const helio = makeSun(gl, link, boxVert, quad.va, Math.min(innerWidth, innerHeight) < 700);
  let hole: Hole | null = null;
  try { hole = makeHole(gl, link, quad.va, Math.min(innerWidth, innerHeight) < 700); } catch (e) { console.error(e); } // the galaxy does without it
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const S: number[] = [];
  for (let i = 0; i < 3400; i++) {
    const near = i < 420, z = rnd() * 2 - 1, a = rnd() * 6.2832, r = near ? 1.4 + rnd() * 2.6 : 16 + rnd() * 40, q = Math.sqrt(1 - z * z);
    S.push(r * q * Math.cos(a), near ? z * 1.3 : r * z, r * q * Math.sin(a), 0.01 + rnd() * 0.98);
  }
  // most far stars crowd along the Milky Way, as they do in a dark sky
  const pole: V = unit([-0.524, 0.764, 0.377]), pa = unit(cross(pole, [0, 0, 1])), pb = cross(pole, pa);
  for (let i = 0; i < (Math.min(innerWidth, innerHeight) < 700 ? 3500 : 9000); i++) {
    const a = rnd() * 6.2832, h = (rnd() + rnd() + rnd() + rnd() - 2) * 0.34, d = unit(add(add([pa[0] * Math.cos(a), pa[1] * Math.cos(a), pa[2] * Math.cos(a)], pb, Math.sin(a)), pole, h));
    S.push(d[0] * 40, d[1] * 40, d[2] * 40, 0.01 + rnd() * 0.98);
  }
  const stars = shape(new Float32Array(S), 4);
  const O: number[] = [];
  for (let i = 0; i <= 300; i++) O.push((i / 300) * 6.2832, -1, (i / 300) * 6.2832, 1);
  const ribbon = shape(new Float32Array(O), 2);

  const weak = Math.min(innerWidth, innerHeight) < 700;
  // rocks between the planets and the edge: angle, distance, height, chance
  const K: number[] = [];
  for (let i = 0; i < (weak ? 900 : 2200); i++) { const g = (rnd() + rnd() + rnd()) / 3 - 0.5; K.push(rnd() * 6.2832, 3.15 + g * 0.75, (rnd() + rnd() - 1) * 0.09, rnd()); }
  const rocks = shape(new Float32Array(K), 4);
  const near = makeBelt(gl, link, weak ? 110 : 260);
  // single suns inside the glass, so the galaxy has depth when you move around it
  const G: number[] = [];
  for (let i = 0; i < (weak ? 9000 : 16000); i++) { const r = Math.min(0.95, -Math.log(1 - rnd() * 0.97) * 0.27 + 0.02), thick = 0.03 + 0.12 * Math.exp(-r * 9); G.push(rnd() * 6.2832, r, (rnd() + rnd() + rnd() - 1.5) * thick, rnd()); }
  const inside = shape(new Float32Array(G), 4);

  // ---- maps: small ones first, sharper ones for the planet that comes next
  const aniso = gl.getExtension("EXT_texture_filter_anisotropic");
  const blank = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, blank);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
  const tex: Record<string, WebGLTexture> = {}, asked = new Set<string>();
  const born: Record<string, number> = {};
  const saver = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
  const load = async (name: string, size: "1k" | "2k" | "" | `${number}`) => {
    const url = `/orrery/${name}${size && `-${size}`}-v1.webp`;
    if (asked.has(url)) return;
    asked.add(url);
    try {
      const pic = await createImageBitmap(await (await fetch(url, { signal })).blob(), { colorSpaceConversion: "none", premultiplyAlpha: "none" });
      if (signal.aborted) return;
      const t = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pic);
      pic.close();
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, size && name !== "galaxy" && name !== "pair" ? gl.REPEAT : gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8);
      if (tex[name]) gl.deleteTexture(tex[name]);
      tex[name] = t;
      born[name] ??= performance.now();
      kick();
    } catch { /* offline or left the page: the planet stays dark */ }
  };
  const sharp = (i: number) => {
    const id = planets[i]?.id;
    if (!id || saver) return;
    void load(id, "2k");
    if (id === "earth") void load("earth-air", "2k");
  };
  const first = async () => {
    await Promise.all([load("galaxy", "1k"), load("heaven", "3072"), load("rings", "")]);
    await Promise.all(planets.map((p) => load(p.id, "1k")).concat(load("earth-air", "1k")));
    if (!saver && canvas.width > 900) void load("galaxy", "2k");
    if (!saver && !weak) void load("heaven", "6144");
    void load("pair", weak || saver ? "768" : "1536");
  };

  // ---- the system
  const hq = /[?&]hq\b/.test(location.search);
  let W = 1, H = 1, dpr = 1, scale = 1, tall = false, wide = 0.32, back = 1; // back: narrow screens step back until every planet fits
  const size = () => {
    W = stage.clientWidth; H = stage.clientHeight || innerHeight;
    tall = W / H < 0.8;
    back = Math.max(1, Math.min(1.5, 1.62 / (W / H)));
    wide = tall ? 0.4 : 0.32;
    dpr = Math.min(devicePixelRatio || 1, 1.75) * scale;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    seat();
    kick();
  };
  const push: V[] = planets.map(() => [0, 0, 0]), speed: V[] = planets.map(() => [0, 0, 0]);
  const turn = planets.map((p) => p.turn), whirl = planets.map(() => 0);
  let orbTurn = 0, sway = 0;
  /** Where a far star dies: a clear patch of the first view, low on the right, or at the top left of a phone. */
  let doomed: V = [0, 0, 1];
  // free view: how far the visitor has turned the galaxy by hand, and how far each planet has travelled meanwhile
  let roam = false, open = 0, yaw = 0, pitch = 0, vy = 0, vp = 0, zoom = 1, reach = 1, low = 0.08;
  const run = planets.map(() => 0), MOON = planets.findIndex((p) => p.id === "moon");
  const place = (i: number, t: number): V => {
    const [a0, r0, y] = planets[i].orbit, a = (tall && planets[i].orbitTall) || a0, r = tall ? 1.22 + (r0 - 1.6) * 0.3 : r0, th = a * rad + sway;
    const spot = (n: number, ang: number, rr: number, h: number): V => [Math.cos(ang) * rr, h + Math.sin(t * 0.32 + n * 1.9) * 0.022, Math.sin(ang) * rr];
    if (i !== MOON) return spot(i, th + run[i], r, y);
    // the Moon goes around the Earth, not around the galaxy
    const [ea, er, ey] = planets[EARTH].orbit, R = tall ? 1.22 + (er - 1.6) * 0.3 : er, still = spot(EARTH, ea * rad + sway, R, ey), off = sub(spot(i, th, r, y), still), c = Math.cos(run[i]), s = Math.sin(run[i]), k = run[EARTH], home = spot(EARTH, ea * rad + sway + k, R, ey);
    return [home[0] + off[0] * c - off[2] * s, home[1] + off[1], home[2] + off[0] * s + off[2] * c];
  };
  const stand = (i: number, t: number, k: number): Pose => {
    const p = planets[i], v: View = tall ? p.tall : p.wide, c = place(i, t), th = Math.atan2(c[2], c[0]) + v.az * rad, el = v.el * rad, d = p.size * v.d * (1 - 0.1 * k);
    const q: V = [c[0] + Math.cos(th) * Math.cos(el) * d, c[1] + Math.sin(el) * d, c[2] + Math.sin(th) * Math.cos(el) * d];
    return { th: Math.atan2(q[2], q[0]), rho: Math.hypot(q[0], q[2]), y: q[1], to: c, at: v.at, roll: (v.roll ?? 0) * rad };
  };
  const home = (k: number): Pose => tall
    ? { th: VIEW + sway * 0.2, rho: 8.7 - k, y: 5.2 - k, to: [0, 0, 0], at: [0, H < 700 ? 0.36 : 0.24], roll: -0.16 }
    : { th: VIEW + sway * 0.2, rho: (6.1 - k * 0.7) * back, y: (2.35 - k * 0.5) * back, to: [0, 0, 0], at: [0.26, 0.12 - (back - 1) * 0.35], roll: -0.13 };
  const aim = () => {
    const h = home(0), f = unit([-Math.cos(h.th) * h.rho, -h.y, -Math.sin(h.th) * h.rho]), r = unit(cross(f, [0, 1, 0])), u = cross(r, f), c = Math.cos(h.roll), q = Math.sin(h.roll), [x, y] = tall ? [-0.84, 0.66] : [0.66, -0.42];
    const a = (x - h.at[0]) * wide * (W / H), b = (y - h.at[1]) * wide; doomed = unit(add(add(f, r, a * c - b * q), u, a * q + b * c));
  };
  /** Gives the black hole its place: behind the glass, above and to the right of it, at a fixed spot in the opening view. */
  const seat = () => {
    if (!hole) return;
    const e = home(0), th = e.th - sway * 0.2, cam: V = [Math.cos(th) * e.rho, e.y, Math.sin(th) * e.rho], F = unit(sub([0, 0, 0], cam)), r = unit(cross(F, [0, 1, 0])), u = cross(r, F), c = Math.cos(e.roll), n = Math.sin(e.roll);
    hole.place({ cam, F, R: add([r[0] * c, r[1] * c, r[2] * c], u, n), U: add([u[0] * c, u[1] * c, u[2] * c], r, -n), at: e.at, tx: (wide * W) / H, tan: wide }, tall ? [0.36, 0.52] : [0.6, 0.52], 12, tall ? 0.0195 : 0.0235);
  };
  const between = (a: Pose, b: Pose, x: number): Pose => {
    const k = ss(0, 1, x), look = ss(0, 0.86, x), far = Math.sin(k * Math.PI);
    let d = (b.th - a.th) % (2 * Math.PI);
    if (d > Math.PI) d -= 2 * Math.PI;
    if (d < -Math.PI) d += 2 * Math.PI;
    return { th: a.th + d * k, rho: mix(a.rho, b.rho, k) + far * 0.5, y: mix(a.y, b.y, k) + far * 0.18, to: add(a.to, sub(b.to, a.to), look), at: [mix(a.at[0], b.at[0], k), mix(a.at[1], b.at[1], k)], roll: mix(a.roll, b.roll, k) };
  };

  // From the Earth to the Moon the camera backs away, passes low over the Moon's horizon and sees the Earth come up behind it.
  // Everything is measured from the Moon, so the camera can't run into it: a direction and a distance, in Moon sizes.
  const arc = (u: V, v: V, k: number): V => { const w = Math.acos(Math.max(-1, Math.min(1, dot(u, v)))), q = Math.sin(w), a = Math.sin((1 - k) * w) / q; return q < 1e-3 ? v : add([u[0] * a, u[1] * a, u[2] * a], v, Math.sin(k * w) / q); };
  const rise = (p: number, t: number): { pose: Pose; sun: V; on: number } => {
    const m = place(MOON, t), size = planets[MOON].size, home = place(EARTH, t), e = unit(sub(home, m)), up = unit(add([0, 1, 0], e, -e[1])), side = cross(e, up);
    const from = (q: Pose) => { const v = sub([Math.cos(q.th) * q.rho, q.y, Math.sin(q.th) * q.rho], m); return { d: unit(v), l: Math.log(len(v) / size) }; };
    const a = stand(EARTH, t, 1), b = stand(MOON, t, clamp((p - 0.36) / 0.64)), A = from(a), B = from(b);
    const tip = mix(tall ? 40 : 47, tall ? 56 : 66, clamp((p - 0.06) / 0.3)) * rad, C = add([-e[0] * Math.cos(tip), -e[1] * Math.cos(tip), -e[2] * Math.cos(tip)], up, Math.sin(tip));
    const x = 1 - (1 - clamp(p / 0.14)) ** 3, y = ss(0.25, 0.46, p), look = ss(0.21, 0.37, p);
    const q = add(m, arc(arc(A.d, C, x), B.d, y), Math.exp(mix(mix(A.l, Math.log(tall ? 1.42 : 1.26), x), B.l, y)) * size), via = tall ? [0.12, 0.34] : [0.4, 0.2];
    return {
      pose: { th: Math.atan2(q[2], q[0]), rho: Math.hypot(q[0], q[2]), y: q[1], to: add(home, sub(m, home), look), at: [mix(mix(a.at[0], via[0], x), b.at[0], y), mix(mix(a.at[1], via[1], x), b.at[1], y)], roll: mix(mix(a.roll, (tall ? -7 : -5) * rad, x), b.roll, y), lens: mix(mix(1, tall ? 1.3 : 1.08, x), 1, y) },
      sun: unit(add(add([side[0] * 0.8, side[1] * 0.8, side[2] * 0.8], up, 0.11), e, 0.3)), on: ss(0.01, 0.13, p) * (1 - ss(0.3, 0.46, p)),
    };
  };

  // ---- ships and species. Each has a spot beside its planet, seen from where the camera will stand: right, up, towards you, in planet sizes.
  const company = crew(gl, link, signal, () => kick());
  type Guest = { kind: Kind; at: V; tall?: V; size: number; head: V; up?: V; sway: V; phase: number; amp?: number };
  const guests: Record<string, readonly Guest[]> = {
    saturn: [
      { kind: "eel", at: [-0.35, 0.85, 1.2], tall: [0.1, 0.95, 1.2], size: 0.8, head: [0.95, -0.06, -0.3], up: [0, 0.98, -0.2], sway: [0.22, 0.05, 0.08], phase: 0 },
      { kind: "eel", at: [1.5, -0.55, 0.6], tall: [0.95, -0.85, 1], size: 0.4, head: [-0.9, 0.1, 0.4], up: [0, 0.98, -0.2], sway: [0.16, 0.05, 0.1], phase: 3.1 },
      { kind: "eel", at: [2.1, 1.05, -0.4], tall: [-0.8, 1.6, 0.1], size: 0.27, head: [-0.8, 0.3, 0.3], up: [0, 0.98, -0.2], sway: [0.18, 0.06, 0.05], phase: 5.2 },
    ],
    mars: [],
    earth: [],
    moon: [
      { kind: "moth", at: [-0.8, 0.58, 0.95], tall: [-0.4, 0.92, 0.8], size: 0.78, head: [0.22, 0.95, 0.1], up: [-0.28, 0.3, 0.9], sway: [0.12, 0.1, 0.1], phase: 0 },
      { kind: "moth", at: [0.95, 0.95, 0.2], tall: [0.8, -0.8, 0.8], size: 0.34, head: [-0.3, 0.92, 0.2], up: [0.2, 0.4, 0.88], sway: [0.16, 0.12, 0.1], phase: 2.4 },
      { kind: "moth", at: [0.35, -1.15, 0.5], tall: [0.1, 1.45, 0.2], size: 0.23, head: [-0.2, 0.93, 0.3], up: [0.6, 0.4, 0.6], sway: [0.14, 0.1, 0.1], phase: 4.4 },
    ],
    mercury: [
      { kind: "shell", at: [-0.88, 0.32, 1.05], tall: [-0.42, 0.85, 0.95], size: 0.72, head: [-0.8, 0.12, 0.42], sway: [0.08, 0.07, 0.05], phase: 0 },
      { kind: "shell", at: [0.9, 0.86, 0.1], tall: [0.95, -0.75, 0.4], size: 0.24, head: [0.8, 0.2, 0.4], sway: [0.1, 0.08, 0.05], phase: 2.2 },
    ],
    neptune: [
      { kind: "manta", at: [1.35, 0.75, 0.25], tall: [-0.25, 0.85, 1], size: 0.54, head: [0.85, 0.35, 0.1], up: [-0.35, 0.45, 0.82], sway: [0.16, 0.08, 0.1], phase: 0 },
      { kind: "manta", at: [-0.2, 1.25, 0.1], tall: [0.85, -0.7, 0.7], size: 0.26, head: [0.8, 0.3, 0.3], up: [-0.3, 0.4, 0.85], sway: [0.14, 0.08, 0.1], phase: 2.6 },
      { kind: "manta", at: [1.9, 0.2, -0.6], tall: [0.5, 1.4, 0], size: 0.22, head: [0.8, 0.3, 0.3], up: [-0.3, 0.86, 0.5], sway: [0.12, 0.06, 0.1], phase: 4.1 },
    ],
    jupiter: [
      { kind: "medusa", at: [1.45, 0.2, 0.8], tall: [0.85, -0.1, 1], size: 0.66, head: [0.28, 0, 0.96], up: [-0.08, 1, 0.05], sway: [0.05, 0.09, 0.05], phase: 0 },
      { kind: "medusa", at: [-1.12, 0.42, 0.5], tall: [0.2, 0.75, 0.9], size: 0.2, head: [0.1, 0.1, -1], up: [0.12, 0.96, 0.2], sway: [0.05, 0.1, 0.05], phase: 1.7 },
    ],
  };
  // Small ships that travel: they fade in at `from`, pass through `via` and are gone at `to`.
  type Fleet = { from: V; via: V; to: V; at: number; secs: number; rest: number; n: number; size: number; gap: number; wedge: number; brake?: boolean };
  const fleets: Record<string, readonly Fleet[]> = {
    // off the ground of Mars, off the carrier and past the visitor
    mars: [{ from: [-0.62, 0.6, 0.45], via: [-0.86, 0.62, 1.07], to: [-1.75, 1.0, 2.3], at: 0.36, secs: 13, rest: 0.35, n: 2, size: 0.07, gap: 0.1, wedge: 0 }],
    earth: [{ from: [-1.75, 0.3, 0.9], via: [-0.7, 0.62, 1.05], to: [1.3, 0.98, -0.9], at: 0.45, secs: 17, rest: 0.3, n: 2, size: 0.17, gap: 0.42, wedge: 1, brake: true }],
  };
  // The opening view has its own carrier, with small ships leaving it. Placed from where the camera starts: right, up, towards you.
  const gate = { wide: { at: [-2.2, 0.72, 1.5] as V, size: 1 }, tall: { at: [-0.42, 1.42, 1] as V, size: 0.62 }, head: [0.84, -0.12, 0.52] as V };
  const along = (r: V, u: V, f: V, k: V): V => add(add([r[0] * k[0], r[1] * k[0], r[2] * k[0]], u, k[1]), f, k[2]);
  /** The great ship corrects its course now and then: a few seconds of fire, then silence. */
  const puff = (t: number) => { const q = (t + 11) % 19; return ss(0, 0.5, q) * (1 - ss(4.5, 5.5, q)); };
  /** Nose, up and side as three directions at right angles. */
  const facing = (nose: V, up: V): [V, V, V] => { const f = unit(nose), s = unit(cross(f, up)); return [f, cross(s, f), s]; };
  const flight = (o: Fleet, t: number, c: V, r: V, u: V, f: V, unitSize: number, rest: Omit<One, "kind" | "pos" | "axes" | "size">, out: One[]) => {
    const a = o.at, b = 2 * a * (1 - a), mid: V = [0, 1, 2].map((q) => (o.via[q] - (1 - a) ** 2 * o.from[q] - a * a * o.to[q]) / b) as unknown as V, long = o.secs * (1 + o.rest);
    const spot = (x: number): V => [0, 1, 2].map((q) => (1 - x) ** 2 * o.from[q] + 2 * x * (1 - x) * mid[q] + x * x * o.to[q]) as unknown as V;
    for (let n = 0; n < o.n; n++) {
      const row = o.wedge ? Math.ceil(n / 2) : n, q = ((t % long) - row * (o.wedge ? 1.6 : 2.2)) / o.secs;
      if (q <= 0 || q >= 1) continue;
      // As in space: push, let go and glide, then turn around and brake with the engine first. Nothing banks, there is no air.
      const on = 0.2, off = o.brake ? 0.76 : 2, top = 1 / (1 - on / 2 - (o.brake ? (1 - off) / 2 : 0)), x = q < on ? (top * q * q) / (2 * on) : q < off ? top * (q - on / 2) : 1 - (top * (1 - q) ** 2) / (2 * (1 - off));
      const turned = o.brake ? ss(0.6, 0.74, q) * Math.PI : 0, burn = Math.max(1 - ss(on - 0.03, on, q), o.brake ? ss(off, off + 0.02, q) : 0);
      const way = unit(sub(spot(Math.min(1, x + 0.01)), spot(x - 0.01))), [, up, side] = facing(way, [0.15, 1, 0.25]), nose = add([way[0] * Math.cos(turned), way[1] * Math.cos(turned), way[2] * Math.cos(turned)], side, Math.sin(turned)), w = o.wedge * row * o.gap * (n % 2 ? 1 : -1);
      const k = add(add(spot(x), side, w), up, -row * 0.05);
      out.push({ ...rest, kind: "tug", burn, phase: n + 1, pos: add(c, along(r, u, f, k), unitSize), axes: facing(along(r, u, f, nose), along(r, u, f, add(up, side, 0.5 + n))), size: unitSize * o.size, fade: (rest.fade ?? 1) * ss(0, 0.05, q) * ss(1, 0.93, q) });
    }
  };
  const vis = planets.map(() => 0);
  let quiet = 0; // while the Earth rises nobody else is at the Moon
  // ---- the great ship travels with the visitor: from the opening to every planet in turn, and home again. It waits beside each planet, and between two of them it crosses the dark in front of the camera.
  type Dock = { at: V; tall: V; size: number; head: V };
  const docks: Record<string, Dock> = {
    saturn: { at: [1.55, -0.8, 0.5], tall: [-0.75, -1.25, 1], size: 0.62, head: [0.9, 0.08, -0.4] },
    mars: { at: [-0.92, 0.66, 1.05], tall: [-0.3, 0.98, 0.9], size: 0.76, head: [0.86, -0.1, 0.5] },
    earth: { at: [-1.2, 0.95, -0.1], tall: [-0.62, 1.22, 0.2], size: 0.5, head: [0.85, 0.1, -0.5] },
    moon: { at: [1.1, -0.35, 0.9], tall: [0.3, -1.02, 0.9], size: 0.5, head: [-0.84, 0.16, 0.45] },
    mercury: { at: [1.2, -0.62, 0.7], tall: [-0.45, -1.02, 0.9], size: 0.56, head: [0.9, 0.12, 0.35] },
    neptune: { at: [-1.25, 0.72, 0.2], tall: [-0.35, 1.2, 0.4], size: 0.5, head: [0.88, 0.14, -0.4] },
    jupiter: { at: [-0.85, 0.95, 0.5], tall: [-0.6, 1.02, 0.6], size: 0.3, head: [0.9, -0.1, 0.4] },
  };
  /** Where it crosses, seen from the camera: right, up, ahead. A different pass each time. */
  const lanes: readonly { from: V; to: V; size: number }[] = [
    { from: [-1.0, 0.34, 1.7], to: tall ? [0.55, 0.3, 2.7] : [0.8, -0.34, 2.5], size: tall ? 0.6 : 0.46 }, // to Saturn, and under it, clear of the black hole
    { from: [1.25, -0.3, 1.6], to: [-0.5, 0.42, 2.6], size: 0.6 }, // to Mars, from the right
    { from: [-0.35, -0.85, 1.1], to: [0.1, 0.42, 3.8], size: 0.6 }, // to Earth, from under the camera and away
    { from: [0.95, 0.5, 2.0], to: [-0.35, 0.5, 2.9], size: 0.3 }, // to the Moon, high and far while the Earth rises
    { from: [0.1, 0.95, 1.2], to: [-0.4, 0.2, 3.2], size: 0.6 }, // to Mercury, over the visitor's head
    { from: [-1.35, 0.0, 1.7], to: [0.15, 0.42, 2.5], size: 0.62 }, // to Neptune, close by
    { from: [1.35, 0.5, 2.0], to: [-0.5, 0.3, 1.7], size: 0.6 }, // to Jupiter, coming towards us
    { from: [-0.6, -0.2, 1.8], to: [-0.6, 0.35, 3.4], size: 0.6 }, // home
  ];
  let leg = 0, along01 = 0, resting = false, leave = 0, jumped = -1, eyes: [V, V, V, V] | null = null;
  const lerp = (a: V, b: V, k: number): V => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
  const voyage = (t: number, centre: readonly V[], sunOf: (n: number) => V, gain: number, out: One[]) => {
    if (!eyes || open > 0.12) return;
    const [cam, R, U, F] = eyes, see = (k: V): V => along(R, U, F, k), lamp0 = unit(see([0.8, 0.45, -0.25]));
    if (resting) {
      // Beside the letter it waits, far off. When the visitor moves on to the last scene it goes to light speed; there it arrives.
      if (leave > 0.55 && jumped < 0) { jumped = t; waves.push({ t: t + 0.5, k: 0.7 }); }
      if (leave < 0.35) jumped = -1;
      const q = jumped < 0 ? 0 : (t - jumped) / 0.95, go = clamp((q - 0.55) / 0.45), k = go * go * go;
      if (q >= 1) return;
      const nose = unit(see([0.86, 0.3, 0.42])), [f, u, d] = facing(nose, U), long = 1 + 26 * k, pos = add(add(cam, see([(tall ? -0.05 : 0.3) + 0.02 * Math.sin(t * 0.2), (tall ? 0.42 : -0.42) + 0.012 * Math.sin(t * 0.31), 2.4])), nose, 9 * k);
      out.push({ kind: "carrier", pos, axes: [[f[0] * long, f[1] * long, f[2] * long], [u[0] * (1 - 0.8 * k), u[1] * (1 - 0.8 * k), u[2] * (1 - 0.8 * k)], [d[0] * (1 - 0.8 * k), d[1] * (1 - 0.8 * k), d[2] * (1 - 0.8 * k)]], size: tall ? 0.26 : 0.36, sun: lamp0, gain: gain * (1 + 5 * go), fade: 1 - ss(0.75, 1, go), burn: jumped < 0 ? puff(t) : 1 });
      return;
    }
    const dock = (n: number) => {
      const h = n < 0 || n >= planets.length, e = h ? home(0) : stand(n, t, 0), eye: V = [Math.cos(e.th) * e.rho, e.y, Math.sin(e.th) * e.rho], c: V = h ? [0, 0, 0] : centre[n], f = unit(sub(eye, c)), r = unit(cross([0, 1, 0], f)), u = cross(f, r);
      const g = h ? { ...(tall ? gate.tall : gate.wide), head: gate.head } : { ...docks[planets[n].id], ...(tall && { at: docks[planets[n].id].tall }) }, unitSize = h ? 1 : planets[n].size, q = t * 0.12;
      return { pos: add(c, along(r, u, f, [g.at[0] + 0.05 * Math.sin(q), g.at[1] + 0.03 * Math.sin(q * 1.7), g.at[2]]), unitSize), nose: unit(along(r, u, f, g.head)), up: along(r, u, f, [0.1, 1, 0.1]), size: unitSize * g.size * (tall && !h ? 0.86 : 1), sun: h ? unit(along(r, u, f, [0.86, 0.5, 0.12])) : sunOf(n), near: h ? undefined : ([...c, unitSize] as [number, number, number, number]), tint: h ? undefined : planets[n].tint };
    };
    const a = dock(leg - 1), b = dock(leg), q = clamp(along01 / 0.42), x = ss(0, 1, q), w = ss(0, 0.26, q) * ss(1, 0.7, q), l = lanes[leg], wide = tall ? 0.55 : 1;
    const lane = lerp(l.from, l.to, q), way = sub(l.to, l.from), pos = lerp(lerp(a.pos, b.pos, x), add(cam, see([lane[0] * wide, lane[1], lane[2]])), w), size = Math.exp(mix(mix(Math.log(a.size), Math.log(b.size), x), Math.log(l.size * (tall ? 0.72 : 1)), w));
    const nose = unit(lerp(lerp(a.nose, b.nose, x), unit(see([way[0] * wide, way[1] * 0.6, way[2]])), w)), up = unit(lerp(lerp(a.up, b.up, x), U, w)), end = x < 0.5 ? a : b, axes = facing(nose, up), sun = unit(lerp(lerp(a.sun, b.sun, x), lamp0, w)), push = Math.max(puff(t), ss(0, 0.06, q) * ss(0.86, 0.72, q));
    out.push({ kind: "carrier", pos, axes, size, sun, gain, burn: push, inside: w > 0.05, ...(w < 0.05 && { near: end.near, tint: end.tint }) });
    // its two boats fly beside it on the way
    if (w > 0.02) for (const n of [0, 1]) out.push({ kind: "tug", pos: add(add(add(pos, axes[1], (n ? -0.42 : -0.3) * size), axes[0], (n ? -0.5 : 0.35) * size), axes[2], (n ? 0.3 : -0.25) * size), axes, size: size * 0.17, sun, gain, fade: w, burn: 1, inside: true, phase: n + 1 });
  };
  let front = 0;
  const gaze: [number, number] = [0, 0]; // where the visitor's hand is, as the creatures notice it: slowly
  /** Everyone who is out there at this moment. */
  const visitors = (t: number, dt: number, centre: readonly V[], sunOf: (n: number) => V, gain: number): One[] => {
    const out: One[] = [], step = hq ? 1 : dt / 0.8, heed = 1 - Math.exp(-dt * 1.1), here = mx > -1e3;
    gaze[0] += ((here ? (mx / W) * 2 - 1 : 0) - gaze[0]) * heed; gaze[1] += ((here ? 1 - (my / H) * 2 : 0) - gaze[1]) * heed;
    const towards = (a: number, b: number) => a + Math.max(-step, Math.min(step, b - a));
    front = towards(front, stop < 1 && now < pace.hero + 0.6 && !roam && !hole?.busy() && open < 0.12 ? 1 : 0);
    if (front > 0) {
      const e = home(0), eye: V = [Math.cos(e.th) * e.rho, e.y, Math.sin(e.th) * e.rho], f = unit(eye), r = unit(cross([0, 1, 0], f)), u = cross(f, r), g = tall ? gate.tall : gate.wide, q = t * 0.12;
      const k: V = [g.at[0] + 0.06 * Math.sin(q), g.at[1] + 0.03 * Math.sin(q * 1.7), g.at[2]], c = along(r, u, f, k), axes = facing(along(r, u, f, gate.head), along(r, u, f, [0.12, 1, 0.1])), [n, , s] = axes, z = g.size;
      const more = { sun: unit(along(r, u, f, [0.86, 0.5, 0.12])), gain, fade: front }; // lit by the heart of the galaxy
      const hole = add(add(c, n, 0.72 * z), s, -0.16 * z), out3 = (v: V): V => [dot(v, r), dot(v, u), dot(v, f)];
      flight({ from: out3(hole), via: out3(add(add(hole, s, -0.34 * z), n, 0.12 * z)), to: tall ? [0.9, 1.75, 2.8] : [-0.5, 1.15, 3], at: 0.32, secs: 15, rest: 0.25, n: 2, size: 0.075, gap: 0.06, wedge: 0 }, t + 4, [0, 0, 0], r, u, f, 1, more, out);
    }
    voyage(t, centre, sunOf, gain, out);
    planets.forEach((pl, n) => {
      vis[n] = towards(vis[n], roam || (stop >= 0 && Math.abs(n - stop) < 2) ? 1 : 0);
      if (vis[n] <= 0) return;
      const c = centre[n], e = stand(n, t, 0), eye: V = [Math.cos(e.th) * e.rho, e.y, Math.sin(e.th) * e.rho], f = unit(sub(eye, c)), r = unit(cross([0, 1, 0], f)), u = cross(f, r), more = { sun: sunOf(n), near: [...c, pl.size] as [number, number, number, number], gain, fade: vis[n] * (n === MOON ? 1 - ss(0, 0.5, quiet) : 1), tint: pl.tint };
      for (const g of guests[pl.id] ?? []) {
        const a = (tall && g.tall) || g.at, q = t * 0.31 + g.phase, k: V = [a[0] + g.sway[0] * Math.sin(q), a[1] + g.sway[1] * Math.sin(q * 1.37 + 1), a[2] + g.sway[2] * Math.cos(q * 0.8)];
        const alive = g.kind === "carrier" ? 0 : 1, turned: V = [g.head[0] + g.sway[0] * 0.6 * Math.cos(q) + alive * gaze[0] * 0.22, g.head[1] + g.sway[1] * 0.9 * Math.cos(q * 1.37 + 1) + alive * gaze[1] * 0.4, g.head[2]];
        out.push({ ...more, kind: g.kind, pos: add(c, along(r, u, f, k), pl.size), axes: facing(along(r, u, f, turned), along(r, u, f, g.up ?? [0, 1, 0])), size: pl.size * g.size * (tall ? 0.86 : 1), phase: g.phase, amp: g.amp, burn: g.kind === "carrier" ? puff(t + 6) : 0 });
      }
      for (const o of fleets[pl.id] ?? []) {
        // on a phone the gate stands higher, and its ships with it
        const d: V = tall && pl.id === "mars" ? [0.57, 0.33, -0.15] : [0, 0, 0], q = d[0] ? { ...o, from: [-0.02, 0.86, 0.42] as V, via: add(o.via, d), to: add(o.to, d) } : o;
        flight(q, t, c, r, u, f, pl.size, more, out);
      }
    });
    return out;
  };

  // ---- pointer: it nudges what it passes, and a drag spins what is in front
  let mx = -1e4, my = -1e4, grab: { x: number; y: number; id: number } | null = null, pinch = 0, stop = -1, lean: [number, number] = [0, 0];
  const fingers = new Map<number, [number, number]>();
  const at = (e: PointerEvent) => { const b = stage.getBoundingClientRect(); mx = e.clientX - b.left; my = e.clientY - b.top; };
  let tap = { x: 0, y: 0, t: 0 };
  stage.addEventListener("pointermove", (e) => {
    at(e);
    if (hole) { const r = hole.drag(mx, my, false); if (r) { onProbe(r); return; } if (!(e.target as Element).closest("a, button, input")) hole.shine(mx, my, false, performance.now() / 1000); }
    if (fingers.has(e.pointerId)) fingers.set(e.pointerId, [e.clientX, e.clientY]);
    if (roam && fingers.size === 2) {
      const [a, b] = [...fingers.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (pinch) reach = Math.min(1.7, Math.max(low, reach * (pinch / d)));
      pinch = d;
      return;
    }
    if (grab?.id === e.pointerId) {
      const dx = e.clientX - grab.x, dy = e.clientY - grab.y, unit = Math.min(W, H);
      if (stop >= 0) whirl[stop] = (dx / W) * 9;
      else {
        yaw += (dx / unit) * 2.6; vy = vy * 0.6 + (dx / unit) * 2.6 * 24;
        if (roam || e.pointerType === "mouse") { pitch += (dy / unit) * 2; vp = vp * 0.6 + (dy / unit) * 2 * 24; }
      }
      grab.x = e.clientX; grab.y = e.clientY;
    }
  }, { signal, passive: true });
  stage.addEventListener("wheel", (e) => {
    if (!roam) return;
    e.preventDefault(); e.stopPropagation();
    reach = Math.min(1.7, Math.max(low, reach * Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * 0.0022)));
  }, { signal, passive: false });
  stage.addEventListener("pointerdown", (e) => { at(e); fingers.set(e.pointerId, [e.clientX, e.clientY]); pinch = 0; tap = { x: e.clientX, y: e.clientY, t: e.timeStamp }; hole?.drag(mx, my, true); if (!(e.target as Element).closest("a, button, input, label")) grab = { x: e.clientX, y: e.clientY, id: e.pointerId }; }, { signal, passive: true });
  for (const n of ["pointerup", "pointercancel", "pointerleave"] as const) addEventListener(n, (e) => {
    if (n === "pointerup" && grab && hole && Math.hypot((e as PointerEvent).clientX - tap.x, (e as PointerEvent).clientY - tap.y) < 9 && e.timeStamp - tap.t < 400) { at(e as PointerEvent); hole.shine(mx, my, true, performance.now() / 1000); }
    hole?.drop(); grab = null; pinch = 0; fingers.delete((e as PointerEvent).pointerId); }, { signal, passive: true });
  stage.addEventListener("pointerleave", () => { mx = my = -1e4; }, { signal, passive: true });

  // a tap on the Sun sends a wave through the galaxy, and with it a flare
  const core = { x: 0, y: 0, r: 0 };
  stage.addEventListener("click", (e) => {
    const b = stage.getBoundingClientRect();
    if (stop < 0 && !(e.target as Element).closest("a, button, input, label") && Math.hypot(e.clientX - b.left - core.x, e.clientY - b.top - core.y) < Math.max(34, core.r * 0.24) && (waves.push({ t: performance.now() / 1000, k: 0.9 }), waves.length > 4)) waves.shift();
  }, { signal });
  let raf = 0, last = 0, now = -1, slow = 0, step = 1, seen = 0, ready = false, odd = 0, held = 0, fixed = false;
  // rings of light that run out from the middle when the visitor writes: when each began and how strong it is
  const waves: { t: number; k: number }[] = [];
  let glow = 0;
  const discs: Disc[] = planets.map(() => ({ x: 0, y: 0, r: 0, seen: false }));

  const draw = (t: number) => {
    raf = 0;
    const w = where();
    if (w.hidden || document.hidden || gl.isContextLost()) { last = 0; return; }
    kick();
    if (w.rest && glow < 0.02 && ++odd % 2) return; // behind the words further down, half the frames are plenty
    const dt = last ? Math.min(0.05, (t - last) / 1000) : 0.016;
    if (!hq && last && !w.rest) {
      slow = slow * 0.9 + Math.min(250, t - last) * 0.1;
      // Fewer pixels when frames come late. If that didn't help, the screen itself is slow (battery saver), so the sharpness comes back.
      if (++seen > (slow > 40 ? 14 : 45) && !fixed) {
        if (held && slow > held * 0.93 && slow < 38) { scale /= step; fixed = true; size(); }
        else if (slow > 21 && dpr * (step = slow > 40 ? 0.72 : 0.84) >= Math.min(1.15, (devicePixelRatio || 1) * 0.58)) { held = slow; scale *= step; seen = 0; size(); hole?.pace(slow > 40 ? 4 : weak ? 3 : 2); }
        else held = 0;
      }
    }
    last = t;
    const s = t / 1000;
    now = now < 0 || Math.abs(w.at - now) > 2.4 ? w.at : now + (w.at - now) * (1 - Math.exp(-dt * 7));
    if (hq) now = w.at;
    sway = 0.16 * Math.sin(s * 0.07);

    // which part of the trip this is
    let pose: Pose, gain = 1, focus = 0, dawn: V | null = null, early = false;
    quiet = 0; leg = 0; along01 = 0; resting = w.rest; leave = w.leave ?? 0;
    const g = (now - pace.hero) / pace.stop, i = Math.floor(g), p = played(g - i);
    if (w.rest) { pose = home(0); if (!tall) pose.at = [0.64, 0.06]; stop = -1; gain = w.dim ?? 1; }
    else if (now < pace.hero) { pose = home(ss(0, 1, now / pace.hero)); stop = -1; }
    else if (i < N) {
      stop = i;
      const k = clamp((p - 0.36) / 0.64);
      pose = p < 0.4 ? between(i ? stand(i - 1, s, 1) : home(1), stand(i, s, 0), p / 0.4) : stand(i, s, k);
      focus = ss(0.05, 0.36, p);
      if (i === MOON && p < 0.46) { const q = rise(p, s); pose = q.pose; quiet = q.on; dawn = q.sun; early = p < 0.15; }
      leg = i; along01 = p;
      if (p > 0.1) sharp(i);
      if (p > 0.45) sharp(i + 1);
    } else {
      stop = -1;
      const k = clamp((g - N) * (pace.stop / pace.out));
      leg = N; along01 = k * 0.42;
      pose = between(stand(N - 1, s, 1), home(0), k);
      gain = 1 - ss(0.7, 1, k);
    }
    // free view: the same camera, swung around the middle by hand
    open += ((roam ? 1 : 0) - open) * (1 - Math.exp(-dt * 3.2));
    if (Math.abs(open - (roam ? 1 : 0)) < 0.001) open = roam ? 1 : 0;
    if (stop < 0 && !w.rest) {
      const hold = grab ? 0 : 1, keep = Math.max(open, 1 - ss(0.1, 0.95, now / pace.hero));
      if (hold) { yaw += (vy + open * 0.05) * dt; pitch += vp * dt; }
      vy *= Math.exp(-dt * (grab ? 14 : 2.2)); vp *= Math.exp(-dt * (grab ? 14 : 2.6));
      yaw = Math.atan2(Math.sin(yaw), Math.cos(yaw));
      if (!roam && !grab) { const back = Math.exp(-dt * (now > 0.04 ? 3 : 0.25)); yaw *= back; pitch *= back; }
      if (!roam) reach += (1 - reach) * (1 - Math.exp(-dt * 2.5));
      zoom += (reach - zoom) * (1 - Math.exp(-dt * 7));
      const r0 = Math.hypot(pose.rho, pose.y); low = 0.6 / r0; // close enough to be among the stars
      const e0 = Math.atan2(pose.y, pose.rho), e1 = Math.max(-1.3, Math.min(1.35, e0 + pitch * keep)), far = r0 * mix(1, zoom, keep);
      pitch = keep > 0.01 ? (e1 - e0) / keep : 0;
      pose = { th: pose.th + yaw * keep, rho: Math.cos(e1) * far, y: Math.sin(e1) * far, to: pose.to, at: [pose.at[0] * (1 - open), pose.at[1] * (1 - open)], roll: pose.roll * (1 - open) };
    } else { yaw *= 0.9; pitch *= 0.9; reach = zoom = 1; }
    // left alone, the planets travel: the near ones faster, as real ones do
    run.forEach((v, n) => {
      if (roam) run[n] += dt * (n === MOON ? 0.32 : 0.11 * Math.pow(planets[n].orbit[1] / 1.6, -1.5));
      else if (v) { const q = Math.atan2(Math.sin(v), Math.cos(v)); run[n] = Math.abs(q) < 1e-4 ? 0 : q * Math.exp(-dt * 2.6); }
    });
    if (now > pace.hero * 0.3) sharp(0);
    lean[0] += (((mx < -999 ? 0 : mx / W - 0.5) * 0.07) - lean[0]) * (1 - Math.exp(-dt * 3));
    lean[1] += (((my < -999 ? 0 : my / H - 0.5) * 0.05) - lean[1]) * (1 - Math.exp(-dt * 3));
    const eye: V = [Math.cos(pose.th + lean[0]) * pose.rho, pose.y + lean[1] * pose.rho * 0.5, Math.sin(pose.th + lean[0]) * pose.rho];
    // flying in, the camera sinks towards the disc and looks past the middle, so the arms stretch out like land
    const deep = stop < 0 ? 1 - ss(0.6, 1.9, len(eye)) : 0, aloft = add(eye, TILT, -dot(eye, TILT) * 0.66 * deep), over = unit(add(aloft, TILT, -dot(aloft, TILT)));
    let cam = aloft;
    let F = unit(sub(add(pose.to, over, -0.22 * deep), cam));
    const up = unit(add([0, 1, 0], TILT, deep * 3));
    let R = unit(cross(F, up)), U = cross(R, F);
    const cr = Math.cos(pose.roll), sr = Math.sin(pose.roll);
    [R, U] = [add([R[0] * cr, R[1] * cr, R[2] * cr], U, sr), add([U[0] * cr, U[1] * cr, U[2] * cr], R, -sr)];
    const aspect = W / H, tan = wide * (pose.lens ?? 1), tx = tan * aspect;
    const holeGain = gain * (w.rest ? 0.6 : stop < 0 ? 1 : mix(1, 0.7, focus));
    if (hole) { // it may take the camera for its close view
      const v: HoleView = hole.look({ cam, R, U, F, at: pose.at, tx, tan }, hq ? 1 : dt, W, H, tall, holeGain);
      ({ cam, R, U, F } = v); pose.at = v.at;
    }
    const flat = (c: V) => { const d = sub(c, cam), z = dot(d, F); return { x: dot(d, R) / z / tx + pose.at[0], y: dot(d, U) / z / tan + pose.at[1], z }; };

    // springs: planets drift, get out of the pointer's way and swing back
    const centre = planets.map((pl, n) => {
      const c = add(place(n, s), push[n]), f = flat(c), v = speed[n];
      const sx = (f.x * 0.5 + 0.5) * W, sy = (0.5 - f.y * 0.5) * H, dx = sx - mx, dy = sy - my, d = Math.hypot(dx, dy), reach = stop < 0 ? 170 : 0;
      const a = reach && d < reach && f.z > 0 && !grab ? (1 - d / reach) ** 2 * 1.6 : 0;
      for (let q = 0; q < 3; q++) {
        v[q] += (-push[n][q] * 14 + (R[q] * dx - U[q] * dy) / (d + 1) * a) * dt;
        v[q] *= Math.exp(-dt * 2.1);
        push[n][q] += v[q] * dt;
      }
      whirl[n] *= Math.exp(-dt * (grab && n === stop ? 9 : 1.1));
      // Earth keeps the Philippines in view; the rest turn freely
      turn[n] -= (pl.id === "earth" ? (turn[n] - pl.turn - 0.16 * Math.sin(s * 0.12)) * 0.7 : pl.spin) * dt + whirl[n] * dt;
      return c;
    });
    glow *= Math.exp(-dt * 1.3);
    orbTurn += (0.05 + 0.5 * glow) * dt;
    if (w.rest) gain *= 1 + glow * 4.5;
    // Chrome cuts a flat canvas at the wrong end when a section covers part of it. A turn too small to see avoids that.
    canvas.style.rotate = w.rest ? "0.003deg" : "";
    while (waves.length && s - waves[0].t > 2.4) waves.shift();
    const ripple = new Float32Array(8).fill(0);
    waves.forEach((v, n) => { const k = (s - v.t) / 2.4; ripple[n * 2] = k * 1.15; ripple[n * 2 + 1] = 1.7 * v.k * (1 - k) ** 1.2 * Math.min(1, k * 12); });

    // ---- drawing, far to near
    company.shade(s);
    if (!w.rest && now > 0.12 && !saver) void company.polish();
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const [ax, ay] = pose.at, zn = 0.01, zf = 120, A = (zf + zn) / (zf - zn), B = (-2 * zf * zn) / (zf - zn);
    const row = (v: V, k: number, sh: number) => [v[0] / k + F[0] * sh, v[1] / k + F[1] * sh, v[2] / k + F[2] * sh, -(dot(v, cam) / k + dot(F, cam) * sh)];
    const X = row(R, tx, ax), Y = row(U, tan, ay), Z = [F[0] * A, F[1] * A, F[2] * A, -dot(F, cam) * A + B], Q = [F[0], F[1], F[2], -dot(F, cam)];
    const view = new Float32Array([0, 1, 2, 3].flatMap((c) => [X[c], Y[c], Z[c], Q[c]]));
    const px = (2 * tan) / canvas.height;

    gl.useProgram(sky.p);
    gl.bindVertexArray(quad.va);
    gl.uniform4f(sky.u.uBox, -1, -1, 1, 1);
    gl.uniform3f(sky.u.uR, ...R); gl.uniform3f(sky.u.uU, ...U); gl.uniform3f(sky.u.uF, ...F);
    gl.uniform2f(sky.u.uShift, ax, ay); gl.uniform2f(sky.u.uTan, tx, tan);
    // the newest answer to the visitor also runs through space as a ripple, from the galaxy or from the black hole
    const wave = waves.length ? waves.reduce((a, b) => (b.t > a.t ? b : a)) : undefined, gone = wave ? (s - wave.t) / 2.4 : 1, l0 = -1 / Math.hypot(...cam), shake = hole?.swell(s) ?? [0, 0];
    const since = (n: string) => (born[n] ? clamp((t - born[n]) / 1200) : 0);
    const heavens = (u: typeof sky.u) => {
      gl.uniform1f(u.uGain, gain * (0.7 + 1.1 * open)); gl.uniform1i(u.uMap, 0); gl.uniform1i(u.uPair, 1); gl.uniform2f(u.uSeen, since("heaven"), since("pair"));
      if (shake[1] > 0) { gl.uniform3f(u.uHeart, ...hole!.dir()); gl.uniform2f(u.uSwell, ...shake); }
      else { gl.uniform3f(u.uHeart, cam[0] * l0, cam[1] * l0, cam[2] * l0); gl.uniform2f(u.uSwell, gone * 1.9, wave && gone < 1 ? 0.075 * wave.k * (1 - gone) ** 1.2 * Math.min(1, gone * 8) : 0); }
    };
    heavens(sky.u);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tex.pair ?? blank);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex.heaven ?? blank);
    const lid = hole?.cover();
    for (const b of lid ? [[-1, -1, 1, lid[1]], [-1, lid[3], 1, 1], [-1, lid[1], lid[0], lid[3]], [lid[2], lid[1], 1, lid[3]]] : [[-1, -1, 1, 1]]) if (b[2] > b[0] && b[3] > b[1]) { gl.uniform4f(sky.u.uBox, b[0], b[1], b[2], b[3]); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    hole?.draw(s, dt, dpr, holeGain, heavens);

    if (ready && !w.rest) { const f = flat(add(cam, doomed)), r = (tall ? 0.034 : 0.05) / tan; if (f.z > 0.1) nova.draw(s, f.x, f.y, r / aspect, r, gain * mix(1, 0.4, focus)); }

    gl.useProgram(star.p);
    hole?.bend(star.u);
    gl.bindVertexArray(stars.va);
    gl.uniformMatrix4fv(star.u.uView, false, view);
    gl.uniform2f(star.u.uPix, aspect, dpr);
    gl.uniform1f(star.u.uTime, s);
    gl.uniform1f(star.u.uGain, gain * (1.1 + 0.9 * open));
    gl.drawArrays(gl.POINTS, 0, stars.count);
    if (hole) { const m = flat([0, 0, 0]); hole.falls(s, dt, dpr, holeGain, m.z > 1.5 && !w.rest ? { x: m.x, y: m.y, r: 1 / Math.sqrt(m.z * m.z - 1) / tan } : null); }

    const orbits = (side: number) => {
      gl.useProgram(orbit.p);
      gl.bindVertexArray(ribbon.va);
      gl.uniformMatrix4fv(orbit.u.uView, false, view);
      gl.uniform2f(orbit.u.uPix, aspect, (1.5 * dpr) / canvas.height);
      gl.uniform3f(orbit.u.uCam, ...cam);
      gl.uniform1f(orbit.u.uSide, side);
      planets.forEach((pl, n) => {
        if (pl.id === "moon") return;
        const c = place(n, s), th = Math.atan2(c[2], c[0]);
        gl.uniform4f(orbit.u.uOrbit, Math.hypot(c[0], c[2]), c[1], 0, 0);
        gl.uniform1f(orbit.u.uAt, th);
        gl.uniform1f(orbit.u.uGain, gain * (stop < 0 ? 1 : mix(1, 0.35, focus)));
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, ribbon.count);
      });
    };
    const belt = (side: number) => {
      gl.useProgram(rock.p);
      gl.bindVertexArray(rocks.va);
      gl.uniformMatrix4fv(rock.u.uView, false, view);
      gl.uniform3f(rock.u.uCam, ...cam); gl.uniform3f(rock.u.uSun, ...day);
      gl.uniform4f(rock.u.uSet, s, side, dpr * H / 900, tall ? 0.6 : 1);
      gl.uniform1f(rock.u.uGain, gain * (stop < 0 ? 1 : mix(1, 0.4, focus)));
      gl.drawArrays(gl.POINTS, 0, rocks.count);
    };
    const body = (pr: typeof ball, c: V, r: number, room: number) => {
      const f = flat(c), d2 = dot(sub(c, cam), sub(c, cam));
      let box: [number, number, number, number] = [-1, -1, 1, 1];
      const R1 = r * room;
      if (d2 > R1 * R1 * (room < 1.2 ? 4 : 1.05)) {
        if (f.z < -R1) return false;
        const e = R1 / Math.sqrt(d2 - R1 * R1) * (1 + 0.5 * Math.hypot((f.x - ax) * tx, (f.y - ay) * tan));
        if (f.z > R1) box = [Math.max(-1, f.x - (e / tx) * 1.12), Math.max(-1, f.y - (e / tan) * 1.12), Math.min(1, f.x + (e / tx) * 1.12), Math.min(1, f.y + (e / tan) * 1.12)];
      }
      if (box[0] >= box[2] || box[1] >= box[3]) return false;
      gl.useProgram(pr.p);
      gl.bindVertexArray(quad.va);
      const u = pr.u;
      gl.uniform4f(u.uBox, ...box);
      gl.uniform3f(u.uCam, ...cam); gl.uniform3f(u.uR, ...R); gl.uniform3f(u.uU, ...U); gl.uniform3f(u.uF, ...F); gl.uniform3f(u.uC, ...c);
      gl.uniform2f(u.uShift, ax, ay); gl.uniform3f(u.uLens, tx, tan, px); gl.uniform1f(u.uSize, r);
      return true;
    };
    // is the glass sphere in front of this planet?
    const hides = (c: V) => { if (len(cam) < 1.02) return false; const v = sub(c, cam), l = len(v), u = unit(v), b = -dot(cam, u); return b > 0 && b < l && dot(cam, cam) - b * b < 0.9; };
    const suns3: V[] = [];
    const lamp = unit(add(add([R[0] * -0.62, R[1] * -0.62, R[2] * -0.62], U, 0.62), F, -0.48));
    const all = planets.map((_, n) => ({ n, d: len(sub(centre[n], cam)) })).concat({ n: -1, d: len(cam) }).sort((a, b) => b.d - a.d);
    // one sun for everything out there: the planet the camera stands at decides where it is
    const sunAt = (n: number): V => {
      const v = planets[n].sun, lx = v[0] + (mx < -999 ? 0.22 * Math.sin(s * 0.23) : lean[0] / 0.07 * 1.3), ly = v[1] - (my < -999 ? 0.12 * Math.sin(s * 0.17) : lean[1] / 0.05 * 1.1);
      // the light leans towards the pointer, and wanders a little by itself on a phone
      const own = unit(add(add([R[0] * lx, R[1] * lx, R[2] * lx], U, ly), F, -v[2])), sun = unit(add(lamp, sub(own, lamp), n === stop ? focus : 0));
      return dawn ? unit(add(sun, sub(dawn, sun), early && n === MOON ? 1 : quiet)) : sun;
    };
    const day = stop >= 0 && stop < N ? sunAt(stop) : lamp;
    orbits(1); belt(1);
    for (const { n } of all) {
      if (n < 0) {
        const lit = clamp((t - (born.galaxy ?? t)) / 900);
        if (body(orb, [0, 0, 0], 1, 1.25)) {
          gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex.galaxy ?? blank);
          const n = TILT, a = unit(cross(n, [0, 0, 1])), b = cross(a, n);
          gl.uniformMatrix3fv(orb.u.uDisc, false, [...a, ...n, ...b]);
          gl.uniform3f(orb.u.uSun, ...lamp);
          gl.uniform1f(orb.u.uTurn, orbTurn);
          gl.uniform2fv(orb.u["uWave[0]"], ripple);
          gl.uniform1f(orb.u.uNear, 1 - ss(0.9, 2.6, len(cam)));
          gl.uniform1f(orb.u.uTime, s % 3600);
          helio.set(orb.u, s, cam, wave?.t ?? -1e3);
          gl.uniform1f(orb.u.uDeep, stop < 0 ? 0 : focus); gl.uniform1i(orb.u.uThin, weak || scale < 0.8 ? 2 : 0);
          gl.uniform1f(orb.u.uGain, gain * lit);
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
          gl.useProgram(suns.p);
          gl.bindVertexArray(inside.va);
          gl.uniformMatrix4fv(suns.u.uView, false, view);
          gl.uniformMatrix3fv(suns.u.uDisc, false, [...a, ...n, ...b]);
          gl.uniform2fv(suns.u["uWave[0]"], ripple);
          gl.uniform3f(suns.u.uSet, s, orbTurn, dpr * H / 900);
          gl.uniform3f(suns.u.uEye, ...cam);
          gl.uniform1f(suns.u.uGain, gain * lit * (stop < 0 ? 1 : mix(1, 0.45, focus)));
          gl.drawArrays(gl.POINTS, 0, inside.count);
        }
        orbits(-1); belt(-1);
        continue;
      }
      const pl = planets[n], c = centre[n], f = flat(c), d = len(sub(c, cam)), D = discs[n];
      D.seen = f.z > 0 && !hides(c); D.x = (f.x * 0.5 + 0.5) * W; D.y = (0.5 - f.y * 0.5) * H; D.r = (pl.size / Math.sqrt(Math.max(1e-4, d * d - pl.size ** 2)) / tan) * H * 0.5;
      if (!born[pl.id]) continue; // no map yet: better nothing than a black disc
      if (!body(ball, c, pl.size, pl.id === "saturn" ? 2.4 : 1.16)) continue;
      const u = ball.u, tl = pl.tilt * rad;
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex[pl.id] ?? blank); gl.uniform1i(u.uMap, 0);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tex["earth-air"] ?? blank); gl.uniform1i(u.uAir, 1);
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, tex.rings ?? blank); gl.uniform1i(u.uRing, 2);
      suns3[n] = sunAt(n);
      gl.uniform3f(u.uSun, ...suns3[n]);
      gl.uniformMatrix3fv(u.uBody, false, [Math.cos(tl), Math.sin(tl), 0, -Math.sin(tl), Math.cos(tl), 0, 0, 0, 1]);
      gl.uniform3f(u.uTint, ...pl.tint); gl.uniform1f(u.uHaze, pl.haze); gl.uniform1f(u.uRock, pl.rock); gl.uniform1f(u.uSpin, turn[n]);
      gl.uniform1i(u.uKind, pl.id === "saturn" ? 1 : pl.id === "earth" ? 2 : pl.id === "jupiter" ? 3 : pl.id === "neptune" ? 4 : 0);
      gl.uniform1f(u.uTime, s % 3600);
      gl.uniform1f(u.uGain, gain); gl.uniform1f(u.uFade, clamp((t - born[pl.id]) / 700));
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    if (!ready && tex.galaxy && t - born.galaxy > 60) { ready = true; onReady(); }
    // the ships and species, on top of the finished sky
    if (ready && !saver && (t - born.galaxy > 900 || hq)) {
      const balls = new Float32Array(36);
      planets.forEach((pl, n) => balls.set([...centre[n], pl.size], n * 4));
      if (len(cam) > 1.02) balls.set([0, 0, 0, 0.965], N * 4);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      eyes = [cam, R, U, F];
      company.draw(visitors(s, dt, centre, (n) => suns3[n] ?? lamp, gain), view, cam, balls, s);
      near.draw({ view, cam, balls, sun: day, time: s, gain: gain * (stop < 0 ? 1 : mix(1, 0.75, focus)), tall, lens: tan, height: canvas.height });
    }
    // the marker stands on the ground: its foot and its tip are two points in space
    const mark = (k: number, rise: number) => {
      const la = pin.lat * rad, lo = -pin.lon * rad + turn[EARTH], tl = planets[EARTH].tilt * rad, n: V = [Math.cos(la) * Math.cos(lo), Math.sin(la), Math.cos(la) * Math.sin(lo)];
      const v: V = [n[0] * Math.cos(tl) - n[1] * Math.sin(tl), n[0] * Math.sin(tl) + n[1] * Math.cos(tl), n[2]], c = centre[EARTH], f = flat(add(add(c, v, planets[EARTH].size * k), U, planets[EARTH].size * rise));
      return { x: (f.x * 0.5 + 0.5) * W, y: (0.5 - f.y * 0.5) * H, face: dot(v, unit(sub(cam, c))) };
    };
    const foot = mark(1, 0), tip = mark(1.12, 0.3);
    const mid = flat([0, 0, 0]);
    core.x = (mid.x * 0.5 + 0.5) * W; core.y = (0.5 - mid.y * 0.5) * H; core.r = H / Math.max(0.1, mid.z) / tan / 2;
    if (!w.rest) onFrame({ core, free: Math.max(open, hole?.spot().near ?? 0), hole: hole?.spot() ?? null, pin: { x: foot.x, y: foot.y, tx: tip.x, ty: tip.y, on: stop === EARTH ? ss(0.28, 0.42, p) * (1 - ss(0.5, 0.58, p)) * ss(0.2, 0.4, foot.face) : 0 }, stop: now < pace.hero ? -1 : Math.min(N, i), p: i < N ? p : clamp((g - N) * (pace.stop / pace.out)), discs });
  };
  const kick = () => { raf ||= requestAnimationFrame(draw); };
  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); canvas.style.visibility = "hidden"; }, { signal });
  addEventListener("scroll", kick, { signal, passive: true });
  addEventListener("resize", size, { signal });
  document.addEventListener("visibilitychange", kick, { signal });
  size();
  aim();
  addEventListener("resize", aim, { signal });
  void first();
  return {
    /** Lets go of the page and hands the camera to the visitor, or takes it back. */
    roam(on: boolean) { roam = on; if (on) reach = tall ? 1.12 : 0.92; kick(); },
    /** The close view of the black hole, and where its probe hangs. */
    hole: hole && { near(on: boolean) { hole!.near(on); kick(); }, set(r: number) { hole!.set(r); } },
    /** Answers the visitor: a ring of light runs through the stars. At full strength the planets feel it too. */
    pulse(k: number) {
      const t = performance.now() / 1000;
      if (k < 1 && waves.length && t - waves[waves.length - 1].t < 0.22) return;
      if (waves.length > 3) waves.shift();
      waves.push({ t, k });
      glow = Math.min(1, glow + k * 0.3);
      if (k >= 1) planets.forEach((_, n) => { const c = unit(place(n, t)); for (let q = 0; q < 3; q++) speed[n][q] += c[q] * 0.9; });
      kick();
    },
    /** Arrow keys turn it, plus and minus zoom. */
    nudge(x: number, y: number, z: number) { vy += x; vp += y; reach = Math.min(1.7, Math.max(low, reach * z)); kick(); },
    stop() {
      ac.abort();
      cancelAnimationFrame(raf);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
