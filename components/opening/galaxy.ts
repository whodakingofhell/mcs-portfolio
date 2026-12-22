/**
 * The opening shot: a spiral galaxy, a fall through its core, a pan to Earth and a drop into white cloud.
 * Raw WebGL2, no library. It draws only while the canvas can be seen and steps its own quality down on slow devices.
 */
import { scene } from "@/content/opening";
import { cue } from "@/lib/cue";
import { createType, loadType, TYPE_F, TYPE_V, type Piece, type TypeData } from "./type3d";
import { DUST_F, DUST_V, EARTH_F, GLOW_F, GLOW_V, STREAK_F, STREAK_V } from "./shaders";

type Els = {
  canvas: HTMLCanvasElement;
  dive: HTMLElement;
  stage: HTMLElement;
  head: HTMLElement;
  chars: HTMLElement[];
  bar: HTMLElement;
  hint: HTMLElement;
  stay: HTMLButtonElement;
  scrim: HTMLElement;
  /** Project screens that fly past. */
  screens: HTMLElement[];
  place: HTMLElement;
  /** The section that takes over once the clouds have closed. */
  next: HTMLElement;
  /** Shown only with ?stats in the address, to read the frame rate on a real device. */
  stats: HTMLElement | null;
};
type Prog = { p: WebGLProgram; u: Record<string, WebGLUniformLocation | null> };
type Globe = { C: number[]; R: number[]; sun: number[]; white: number; near: number; land: number[] };
/** x, y: resting place on screen, wide: its width. r, a: the same place on the disc. size: em there. off: from the pivot to the letter's origin. lag: place in the queue. */
type Char = { e: HTMLElement; key: string; x: number; y: number; r: number; a: number; size: number; off: [number, number]; lag: number };

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ss = (a: number, b: number, x: number) => {
  const k = clamp((x - a) / (b - a));
  return k * k * (3 - 2 * k);
};

const STARS = 4200;
const HINT = "Scroll to fall in";
/** The loading count never holds anyone back for longer than this. */
const COUNT_MS = 1200;
/** Stages of the shot, as a share of the scroll: core reached, swirl left behind, Earth ahead, touching cloud. */
const CORE = 0.27, SWIRL = 0.56;
/** How fast stars circle at radius r. Must match orbit() in the shader, so words and stars turn together. */
const SPIN = 0.34;

export function mountGalaxy(els: Els): () => void {
  const { canvas: cv, dive, stage, head, bar, hint, stay, scrim, next, place, stats } = els;
  const root = document.documentElement;
  const mq = matchMedia("(prefers-reduced-motion: reduce)");
  const ac = new AbortController();
  const { signal } = ac;
  const chars: Char[] = els.chars.map((e) => ({ e, key: e.textContent ?? "", x: 0, y: 0, r: 1, a: 0, size: 0, off: [0, 0], lag: 0 }));
  const copy = head.parentElement!;
  const small = Math.min(innerWidth, innerHeight) < 700;
  const size = small ? "small" : "large";

  let still = mq.matches, W = 1, H = 1, dpr = 1, raf = 0, last = 0, t = 40, born = 0;
  let mx = 0, my = 0, px = 0, py = 0, yaw = 0, tilt = 0, yawT = 0, tiltT = 0, on = false, hold = 0;
  let bk = 0;
  let prog = 0, track = 1, top0 = 0, dirty = true, wasBehind = false, dead = false;
  let nDust: number = scene.dust[size], nLine: number = scene.lines[size];
  let cap = small ? 1.5 : 2; // phones: speed first
  let gl: WebGL2RenderingContext | null = null;
  let P: Record<"dust" | "line" | "glow" | "earth" | "type", Prog>;
  let vao: WebGLVertexArrayObject[] = [];
  let tex: WebGLTexture | null = null, tex2: WebGLTexture | null = null, ready = 0, near = 0, texW = 4096;
  let map: ImageBitmap | null = null, region: ImageBitmap | null = null;
  let type: ReturnType<typeof createType> | null = null, typeData: TypeData | null = null;
  /** The way the headline faces: the axes of the resting camera. */
  let face = { x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] };
  let loaded = 0, counting = true;

  /* ---------- WebGL ---------- */
  function program(g: WebGL2RenderingContext, v: string, f: string): Prog {
    const p = g.createProgram()!;
    for (const [ty, src] of [[g.VERTEX_SHADER, v], [g.FRAGMENT_SHADER, f]] as const) {
      const s = g.createShader(ty)!;
      g.shaderSource(s, src);
      g.compileShader(s);
      if (!g.getShaderParameter(s, g.COMPILE_STATUS) && !g.isContextLost()) throw Error(g.getShaderInfoLog(s) ?? "shader");
      g.attachShader(p, s);
    }
    g.linkProgram(p);
    const u: Prog["u"] = {}, n = (g.getProgramParameter(p, g.ACTIVE_UNIFORMS) as number) || 0;
    for (let i = 0; i < n; i++) {
      const a = g.getActiveUniform(p, i)!;
      u[a.name] = g.getUniformLocation(p, a.name);
    }
    return { p, u };
  }

  function useMap(im: ImageBitmap, unit: 0 | 1) {
    if (!gl || gl.isContextLost()) return;
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, unit ? tex2 : tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (unit) near = 1;
    else {
      texW = im.width;
      ready = 1;
    }
    dirty = true;
    kick();
  }

  function useType(data: TypeData) {
    typeData = data;
    if (!gl || gl.isContextLost()) return;
    type = createType(gl, P.type.p, P.type.u, data);
    // The drawn letters take over from the page's own, which stay in place for reading and search.
    head.classList.toggle("op-solid", chars.every((c) => c.key.trim() === "" || c.key === "\u00a0" || type!.has(c.key)));
    dirty = true;
    kick();
  }

  async function loadMap() {
    const res = await fetch(scene.earth[size], { signal });
    if (!res.ok || !res.body) throw Error(String(res.status));
    const total = Number(res.headers.get("content-length")) || 0, parts: BlobPart[] = [], reader = res.body.getReader();
    for (let got = 0; ; ) {
      const { done, value } = await reader.read();
      if (done) break;
      parts.push(value);
      got += value.length;
      if (total) loaded = Math.min(1, got / total);
    }
    map = await createImageBitmap(new Blob(parts, { type: "image/webp" }));
    loaded = 1;
    if (!dead) useMap(map, 0);
    const near = await fetch(scene.region[size], { signal });
    if (!near.ok) throw Error(String(near.status));
    // Slopes are data, not colour, so the browser must not adjust them.
    region = await createImageBitmap(await near.blob(), { colorSpaceConversion: "none" });
    if (!dead) useMap(region, 1);
    warm();
  }
  /** Draws later parts of the shot into one hidden pixel, so the graphics card prepares them now and not in the middle of the fall. */
  function warm() {
    if (dead || !gl || gl.isContextLost()) return;
    gl.enable(gl.SCISSOR_TEST);
    gl.scissor(0, 0, 1, 1);
    for (const s of [0.45, 0.62, 0.9]) draw(gl, shot(s, false), s, 0, []);
    gl.disable(gl.SCISSOR_TEST);
    dirty = true;
    kick();
  }

  function initGL(): boolean {
    gl = cv.getContext("webgl2", { alpha: false, antialias: true, depth: true, powerPreference: "high-performance" });
    if (!gl) return false;
    const g = gl;
    P = { dust: program(g, DUST_V, DUST_F), line: program(g, STREAK_V, STREAK_F), glow: program(g, GLOW_V, GLOW_F), earth: program(g, GLOW_V, EARTH_F.replace("OCTAVES", small ? "3" : "5")), type: program(g, TYPE_V, TYPE_F) };
    type = null;
    let s = 7; // fixed seed: the same sky on every visit
    const rnd = () => ((s = (Math.imul(s ^ (s >>> 15), 1 | s) + 0x6d2b79f5) | 0) >>> 0) / 4294967296;
    const a = new Float32Array(scene.dust[size] * 4);
    for (let i = 0; i < a.length; i++) a[i] = rnd();
    for (let i = 0; i < a.length / 4; i++) a[i * 4 + 3] = i < STARS ? 0.99 : a[i * 4 + 3] * 0.98; // field stars first, so they can be drawn alone
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer());
    g.bufferData(g.ARRAY_BUFFER, a, g.STATIC_DRAW);
    vao = [0, 1].map((d) => {
      const v = g.createVertexArray()!;
      g.bindVertexArray(v);
      g.enableVertexAttribArray(0);
      g.vertexAttribPointer(0, 4, g.FLOAT, false, 0, 0);
      g.vertexAttribDivisor(0, d);
      return v;
    });
    g.enable(g.BLEND);
    g.clearColor(0, 0, 0, 1);
    // Until the Earth map arrives the globe shows plain cloud.
    [tex, tex2] = [0, 1].map((unit) => {
      const x = g.createTexture();
      g.activeTexture(g.TEXTURE0 + unit);
      g.bindTexture(g.TEXTURE_2D, x);
      g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, 1, 1, 0, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array([46, unit * 128, unit * 128, 255]));
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR);
      return x;
    });
    ready = near = 0;
    if (map) useMap(map, 0);
    if (region) useMap(region, 1);
    if (typeData) useType(typeData);
    return true;
  }

  /* Camera. s is the whole shot, 0..1. It falls to the core, bursts through white into a second spiral seen from
     above, flies out through its middle towards Earth, turns to the Philippines and drops into the cloud.
     behind: the galaxy as a page background, with bk going 0..1 as that section scrolls. rest: nobody has moved it. */
  function shot(s: number, behind: boolean, rest = false) {
    const w = cv.width, h = cv.height, asp = w / h, tall = asp < 0.8, swirl = !behind && s >= CORE;
    const free = behind || rest ? 0 : hold, d = Math.min(1, s / CORE), q = clamp((s - CORE) / (SWIRL - CORE));
    const fall = ss(0, 0.95, d), loose = rest ? 0 : 1 - fall, D = tall ? 4.9 : 3.7;
    let pitch, yw, roll = 0, dist, fov = 0.42, sx = 0, sy = 0;
    if (behind) {
      pitch = 0.92;
      yw = (scrollY / H) * 0.25;
      dist = tall ? 5.4 : 4.4;
      sx = tall ? 0 : 0.5 * (1 - ss(0.1, 0.9, bk));
    } else if (swirl) {
      pitch = 1.5;
      yw = 1.2 + q * 2.1;
      dist = mix(5.2, -0.5, Math.pow(q, 1.5));
      fov = 0.5;
    } else {
      pitch = clamp(mix(0.36, 0.6, fall) + (tilt + py * mix(0.05, 0.16, free)) * loose + free * 0.12, 0.06, 1.5708);
      yw = -0.5 + (yaw + px * mix(0.13, 0.28, free) + Math.sin(t * 0.55) * 0.045 * (1 - free)) * loose + d * 0.7;
      roll = mix(-0.1, 0, fall) * (1 - free);
      dist = D * (1 - 0.93 * Math.pow(d, 1.7)) + free * 1.3 * loose;
      fov = 0.42 + 0.2 * ss(0.3, 1, d);
      sy = (tall ? 0.12 : 0.08) * (1 - fall) * (1 - free);
    }
    const f = 1 / Math.tan(fov), n = 0.02, fr = 60;
    const cp = Math.cos(pitch), sp = Math.sin(pitch), cy = Math.cos(yw), sn = Math.sin(yw);
    const R = [[cy, 0, -sn, 0], [-sn * sp, cp, -cy * sp, 0], [sn * cp, sp, cy * cp, -dist]], cr = Math.cos(roll), sr = Math.sin(roll);
    const V = new Float32Array(16);
    for (let i = 0; i < 4; i++) {
      V[i * 4] = cr * R[0][i] - sr * R[1][i];
      V[i * 4 + 1] = sr * R[0][i] + cr * R[1][i];
      V[i * 4 + 2] = R[2][i];
    }
    V[15] = 1;
    const Pm = new Float32Array([f / asp, 0, 0, 0, 0, f, 0, 0, -sx, -sy, (fr + n) / (n - fr), -1, 0, 0, (2 * fr * n) / (n - fr), 0]);
    let earth: Globe | null = null;
    if (!behind && s > 0.46) {
      const rad = Math.PI / 180, come = ss(0.46, 0.74, s), land = ss(0.72, 0.94, s);
      // Earth starts as the light at the middle of the spiral. Its turn ends with the Philippines facing us, seen at a slant.
      const lon = (scene.land.lon + 62 * (1 - ss(0.5, 0.79, s))) * rad, lat = scene.land.lat * rad;
      const cl = Math.cos(lon), sl = Math.sin(lon), ca = Math.cos(lat), sa = Math.sin(lat);
      const lean = mix(0.1, 0.5, ss(0.66, 0.9, s)), ct = Math.cos(lean), st = Math.sin(lean);
      const z = Math.exp(mix(Math.log(60), Math.log(tall ? 4.6 : 3.05), come)), k = Math.pow(land, 0.85);
      const sunv = [-0.66, 0.4, 0.68], m = Math.hypot(...sunv);
      const up = [sl * ca, sa, cl * ca], no = [-sl * sa, ca, -cl * sa];
      earth = {
        C: [mix(tall ? 0 : 0.42 * ss(0.56, 0.74, s), 0, k), mix(tall ? 0.18 * come : -0.06 * come, -0.66, k), -mix(z, tall ? 1.6 : 1.36, k) + 0.12 * ss(0.92, 1, s)],
        // Columns: east, north and outward at the landing point, leaned back so the horizon stays in view.
        R: [cl, 0, -sl, ...[0, 1, 2].map((i) => no[i] * ct + up[i] * st), ...[0, 1, 2].map((i) => up[i] * ct - no[i] * st)],
        sun: sunv.map((v) => v / m),
        white: ss(0.91, 0.995, s),
        near: ss(0.6, 0.7, s),
        land: [Math.sin(scene.land.lon * rad) * ca, sa, Math.cos(scene.land.lon * rad) * ca],
      };
    }
    return {
      w, h, V, Pm, f, earth,
      core: [(sx * 0.5 + 0.5) * w, (sy * 0.5 + 0.5) * h],
      squash: swirl ? 1 : mix(0.62, 0.8, fall),
      glow: behind ? 0.6 : swirl ? 0.45 * (1 - ss(0.4, 0.7, q)) : 0.8 + 0.2 * fall,
      size: behind ? 1 : swirl ? 0.8 : 1 + 6 * Math.pow(clamp((d - 0.35) / 0.65), 2.5),
      warp: behind ? 0 : ss(0.72, 0.95, q) * (1 - ss(0.58, 0.68, s)) * 0.7,
      gain: behind ? 0.8 : swirl ? 0.95 * ss(0.05, 0.3, q) * (1 - ss(0.9, 1, q)) : 1,
      dusk: behind ? 0.6 : swirl ? 0.55 * ss(0.1, 0.35, q) * (1 - ss(0.7, 1, q)) : 1 - 0.5 * fall,
      flash: behind ? 0 : ss(CORE * 0.8, CORE * 0.985, s) * (1 - ss(CORE * 1.02, CORE * 1.32, s)),
    };
  }
  type Shot = ReturnType<typeof shot>;

  /** Where a point on the disc lands on screen, in CSS pixels, and how deep it is. */
  function project(c: Shot, r: number, a: number) {
    const x = Math.cos(a) * r, z = Math.sin(a) * r, { V, Pm } = c;
    const vx = V[0] * x + V[8] * z + V[12], vy = V[1] * x + V[9] * z + V[13], vz = V[2] * x + V[10] * z + V[14], w = -vz;
    return { x: (((Pm[0] * vx + Pm[8] * vz) / w) * 0.5 + 0.5) * W, y: (0.5 - ((Pm[5] * vy + Pm[9] * vz) / w) * 0.5) * H, w };
  }
  /** The other way round: which point of the disc sits behind this spot on screen. */
  function onDisc(c: Shot, x: number, y: number) {
    const { V, Pm } = c, nx = (x / W) * 2 - 1, ny = 1 - (y / H) * 2;
    const X = [0, 8, 12].map((i) => Pm[0] * V[i] + Pm[8] * V[i + 2] + nx * V[i + 2]);
    const Y = [0, 8, 12].map((i) => Pm[5] * V[i + 1] + Pm[9] * V[i + 2] + ny * V[i + 2]);
    const det = X[0] * Y[1] - X[1] * Y[0], px = (-X[2] * Y[1] + X[1] * Y[2]) / det, pz = (-X[0] * Y[2] + X[2] * Y[0]) / det;
    return { r: Math.hypot(px, pz), a: Math.atan2(pz, px) };
  }

  function draw(g: WebGL2RenderingContext, c: Shot, s: number, fade: number, solid: Piece[]) {
    const la = t * 0.16;
    g.viewport(0, 0, c.w, c.h);
    g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT);
    g.blendFunc(g.ONE, g.ONE);
    const setup = ({ p, u }: Prog) => {
      g.useProgram(p);
      g.uniformMatrix4fv(u.uView, false, c.V);
      g.uniformMatrix4fv(u.uProj, false, c.Pm);
      g.uniform1f(u.uStars, fade);
      g.uniform1f(u.uTime, t);
      g.uniform1f(u.uGain, c.gain * fade);
      g.uniform1f(u.uPx, (c.h / 900) * 2.6);
      g.uniform2f(u.uLamp, Math.cos(la) * 1.7, Math.sin(la) * 1.7);
    };
    if (!c.earth || c.earth.white < 1) {
      if (c.gain > 0) {
        setup(P.line);
        g.bindVertexArray(vao[1]);
        g.drawArraysInstanced(g.LINE_STRIP, 0, 16, nLine);
      }
      setup(P.dust);
      g.bindVertexArray(vao[0]);
      g.drawArrays(g.POINTS, 0, c.gain > 0 ? nDust : STARS);
      if (type && solid.length) {
        const V = c.V, back = [V[2], V[6], V[10]], eye = [0, 1, 2].map((i) => -(V[i * 4] * V[12] + V[i * 4 + 1] * V[13] + V[i * 4 + 2] * V[14]));
        const lit = [0, 1, 2].map((i) => back[i] * 0.72 + V[i * 4 + 1] * 0.55 - V[i * 4] * 0.42);
        type.draw(solid.filter((p) => p.cell >= 0), V, c.Pm, eye, lit);
        g.clear(g.DEPTH_BUFFER_BIT); // a passing logo never covers the headline
        type.draw(solid.filter((p) => p.cell < 0), V, c.Pm, eye, lit);
      }
      const { p, u } = P.glow;
      g.useProgram(p);
      g.uniform2f(u.uRes, c.w, c.h);
      g.uniform2f(u.uCore, c.core[0], c.core[1]);
      g.uniform1f(u.uDusk, c.dusk);
      g.uniform1f(u.uGlow, c.glow);
      g.uniform1f(u.uSize, c.size);
      g.uniform1f(u.uWarp, c.warp);
      g.uniform1f(u.uRush, s * 7 + t * 0.12);
      g.uniform1f(u.uSquash, c.squash);
      g.uniform1f(u.uGain, fade);
      g.uniform1f(u.uFlash, c.flash);
      g.drawArrays(g.TRIANGLES, 0, 3);
    }
    if (c.earth) {
      const { p, u } = P.earth, E = c.earth, [lo0, lo1] = scene.region.lon, [la0, la1] = scene.region.lat, k = Math.PI / 180;
      g.useProgram(p);
      g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
      g.activeTexture(g.TEXTURE0);
      g.bindTexture(g.TEXTURE_2D, tex);
      g.activeTexture(g.TEXTURE1);
      g.bindTexture(g.TEXTURE_2D, tex2);
      g.uniform2f(u.uRes, c.w, c.h);
      g.uniform1f(u.uF, c.f);
      g.uniform3fv(u.uC, E.C);
      g.uniform3fv(u.uSun, E.sun);
      g.uniform3fv(u.uLand, E.land);
      g.uniformMatrix3fv(u.uRot, false, E.R);
      g.uniform4f(u.uBox, lo0 * k, la0 * k, (lo1 - lo0) * k, (la1 - la0) * k);
      g.uniform1f(u.uNear, E.near * near);
      g.uniform1f(u.uPing, (t * 0.4) % 1);
      g.uniform1f(u.uWhite, E.white);
      g.uniform1f(u.uTime, t);
      g.uniform1f(u.uReady, ready);
      g.uniform1f(u.uTexW, texW);
      g.uniform1i(u.uMap, 0);
      g.uniform1i(u.uRegion, 1);
      g.drawArrays(g.TRIANGLES, 0, 3);
    }
  }

  /** No WebGL2: the same spiral, drawn once on a 2D canvas. */
  function draw2D() {
    const x = cv.getContext("2d");
    if (!x) return;
    const w = cv.width, h = cv.height, s = Math.min(w, h) * 0.3, cx = w * 0.5, cy = h * 0.46;
    x.fillStyle = "#000";
    x.fillRect(0, 0, w, h);
    x.fillStyle = "#fff";
    for (let i = 0; i < 16000; i++) {
      const r = 0.1 - Math.log(1 - Math.random() * 0.97) * 0.9, a = -Math.log(r) * 2.7 + (i % 2) * Math.PI + (Math.random() - 0.5) * (Math.random() * 2.6);
      x.globalAlpha = 0.15 + Math.random() * 0.6;
      x.fillRect(cx + Math.cos(a) * r * s, cy + Math.sin(a) * r * s * 0.42, 1.4, 1.4);
    }
    x.globalAlpha = 1;
  }

  /* ---------- Letters and logos: each has a real place on the disc and moves by the same rules as the stars ---------- */
  /** Falling in: the radius shrinks while the angle runs ahead, as it does for the dust. */
  const sink = (r: number, a: number, e: number) => {
    const to = r * (1 - e);
    return { r: to, a: a + 0.17 * (SPIN / 0.03) * Math.log((to + 0.45) / (r + 0.45)) };
  };
  const tiles = scene.tiles.map((_, i) => ({ r: [1.78, 1.86, 1.72][i % 3], a: 0.5 + (i * Math.PI * 2) / scene.tiles.length }));
  /** Everything solid in this frame. Letters keep the exact spot and size of the real headline, which stays in the page for reading and search. */
  function pieces(c: Shot, s: number): Piece[] {
    if (!type) return [];
    const out: Piece[] = [], k = s / (CORE * 0.8);
    const add = (key: string, r: number, a: number, x: number[], y: number[], z: number[], size: number, off: [number, number], alpha: number, cell: number, lift = 0) => {
      const at = [Math.cos(a) * r, lift, Math.sin(a) * r], m = new Float32Array(16);
      for (let i = 0; i < 3; i++) {
        m[i] = x[i] * size;
        m[4 + i] = y[i] * size;
        m[8 + i] = z[i] * size;
        m[12 + i] = at[i] + (x[i] * off[0] + y[i] * off[1]) * size;
      }
      m[15] = 1;
      out.push({ key, m, alpha, cell });
    };
    const turn = (v: number[], t: number) => [v[0] * Math.cos(t) - v[2] * Math.sin(t), v[1], v[0] * Math.sin(t) + v[2] * Math.cos(t)];
    for (const q of chars) {
      if (!type.has(q.key)) continue;
      let e = clamp((k - 0.04 - q.lag * 0.32) / 0.62);
      e = e * e * (1.6 - 0.6 * e);
      if (e > 0.98 || hold > 0.98) continue;
      const m = sink(q.r, q.a, e), t = m.a - q.a, lean = e * 1.5, X = turn(face.x, t);
      const Y = turn(face.y.map((v, i) => v * Math.cos(lean) - face.z[i] * Math.sin(lean)), t), Z = turn(face.z.map((v, i) => v * Math.cos(lean) + face.y[i] * Math.sin(lean)), t);
      add(q.key, m.r, m.a, X, Y, Z, q.size * Math.pow(1 - e, 0.7), q.off, clamp((1 - e) * 5) * (1 - hold), -1);
    }
    for (const [i, o] of tiles.entries()) {
      const e = ss(0.02 + i * 0.012, 0.14 + i * 0.012, s), r = o.r * (H > W ? 1.05 : 1);
      if (e > 0.98) continue;
      const m = sink(r, o.a - (SPIN / (r + 0.45)) * (t - 40), e), sway = Math.sin(t * 0.7 + i * 2) * 0.55 + e * 5;
      // Tiles face the lens and rock from side to side, so their thickness shows.
      const x = turn(face.x, sway), z = turn(face.z, sway);
      add("tile", m.r, m.a, x, face.y, z, (H > W ? 0.3 : 0.25) * Math.pow(1 - e, 0.7), [0, 0], clamp((1 - e) * 5), i, Math.sin(t * 0.9 + i) * 0.03);
    }
    return out;
  }

  /* ---------- Project screens: out of the middle of the spiral, past the lens ---------- */
  function fly(s: number) {
    for (const [i, e] of els.screens.entries()) {
      const at = CORE * 1.22 + i * 0.03, k = (s - at) / 0.12;
      if (k <= 0 || k >= 1) {
        if (e.style.visibility !== "hidden") e.style.visibility = "hidden";
        continue;
      }
      const z = mix(16, 0.55, Math.pow(k, 0.62)), a = i * 2.4 + 0.6 - k * 1.5, out = 0.62 + 0.1 * (i % 3), unit = Math.min(W, H * 1.2);
      e.style.visibility = "visible";
      e.style.opacity = String(ss(0, 0.12, k));
      e.style.zIndex = String(Math.round(200 / z)); // nearer screens cover farther ones
      e.style.transform = `translate(-50%,-50%) translate(${((Math.cos(a) * out * unit) / z).toFixed(1)}px,${((Math.sin(a) * out * unit) / z).toFixed(1)}px) scale(${(1.15 / z).toFixed(4)}) rotateX(${(22 - k * 34 + i * 5).toFixed(1)}deg) rotateY(${((i % 2 ? -1 : 1) * (42 - k * 58)).toFixed(1)}deg) rotateZ(${((i % 2 ? 1 : -1) * (26 - k * 34)).toFixed(1)}deg)`;
    }
  }

  /* ---------- Layout ---------- */
  function layout() {
    W = stage.clientWidth;
    H = stage.clientHeight;
    dpr = Math.min(devicePixelRatio || 1, cap);
    const w = Math.round(W * dpr), h = Math.round(H * dpr);
    if (cv.width !== w || cv.height !== h) {
      cv.width = w;
      cv.height = h;
    }
    const b = stage.getBoundingClientRect();
    for (const c of chars) {
      const q = c.e.getBoundingClientRect();
      c.x = q.left - b.left + q.width / 2;
      c.y = q.top - b.top + q.height / 2;
    }
    const rest = shot(0, false, true), V = rest.V, em = parseFloat(getComputedStyle(head).fontSize);
    face = { x: [V[0], V[4], V[8]], y: [V[1], V[5], V[9]], z: [V[2], V[6], V[10]] };
    for (const c of chars) {
      Object.assign(c, onDisc(rest, c.x, c.y));
      c.size = (em * 2 * project(rest, c.r, c.a).w) / (H * rest.f);
      c.off = [-c.e.offsetWidth / 2 / em, -(type?.mid ?? 0.36)];
    }
    // Each line leaves like a train: the letter furthest along the orbit goes first.
    for (const l of head.querySelectorAll(".op-line")) {
      const line = chars.filter((c) => l.contains(c.e)), ahead = l === head.querySelector(".op-line");
      line.forEach((c, i) => (c.lag = (ahead ? i : line.length - 1 - i) / (line.length - 1)));
    }
    top0 = dive.getBoundingClientRect().top + scrollY;
    track = dive.offsetHeight - H || 1; // done exactly when the next section reaches the top
    dirty = true;
    kick();
  }

  /* ---------- Loop: runs only while the canvas can be seen ---------- */
  const cues = [cue("core", CORE), cue("earth", SWIRL), cue("clouds", 0.91)];
  let fN = 0, fT = 0, slow = 0;
  function frame(now: number) {
    raf = 0;
    const raw = now - last, dt = Math.min(raw, 50) / 1000;
    last = now;
    if (!born) born = now;
    const target = still ? 0 : clamp((scrollY - top0) / track);
    prog = still ? 0 : prog + (target - prog) * (1 - Math.exp(-dt * 11));
    if (Math.abs(target - prog) < 0.0004) prog = target;
    if (on && target > 0.03) setStay(false);
    const ease = 1 - Math.exp(-dt * 5);
    hold += ((on ? 1 : 0) - hold) * ease;
    px += (mx - px) * ease;
    py += (my - py) * ease;
    yaw += (yawT - yaw) * ease;
    tilt += (tiltT - tilt) * ease;
    if (!still) t += dt * (1 + prog * 2.2);

    // Past the shot the canvas is covered, except behind any section marked data-galaxy.
    const past = next.getBoundingClientRect().top <= -1;
    const back = past && Array.from(document.querySelectorAll("[data-galaxy]"), (e) => e.getBoundingClientRect()).filter((r) => r.bottom > 0 && r.top < H);
    const behind = !!back && back.length > 0, seen = !past || behind;
    if (behind) bk = clamp((H - back[0].top) / (back[0].height + H));
    if (seen && gl) {
      if (!still || dirty || behind !== wasBehind) {
        const c = shot(prog, behind);
        draw(gl, c, prog, still ? 1 : ss(0, 900, now - born), !behind && prog < CORE ? pieces(c, prog) : []);
        if (!behind) {
          const E = c.earth, show = E ? ss(0.75, 0.79, prog) * (1 - ss(0.88, 0.92, prog)) : 0;
          if (E && show) {
            const at = [0, 1, 2].map((i) => E.C[i] + E.R[i * 3] * E.land[0] + E.R[i * 3 + 1] * E.land[1] + E.R[i * 3 + 2] * E.land[2]);
            const asp = c.w / c.h, z = -at[2];
            place.style.transform = `translate(${(((at[0] * c.f) / asp / z) * 0.5 + 0.5) * W}px,${(0.5 - ((at[1] * c.f) / z) * 0.5) * H}px)`;
          }
          place.style.opacity = show.toFixed(2);
        }
      }
    } else if (seen && dirty) draw2D();
    if (seen) dirty = false;
    wasBehind = behind;
    copy.style.visibility = prog >= CORE ? "hidden" : "";
    if (!still) {
      fly(prog);
      for (const f of cues) f(prog);
    }
    // The page's own headline only shows when the solid one cannot.
    if (!head.classList.contains("op-solid")) head.style.opacity = String(1 - ss(0.06, 0.18, prog));
    stage.classList.toggle("op-white", prog === 1);

    if (counting) {
      const over = now - born > COUNT_MS || loaded === 1 || still || !gl || target > 0;
      hint.textContent = over ? HINT : `Loading ${Math.round(loaded * 100)}%`;
      counting = !over;
    }
    const ui = 1 - ss(0.015, 0.08, prog);
    bar.style.opacity = String(ui);
    bar.style.visibility = ui < 0.02 ? "hidden" : "";
    scrim.style.opacity = on ? "" : String(1 - ss(0.04, 0.18, prog));
    if (still) return;

    // Step quality down if this device can't hold about 48fps for two seconds in a row.
    if (raw < 250 && prog < 0.95 && seen) {
      fN++;
      fT += raw;
    }
    if (fT > 600) {
      const fps = (fN * 1000) / fT;
      fN = fT = 0;
      if (stats) stats.textContent = `${Math.round(fps)} fps, ${nDust.toLocaleString("en")} particles, pixel ratio ${dpr.toFixed(2)}`;
      slow = fps < 48 ? slow + 1 : 0;
      if (slow >= 2 && gl) {
        slow = 0;
        if (cap > 1 && dpr > 1) {
          cap = Math.max(1, dpr - 0.5);
          layout();
        } else if (nDust > 24000) {
          nDust = Math.round(nDust * 0.7);
          nLine = Math.round(nLine * 0.7);
        } else if (cap > 0.75) {
          cap = 0.75;
          layout();
        }
      }
    }
    // Hidden, covered or fully white: stop until the next scroll.
    if (!document.hidden && seen && !(prog === 1 && target === 1 && !behind)) raf = requestAnimationFrame(frame);
  }
  function kick() {
    if (raf || dead || document.hidden) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }

  /* ---------- Click to stay ---------- */
  function setStay(v: boolean) {
    on = v && !still;
    root.classList.toggle("op-staying", on);
    stay.setAttribute("aria-pressed", String(on));
    if (!counting) hint.textContent = on ? "Move to look around, drag to turn" : HINT;
    if (!on) {
      yawT = tiltT = 0;
      yaw = Math.atan2(Math.sin(yaw), Math.cos(yaw));
    }
    kick();
  }
  let down: [number, number] | null = null, moved = false;
  stage.addEventListener("pointerdown", (e) => {
    if (e.button || (e.target as Element).closest("button, a")) return;
    down = [e.clientX, e.clientY];
    moved = false;
  }, { signal });
  addEventListener("pointermove", (e) => {
    if (e.pointerType === "mouse") {
      mx = (e.clientX / innerWidth) * 2 - 1;
      my = (e.clientY / innerHeight) * 2 - 1;
    }
    if (!down) return;
    const dx = e.clientX - down[0], dy = e.clientY - down[1];
    if (!moved && Math.hypot(dx, dy) < 6) return;
    moved = true;
    if (!on) return;
    stage.classList.add("op-drag");
    yawT += dx * 0.006;
    tiltT = clamp(tiltT + dy * 0.004, -0.34, 1);
    down = [e.clientX, e.clientY];
  }, { signal, passive: true });
  const up = (e: PointerEvent) => {
    if (down && !moved && e.type === "pointerup" && prog < 0.05) setStay(!on);
    down = null;
    stage.classList.remove("op-drag");
  };
  addEventListener("pointerup", up, { signal });
  addEventListener("pointercancel", up, { signal });
  stay.addEventListener("click", () => setStay(!on), { signal });
  addEventListener("keydown", (e) => {
    if (!on || document.querySelector("dialog[open]")) return;
    const k = { ArrowLeft: [-0.25, 0], ArrowRight: [0.25, 0], ArrowUp: [0, -0.12], ArrowDown: [0, 0.12] }[e.key];
    if (e.key === "Escape") setStay(false);
    else if (k) {
      e.preventDefault();
      yawT += k[0];
      tiltT = clamp(tiltT + k[1], -0.34, 1);
    }
  }, { signal });

  /* ---------- Wiring ---------- */
  function setMotion() {
    still = mq.matches || !gl;
    root.classList.toggle("op-still", still);
    if (still) setStay(false);
    prog = 0;
    layout();
  }
  function boot() {
    try {
      if (!initGL()) gl = null;
    } catch (e) {
      console.error(e);
      gl = null;
    }
  }
  cv.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    cancelAnimationFrame(raf);
    raf = 1; // blocks kick() until the context is back
  }, { signal });
  cv.addEventListener("webglcontextrestored", () => {
    raf = 0;
    boot();
    setMotion();
  }, { signal });
  mq.addEventListener("change", setMotion, { signal });
  addEventListener("scroll", kick, { signal, passive: true });
  document.addEventListener("visibilitychange", () => {
    cancelAnimationFrame(raf);
    raf = 0;
    kick();
  }, { signal });

  boot();
  setMotion();
  if (gl) loadType(signal).then((d) => { if (!dead) { useType(d); layout(); } }).catch((e) => { if (!dead) console.warn("3D letters did not load", e); });
  if (gl) loadMap().catch((e) => { if (!dead) console.warn("Earth map did not load", e); });
  const ro = new ResizeObserver(layout);
  ro.observe(stage);
  document.fonts?.ready.then(() => { if (!dead) layout(); });

  return () => {
    dead = true;
    ac.abort();
    ro.disconnect();
    cancelAnimationFrame(raf);
    root.classList.remove("op-staying", "op-still");
    if (gl) for (const { p } of Object.values(P)) gl.deleteProgram(p);
    map?.close();
    region?.close();
    typeData?.logos.close();
    head.classList.remove("op-solid");
  };
}
