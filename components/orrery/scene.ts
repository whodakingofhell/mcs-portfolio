import { pace, pin, planets, type View } from "@/content/orrery";
import { boxVert, orbFrag, orbitFrag, orbitVert, planetFrag, starFrag, starVert } from "./shaders";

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
export const total = pace.hero + pace.stop * N + pace.out;

/** Where the camera is, as an angle, a distance and a height around the galaxy, with the point it looks at. */
type Pose = { th: number; rho: number; y: number; to: V; at: readonly [number, number]; roll: number };
export type Disc = { x: number; y: number; r: number; seen: boolean };
export type Frame = { stop: number; p: number; discs: readonly Disc[]; pin: { x: number; y: number; tx: number; ty: number; on: number } };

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
  let ball: ReturnType<typeof link>, orb: typeof ball, star: typeof ball, orbit: typeof ball;
  try {
    ball = link(boxVert, planetFrag); orb = link(boxVert, orbFrag); star = link(starVert, starFrag); orbit = link(orbitVert, orbitFrag);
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
  const stars = shape(new Float32Array(S), 4);
  const O: number[] = [];
  for (let i = 0; i <= 300; i++) O.push((i / 300) * 6.2832, -1, (i / 300) * 6.2832, 1);
  const ribbon = shape(new Float32Array(O), 2);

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
  let W = 1, H = 1, dpr = 1, scale = 1, tall = false, tan = 0.32;
  const size = () => {
    W = stage.clientWidth; H = stage.clientHeight || innerHeight;
    tall = W / H < 0.8;
    tan = tall ? 0.4 : 0.32;
    dpr = Math.min(devicePixelRatio || 1, tall ? 2 : 1.75) * scale;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    kick();
  };
  const push: V[] = planets.map(() => [0, 0, 0]), speed: V[] = planets.map(() => [0, 0, 0]);
  const turn = planets.map((p) => p.turn), whirl = planets.map(() => 0);
  let orbTurn = 0, orbWhirl = 0, sway = 0;
  const place = (i: number, t: number): V => {
    const [a, r0, y] = planets[i].orbit, r = tall ? 1.22 + (r0 - 1.6) * 0.3 : r0, th = a * rad + sway;
    return [Math.cos(th) * r, y + Math.sin(t * 0.32 + i * 1.9) * 0.022, Math.sin(th) * r];
  };
  const stand = (i: number, t: number, k: number): Pose => {
    const p = planets[i], v: View = tall ? p.tall : p.wide, c = place(i, t), th = Math.atan2(c[2], c[0]) + v.az * rad, el = v.el * rad, d = p.size * v.d * (1 - 0.1 * k);
    const q: V = [c[0] + Math.cos(th) * Math.cos(el) * d, c[1] + Math.sin(el) * d, c[2] + Math.sin(th) * Math.cos(el) * d];
    return { th: Math.atan2(q[2], q[0]), rho: Math.hypot(q[0], q[2]), y: q[1], to: c, at: v.at, roll: (v.roll ?? 0) * rad };
  };
  const home = (k: number): Pose => tall
    ? { th: VIEW + sway * 0.2, rho: 8.7 - k, y: 5.2 - k, to: [0, 0, 0], at: [0, 0.24], roll: -0.16 }
    : { th: VIEW + sway * 0.2, rho: 6.1 - k * 0.7, y: 2.35 - k * 0.5, to: [0, 0, 0], at: [0.17, 0.12], roll: -0.13 };
  const between = (a: Pose, b: Pose, x: number): Pose => {
    const k = ss(0, 1, x), look = ss(0, 0.86, x), far = Math.sin(k * Math.PI);
    let d = (b.th - a.th) % (2 * Math.PI);
    if (d > Math.PI) d -= 2 * Math.PI;
    if (d < -Math.PI) d += 2 * Math.PI;
    return { th: a.th + d * k, rho: mix(a.rho, b.rho, k) + far * 0.5, y: mix(a.y, b.y, k) + far * 0.18, to: add(a.to, sub(b.to, a.to), look), at: [mix(a.at[0], b.at[0], k), mix(a.at[1], b.at[1], k)], roll: mix(a.roll, b.roll, k) };
  };

  // ---- pointer: it nudges what it passes, and a drag spins what is in front
  let mx = -1e4, my = -1e4, grab: { x: number; id: number } | null = null, stop = -1, lean: [number, number] = [0, 0];
  const at = (e: PointerEvent) => { const b = stage.getBoundingClientRect(); mx = e.clientX - b.left; my = e.clientY - b.top; };
  stage.addEventListener("pointermove", (e) => {
    at(e);
    if (grab?.id === e.pointerId) {
      const v = ((e.clientX - grab.x) / W) * 9;
      if (stop < 0) orbWhirl = v; else whirl[stop] = v;
      grab.x = e.clientX;
    }
  }, { signal, passive: true });
  stage.addEventListener("pointerdown", (e) => { at(e); if (!(e.target as Element).closest("a, button, input, label")) grab = { x: e.clientX, id: e.pointerId }; }, { signal, passive: true });
  for (const n of ["pointerup", "pointercancel", "pointerleave"] as const) addEventListener(n, () => { grab = null; }, { signal, passive: true });
  stage.addEventListener("pointerleave", () => { mx = my = -1e4; }, { signal, passive: true });

  let raf = 0, last = 0, now = -1, slow = 0, seen = 0, ready = false, odd = 0;
  const discs: Disc[] = planets.map(() => ({ x: 0, y: 0, r: 0, seen: false }));

  const draw = (t: number) => {
    raf = 0;
    const w = where();
    if (w.hidden || document.hidden || gl.isContextLost()) { last = 0; return; }
    kick();
    if (w.rest && ++odd % 2) return; // behind the words further down, half the frames are plenty
    const dt = last ? Math.min(0.05, (t - last) / 1000) : 0.016;
    if (!hq && last && !w.rest) {
      slow = slow * 0.95 + (t - last) * 0.05;
      if (++seen > 50 && slow > 24 && scale > 0.5) { scale *= 0.82; seen = 0; slow = 16; size(); }
    }
    last = t;
    const s = t / 1000;
    now = now < 0 || Math.abs(w.at - now) > 2.4 ? w.at : now + (w.at - now) * (1 - Math.exp(-dt * 7));
    if (hq) now = w.at;
    sway = 0.16 * Math.sin(s * 0.07);

    // which part of the trip this is
    let pose: Pose, gain = 1, focus = 0;
    const g = (now - pace.hero) / pace.stop, i = Math.floor(g), p = g - i;
    if (w.rest) { pose = home(0); stop = -1; gain = w.dim ?? 1; }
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
      gain = 1 - ss(0.62, 0.98, k);
    }
    if (now > pace.hero * 0.3) sharp(0);
    lean[0] += (((mx < -999 ? 0 : mx / W - 0.5) * 0.07) - lean[0]) * (1 - Math.exp(-dt * 3));
    lean[1] += (((my < -999 ? 0 : my / H - 0.5) * 0.05) - lean[1]) * (1 - Math.exp(-dt * 3));
    const cam: V = [Math.cos(pose.th + lean[0]) * pose.rho, pose.y + lean[1] * pose.rho * 0.5, Math.sin(pose.th + lean[0]) * pose.rho];
    const F = unit(sub(pose.to, cam)), up: V = [0, 1, 0];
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
    orbWhirl *= Math.exp(-dt * (grab ? 9 : 1));
    orbTurn += (0.035 + orbWhirl * 0.5) * dt;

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

    gl.useProgram(star.p);
    gl.bindVertexArray(stars.va);
    gl.uniformMatrix4fv(star.u.uView, false, view);
    gl.uniform2f(star.u.uPix, aspect, dpr);
    gl.uniform1f(star.u.uTime, s);
    gl.uniform1f(star.u.uGain, gain);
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
    const lamp = unit(add(add([R[0] * -0.62, R[1] * -0.62, R[2] * -0.62], U, 0.62), F, -0.48));
    const all = planets.map((_, n) => ({ n, d: len(sub(centre[n], cam)) })).concat({ n: -1, d: len(cam) }).sort((a, b) => b.d - a.d);
    orbits(1);
    for (const { n } of all) {
      if (n < 0) {
        const lit = clamp((t - (born.galaxy ?? t)) / 900);
        if (body(orb, [0, 0, 0], 1, 1.25)) {
          gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex.galaxy ?? blank);
          // the disc leans towards the first view, so the arms show
          const n = unit([Math.cos(VIEW) * 0.62, 0.72, Math.sin(VIEW) * 0.62]), a = unit(cross(n, [0, 0, 1])), b = cross(a, n);
          gl.uniformMatrix3fv(orb.u.uDisc, false, [...a, ...n, ...b]);
          gl.uniform3f(orb.u.uSun, ...lamp);
          gl.uniform1f(orb.u.uTurn, orbTurn);
          gl.uniform1f(orb.u.uDeep, stop < 0 ? 0 : focus);
          gl.uniform1f(orb.u.uGain, gain * lit);
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        }
        orbits(-1);
        continue;
      }
      const pl = planets[n], c = centre[n], f = flat(c), d = len(sub(c, cam)), D = discs[n];
      D.seen = f.z > 0; D.x = (f.x * 0.5 + 0.5) * W; D.y = (0.5 - f.y * 0.5) * H; D.r = (pl.size / Math.sqrt(Math.max(1e-4, d * d - pl.size ** 2)) / tan) * H * 0.5;
      if (!body(ball, c, pl.size, pl.id === "saturn" ? 2.4 : 1.16)) continue;
      const u = ball.u, tl = pl.tilt * rad, v: V = pl.sun as V;
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex[pl.id] ?? blank); gl.uniform1i(u.uMap, 0);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tex["earth-air"] ?? blank); gl.uniform1i(u.uAir, 1);
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, tex.rings ?? blank); gl.uniform1i(u.uRing, 2);
      const own = add(add([R[0] * v[0], R[1] * v[0], R[2] * v[0]], U, v[1]), F, -v[2]);
      gl.uniform3f(u.uSun, ...unit(add(lamp, sub(unit(own), lamp), n === stop ? focus : 0)));
      gl.uniformMatrix3fv(u.uBody, false, [Math.cos(tl), Math.sin(tl), 0, -Math.sin(tl), Math.cos(tl), 0, 0, 0, 1]);
      gl.uniform3f(u.uTint, ...pl.tint); gl.uniform1f(u.uHaze, pl.haze); gl.uniform1f(u.uRock, pl.rock); gl.uniform1f(u.uSpin, turn[n]);
      gl.uniform1i(u.uKind, pl.id === "saturn" ? 1 : pl.id === "earth" ? 2 : 0);
      gl.uniform1f(u.uGain, gain * clamp((t - (born[pl.id] ?? t)) / 700));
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
    if (!w.rest) onFrame({ pin: { x: foot.x, y: foot.y, tx: tip.x, ty: tip.y, on: stop === EARTH ? ss(0.28, 0.42, p) * (1 - ss(0.5, 0.58, p)) * ss(0.2, 0.4, foot.face) : 0 }, stop: now < pace.hero ? -1 : Math.min(N, i), p: i < N ? p : clamp((g - N) * (pace.stop / pace.out)), discs });
  };
  const kick = () => { raf ||= requestAnimationFrame(draw); };
  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); canvas.style.visibility = "hidden"; }, { signal });
  addEventListener("scroll", kick, { signal, passive: true });
  addEventListener("resize", size, { signal });
  document.addEventListener("visibilitychange", kick, { signal });
  size();
  void first();
  return () => {
    ac.abort();
    cancelAnimationFrame(raf);
    gl.getExtension("WEBGL_lose_context")?.loseContext();
  };
}
