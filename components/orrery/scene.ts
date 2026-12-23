import { pace, pin, planets, played, type View } from "@/content/orrery";
import { boxVert, orbFrag, orbitFrag, orbitVert, planetFrag, rockVert, skyBake, skyFrag, starFrag, starVert, sunsVert } from "./shaders";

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
type Pose = { th: number; rho: number; y: number; to: V; at: readonly [number, number]; roll: number };
export type Disc = { x: number; y: number; r: number; seen: boolean };
export type Frame = { free: number; stop: number; p: number; discs: readonly Disc[]; core: { x: number; y: number; r: number }; pin: { x: number; y: number; tx: number; ty: number; on: number } };

/** Draws the system. `where` gives the scroll position in screens, or null once the opening has left the screen. */
export function mountOrrery(canvas: HTMLCanvasElement, stage: HTMLElement, where: () => { at: number; rest: boolean; hidden: boolean; dim?: number }, onFrame: (f: Frame) => void, onReady: () => void) {
  const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "high-performance" });
  if (!gl) return null;
  const ac = new AbortController(), { signal } = ac;
  const link = (v: string, f: string) => {
    const p = gl.createProgram()!;
    for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]] as const) {
      const sh = gl.createShader(t)!;
      gl.shaderSource(sh, s);
      gl.compileShader(sh);
      gl.attachShader(p, sh);
    }
    gl.bindAttribLocation(p, 0, "a");
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getAttachedShaders(p)!.map((s) => gl.getShaderInfoLog(s)).join("\n") + gl.getProgramInfoLog(p));
    const u: Record<string, WebGLUniformLocation> = {};
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i)!.name; u[n] = gl.getUniformLocation(p, n)!; }
    return { p, u };
  };
  let ball: ReturnType<typeof link>, orb: typeof ball, star: typeof ball, orbit: typeof ball, rock: typeof ball, suns: typeof ball, bake: typeof ball, sky: typeof ball;
  try {
    ball = link(boxVert, planetFrag); orb = link(boxVert, orbFrag); star = link(starVert, starFrag); orbit = link(orbitVert, orbitFrag);
    rock = link(rockVert, starFrag); suns = link(sunsVert, starFrag); bake = link(boxVert, skyBake); sky = link(boxVert, skyFrag);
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
  // single suns inside the glass, so the galaxy has depth when you move around it
  const G: number[] = [];
  for (let i = 0; i < (weak ? 9000 : 16000); i++) { const r = Math.min(0.95, -Math.log(1 - rnd() * 0.97) * 0.27 + 0.02), thick = 0.03 + 0.12 * Math.exp(-r * 9); G.push(rnd() * 6.2832, r, (rnd() + rnd() + rnd() - 1.5) * thick, rnd()); }
  const inside = shape(new Float32Array(G), 4);
  // the Milky Way behind everything is painted once into a picture, then only looked up
  const heaven = gl.createTexture()!, SW = weak ? 2048 : 4096;
  gl.bindTexture(gl.TEXTURE_2D, heaven);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, SW, SW / 2, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const fb = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, heaven, 0);
  gl.viewport(0, 0, SW, SW / 2);
  gl.useProgram(bake.p);
  gl.uniform4f(bake.u.uBox, -1, -1, 1, 1);
  gl.bindVertexArray(quad.va);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.deleteFramebuffer(fb);

  // ---- maps: small ones first, sharper ones for the planet that comes next
  const aniso = gl.getExtension("EXT_texture_filter_anisotropic");
  const blank = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, blank);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
  const tex: Record<string, WebGLTexture> = {}, asked = new Set<string>();
  const born: Record<string, number> = {};
  const saver = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
  const load = async (name: string, size: "1k" | "2k" | "") => {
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
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, size && name !== "galaxy" ? gl.REPEAT : gl.CLAMP_TO_EDGE);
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
    await Promise.all([load("galaxy", "1k"), load("rings", "")]);
    await Promise.all(planets.map((p) => load(p.id, "1k")).concat(load("earth-air", "1k")));
    if (!saver && canvas.width > 900) void load("galaxy", "2k");
  };

  // ---- the system
  const hq = /[?&]hq\b/.test(location.search);
  let W = 1, H = 1, dpr = 1, scale = 1, tall = false, tan = 0.32, back = 1; // back: narrow screens step back until every planet fits
  const size = () => {
    W = stage.clientWidth; H = stage.clientHeight || innerHeight;
    tall = W / H < 0.8;
    back = Math.max(1, Math.min(1.5, 1.62 / (W / H)));
    tan = tall ? 0.4 : 0.32;
    dpr = Math.min(devicePixelRatio || 1, tall ? 2 : 1.75) * scale;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    kick();
  };
  const push: V[] = planets.map(() => [0, 0, 0]), speed: V[] = planets.map(() => [0, 0, 0]);
  const turn = planets.map((p) => p.turn), whirl = planets.map(() => 0);
  let orbTurn = 0, sway = 0;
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
  const between = (a: Pose, b: Pose, x: number): Pose => {
    const k = ss(0, 1, x), look = ss(0, 0.86, x), far = Math.sin(k * Math.PI);
    let d = (b.th - a.th) % (2 * Math.PI);
    if (d > Math.PI) d -= 2 * Math.PI;
    if (d < -Math.PI) d += 2 * Math.PI;
    return { th: a.th + d * k, rho: mix(a.rho, b.rho, k) + far * 0.5, y: mix(a.y, b.y, k) + far * 0.18, to: add(a.to, sub(b.to, a.to), look), at: [mix(a.at[0], b.at[0], k), mix(a.at[1], b.at[1], k)], roll: mix(a.roll, b.roll, k) };
  };

  // ---- pointer: it nudges what it passes, and a drag spins what is in front
  let mx = -1e4, my = -1e4, grab: { x: number; y: number; id: number } | null = null, pinch = 0, stop = -1, lean: [number, number] = [0, 0];
  const fingers = new Map<number, [number, number]>();
  const at = (e: PointerEvent) => { const b = stage.getBoundingClientRect(); mx = e.clientX - b.left; my = e.clientY - b.top; };
  stage.addEventListener("pointermove", (e) => {
    at(e);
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
  stage.addEventListener("pointerdown", (e) => { at(e); fingers.set(e.pointerId, [e.clientX, e.clientY]); pinch = 0; if (!(e.target as Element).closest("a, button, input, label")) grab = { x: e.clientX, y: e.clientY, id: e.pointerId }; }, { signal, passive: true });
  for (const n of ["pointerup", "pointercancel", "pointerleave"] as const) addEventListener(n, (e) => { grab = null; pinch = 0; fingers.delete((e as PointerEvent).pointerId); }, { signal, passive: true });
  stage.addEventListener("pointerleave", () => { mx = my = -1e4; }, { signal, passive: true });

  let raf = 0, last = 0, now = -1, slow = 0, seen = 0, ready = false, odd = 0, held = 0, fixed = false;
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
      slow = slow * 0.95 + (t - last) * 0.05;
      // Fewer pixels when frames come late. If that didn't help, the screen itself is slow (battery saver), so the sharpness comes back.
      if (++seen > 50 && !fixed) {
        if (held && slow > held * 0.93) { scale /= 0.82; fixed = true; size(); }
        else if (slow > 21 && scale > 0.5) { held = slow; scale *= 0.82; seen = 0; size(); }
        else held = 0;
      }
    }
    last = t;
    const s = t / 1000;
    now = now < 0 || Math.abs(w.at - now) > 2.4 ? w.at : now + (w.at - now) * (1 - Math.exp(-dt * 7));
    if (hq) now = w.at;
    sway = 0.16 * Math.sin(s * 0.07);

    // which part of the trip this is
    let pose: Pose, gain = 1, focus = 0;
    const g = (now - pace.hero) / pace.stop, i = Math.floor(g), p = played(g - i);
    if (w.rest) { pose = home(0); if (!tall) pose.at = [0.5, 0.06]; stop = -1; gain = w.dim ?? 1; }
    else if (now < pace.hero) { pose = home(ss(0, 1, now / pace.hero)); stop = -1; }
    else if (i < N) {
      stop = i;
      const k = clamp((p - 0.36) / 0.64);
      pose = p < 0.4 ? between(i ? stand(i - 1, s, 1) : home(1), stand(i, s, 0), p / 0.4) : stand(i, s, k);
      focus = ss(0.05, 0.36, p);
      if (p > 0.1) sharp(i);
      if (p > 0.45) sharp(i + 1);
    } else {
      stop = -1;
      const k = clamp((g - N) * (pace.stop / pace.out));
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
    const deep = stop < 0 ? 1 - ss(0.6, 1.9, len(eye)) : 0, cam = add(eye, TILT, -dot(eye, TILT) * 0.66 * deep), over = unit(add(cam, TILT, -dot(cam, TILT)));
    const F = unit(sub(add(pose.to, over, -0.22 * deep), cam)), up = unit(add([0, 1, 0], TILT, deep * 3));
    let R = unit(cross(F, up)), U = cross(R, F);
    const cr = Math.cos(pose.roll), sr = Math.sin(pose.roll);
    [R, U] = [add([R[0] * cr, R[1] * cr, R[2] * cr], U, sr), add([U[0] * cr, U[1] * cr, U[2] * cr], R, -sr)];
    const aspect = W / H, tx = tan * aspect;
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
    gl.uniform2f(sky.u.uShift, ax, ay); gl.uniform2f(sky.u.uTan, tx, tan); gl.uniform1f(sky.u.uGain, gain * (0.7 + 1.1 * open));
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, heaven);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    gl.useProgram(star.p);
    gl.bindVertexArray(stars.va);
    gl.uniformMatrix4fv(star.u.uView, false, view);
    gl.uniform2f(star.u.uPix, aspect, dpr);
    gl.uniform1f(star.u.uTime, s);
    gl.uniform1f(star.u.uGain, gain * (1.1 + 0.9 * open));
    gl.drawArrays(gl.POINTS, 0, stars.count);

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
      gl.uniform3f(rock.u.uCam, ...cam);
      gl.uniform4f(rock.u.uSet, s, side, dpr * H / 900, tall ? 0.6 : 1);
      gl.uniform1f(rock.u.uGain, gain * (stop < 0 ? 1 : mix(1, 0.4, focus)));
      gl.drawArrays(gl.POINTS, 0, rocks.count);
    };
    const body = (pr: typeof ball, c: V, r: number, room: number) => {
      const f = flat(c), d2 = dot(sub(c, cam), sub(c, cam));
      let box: [number, number, number, number] = [-1, -1, 1, 1];
      const R1 = r * room;
      if (d2 > R1 * R1 * 1.05) {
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
    const lamp = unit(add(add([R[0] * -0.62, R[1] * -0.62, R[2] * -0.62], U, 0.62), F, -0.48));
    const all = planets.map((_, n) => ({ n, d: len(sub(centre[n], cam)) })).concat({ n: -1, d: len(cam) }).sort((a, b) => b.d - a.d);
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
          gl.uniform1f(orb.u.uDeep, stop < 0 ? 0 : focus);
          gl.uniform1f(orb.u.uGain, gain * lit);
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
          gl.useProgram(suns.p);
          gl.bindVertexArray(inside.va);
          gl.uniformMatrix4fv(suns.u.uView, false, view);
          gl.uniformMatrix3fv(suns.u.uDisc, false, [...a, ...n, ...b]);
          gl.uniform2fv(suns.u["uWave[0]"], ripple);
          gl.uniform3f(suns.u.uSet, s, orbTurn, dpr * H / 900);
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
      const u = ball.u, tl = pl.tilt * rad, v: V = pl.sun as V;
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex[pl.id] ?? blank); gl.uniform1i(u.uMap, 0);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tex["earth-air"] ?? blank); gl.uniform1i(u.uAir, 1);
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, tex.rings ?? blank); gl.uniform1i(u.uRing, 2);
      // the light leans towards the pointer, and wanders a little by itself on a phone
      const lx = v[0] + (mx < -999 ? 0.22 * Math.sin(s * 0.23) : lean[0] / 0.07 * 1.3), ly = v[1] - (my < -999 ? 0.12 * Math.sin(s * 0.17) : lean[1] / 0.05 * 1.1);
      const own = add(add([R[0] * lx, R[1] * lx, R[2] * lx], U, ly), F, -v[2]);
      gl.uniform3f(u.uSun, ...unit(add(lamp, sub(unit(own), lamp), n === stop ? focus : 0)));
      gl.uniformMatrix3fv(u.uBody, false, [Math.cos(tl), Math.sin(tl), 0, -Math.sin(tl), Math.cos(tl), 0, 0, 0, 1]);
      gl.uniform3f(u.uTint, ...pl.tint); gl.uniform1f(u.uHaze, pl.haze); gl.uniform1f(u.uRock, pl.rock); gl.uniform1f(u.uSpin, turn[n]);
      gl.uniform1i(u.uKind, pl.id === "saturn" ? 1 : pl.id === "earth" ? 2 : pl.id === "jupiter" ? 3 : pl.id === "neptune" ? 4 : 0);
      gl.uniform1f(u.uTime, s % 3600);
      gl.uniform1f(u.uGain, gain); gl.uniform1f(u.uFade, clamp((t - born[pl.id]) / 700));
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    if (!ready && tex.galaxy && t - born.galaxy > 60) { ready = true; onReady(); }
    // the marker stands on the ground: its foot and its tip are two points in space
    const mark = (k: number, rise: number) => {
      const la = pin.lat * rad, lo = -pin.lon * rad + turn[EARTH], tl = planets[EARTH].tilt * rad, n: V = [Math.cos(la) * Math.cos(lo), Math.sin(la), Math.cos(la) * Math.sin(lo)];
      const v: V = [n[0] * Math.cos(tl) - n[1] * Math.sin(tl), n[0] * Math.sin(tl) + n[1] * Math.cos(tl), n[2]], c = centre[EARTH], f = flat(add(add(c, v, planets[EARTH].size * k), U, planets[EARTH].size * rise));
      return { x: (f.x * 0.5 + 0.5) * W, y: (0.5 - f.y * 0.5) * H, face: dot(v, unit(sub(cam, c))) };
    };
    const foot = mark(1, 0), tip = mark(1.12, 0.3);
    const mid = flat([0, 0, 0]);
    if (!w.rest) onFrame({ core: { x: (mid.x * 0.5 + 0.5) * W, y: (0.5 - mid.y * 0.5) * H, r: H / Math.max(0.1, mid.z) / tan / 2 }, free: open, pin: { x: foot.x, y: foot.y, tx: tip.x, ty: tip.y, on: stop === EARTH ? ss(0.28, 0.42, p) * (1 - ss(0.5, 0.58, p)) * ss(0.2, 0.4, foot.face) : 0 }, stop: now < pace.hero ? -1 : Math.min(N, i), p: i < N ? p : clamp((g - N) * (pace.stop / pace.out)), discs });
  };
  const kick = () => { raf ||= requestAnimationFrame(draw); };
  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); canvas.style.visibility = "hidden"; }, { signal });
  addEventListener("scroll", kick, { signal, passive: true });
  addEventListener("resize", size, { signal });
  document.addEventListener("visibilitychange", kick, { signal });
  size();
  void first();
  return {
    /** Lets go of the page and hands the camera to the visitor, or takes it back. */
    roam(on: boolean) { roam = on; if (on) reach = tall ? 1.12 : 0.92; kick(); },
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
