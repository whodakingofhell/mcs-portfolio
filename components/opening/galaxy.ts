/**
 * The opening shot: a spiral galaxy, a fall through its core, a pan to Earth, a satellite fix on Metro Manila and a drop into night cloud.
 * Raw WebGL2, no library. It draws only while the canvas can be seen and steps its own quality down on slow devices.
 */
import { greeting, scene } from "@/content/opening";
import { cue } from "@/lib/cue";
import { invited, spell } from "./greeting";
import { DUST_F, EARTH_F, GLOW_F, GLOW_V, POINTER_F, STREAK_F, STREAK_V, WORD_V } from "./shaders";

type Els = {
  canvas: HTMLCanvasElement;
  dive: HTMLElement;
  stage: HTMLElement;
  bar: HTMLElement;
  hint: HTMLElement;
  stay: HTMLButtonElement;
  scrim: HTMLElement;
  /** Project screens that fly past. */
  screens: HTMLElement[];
  place: HTMLElement;
  /** The greeting as text: for screen readers, and shown when the stars stand still. */
  hello: HTMLElement;
  /** The section that takes over once the clouds have closed. */
  next: HTMLElement;
  /** Shown only with ?stats in the address, to read the frame rate on a real device. */
  stats: HTMLElement | null;
};
type Prog = { p: WebGLProgram; u: Record<string, WebGLUniformLocation | null> };
type Globe = { C: number[]; R: number[]; sun: number[]; close: number; near: number; land: number[] };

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
/** Seconds the greeting takes: gathering, holding, going home, and going home when the visitor scrolls on. */
const GATHER = 2.6, HELD = 2.8, HOME = 2.2, HURRY = 0.8;
/** Loading order of a row of pictures: every eighth, then every fourth, and so on. */
const rank = (i: number, n: number) => (i === n - 1 ? 0 : i % 8 === 0 ? 1 : i % 4 === 0 ? 2 : i % 2 === 0 ? 3 : 4);
/** Stages of the shot, as a share of the scroll: core reached, swirl left behind. */
const CORE = 0.27, SWIRL = 0.56;
export function mountGalaxy(els: Els): () => void {
  const { canvas: cv, dive, stage, bar, hint, stay, scrim, next, place, stats } = els;
  const [beam, pin, named, coords] = [".op-beam", ".op-pin", ".op-name", ".op-coords"].map((q) => place.querySelector<HTMLElement>(q)!);
  const sat = place.querySelector<HTMLCanvasElement>(".op-sat")!;
  const root = document.documentElement;
  const mq = matchMedia("(prefers-reduced-motion: reduce)");
  const ac = new AbortController();
  const { signal } = ac;
  const small = Math.min(innerWidth, innerHeight) < 700;
  const size = small ? "small" : "large";

  let still = mq.matches, W = 1, H = 1, dpr = 1, raf = 0, last = 0, t = 40, born = 0;
  let mx = 0, my = 0, px = 0, py = 0, yaw = 0, tilt = 0, yawT = 0, tiltT = 0, on = false, hold = 0;
  let bk = 0;
  let prog = 0, track = 1, top0 = 0, dirty = true, wasBehind = false, dead = false;
  let nDust: number = scene.dust[size], nLine: number = scene.lines[size];
  let cap = 2;
  let gl: WebGL2RenderingContext | null = null;
  let P: Record<"dust" | "line" | "glow" | "earth" | "pointer", Prog>;
  let vao: WebGLVertexArrayObject[] = [];
  let tex: WebGLTexture | null = null, tex2: WebGLTexture | null = null, ready = 0, near = 0, texW = 4096;
  let map: ImageBitmap | null = null, region: ImageBitmap | null = null;
  /** The greeting. word: its company, k: 0 at home, 1 spelled out. */
  let company = "", k = 0, held = 0, leaving = false, dots = 0, places: WebGLBuffer | null = null;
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
    for (const s of [0.45, 0.62, 0.86]) draw(gl, shot(s, false), s, 0);
    gl.disable(gl.SCISSOR_TEST);
    dirty = true;
    kick();
  }

  function initGL(): boolean {
    gl = cv.getContext("webgl2", { alpha: false, antialias: false, depth: false, powerPreference: "high-performance" });
    if (!gl) return false;
    const g = gl;
    P = { dust: program(g, WORD_V, DUST_F), line: program(g, STREAK_V, STREAK_F), glow: program(g, GLOW_V, GLOW_F), earth: program(g, GLOW_V, EARTH_F.replace("OCTAVES", small ? "3" : "5")), pointer: program(g, GLOW_V, POINTER_F) };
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
    places = g.createBuffer();
    g.bindVertexArray(vao[0]);
    g.bindBuffer(g.ARRAY_BUFFER, places);
    g.bufferData(g.ARRAY_BUFFER, a.byteLength, g.DYNAMIC_DRAW);
    g.enableVertexAttribArray(1);
    g.vertexAttribPointer(1, 4, g.FLOAT, false, 0, 0);
    if (company) write();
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
    return true;
  }

  /** Gives stars their places in the greeting. */
  function write() {
    if (!gl || !places || gl.isContextLost()) return;
    const room = Math.min(nDust - STARS, small ? 15000 : 30000), { to, dot } = spell(company, W, H, room, getComputedStyle(stage).fontFamily);
    dots = dot;
    gl.bindBuffer(gl.ARRAY_BUFFER, places);
    gl.bufferSubData(gl.ARRAY_BUFFER, STARS * 16, to);
  }
  async function greet() {
    const name = await invited(location.hash);
    if (!name || dead) return;
    els.hello.textContent = `${greeting.hello} ${name}`;
    els.hello.hidden = false;
    if (still) return;
    await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1200))]);
    if (dead || prog > 0.01) return;
    company = name;
    write();
    kick();
    dispatchEvent(new CustomEvent("mcs:sound", { detail: "greet" }));
  }

  /* Camera. s is the whole shot, 0..1. It falls to the core, bursts through its light into a second spiral seen from
     above, flies out through its middle towards Earth, turns to the Philippines and drops into the cloud.
     behind: the galaxy as a page background, with bk going 0..1 as that section scrolls. */
  function shot(s: number, behind: boolean) {
    const w = cv.width, h = cv.height, asp = w / h, tall = asp < 0.8, swirl = !behind && s >= CORE;
    const free = behind ? 0 : hold, d = Math.min(1, s / CORE), q = clamp((s - CORE) / (SWIRL - CORE));
    const fall = ss(0, 0.95, d), loose = 1 - fall, D = tall ? 4.9 : 3.7;
    let pitch, yw, roll = 0, dist, fov = 0.42, sx = 0, sy = 0, well = 0, sink = 0;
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
      // The disc opens into a well. The camera leans over its edge, then drops down the middle to the light.
      well = ss(0.08, 0.72, d);
      sink = 2 * ss(0.3, 1, d);
      pitch = clamp(mix(0.36, 0.62, fall) + 0.72 * ss(0.62, 1, d) + (tilt + py * mix(0.05, 0.16, free)) * loose + free * 0.12, 0.06, 1.5708);
      yw = -0.5 + (yaw + px * mix(0.13, 0.28, free) + Math.sin(t * 0.55) * 0.045 * (1 - free)) * loose + d * 0.7;
      roll = mix(-0.1, 0, fall) * (1 - free);
      dist = D * (1 - 0.8 * Math.pow(d, 1.9)) + free * 1.3 * loose;
      fov = 0.42 + 0.2 * ss(0.3, 1, d);
      sy = 0.04 * (1 - fall) * (1 - free);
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
    for (let i = 0; i < 3; i++) V[12 + i] += V[4 + i] * sink;
    V[15] = 1;
    const Pm = new Float32Array([f / asp, 0, 0, 0, 0, f, 0, 0, -sx, -sy, (fr + n) / (n - fr), -1, 0, 0, (2 * fr * n) / (n - fr), 0]);
    // Where the light at the bottom of the well lands on screen.
    const deep = -2.25 * well, dz = Math.max(0.2, -(V[6] * deep + V[14]));
    const cx = ((V[4] * deep + V[12]) * f) / asp / dz + sx, cyy = ((V[5] * deep + V[13]) * f) / dz + sy;
    let earth: Globe | null = null;
    if (!behind && s > 0.46) {
      const rad = Math.PI / 180, come = ss(0.46, 0.74, s), land = ss(0.72, 0.9, s);
      // Earth starts as the light at the middle of the spiral. Its turn ends with the Philippines facing us, seen at a slant.
      const lon = (scene.look.lon + 62 * (1 - ss(0.5, 0.79, s))) * rad, lat = scene.look.lat * rad, home = scene.land.lat * rad;
      const cl = Math.cos(lon), sl = Math.sin(lon), ca = Math.cos(lat), sa = Math.sin(lat);
      const lean = mix(0.1, 0.5, ss(0.66, 0.9, s)), ct = Math.cos(lean), st = Math.sin(lean);
      const z = Math.exp(mix(Math.log(60), Math.log(tall ? 4.6 : 3.05), come)), k = Math.pow(land, 0.85);
      const sunv = [-0.66, 0.4, 0.68], m = Math.hypot(...sunv);
      const up = [sl * ca, sa, cl * ca], no = [-sl * sa, ca, -cl * sa];
      earth = {
        C: [mix(tall ? 0 : 0.42 * ss(0.56, 0.74, s), 0, k), mix(tall ? 0.18 * come : -0.06 * come, tall ? -0.56 : -0.48, k), -mix(z, tall ? 1.52 : 1.3, k) + 0.12 * ss(0.92, 1, s)],
        // Columns: east, north and outward at the landing point, leaned back so the horizon stays in view.
        R: [cl, 0, -sl, ...[0, 1, 2].map((i) => no[i] * ct + up[i] * st), ...[0, 1, 2].map((i) => up[i] * ct - no[i] * st)],
        sun: sunv.map((v) => v / m),
        close: ss(0.91, 0.995, s),
        near: ss(0.6, 0.7, s),
        land: [Math.sin(scene.land.lon * rad) * Math.cos(home), Math.sin(home), Math.cos(scene.land.lon * rad) * Math.cos(home)],
      };
    }
    return {
      w, h, V, Pm, f, earth,
      well,
      core: [(cx * 0.5 + 0.5) * w, (cyy * 0.5 + 0.5) * h],
      squash: swirl ? 1 : mix(0.62, 0.8, fall),
      glow: behind ? 0.6 : swirl ? 0.45 * (1 - ss(0.4, 0.7, q)) : 0.8 * (1 - 0.8 * ss(0.05, 0.3, d)) + 0.95 * ss(0.5, 0.95, d),
      size: behind ? 1 : swirl ? 0.8 : 1 + (tall ? 0.6 : 1.5) * Math.pow(clamp((d - 0.6) / 0.4), 2.5),
      warp: behind ? 0 : ss(0.72, 0.95, q) * (1 - ss(0.58, 0.68, s)) * 0.7,
      gain: behind ? 0.8 : swirl ? 0.95 * ss(0.05, 0.3, q) * (1 - ss(0.9, 1, q)) : 1,
      dusk: behind ? 0.6 : swirl ? 0.55 * ss(0.1, 0.35, q) * (1 - ss(0.7, 1, q)) : (1 - 0.5 * fall) * (1 - ss(0.45, 0.9, d)),
      flash: behind ? 0 : ss(CORE * 0.9, CORE * 0.995, s) * (1 - ss(CORE * 1.02, CORE * 1.32, s)),
    };
  }
  type Shot = ReturnType<typeof shot>;

  function draw(g: WebGL2RenderingContext, c: Shot, s: number, fade: number) {
    const la = t * 0.16, dim = 1 - 0.9 * ss(0, 0.7, k); // the galaxy steps back while its stars are writing
    g.viewport(0, 0, c.w, c.h);
    g.clear(g.COLOR_BUFFER_BIT);
    g.blendFunc(g.ONE, g.ONE);
    const setup = ({ p, u }: Prog) => {
      g.useProgram(p);
      g.uniformMatrix4fv(u.uView, false, c.V);
      g.uniformMatrix4fv(u.uProj, false, c.Pm);
      g.uniform1f(u.uStars, fade);
      g.uniform1f(u.uTime, t);
      g.uniform1f(u.uWell, c.well);
      g.uniform1f(u.uGain, c.gain * fade * dim);
      g.uniform1f(u.uPx, (c.h / 900) * 2.6);
      g.uniform2f(u.uLamp, Math.cos(la) * 1.7, Math.sin(la) * 1.7);
    };
    if (!c.earth || c.earth.close < 1) {
      if (c.gain > 0) {
        setup(P.line);
        g.bindVertexArray(vao[1]);
        g.drawArraysInstanced(g.LINE_STRIP, 0, 16, nLine);
      }
      setup(P.dust);
      const w = P.dust.u;
      g.uniform1f(w.uK, k);
      g.uniform1f(w.uDot, (dots * c.h) / H);
      g.uniform2f(w.uCss, W, H);
      g.uniform2f(w.uMouse, mx || my ? (mx * W) / 2 : 1e5, (-my * H) / 2);
      g.bindVertexArray(vao[0]);
      g.drawArrays(g.POINTS, 0, c.gain > 0 ? nDust : STARS);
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
      g.uniform1f(u.uGain, fade * dim);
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
      g.uniform1f(u.uClose, E.close);
      g.uniform1f(u.uTime, t);
      g.uniform1f(u.uReady, ready);
      g.uniform1f(u.uTexW, texW);
      g.uniform1i(u.uMap, 0);
      g.uniform1i(u.uRegion, 1);
      g.drawArrays(g.TRIANGLES, 0, 3);
      const at = fix(c, s);
      if (at.show) {
        const { p, u } = P.pointer, box = g.isEnabled(g.SCISSOR_TEST), half = ((at.size * 2.6 * c.f) / -at.at[2]) * (c.h / 2);
        g.useProgram(p);
        if (!box) {
          g.enable(g.SCISSOR_TEST);
          g.scissor(Math.floor(at.x * c.w - half), Math.floor((1 - at.y) * c.h - half * 0.75), Math.ceil(half * 2), Math.ceil(half * 1.75));
        }
        g.uniform2f(u.uRes, c.w, c.h);
        g.uniform1f(u.uF, c.f);
        g.uniform1f(u.uSize, at.size);
        g.uniform1f(u.uLock, at.lock);
        g.uniform1f(u.uTime, t);
        g.uniform1f(u.uShow, at.show);
        g.uniform3fv(u.uAt, at.at);
        g.uniform3fv(u.uSun, E.sun);
        g.uniform3fv(u.uLean, at.lean);
        g.uniformMatrix3fv(u.uB, false, at.axes);
        g.drawArrays(g.TRIANGLES, 0, 3);
        if (!box) g.disable(g.SCISSOR_TEST);
      }
    }
  }

  /** Where the satellite is and how the pointer stands: x, y are the landing point and hx, hy the lamp, as shares of the screen. */
  function fix(c: Shot, s: number) {
    const E = c.earth!, asp = c.w / c.h, tall = asp < 0.8, show = ss(0.72, 0.76, s) * (1 - ss(0.89, 0.925, s)), pass = clamp((s - 0.72) / 0.205);
    const unit = (v: number[]) => { const m = Math.hypot(...v); return v.map((a) => a / m); };
    const dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const at = [0, 1, 2].map((i) => E.C[i] + E.R[i * 3] * E.land[0] + E.R[i * 3 + 1] * E.land[1] + E.R[i * 3 + 2] * E.land[2]), z = -at[2];
    const sx = mix(tall ? 0.72 : 0.9, tall ? 0.64 : 0.77, pass), sy = mix(tall ? 0.17 : 0.2, tall ? 0.21 : 0.25, pass);
    const Y = unit(at.map((v, i) => v - E.C[i])), X = unit([Y[1], -Y[0], 0]), Z = [X[1] * Y[2] - X[2] * Y[1], X[2] * Y[0] - X[0] * Y[2], X[0] * Y[1] - X[1] * Y[0]];
    // It leans half way from straight up towards the satellite.
    const far = z * 0.72, to = unit([((sx * 2 - 1) * asp * far) / c.f - at[0], ((1 - sy * 2) * far) / c.f - at[1], -far - at[2]]);
    const lean = unit(to.map((v, i) => v * 0.8 + Y[i] * 0.62)), size = ((tall ? 0.2 : 0.27) * Math.pow(z, 0.35)) / c.f, lock = ss(0.735, 0.805, s);
    const head = at.map((v, i) => v + lean[i] * size * (1.22 + (1 - lock) * 1.3));
    const put = (p: number[]) => [((p[0] * c.f) / asp / -p[2]) * 0.5 + 0.5, 0.5 - ((p[1] * c.f) / -p[2]) * 0.5];
    const [x, y] = put(at), [hx, hy] = put(head);
    return { f: c.f, show, pass, lock, at, size, x, y, hx, hy, sx, sy, tall, lean: [dot(X, lean), dot(Y, lean), dot(Z, lean)], axes: [X[0], Y[0], Z[0], X[1], Y[1], Z[1], X[2], Y[2], Z[2]] };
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
      e.style.transform = `translate(-50%,-50%) translate(${((Math.cos(a) * out * unit) / z).toFixed(1)}px,${((Math.sin(a) * out * unit) / z).toFixed(1)}px) scale(${(1.15 / 1.5 / z).toFixed(4)}) rotateX(${(22 - k * 34 + i * 5).toFixed(1)}deg) rotateY(${((i % 2 ? -1 : 1) * (42 - k * 58)).toFixed(1)}deg) rotateZ(${((i % 2 ? 1 : -1) * (26 - k * 34)).toFixed(1)}deg)`;
    }
  }

  /* The satellite's own turn is a row of rendered pictures. They are fetched once the fall has begun, sized for this screen,
     and only the few round the one in view are kept unpacked. */
  const files: Blob[] = [], turns = new Map<number, ImageBitmap | null>();
  let shown = -1, asked = false;
  async function loadTurn() {
    asked = true;
    const n = scene.satellite.frames, dir = scene.satellite[size];
    // Last and every eighth come first, so there is always a near one to show.
    const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => rank(a, n) - rank(b, n));
    for (let i = 0; i < n; i += 4)
      await Promise.all(order.slice(i, i + 4).map(async (k) => {
        const r = await fetch(`${dir}/${String(k).padStart(2, "0")}.webp`, { signal, priority: "low" } as RequestInit);
        if (r.ok) files[k] = await r.blob();
      }));
  }
  /** The frame nearest to i that passes the test. */
  const nearest = (i: number, has: (k: number) => unknown) => {
    for (let d = 0; d < scene.satellite.frames; d++) {
      if (has(i - d)) return i - d;
      if (has(i + d)) return i + d;
    }
    return -1;
  };
  function turnTo(q: number) {
    const want = Math.round(q * (scene.satellite.frames - 1));
    for (let i = want - 2; i <= want + 2; i++) {
      const k = i === want ? nearest(want, (j) => files[j]) : i;
      if (!files[k] || turns.has(k)) continue;
      turns.set(k, null);
      createImageBitmap(files[k]).then((b) => (dead ? b.close() : void turns.set(k, b)), () => turns.delete(k));
    }
    const i = nearest(want, (k) => turns.get(k)), pic = turns.get(i);
    for (const [k, b] of turns) if (b && k !== i && Math.abs(k - want) > 6) {
      b.close();
      turns.delete(k);
    }
    if (!pic || i === shown) return;
    if (sat.width !== pic.width) {
      sat.width = pic.width;
      sat.height = pic.height;
    }
    const pen = sat.getContext("2d")!;
    pen.clearRect(0, 0, pic.width, pic.height);
    pen.drawImage(pic, 0, 0);
    shown = i;
  }

  /* The satellite crosses and turns, its signal reaches the lamp on the pointer, and the coordinates settle. */
  function locate(at: ReturnType<typeof fix>, s: number) {
    const { lock, pass, tall } = at, wide = tall ? W * 0.7 : Math.min(W * 0.4, H * 0.76);
    const sx = W * at.sx, sy = H * at.sy, hx = W * at.hx, hy = H * at.hy, fromX = sx - wide * 0.02, fromY = sy + wide * 0.13;
    // The dial's radius on screen.
    const dial = (at.size * 0.73 * at.f * H) / 2 / -at.at[2];
    turnTo(pass);
    pin.style.setProperty("--dial", `${dial.toFixed(1)}px`);
    pin.style.transform = `translate(${(at.x * W).toFixed(1)}px,${(at.y * H).toFixed(1)}px)`;
    sat.style.width = `${Math.round(wide)}px`;
    sat.style.transform = `translate(${sx.toFixed(1)}px,${sy.toFixed(1)}px) translate(-50%,-50%) scale(${mix(0.8, 1, pass).toFixed(3)})`;
    beam.style.transform = `translate(${fromX.toFixed(1)}px,${fromY.toFixed(1)}px) rotate(${Math.atan2(hy - fromY, hx - fromX).toFixed(4)}rad) scaleX(${((Math.max(0, Math.hypot(hx - fromX, hy - fromY) - dial * 0.2) * lock) / 1000).toFixed(4)})`;
    named.style.opacity = ss(0.76, 0.8, s).toFixed(2);
    const off = 1 - lock, lat = scene.land.lat + (scene.look.lat - scene.land.lat - 9) * off, lon = scene.land.lon + 38 * off;
    const text = `${lat.toFixed(2)}° N, ${lon.toFixed(2)}° E`;
    if (coords.textContent !== text) coords.textContent = text;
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
    top0 = dive.getBoundingClientRect().top + scrollY;
    track = dive.offsetHeight - H || 1; // done exactly when the next section reaches the top
    if (company) write();
    dirty = true;
    kick();
  }

  /* ---------- Loop: runs only while the canvas can be seen ---------- */
  const cues = [cue("core", CORE), cue("earth", SWIRL), cue("clouds", 0.91)];
  let fN = 0, fT = 0, slow = 0, odd = false;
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
    if (company) {
      // Scrolling on, or choosing to stay, sends the stars home at once.
      const hurry = target > 0.004 || on;
      if (hurry || held > HELD) leaving = true;
      if (!leaving) {
        if (now - born > 700) k = Math.min(1, k + dt / GATHER);
        if (k === 1) held += dt;
      } else if ((k -= dt / (hurry ? HURRY : HOME)) <= 0) {
        k = 0;
        company = "";
      }
    }

    // Past the shot the canvas is covered, except behind any section marked data-galaxy.
    const past = next.getBoundingClientRect().top <= -1;
    const back = past && Array.from(document.querySelectorAll("[data-galaxy]"), (e) => e.getBoundingClientRect()).filter((r) => r.bottom > 0 && r.top < H);
    const behind = !!back && back.length > 0, seen = !past || behind;
    if (behind) bk = clamp((H - back[0].top) / (back[0].height + H));
    if (seen && gl) {
      // As a page background the galaxy drifts slowly: on phones every second frame is enough, and leaves the time to the scroll.
      odd = !odd;
      if ((!still && !(small && behind && odd)) || dirty || behind !== wasBehind) {
        const c = shot(prog, behind);
        draw(gl, c, prog, still ? 1 : ss(0, 900, now - born));
        if (!behind) {
          if (!asked && !still && prog > 0.04) void loadTurn().catch(() => {});
          const at = c.earth && fix(c, prog), show = at ? at.show : 0;
          if (at && show) locate(at, prog);
          place.style.opacity = show.toFixed(2);
        }
      }
    } else if (seen && dirty) draw2D();
    if (seen) dirty = false;
    wasBehind = behind;
    if (!still) {
      fly(prog);
      for (const f of cues) f(prog);
    }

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
    // The first seconds are the page still loading, which says nothing about the device.
    if (raw < 250 && prog < 0.95 && seen && !company && now - born > 2500) {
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
        // Fewer particles first: nobody counts them, but everyone sees a soft picture. Never below one pixel per pixel.
        if (nDust > 24000 && prog < SWIRL) {
          nDust = Math.round(nDust * 0.7);
          nLine = Math.round(nLine * 0.7);
        } else if (cap > 1 && dpr > 1) {
          cap = Math.max(1, dpr - 0.25);
          layout();
        }
      }
    }
    // Hidden, covered or fully black: stop until the next scroll.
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
  if (gl) loadMap().catch((e) => { if (!dead) console.warn("Earth map did not load", e); });
  greet();
  const ro = new ResizeObserver(layout);
  ro.observe(stage);

  return () => {
    dead = true;
    ac.abort();
    ro.disconnect();
    cancelAnimationFrame(raf);
    root.classList.remove("op-staying", "op-still");
    if (gl) for (const { p } of Object.values(P)) gl.deleteProgram(p);
    map?.close();
    region?.close();
    for (const b of turns.values()) b?.close();
  };
}
