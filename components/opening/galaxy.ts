/**
 * The opening shot: a spiral galaxy, a fall through its core, a pan to Earth and a drop into white cloud.
 * Raw WebGL2, no library. It draws only while the canvas can be seen and steps its own quality down on slow devices.
 */
import { scene } from "@/content/opening";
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
  intro: HTMLElement;
  /** Shown only with ?stats in the address, to read the frame rate on a real device. */
  stats: HTMLElement | null;
};
type Prog = { p: WebGLProgram; u: Record<string, WebGLUniformLocation | null> };
type Globe = { C: number[]; R: number[]; sun: number[]; white: number };
type Char = { e: HTMLElement; x: number; y: number; last: number };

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

export function mountGalaxy(els: Els): () => void {
  const { canvas: cv, dive, stage, head, bar, hint, stay, scrim, intro, stats } = els;
  const root = document.documentElement;
  const mq = matchMedia("(prefers-reduced-motion: reduce)");
  const ac = new AbortController();
  const { signal } = ac;
  const chars: Char[] = els.chars.map((e) => ({ e, x: 0, y: 0, last: -1 }));
  const small = Math.min(innerWidth, innerHeight) < 700;
  const size = small ? "small" : "large";

  let still = mq.matches, W = 1, H = 1, dpr = 1, raf = 0, last = 0, t = 40, born = 0;
  let mx = 0, my = 0, px = 0, py = 0, yaw = 0, tilt = 0, yawT = 0, tiltT = 0, on = false, hold = 0;
  let prog = 0, track = 1, top0 = 0, dirty = true, wasBehind = false, dead = false;
  let nDust: number = scene.dust[size], nLine: number = scene.lines[size];
  let cap = small ? 1.5 : 2; // phones: speed first
  let gl: WebGL2RenderingContext | null = null;
  let P: Record<"dust" | "line" | "glow" | "earth", Prog>;
  let vao: WebGLVertexArrayObject[] = [];
  let tex: WebGLTexture | null = null, ready = 0, texW = 4096, map: ImageBitmap | null = null;
  let core = [0, 0];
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

  function useMap(im: ImageBitmap) {
    if (!gl || gl.isContextLost()) return;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    texW = im.width;
    ready = 1;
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
    if (!dead) useMap(map);
  }

  function initGL(): boolean {
    gl = cv.getContext("webgl2", { alpha: false, antialias: false, depth: false, powerPreference: "high-performance" });
    if (!gl) return false;
    const g = gl;
    P = { dust: program(g, DUST_V, DUST_F), line: program(g, STREAK_V, STREAK_F), glow: program(g, GLOW_V, GLOW_F), earth: program(g, GLOW_V, EARTH_F) };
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
    tex = g.createTexture();
    g.bindTexture(g.TEXTURE_2D, tex);
    g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, 1, 1, 0, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array([46, 0, 0, 255]));
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR);
    ready = 0;
    if (map) useMap(map);
    return true;
  }

  /* Camera. d is dive progress 0..1: 0 to .42 fall to the core, .42 to .58 pass through it,
     .46 to .80 pan to Earth, .74 to 1 come down through the clouds. behind: the galaxy as a page background. */
  function shot(d: number, behind: boolean) {
    const w = cv.width, h = cv.height, asp = w / h, tall = asp < 0.8, free = behind ? 0 : hold;
    const fall = ss(0, 0.4, d), pan = ss(0.44, 0.8, d), land = ss(0.74, 1, d), loose = 1 - fall, D = tall ? 4.6 : 3.7;
    const pitch = behind ? 0.92 : clamp(mix(0.36, 0.42, fall) + (tilt + py * mix(0.05, 0.16, free)) * loose + free * 0.12, 0.06, 1.5708);
    const yw = behind ? (scrollY / H) * 0.25 : -0.5 + (yaw + px * mix(0.08, 0.28, free)) * loose + d * 1.1 + pan * 1.1;
    const roll = behind ? 0 : mix(-0.13, 0, fall) * (1 - free);
    const dist = behind ? (tall ? 5.4 : 4.4) : (d < 0.42 ? D * (1 - Math.pow(d / 0.42, 1.8)) : (-(d - 0.42) * D * 1.8) / 0.42) + free * 1.3 * loose;
    const sx = behind ? (tall ? 0 : 0.25) : (tall ? 0.1 : 0.34) * (1 - fall) * (1 - free);
    const sy = behind ? 0 : (tall ? 0.34 : 0.24) * (1 - fall) * (1 - free * 0.8);
    // The lens opens up during the pass, then settles for Earth.
    const fov = behind ? 0.42 : 0.42 + 0.24 * ss(0.12, 0.42, d) * (1 - ss(0.44, 0.64, d)), f = 1 / Math.tan(fov), n = 0.02, fr = 60;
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
    if (!behind && d > 0.45) {
      const k = Math.pow(land, 0.8), rad = Math.PI / 180;
      const lon = (scene.land.lon - scene.spinDegrees * (1 - ss(0.46, 0.96, d))) * rad, lat = scene.land.lat * rad * mix(0.6, 1, land);
      const cl = Math.cos(lon), sl = Math.sin(lon), ca = Math.cos(lat), sa = Math.sin(lat);
      const s = [mix(-0.86, -0.3, land), mix(0.3, 0.34, land), mix(0.18, 0.88, land)], q = Math.hypot(...s);
      earth = {
        C: [mix(mix(tall ? 3.4 : 7.5, tall ? 0.12 : 0.62, pan), 0, k), mix(mix(-1.8, tall ? 0.25 : -0.12, pan), 0, k), -mix(mix(15, tall ? 5.4 : 3.5, pan), 1.5, k)],
        // Columns: east, north, and outward at the landing point. Turns view directions into globe directions.
        R: [cl, 0, -sl, -sl * sa, ca, -cl * sa, sl * ca, sa, cl * ca],
        sun: s.map((v) => v / q),
        white: ss(0.84, 0.995, d),
      };
    }
    return {
      w, h, V, Pm, f, earth,
      core: [(sx * 0.5 + 0.5) * w, (sy * 0.5 + 0.5) * h],
      squash: mix(0.62, 0.9, fall),
      glow: behind ? 0.6 : 1 - ss(0.36, 0.44, d),
      size: behind ? 1 : 1 + 7 * Math.pow(clamp((d - 0.16) / 0.28), 3),
      warp: behind ? 0 : ss(0.32, 0.44, d) * (1 - ss(0.5, 0.68, d)),
      gain: behind ? 0.8 : mix(1, 0.72, fall) * (1 - ss(0.42, 0.56, d)),
      dusk: behind ? 0.6 : 1 - ss(0.2, 0.45, d),
    };
  }

  function draw(g: WebGL2RenderingContext, d: number, fade: number, behind: boolean) {
    const c = shot(d, behind), la = t * 0.16;
    g.viewport(0, 0, c.w, c.h);
    g.clear(g.COLOR_BUFFER_BIT);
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
      const { p, u } = P.glow;
      g.useProgram(p);
      g.uniform2f(u.uRes, c.w, c.h);
      g.uniform2f(u.uCore, c.core[0], c.core[1]);
      g.uniform1f(u.uDusk, c.dusk);
      g.uniform1f(u.uGlow, c.glow);
      g.uniform1f(u.uSize, c.size);
      g.uniform1f(u.uWarp, c.warp);
      g.uniform1f(u.uRush, d * 7 + t * 0.12);
      g.uniform1f(u.uSquash, c.squash);
      g.uniform1f(u.uGain, fade);
      g.drawArrays(g.TRIANGLES, 0, 3);
    }
    if (c.earth) {
      const { p, u } = P.earth, E = c.earth;
      g.useProgram(p);
      g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
      g.bindTexture(g.TEXTURE_2D, tex);
      g.uniform2f(u.uRes, c.w, c.h);
      g.uniform1f(u.uF, c.f);
      g.uniform3fv(u.uC, E.C);
      g.uniform3fv(u.uSun, E.sun);
      g.uniformMatrix3fv(u.uRot, false, E.R);
      g.uniform1f(u.uWhite, E.white);
      g.uniform1f(u.uTime, t);
      g.uniform1f(u.uReady, ready);
      g.uniform1f(u.uTexW, texW);
      g.uniform1i(u.uMap, 0);
      g.drawArrays(g.TRIANGLES, 0, 3);
    }
    if (!behind) core = [(c.core[0] / c.w) * W, (1 - c.core[1] / c.h) * H];
  }

  /** No WebGL2: the same spiral, drawn once on a 2D canvas. */
  function draw2D() {
    const x = cv.getContext("2d");
    if (!x) return;
    const w = cv.width, h = cv.height, s = Math.min(w, h) * 0.3, cx = w * 0.62, cy = h * 0.36;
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

  /* ---------- Headline: letters fall into the core as you scroll ---------- */
  function letters(d: number) {
    const k = d / 0.27, far = Math.hypot(W, H);
    for (const c of chars) {
      const dx = c.x - core[0], dy = c.y - core[1], r = Math.hypot(dx, dy);
      let e = clamp((k - (r / far) * 0.42) / 0.58);
      e = e * e * (2.2 - 1.2 * e);
      if (e === c.last) continue;
      c.last = e;
      if (!e) {
        c.e.style.transform = c.e.style.opacity = "";
        continue;
      }
      const a = Math.atan2(dy, dx) + e * 2.6, q = r * (1 - e);
      c.e.style.transform = `translate(${(core[0] + Math.cos(a) * q - c.x).toFixed(1)}px,${(core[1] + Math.sin(a) * q - c.y).toFixed(1)}px) rotate(${(e * 2.6).toFixed(3)}rad) scale(${(1 - e * 0.96).toFixed(3)})`;
      c.e.style.opacity = clamp((1 - e) * 5).toFixed(2);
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
    for (const c of chars) {
      c.e.style.transform = "";
      c.last = -1;
    }
    head.style.fontSize = "";
    if (innerWidth > 700) {
      // One line, edge to edge.
      const fs = parseFloat(getComputedStyle(head).fontSize), r = document.createRange();
      r.selectNodeContents(head);
      head.style.fontSize = `${Math.min(((fs * head.clientWidth) / r.getBoundingClientRect().width) * 0.995, H * 0.3)}px`;
    }
    const b = stage.getBoundingClientRect();
    for (const c of chars) {
      const q = c.e.getBoundingClientRect();
      c.x = q.left - b.left + q.width / 2;
      c.y = q.top - b.top + q.height / 2;
    }
    top0 = dive.getBoundingClientRect().top + scrollY;
    track = dive.offsetHeight - 2 * H || 1;
    dirty = true;
    kick();
  }

  /* ---------- Loop: runs only while the canvas can be seen ---------- */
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

    // Past the white section the canvas is covered, except behind any section marked data-galaxy.
    const past = intro.getBoundingClientRect().top <= 1;
    const behind = past && Array.from(document.querySelectorAll("[data-galaxy]")).some((e) => {
      const r = e.getBoundingClientRect();
      return r.bottom > 0 && r.top < H;
    });
    const seen = !past || behind;
    if (seen && gl) {
      if (!still || dirty || behind !== wasBehind) draw(gl, prog, still ? 1 : ss(0, 900, now - born), behind);
    } else if (seen && dirty) draw2D();
    if (seen) dirty = false;
    wasBehind = behind;
    letters(prog);
    stage.classList.toggle("op-white", prog === 1);

    if (counting) {
      const over = now - born > COUNT_MS || loaded === 1 || still || !gl || target > 0;
      hint.textContent = over ? HINT : `Loading ${Math.round(loaded * 100)}%`;
      counting = !over;
    }
    const ui = 1 - ss(0.04, 0.2, prog);
    bar.style.opacity = String(ui);
    bar.style.visibility = ui < 0.02 ? "hidden" : "";
    scrim.style.opacity = on ? "" : String(1 - ss(0.1, 0.4, prog));
    if (still) return;

    // Step quality down if this device can't hold about 48fps for two seconds in a row.
    if (raw < 250 && prog < 0.95 && seen) {
      fN++;
      fT += raw;
    }
    if (fT > 1000) {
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
    if (down && !moved && e.type === "pointerup" && prog < 0.1) setStay(!on);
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
  };
}
