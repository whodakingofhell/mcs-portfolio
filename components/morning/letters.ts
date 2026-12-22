/**
 * The last headline as real 3D letters in the same space as the sunrise: they rise from behind the edge of the Earth, the sun lights them
 * from where it stands, and they lean away from the pointer. The heading stays in the page as text.
 */
import { LETTER_V, loadLetters, program } from "../home/letters";
import type { Look } from "./MorningScene";

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const LIT = `#version 300 es
precision highp float;
in vec3 vP, vN; in float vF; out vec4 o;
uniform vec3 uEye, uSun; uniform vec4 uEarth; uniform float uDay, uEm;
void main(){
  // Behind the edge of the Earth there is nothing to see.
  float edge = distance(gl_FragCoord.xy, uEarth.xy) - uEarth.z; if(edge < 0.) discard;
  vec3 N = normalize(vN), E = normalize(uEye - vP), L = uSun - vP; float far = length(L)/uEm; L = normalize(L);
  float fall = 1./(1. + far*far*.018), key = max(dot(N,L),0.), wrap = clamp(dot(N,L)*.5+.5,0.,1.);
  vec3 warm = mix(vec3(1.,.55,.28), vec3(1.,.88,.70), smoothstep(.2,1.,uDay)), night = vec3(.10,.14,.22);
  vec3 body = mix(vec3(.62,.66,.72), vec3(1.), vF);
  // The bright air at the edge of the Earth lights them from below.
  float air = max(-N.y,0.)*.55 + .12;
  vec3 c = body*(night*(.5+.5*N.y)*1.1 + vec3(.30,.44,.85)*air*uDay*exp(-max(edge,0.)/uEarth.w) + warm*uDay*(wrap*wrap*vF*(.14 + .95*fall) + key*1.25*fall + .06*vF));
  vec3 H = normalize(L+E); c += warm*uDay*pow(max(dot(N,H),0.),38.)*1.4*fall;
  c += warm*uDay*pow(1.-max(dot(N,E),0.),3.)*key*1.2;
  c = c/(1. + max(max(c.r,c.g),c.b)*.10);
  o = vec4(c,1.)*smoothstep(0.,2.5,edge);
}`;

export async function mountLetters(root: HTMLElement, signal: AbortSignal, again: () => void) {
  const { head, verts, index } = await loadLetters(), title = root.querySelector<HTMLElement>("h2")!, canvas = root.querySelector<HTMLCanvasElement>(".mor-letters")!, stage = canvas.parentElement!;
  if (signal.aborted || [...title.textContent!].some((c) => c !== " " && !head.g[c])) return;
  const g = canvas.getContext("webgl2", { alpha: true, antialias: true, premultipliedAlpha: true });
  if (!g) return;
  const { p, u } = program(g, LETTER_V, LIT);
  g.bindVertexArray(g.createVertexArray());
  g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, verts, g.STATIC_DRAW);
  g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 3, g.SHORT, false, 12, 0);
  g.enableVertexAttribArray(1); g.vertexAttribPointer(1, 3, g.BYTE, true, 12, 8);
  g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ELEMENT_ARRAY_BUFFER, index, g.STATIC_DRAW);
  g.useProgram(p); g.enable(g.DEPTH_TEST); g.enable(g.CULL_FACE); g.uniform1f(u.uQ, head.q); g.clearColor(0, 0, 0, 0);

  type L = { key: string; x: number; y: number; dx: number; dy: number; vx: number; vy: number };
  let set: L[] = [], W = 0, H = 0, em = 0, dpr = 1, lost = false;
  const vp = new Float32Array(16);
  const measure = () => {
    const box = stage.getBoundingClientRect(), range = document.createRange();
    W = box.width; H = box.height; dpr = Math.min(devicePixelRatio || 1, 2); em = parseFloat(getComputedStyle(title).fontSize);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    set = [];
    for (const line of title.children) {
      const node = line.firstChild as Text;
      for (let i = 0; i < node.data.length; i++) {
        if (node.data[i] === " ") continue;
        range.setStart(node, i); range.setEnd(node, i + 1);
        const r = range.getBoundingClientRect();
        set.push({ key: node.data[i], x: r.left - box.left - W / 2, y: H / 2 - (r.top + r.height / 2 - box.top + head.mid * em), dx: 0, dy: 0, vx: 0, vy: 0 });
      }
    }
    again();
  };
  await document.fonts.ready;
  measure();
  const ro = new ResizeObserver(measure);
  ro.observe(stage);
  const drop = () => { lost = true; root.classList.remove("solid"); };
  canvas.addEventListener("webglcontextlost", drop);
  root.classList.add("solid");

  return {
    draw(l: Look, dt: number, mx: number, my: number) {
      if (lost) return false;
      const ratio = W / H < 0.8 ? 9 / 16 : 16 / 9, tall = Math.max(H, W / ratio), box = canvas.getBoundingClientRect(), px = mx - box.left - W / 2, py = H / 2 - (my - box.top);
      const d = Math.max(W, H) * 1.3, n = d * 0.2, f = d * 3, a = (f + n) / (n - f), b = (2 * f * n) / (n - f), day = clamp((l.p - 0.4) / 0.42);
      vp.set([(2 * d) / W, 0, 0, 0, 0, (2 * d) / H, 0, 0, 0, 0, a, -1, 0, 0, b - a * d, d]);
      g.viewport(0, 0, canvas.width, canvas.height); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT);
      g.uniformMatrix4fv(u.uVP, false, vp); g.uniform3f(u.uEye, 0, 0, d); g.uniform1f(u.uDay, 0.10 + 0.9 * day); g.uniform1f(u.uEm, em);
      g.uniform3f(u.uSun, l.sx * tall, -l.sy * tall, em * 1.5);
      g.uniform4f(u.uEarth, canvas.width / 2, canvas.height / 2 - l.cy * tall * dpr, l.r * tall * dpr, em * 2.2 * dpr);
      const top = -(l.cy - l.r) * tall; // height of the horizon in the middle
      let moving = false;
      set.forEach((q, i) => {
        const at = 0.34 + (i / set.length) * 0.2, k = 1 - (1 - clamp((l.p - at) / 0.26)) ** 3;
        const ex = q.x + em * 0.25 + q.dx - px, ey = q.y + em * 0.3 + q.dy - py, r = Math.hypot(ex, ey) + 1, push = em * 1.5, w = r < push ? (1 - r / push) ** 2 * em * 20 : 0;
        q.vx += (-q.dx * 60 + (ex / r) * w) * dt; q.vy += (-q.dy * 60 + (ey / r) * w) * dt;
        const e = Math.exp(-dt * 7); q.vx *= e; q.vy *= e; q.dx += q.vx * dt; q.dy += q.vy * dt;
        if (Math.abs(q.vx) + Math.abs(q.vy) > 0.6 || Math.abs(q.dx) + Math.abs(q.dy) > 0.3) moving = true;
        if (k <= 0) return;
        const [, first, count] = head.g[q.key], from = Math.min(q.y, top) - em * 1.6;
        g.uniform4f(u.uAt, q.x + q.dx, from + (q.y - from) * k + q.dy, -em * 0.1, em);
        g.uniform3f(u.uRot, 0.1 + (1 - k) * -1.1 - (q.dy / em) * 0.9, 0.3 + (1 - k) * 0.7 + (q.dx / em) * 0.9 - (q.x / W) * 0.25, 0);
        g.drawElements(g.TRIANGLES, count, g.UNSIGNED_SHORT, first * 2);
      });
      return moving;
    },
    stop() { drop(); ro.disconnect(); canvas.removeEventListener("webglcontextlost", drop); g.getExtension("WEBGL_lose_context")?.loseContext(); },
  };
}
