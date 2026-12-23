/**
 * What happens in the sky of the last scene, on one canvas over the film: code rains through the dark and over the night side of the Earth, a great
 * ship drops out of light speed with its escorts, and the code writes the headline. The heading stays in the page as text and takes over at the end.
 */
import { loadLetters, program } from "../home/letters";
import type { Look } from "./MorningScene";
import { FULL_V, FX_F, RAIN_F, SHIP_F, SHIP_V, SKY_F, TYPE_F, TYPE_V } from "./shaders";

const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v)), smooth = (a: number, b: number, v: number) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
const MARKS = "0123456789{}<>/=;:+*#$&|[]()%?", OLD = "ᜀᜁᜂᜃᜄᜅᜆᜇᜈᜉᜊᜋᜌᜎᜏᜐᜑ", CODE = [...MARKS, ...OLD, ...OLD];
/** Characters a letter runs through before it holds: wide ones, and thin ones for the places of thin letters. */
const WIDE = [..."ᜃᜊᜋᜈᜉᜐᜑᜄ#&03875"], THIN = [..."|;:/!1}"];
/** Moments of the scroll: the stars begin to pull, the ship arrives, the headline is written from here to there, the rain is over. */
const PULL = 0.09, SNAP = 0.2, WRITE = [0.36, 0.5], DRY = [0.52, 0.8];
const DROP = 0.45, SPIN = 0.5, FILL = 0.4, STEP = 0.075;

/** Where each ship flies: across and down in parts of the stage, width, seconds after the first, seconds of its slow drift. */
type Ship = { x: number; y: number; w: number; late: number; sail: number };
const FLEET: Record<"wide" | "tall", Ship[]> = {
  wide: [{ x: 0.6, y: 0.165, w: 0.285, late: 0, sail: 80 }, { x: 0.782, y: 0.1, w: 0.038, late: 0.95, sail: 47 }, { x: 0.815, y: 0.158, w: 0.03, late: 1.3, sail: 41 }, { x: 0.735, y: 0.262, w: 0.024, late: 1.6, sail: 58 }],
  tall: [{ x: 0.325, y: 0.425, w: 0.5, late: 0, sail: 80 }, { x: 0.655, y: 0.395, w: 0.095, late: 0.95, sail: 47 }, { x: 0.74, y: 0.432, w: 0.075, late: 1.3, sail: 41 }, { x: 0.6, y: 0.468, w: 0.055, late: 1.6, sail: 58 }],
};

export async function mountSky(root: HTMLElement, video: HTMLVideoElement, signal: AbortSignal, again: () => void) {
  const title = root.querySelector<HTMLElement>("h2")!, canvas = root.querySelector<HTMLCanvasElement>(".mor-sky")!, stage = canvas.parentElement!;
  const picture = async (src: string) => { const i = new Image(); i.src = src; await i.decode(); return i; };
  const old = new FontFace("Baybayin", "url(/orrery/dawn/baybayin-v1.woff2)"), mono = getComputedStyle(document.documentElement).getPropertyValue("--font-jetbrains-mono") || "monospace";
  const [{ head, verts, index }, giant, small] = await Promise.all([loadLetters(), picture("/orrery/dawn/giant-v2.webp"), picture("/orrery/dawn/small-v2.webp"), old.load().then((f) => document.fonts.add(f)), document.fonts.load(`500 20px ${mono}`).catch(() => {})]);
  await document.fonts.ready;
  if (signal.aborted || [...title.textContent!].some((c) => c !== " " && !head.g[c])) return;
  const g = canvas.getContext("webgl2", { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: "high-performance" });
  if (!g) return;
  const sky = program(g, FULL_V, SKY_F), rain = program(g, FULL_V, RAIN_F), fx = program(g, FULL_V, FX_F), hull = program(g, SHIP_V, SHIP_F), type = program(g, TYPE_V, TYPE_F);
  const mesh = g.createVertexArray(), none = g.createVertexArray();
  g.bindVertexArray(mesh);
  g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, verts, g.STATIC_DRAW);
  g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 3, g.SHORT, false, 12, 0);
  g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ELEMENT_ARRAY_BUFFER, index, g.STATIC_DRAW);
  g.bindVertexArray(none);
  g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); g.clearColor(0, 0, 0, 0);
  g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); g.pixelStorei(g.UNPACK_ALIGNMENT, 1);
  const texture = (unit: number, min: number = g.LINEAR) => {
    const t = g.createTexture()!; g.activeTexture(g.TEXTURE0 + unit); g.bindTexture(g.TEXTURE_2D, t);
    for (const [k, v] of [[g.TEXTURE_MIN_FILTER, min], [g.TEXTURE_MAG_FILTER, min === g.NEAREST ? min : g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, k, v);
  };
  // units: 0 film, 1 small characters, 2 large characters, 3 the great ship, 4 an escort
  texture(0); texture(1, g.NEAREST); texture(2);
  [giant, small].forEach((i, n) => { texture(3 + n, g.LINEAR_MIPMAP_LINEAR); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, i); g.generateMipmap(g.TEXTURE_2D); });

  type L = { key: string; x: number; y: number; wide: number; box: [number, number, number, number]; spin: number[]; k: number };
  let set: L[] = [], W = 0, H = 0, em = 0, dpr = 1, lost = false, calm = [0, 0, 1, 1], span = [0, 1], cells = new Int32Array(12), cuts: number[][] = [];
  const ink = document.createElement("canvas"), pen = ink.getContext("2d")!;
  /** Draws one character in the middle of a box, made smaller only if it would not fit. */
  const put = (c: string, x: number, y: number, w: number, h: number) => {
    const base = OLD.includes(c), size = h * (base ? 0.95 : 0.86);
    pen.font = `${base ? 400 : 600} ${size}px ${base ? "Baybayin" : mono}`;
    const m = pen.measureText(c), wide = m.actualBoundingBoxLeft + m.actualBoundingBoxRight, high = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent, k = Math.min(1, (w * 0.94) / wide, (h * 0.94) / high);
    pen.setTransform(k, 0, 0, k, x + w / 2 + ((m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2) * k, y + h / 2 + ((m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2) * k);
    pen.fillText(c, 0, 0); pen.setTransform(1, 0, 0, 1, 0, 0);
  };
  const sheet = (unit: number, w: number, h: number, draw: () => void) => {
    ink.width = w; ink.height = h; pen.fillStyle = "#000"; pen.fillRect(0, 0, w, h); pen.fillStyle = "#fff"; pen.textBaseline = "alphabetic"; draw();
    g.activeTexture(g.TEXTURE0 + unit); g.texImage2D(g.TEXTURE_2D, 0, g.R8, g.RED, g.UNSIGNED_BYTE, ink);
  };
  const measure = () => {
    const box = stage.getBoundingClientRect(), range = document.createRange(), was = set;
    W = box.width; H = box.height; dpr = Math.min(devicePixelRatio || 1, 2); em = parseFloat(getComputedStyle(title).fontSize) * dpr;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    set = [];
    for (const line of title.children) {
      const node = line.firstChild as Text;
      for (let i = 0; i < node.data.length; i++) {
        if (node.data[i] === " ") continue;
        range.setStart(node, i); range.setEnd(node, i + 1);
        const r = range.getBoundingClientRect(), n = set.length, y = (r.top - box.top + r.height / 2 + head.mid * parseFloat(getComputedStyle(title).fontSize)) * dpr, x = (r.left - box.left) * dpr, wide = r.width * dpr, thin = wide < em * 0.36, from = thin ? WIDE.length : 0, size = thin ? THIN.length : WIDE.length;
        const mid = x + wide / 2, half = thin ? em * 0.17 : em * 0.33;
        set.push({ key: node.data[i], x, y, wide, box: [mid - half, y - em * 0.74, mid + half, y + em * 0.02], spin: [0, 1, 2, 3, 4, 5].map((s) => from + ((n * 5 + s * (thin ? 3 : 7)) % size)), k: was[n]?.k ?? -9 });
      }
    }
    const l = Math.min(...set.map((q) => q.x)), r = Math.max(...set.map((q) => q.x + q.wide)), t = set[0].y - em, b = set[set.length - 1].y + em * 0.25;
    span = [l, r]; calm = [(l + r) / 2, (t + b) / 2, (r - l) / 2, (b - t) / 2];
    // Three sizes of the code, each drawn at its exact pixels so it stays sharp.
    const wide = W / H > 0.8, sizes = (wide ? [12, 17, 27] : [10, 14, 22]).map((s) => Math.round(s * dpr)); let y = 0;
    cells = new Int32Array(sizes.flatMap((h) => { const c = [Math.round(h * 0.78), h, y, 0]; y += h; return c; }));
    sheet(1, cells[8] * CODE.length, y, () => { for (let s = 0; s < 3; s++) CODE.forEach((c, i) => put(c, i * cells[s * 4], cells[s * 4 + 2], cells[s * 4], cells[s * 4 + 1])); });
    const big = Math.min(em, 400), all = [...WIDE, ...THIN], bw = Math.ceil(big * 0.66), bh = Math.ceil(big * 0.76), per = 6, sw = bw * per, sh = bh * Math.ceil(all.length / per);
    sheet(2, sw, sh, () => all.forEach((c, i) => put(c, (i % per) * bw, Math.floor(i / per) * bh, i < WIDE.length ? bw : bw * 0.5, bh)));
    cuts = all.map((_, i) => { const x = (i % per) * bw, y = Math.floor(i / per) * bh; return [x / sw, y / sh, (x + (i < WIDE.length ? bw : bw * 0.5)) / sw, (y + bh) / sh]; });
    again();
  };
  measure();
  const ro = new ResizeObserver(measure);
  ro.observe(stage);
  const drop = () => { lost = true; root.classList.remove("solid", "read"); };
  canvas.addEventListener("webglcontextlost", drop);
  root.classList.add("solid");

  // since: seconds since the ship came out (-1: not yet, Infinity: it was already there). gone: seconds since it left again.
  let T = 40, since = -1, gone = 9, first = true, film = -1, held = 0;
  const full = (p: typeof sky, x0 = 0, y0 = 0, x1 = canvas.width, y1 = canvas.height) => { g.uniform4f(p.u.uBox, x0, y0, x1, y1); g.drawArrays(g.TRIANGLE_STRIP, 0, 4); };

  return {
    /** Draws a moment and says in how many milliseconds the next one is due. u: where the scroll is, to: where it is going. */
    draw(l: Look, u: number, to: number, dt: number) {
      if (lost) return 1e9;
      T += dt;
      if (since < 0 && u >= SNAP) {
        // Someone who lands further down finds the ships there; anyone who scrolls sees them come.
        since = first || to > 0.75 ? 1e3 : 0; gone = 9;
        if (!since) dispatchEvent(new CustomEvent("mcs:sound", { detail: "core" }));
      } else if (since >= 0 && u < SNAP - 0.025) { since = -1; gone = 0; }
      if (first && u >= WRITE[1]) set.forEach((q) => { q.k = 9; });
      first = false;
      if (since >= 0) since += dt; else gone += dt;

      const cw = canvas.width, ch = canvas.height, tall = W / H < 0.8, tallest = Math.max(H, W / (tall ? 9 / 16 : 16 / 9)) * dpr, day = smooth(0.4, 0.8, l.p), t = since;
      const base = (p: typeof sky) => { g.useProgram(p.p); g.uniform2f(p.u.uRes, cw, ch); if (p.u.uT) g.uniform1f(p.u.uT, T % 4096); if (p.u.uDpr) g.uniform1f(p.u.uDpr, dpr); };
      g.viewport(0, 0, cw, ch); g.clear(g.COLOR_BUFFER_BIT);

      // --- where the ships are
      const spots = FLEET[tall ? "tall" : "wide"], horizon = tall ? (l.cy - l.r) * tallest : 0, ahead = Math.max(0, 1 - u) * (tall ? 0.03 : 0.045) * cw;
      const at = spots.map((s, i) => { const w = Math.min(s.w * cw, s.w * ch * 1.75), sway = Math.sin((T / s.sail) * Math.PI + i * 2); return { x: s.x * cw - ahead + sway * 0.012 * cw, y: s.y * ch + horizon * 0.9 - sway * 0.006 * ch, w, h: w * (i ? 381 / 520 : 279 / 1000), turn: sway * 0.012 + (i ? 0.03 * (i - 2) : 0) }; });
      // on a short phone the fleet keeps clear of the headline
      const clear = tall ? Math.max(0, calm[1] + calm[3] + at[0].h * 0.72 - at[0].y) * smooth(0.24, WRITE[0], u) : 0; at.forEach((q) => { q.y += clear; });
      const a = at[0], pre = since < 0 ? smooth(PULL, SNAP, u) : 1, unit = a.w * 1.25;
      // The sky is bent before the ship comes, most at the moment it does, and springs back after.
      const kick = t < 0 ? 0 : Math.exp(-Math.max(t - 0.2, 0) / 0.3) * smooth(0, 0.18, t), left = Math.exp(-gone / 0.25);
      const bulge = t < 0 ? pre * 0.42 + left * 0.3 : 0.42 + 0.3 * smooth(0, 0.18, t), bend = t < 0 ? bulge : t < 0.2 ? bulge : 0.72 * Math.exp(-(t - 0.2) / 0.16) * Math.cos((t - 0.2) * 9);
      const pull = t < 0 ? pre * 0.5 + left * 0.4 : t < 0.2 ? 0.5 + 0.7 * smooth(0, 0.2, t) : 1.2 * Math.exp(-(t - 0.2) / 0.13);
      const rt = Math.max(t - 0.24, 0), ring = t > 0.24 && t < 3 ? [0.05 + 0.85 * (1 - Math.exp(-rt / 0.3)), Math.exp(-rt / 0.22) * 1.3] : [0, 0];
      const warp = (p: typeof sky) => { g.uniform4f(p.u.uWarp, a.x, a.y, bend, 0); g.uniform3f(p.u.uRing, ring[0], ring[1], 0); g.uniform1f(p.u.uUnit, unit); };
      const ax = Math.cos(0.064 + a.turn), ay = Math.sin(0.064 + a.turn);

      // --- the film's own stars, bent
      if (video.videoWidth && video.readyState >= 2 && (pre > 0.01 || left > 0.02) && t < 2.2) {
        base(sky); warp(sky); g.activeTexture(g.TEXTURE0); g.uniform1i(sky.u.uFilm, 0);
        if (film !== video.currentTime) { film = video.currentTime; g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); g.texImage2D(g.TEXTURE_2D, 0, g.RGB, g.RGB, g.UNSIGNED_BYTE, video); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); }
        const k = Math.max(cw / video.videoWidth, ch / video.videoHeight), fw = video.videoWidth * k, fh = video.videoHeight * k;
        g.uniform4f(sky.u.uFit, 1 / fw, 1 / fh, (fw - cw) / 2 / fw, (fh - ch) / 2 / fh); g.uniform2f(sky.u.uAxis, ax, ay); g.uniform1f(sky.u.uPull, pull); g.uniform4f(sky.u.uEarth, cw / 2, ch / 2 + l.cy * tallest, l.r * tallest, 0);
        g.uniform1f(sky.u.uShow, t < 0 ? clamp(pre * 4 + left) : 1 - smooth(1.6, 2.2, t));
        const R = unit * 1.16; full(sky, a.x - R, Math.max(0, a.y - R), a.x + R, a.y + R);
      }

      // --- how far each letter is; it starts where the scroll says, then runs in its own time, so nothing ever rests half written
      let prev = 9, writing = false, done = true;
      set.forEach((q, i) => {
        const go = u >= WRITE[0] + (i / (set.length - 1)) * (WRITE[1] - WRITE[0]);
        if (go) { if (q.k < -DROP) { if (prev > STEP - DROP) q.k = -DROP; } else q.k = Math.min(9, q.k + dt * (u > 0.7 ? 1.7 : 1)); }
        else if (q.k > -9) { q.k = Math.min(q.k, SPIN + FILL) - dt * 2.2; if (q.k < -DROP) q.k = -9; }
        if (q.k > -9 && q.k < SPIN + FILL) writing = true;
        if (q.k < SPIN + FILL) done = false;
        prev = q.k;
      });
      held = done ? held + dt : 0;

      // --- the rain; it dries up as the sun climbs, and the sunlight turns it to gold from the sun outwards
      g.bindVertexArray(none);
      const sun = [cw / 2 + l.sx * tallest, ch / 2 + l.sy * tallest, smooth(0.4, 0.78, u) * Math.hypot(cw, ch) * 1.5], dens = (0.45 + 0.55 * smooth(0, 0.16, u)) * (1 - smooth(DRY[0], DRY[1], u)) * 1.08;
      const code = (p: typeof sky) => { g.uniform1i(p.u.uAtlas, 1); g.uniform4iv(p.u["uCells[0]"], cells); g.uniform1f(p.u.uCount, CODE.length); g.uniform3f(p.u.uSun, sun[0], sun[1], sun[2]); };
      if (dens > 0.02) {
        base(rain); warp(rain); code(rain);
        g.uniform4f(rain.u.uEarth, cw / 2, ch / 2 + l.cy * tallest, l.r * tallest, 0); g.uniform1f(rain.u.uDens, dens);
        g.uniform4f(rain.u.uCalm, calm[0], calm[1], calm[2], calm[3]); g.uniform1f(rain.u.uQuiet, 0.82 * smooth(WRITE[0] - 0.02, WRITE[0] + 0.1, u)); g.uniform1f(rain.u.uFoot, smooth(0.6, 0.72, u));
        full(rain);
      }

      // --- the ships. "a": seconds after this ship came out
      const heat = (s: number) => { const k = Math.max(s - 0.2, 0); return { stretch: 8 * Math.exp(-k / 0.075), thick: s < 0.2 ? 0.015 : 0.015 + 0.985 * (1 - Math.exp(-k / 0.08)), pure: Math.exp(-k / 0.13), hot: Math.exp(-k / 0.6), on: smooth(0.1, 0.2, s), nose: -0.6 * Math.exp(-k / 0.085) - 0.09 * Math.exp(-k / 0.9) }; };
      const night = 0.72 + 0.28 * day, off = clamp(gone / 0.3);
      const light = (x: number, y: number, size: number, s: number, streaks: number, tail: number) => {
        const open = smooth(0, 0.2, s), fade = Math.exp(-Math.max(s - 0.3, 0) / 0.16), live = s >= 0 && s < 6;
        const line = live ? open * fade : 0, flash = live ? Math.exp(-(((s - 0.23) / 0.055) ** 2)) + 0.28 * open * fade : 0;
        base(fx); g.uniform2f(fx.u.uAxis, ax, ay); g.uniform4f(fx.u.uWarp, x, y, 0, 0); g.uniform1f(fx.u.uUnit, size * 1.25);
        g.uniform3f(fx.u.uRing, streaks ? ring[0] : 0, streaks ? ring[1] : 0, 0);
        const hint = streaks && s < 0 ? smooth(0.6, 1, pre) * 0.35 : 0;
        g.uniform4f(fx.u.uLine, 0.15 + (streaks ? 2.2 : 3) * open, line * 1.25 + hint, 0, 0);
        g.uniform4f(fx.u.uAdd, streaks ? pull * 0.55 : 0, clamp(pull * 0.8), flash * 0.9 + hint * 0.25, streaks ? 1 : 0); g.uniform4f(fx.u.uEarth, cw / 2, ch / 2 + l.cy * tallest, l.r * tallest, 0);
        const k = Math.max(s - 0.25, 0), n = streaks ? [-0.47, -0.095 * 0.279] : [-0.45, 0.03];
        g.uniform4f(fx.u.uTail, x + n[0] * size * ax - n[1] * size * ay, y + n[0] * size * ay + n[1] * size * ax, s > 0.25 && live ? Math.exp(-k / 1.5) * 0.8 : 0, tail);
        const Rx = streaks ? size * 3.6 : size * 5, Ry = streaks ? size * 1.9 : size * 2;
        full(fx, Math.max(0, x - Rx), Math.max(0, y - Ry), Math.min(cw, x + Rx), Math.min(ch, y + Ry));
      };
      at.forEach((q, i) => {
        const s = since < 0 ? -1 : since - spots[i].late;
        if (s >= 0 || (i === 0 && (pre > 0.01 || left > 0.02))) light(q.x, q.y, q.w, s, i ? 0 : 1, s > 0.3 ? 0.4 * smooth(0.3, 0.8, s) : 0);
        const leaving = since < 0 && off < 1; if (s < 0.1 && !leaving) return;
        const f = leaving ? { stretch: off * off * 6, thick: 1 - off * 0.95, pure: off, hot: off, on: 1 - off, nose: off * off * 2 } : heat(s);
        g.useProgram(hull.p); g.uniform2f(hull.u.uRes, cw, ch); g.uniform1i(hull.u.uShip, i ? 4 : 3);
        const c = Math.cos(q.turn), n = Math.sin(q.turn), go = f.nose * q.w;
        g.uniform4f(hull.u.uAt, q.x + go * ax, q.y + go * ay, q.w, q.h); g.uniform2f(hull.u.uTurn, c, n);
        if (i) g.uniform4f(hull.u.uForm, f.stretch, f.thick, 0.06, 0.52); else g.uniform4f(hull.u.uForm, f.stretch, f.thick, 0.234, 0.62);
        g.uniform4f(hull.u.uHeat, f.pure, f.hot, f.stretch, f.on); g.uniform3f(hull.u.uLight, night * (0.8 + 0.25 * day), night * (0.92 + 0.08 * day), night * (1.12 - 0.12 * day));
        g.drawArrays(g.TRIANGLE_STRIP, 0, 98);
      });

      // --- the headline
      const read = done && held > 0.05; root.classList.toggle("read", read);
      const dawn = smooth(0.48, 0.62, u), mix3 = (p: number[], q: number[], k: number) => p.map((v, i) => v + (q[i] - v) * k), broad = smooth(0.6, 0.85, u);
      // phosphor, then white as the sun breaks, gold in the first light, and at last the sun's side warm and the far side cool
      const white = smooth(0.38, 0.5, u), turn = (gold: number[], end: number[]) => mix3(mix3(mix3([0.74, 1, 0.84], [0.97, 0.97, 0.95], white), gold, dawn), end, broad), c0 = turn([0.97, 0.80, 0.66], [0.88, 0.90, 0.94]), c1 = turn([1, 0.87, 0.66], [1, 0.96, 0.88]);
      if (done) { const css = (c: number[]) => `rgb(${c.map((v) => Math.round(v * 255)).join(" ")})`; title.style.setProperty("--a", css(c0)); title.style.setProperty("--b", css(c1)); }
      if (!read || held < 0.5) {
        base(type); code(type); const n = type.u;
        g.uniform1i(n.uBig, 2); g.uniform1f(n.uQ, head.q); g.uniform4f(n.uFrom, c0[0], c0[1], c0[2], 1); g.uniform4f(n.uTo, c1[0], c1[1], c1[2], 1); g.uniform2f(n.uSpan, span[0], span[1]);
        g.uniform1f(n.uMode, 2);
        for (const q of set) if (q.k > -DROP && q.k < 0.35) {
          // drops fall the whole way from the top of the picture to the line the letter stands on
          g.uniform4f(n.uBox, q.x, 0, q.x + q.wide, q.y); g.uniform1f(n.uHeadY, q.y * ((q.k + DROP) / DROP) * 1.15); g.uniform1f(n.uShow, 1 - smooth(0.05, 0.35, q.k)); g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
        }
        for (const q of set) {
          if (q.k < -0.1) continue;
          if (q.k < SPIN) {
            const step = clamp(Math.floor(((q.k + 0.1) / (SPIN + 0.1)) * 6), 0, 5), cut = cuts[q.spin[step]];
            g.uniform1f(n.uMode, 1); g.uniform4f(n.uCut, cut[0], cut[1], cut[2], cut[3]); g.uniform4f(n.uBox, q.box[0], q.box[1], q.box[2], q.box[3]); g.uniform1f(n.uShow, smooth(-0.1, 0.05, q.k)); g.uniform1f(n.uFill, -1e5);
            g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
          } else {
            const [, start, count] = head.g[q.key];
            g.bindVertexArray(mesh); g.uniform1f(n.uMode, 0); g.uniform4f(n.uAt, q.x, q.y, em, 0); g.uniform1f(n.uShow, 1); g.uniform1f(n.uFill, q.y - em * 0.8 + ((q.k - SPIN) / FILL) * em * 1.15);
            g.drawElements(g.TRIANGLES, count, g.UNSIGNED_SHORT, start * 2); g.bindVertexArray(none);
          }
        }
      }
      // Once all is still only the ships drift, and ten pictures a second are enough for that.
      return dens > 0.02 || writing || (done && held < 0.6) || (since >= 0 && since < 8) || gone < 1 ? 0 : 100;
    },
    stop() { drop(); ro.disconnect(); canvas.removeEventListener("webglcontextlost", drop); g.getExtension("WEBGL_lose_context")?.loseContext(); },
  };
}
