/**
 * Section headings as real 3D letters. The heading stays in the page as text; a canvas inside it shows the letters where the browser
 * placed them. One hidden WebGL canvas draws every heading in turn, and only while scrolling moves one that is on screen.
 */
import { LETTER_F, LETTER_V, loadLetters, program } from "./letters";

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const out = (t: number) => 1 - (1 - t) ** 3;
type Glyph = { key: string; x: number; y: number };
type Title = { el: HTMLElement; text: HTMLElement; canvas: HTMLCanvasElement; pen: CanvasRenderingContext2D; glyphs: Glyph[]; fs: number; w: number; h: number; pad: number; dpr: number; dark: boolean; near: boolean; drawn: string; span: Element | null };

export async function mountTitles(root: HTMLElement, signal: AbortSignal) {
  const { head, verts, index } = await loadLetters();
  if (signal.aborted) return () => {};
  const gl = document.createElement("canvas"), g = gl.getContext("webgl2", { alpha: true, antialias: true, powerPreference: "high-performance" });
  if (!g) return () => {};
  const { p, u } = program(g, LETTER_V, LETTER_F);
  g.bindVertexArray(g.createVertexArray());
  g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, verts, g.STATIC_DRAW);
  g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 3, g.SHORT, false, 12, 0);
  g.enableVertexAttribArray(1); g.vertexAttribPointer(1, 3, g.BYTE, true, 12, 8);
  g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ELEMENT_ARRAY_BUFFER, index, g.STATIC_DRAW);
  g.useProgram(p); g.enable(g.DEPTH_TEST); g.enable(g.CULL_FACE); g.uniform1f(u.uQ, head.q); g.uniform1f(u.uGone, 0); g.uniform1f(u.uWhite, 0); g.uniform1f(u.uBase, 0.4);

  const titles: Title[] = [];
  for (const el of root.querySelectorAll<HTMLElement>("[data-letters]")) {
    const text = el.querySelector<HTMLElement>(".t3-text")!, canvas = el.querySelector("canvas")!, pen = canvas.getContext("2d");
    if (!pen || [...text.textContent!].some((c) => c !== " " && !head.g[c])) continue; // a character without a mesh: keep the plain heading
    titles.push({ el, text, canvas, pen, glyphs: [], fs: 0, w: 0, h: 0, pad: 0, dpr: 1, dark: !!el.closest(".on-dark"), near: false, drawn: "", span: el.closest("[data-span]") });
  }

  const measure = (t: Title) => {
    const box = t.text.getBoundingClientRect(), node = t.text.firstChild as Text, range = document.createRange(), s = node.data;
    t.fs = parseFloat(getComputedStyle(t.text).fontSize); t.pad = t.fs * 0.45; t.w = box.width + t.pad * 2; t.h = box.height + t.pad * 2; t.glyphs = [];
    for (let i = 0; i < s.length; i++) {
      if (s[i] === " ") continue;
      range.setStart(node, i); range.setEnd(node, i + 1);
      const r = range.getClientRects()[0];
      if (r) t.glyphs.push({ key: s[i], x: r.left - box.left + t.pad, y: r.top + r.height / 2 - box.top + t.pad + head.mid * t.fs });
    }
    t.dpr = Math.min(devicePixelRatio || 1, 2, 2400 / t.w);
    t.canvas.width = Math.round(t.w * t.dpr); t.canvas.height = Math.round(t.h * t.dpr);
    t.canvas.style.cssText = `width:${t.w}px;height:${t.h}px;left:${-t.pad}px;top:${-t.pad}px`;
    t.drawn = "";
  };

  const vp = new Float32Array(16);
  const draw = (t: Title, q: number, turn: number) => {
    const W = t.canvas.width, H = t.canvas.height;
    if (gl.width < W) gl.width = W;
    if (gl.height < H) gl.height = H;
    g.viewport(0, gl.height - H, W, H); g.enable(g.SCISSOR_TEST); g.scissor(0, gl.height - H, W, H);
    g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT);
    // One unit is one CSS pixel, and the sheet z = 0 lands exactly on the layout.
    const d = Math.max(t.w, t.fs * 5) * 1.25, n = d * 0.2, f = d * 3, a = (f + n) / (n - f), b = (2 * f * n) / (n - f);
    vp.set([(2 * d) / t.w, 0, 0, 0, 0, (2 * d) / t.h, 0, 0, 0, 0, a, -1, 0, 0, b - a * d, d]);
    g.uniformMatrix4fv(u.uVP, false, vp); g.uniform3f(u.uEye, 0, 0, d);
    g.uniform1f(u.uInk, t.dark ? 0 : 1); g.uniform1f(u.uFog, 1); g.uniform1f(u.uScale, t.fs * 1.1);
    g.uniform3f(u.uLamp, (turn * 0.75 + 0.1) * t.w, t.fs * 0.9, t.fs * 1.5);
    const N = t.glyphs.length;
    t.glyphs.forEach((l, i) => {
      const at = (i / N) * 0.55, e = out(clamp((q - at) / 0.45)), k = 1 - e, [, first, count] = head.g[l.key];
      if (e <= 0) return;
      g.uniform4f(u.uAt, l.x - t.w / 2, t.h / 2 - l.y - k * t.fs * 0.35, -k * t.fs * 1.2 - t.fs * 0.1, t.fs);
      g.uniform3f(u.uRot, -k * 1.45 + 0.03, turn * 0.85 + k * 0.5, 0);
      g.drawElements(g.TRIANGLES, count, g.UNSIGNED_SHORT, first * 2);
    });
    t.pen.clearRect(0, 0, W, H); t.pen.drawImage(gl, 0, 0, W, H, 0, 0, W, H);
  };

  let raf = 0, lost = false;
  const paint = () => {
    raf = 0;
    if (lost) return;
    const v = innerHeight;
    for (const t of titles) {
      if (!t.near) continue;
      const r = (t.span ?? t.text).getBoundingClientRect();
      // q: how far the letters have stood up. turn: how far the whole line has swung past, -.5 to .5.
      const c = t.span ? clamp((v * 0.5 - r.top) / r.height) : clamp((v * 1.02 - (r.top + r.height / 2)) / (v * 1.02));
      const q = t.span ? clamp(c / 0.42) : clamp(c / 0.5), turn = c - 0.5, key = q.toFixed(3) + turn.toFixed(3);
      if (key === t.drawn) continue;
      draw(t, q, turn);
      if (!t.drawn) t.el.dataset.on = "";
      t.drawn = key;
    }
  };
  const kick = () => { raf ||= requestAnimationFrame(paint); };
  const io = new IntersectionObserver((es) => { for (const e of es) { const t = titles.find((x) => x.el === e.target); if (t) t.near = e.isIntersecting; } kick(); }, { rootMargin: "25% 0px" });
  const ro = new ResizeObserver((es) => { for (const e of es) { const t = titles.find((x) => x.text === e.target); if (t) measure(t); } kick(); });
  const stop = () => { lost = true; for (const t of titles) delete t.el.dataset.on; };
  await document.fonts.ready;
  for (const t of titles) { measure(t); io.observe(t.el); ro.observe(t.text); }
  gl.addEventListener("webglcontextlost", stop);
  addEventListener("scroll", kick, { passive: true });
  return () => {
    stop(); cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); removeEventListener("scroll", kick);
    gl.removeEventListener("webglcontextlost", stop); g.getExtension("WEBGL_lose_context")?.loseContext();
  };
}
