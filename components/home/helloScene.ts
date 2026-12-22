/**
 * The introduction in WebGL. The digits of the Fibonacci numbers lie on a sunflower spiral, turning in space. A golden spiral of light
 * sweeps them and each digit it touches flies off to build the sentence. Then they fall as rain and build the portrait, which becomes the photo.
 */
import { NEBULA } from "@/lib/milkyWay";
import { NOISE, program } from "./letters";

const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const seg = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
const ease = (t: number) => t * t * (3 - 2 * t);
const soft = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

const DIGIT_V = `#version 300 es
precision highp float;
layout(location=0) in vec4 aA; // place in the sentence (x, y in em), size of its cell, 1 if it has one
layout(location=1) in vec4 aB; // place in the name (em) or the portrait (0 to 1), size, light
layout(location=2) in vec4 aR; // digit, kind of second place (0 none, 1 name, 2 portrait), two random numbers
uniform float uCount, uSpin, uZoom, uTilt, uGo, uFall, uScan, uTime, uTan, uAsp, uH, uOut, uMin;
uniform vec4 uSay, uName, uPic; uniform vec2 uLook;
uniform float uFoot, uDim, uHue; out float vI; out vec3 vC; flat out float vD; ${NOISE}${NEBULA}
const float TAU = 6.28318;
float s3(float t){ return t*t*(3. - 2.*t); }
void main(){
  float i = float(gl_VertexID), q = (i + .5)/uCount, r = sqrt(q), a = i*2.3999632 + uSpin;
  // the golden spiral of light: its radius grows by 1.618 with every quarter turn
  float arm = fract((a - 3.2644*log(r + .012) - uTime*.5)/TAU), lead = fract((i*2.3999632 - 3.2644*log(r + .012))/TAU);
  float glow = pow(1. - arm, 9.)*1.5 + pow(1. - fract(arm + .5), 12.)*.7;
  vec3 P = vec3(cos(a)*r, sin(a)*r, .16*exp(-r*r*7.)*sin(i*1.7) + .02*sin(a*3. + r*14. - uTime))*1.45;
  float ct = cos(uTilt), st = sin(uTilt); P = vec3(P.x, P.y*ct - P.z*st, P.y*st + P.z*ct)*uZoom;
  float size = .036*uZoom*(.8 + .4*aR.z)*(.75 + .45*r), light = uDim + .35*exp(-r*r*14.) + 1.3*glow, turn = 0.;
  float hue = r*.95 + arm*.12 + (aR.z - .5)*.16, apart = step(.86, aR.w)*(aR.z - .5)*1.4; // gold at the core, teal at the rim, a few digits out of step
  // to the sentence
  float e = clamp((uGo - lead*.52 - r*.1)/.38, 0., 1.), k = s3(e), has = aA.w; vec3 S = vec3(uSay.xy + aA.xy*uSay.z, 0.);
  float w = (1. - k)*k*(2.2 + aR.w); mat2 m = mat2(cos(w), sin(w), -sin(w), cos(w));
  vec3 F = mix(P, S, k); F.xy = m*F.xy; F.z += sin(k*3.14159)*(.35 + .5*aR.w);
  float col = floor(S.x*400.), beat = h3(vec3(col, 3., 1.));
  float drop = fract((S.y*.55 + uTime*(.16 + beat*.16)) + beat*7.), head = pow(drop, 9.); // rain running down inside the letters
  if(has > .5){ P = F; size = mix(size, aA.z*uSay.z, k); light = mix(light + e*(1. - e)*2.4, 1.55 + 1.1*head, k); turn = e*(1. - e)*4. + step(.93, drop); }
  else { P *= 1. + uGo*.5; light *= mix(1., .5, s3(clamp(uGo*1.3, 0., 1.)))*mix(1., smoothstep(uFoot, uFoot + .25, P.y), uGo); }
  float flow = S.x*uHue - S.y*.30 - uTime*.07 + .10*sin(S.y*5. + uTime*.6); if(has > .5) hue = mix(hue, flow, k); // the colour drifts through the letters
  // rain: down out of the sentence, and down into the portrait and the name
  if(uFall > 0.){
    float kind = aR.y; vec3 T = kind > 1.5 ? vec3(uPic.x + (aB.x - .5)*uPic.z, uPic.y + (.5 - aB.y)*uPic.z, 0.) : vec3(uName.xy + aB.xy*uName.z, 0.);
    float c1 = h3(vec3(col, 9., 2.)), c2 = h3(vec3(floor(T.x*90.), 5., 4.)); // whole columns fall together
    float o = clamp((uFall - c1*.2)/.32, 0., 1.), in_ = clamp((uFall - .02 - c2*.36)/.52, 0., 1.), land = 1. - pow(1. - in_, 2.6);
    if(has > .5){ P.y -= o*o*3.4; light *= 1. + .35*step(.001, o)*pow(drop, 4.); turn += step(.001, o); if(o >= 1.) light = 0.; } else light *= 1. - uFall;
    if(kind > .5 && in_ > 0.){
      hue = T.x*uHue - T.y*.34 - uTime*.07 + .10*sin(T.y*5. + uTime*.6); P = T; P.y += (1. - land)*2.3; float cell = kind > 1.5 ? uPic.z : uName.z; size = aB.z*cell; turn = 1. - in_;
      float b2 = h3(vec3(floor(T.x*90.), 3., 1.)), d2 = fract(T.y*.55 + uTime*(.16 + b2*.16) + b2*7.);
      light = mix(1.5, kind > 1.5 ? aB.w : 1.55 + 1.1*pow(d2, 9.), in_*in_); turn += step(.94, d2);
      if(kind > 1.5){ float line = uScan*1.15 - aB.y; light += .9*smoothstep(.12, 0., abs(line))*step(.001, uScan); light *= 1. - smoothstep(0., .1, line); }
    }
  }
  vec3 view = vec3(P.xy + uLook*P.z*.4, P.z - 1./uTan); float z = -view.z;
  gl_Position = vec4(view.x/(uTan*uAsp), view.y/uTan, 0., z); if(z < .12) gl_Position = vec4(9., 9., 9., 1.);
  float px = size*uH*.5/(uTan*z); gl_PointSize = clamp(px, uMin, 220.); 
  vI = light*uOut*min(1., px/uMin)*smoothstep(.12, .5, z);
  vC = nebula(hue + apart); vD = turn > .02 ? floor(h3(vec3(i, floor(uTime*14. + aR.z*9.), 2.))*10.) : aR.x;
}`;
const DIGIT_F = `#version 300 es
precision mediump float;
in float vI; in vec3 vC; flat in float vD; out vec4 o; uniform sampler2D uAtlas;
void main(){ float a = texture(uAtlas, vec2((vD + gl_PointCoord.x)/10., gl_PointCoord.y)).r; o = vec4(mix(vC, vec3(1.), clamp((vI - 1.6)*.8, 0., .85))*a*vI, 0.); }`;
// Small sharp stars behind the numbers.
const STAR_V = `#version 300 es
precision highp float;
uniform float uH, uTime, uOut; uniform vec2 uLook; out vec3 vC; ${NOISE}${NEBULA}
void main(){ vec3 s = vec3(float(gl_VertexID), 4., 8.); float a = h3(s), b = h3(s + 11.), c = h3(s + 23.), d = h3(s + 37.), deep = .3 + .7*d;
  gl_Position = vec4(a*2.1 - 1.05 + uLook.x*deep*.12, b*2.1 - 1.05 + uLook.y*deep*.12, 0., 1.); gl_PointSize = max(2., uH*(.0016 + .0032*pow(c, 8.)));
  vC = mix(nebula(a*.7 + b*.6 + d*.3), vec3(.87,.92,1.), .45)*(.18 + .8*pow(c, 5.))*(.75 + .25*sin(uTime*(.6 + d) + a*40.))*uOut; }`;
const STAR_F = `#version 300 es
precision mediump float;
in vec3 vC; out vec4 o; void main(){ o = vec4(vC*smoothstep(.5, .2, length(gl_PointCoord - .5)), 0.); }`;
const PIC_V = `#version 300 es
uniform vec4 uPic; uniform float uAsp; out vec2 vU; void main(){ vec2 u = vec2(gl_VertexID & 1, gl_VertexID >> 1); vU = u; gl_Position = vec4((uPic.x + (u.x - .5)*uPic.z)/uAsp, uPic.y + (.5 - u.y)*uPic.z, 0., 1.); }`;
const PIC_F = `#version 300 es
precision highp float;
in vec2 vU; out vec4 o; uniform sampler2D uPhoto; uniform float uScan, uLow, uOut;
void main(){ vec4 c = texture(uPhoto, vU); float g = pow(dot(c.rgb, vec3(.299,.587,.114)), 1.12)*1.12, a = c.a*smoothstep(0., .07, uScan*1.15 - vU.y)*(1. - uLow*smoothstep(.42, .6, vU.y));
  o = vec4(vec3(1.,.995,.985)*min(1., g)*a*uOut, a); }`;

export type HelloParts = { section: HTMLElement; canvas: HTMLCanvasElement; say: HTMLElement; panel: HTMLElement; flash: HTMLElement; lines: string[]; name: string[] };
type Cells = { at: number[]; wide: number; lead: number };

/** Cuts a few lines of the page's display type into a grid of cells. Units are em, from the left end of the first baseline. Each cell: x, y, size. */
function cut(lines: string[], family: string, cell: number): Cells {
  const E = 220, lead = 0.95, c = document.createElement("canvas"), g = c.getContext("2d", { willReadFrequently: true })!;
  const type = () => { g.font = `500 ${E}px ${family}`; if ("fontStretch" in g) g.fontStretch = "semi-condensed"; if ("letterSpacing" in g) g.letterSpacing = `${-0.02 * E}px`; g.fillStyle = "#fff"; };
  type(); const wide = Math.max(...lines.map((l) => g.measureText(l).width)) / E;
  c.width = Math.ceil((wide + 0.1) * E); c.height = Math.ceil((lead * lines.length + 0.3) * E); type();
  lines.forEach((l, i) => g.fillText(l, 0, (0.78 + i * lead) * E));
  const px = g.getImageData(0, 0, c.width, c.height).data, at: number[] = [], w = cell * 0.72, h = cell;
  for (let y = h / 2; y < c.height / E; y += h) for (let x = w / 2; x < c.width / E; x += w) {
    let sum = 0, n = 0;
    for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) { const X = Math.round((x + (u * w) / 5) * E), Y = Math.round((y + (v * h) / 5) * E); if (X >= 0 && Y >= 0 && X < c.width && Y < c.height) sum += px[(Y * c.width + X) * 4 + 3]; n++; }
    const full = sum / n / 255;
    if (full > 0.34) at.push(x, 0.78 - y, cell * (0.82 + 0.3 * full)); // cells on an edge are smaller, so the outline stays true
  }
  return { at, wide, lead };
}

/** Draws nothing and returns null if WebGL2 is missing. Rejects if a file fails, and the caller falls back to the plain layout. */
export async function mountHello(el: HelloParts, signal: AbortSignal): Promise<(() => void) | null> {
  const g = el.canvas.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "high-performance" });
  if (!g) return null;
  const small = Math.min(innerWidth, innerHeight) < 700, r = await fetch(`/hello/cover-${small ? 800 : 1440}.webp`, { signal });
  if (!r.ok) throw Error(`portrait ${r.status}`);
  const photo = await createImageBitmap(await r.blob(), { premultiplyAlpha: "none" }), css = getComputedStyle(document.documentElement);
  const sans = css.getPropertyValue("--font-instrument-sans") || "sans-serif", mono = css.getPropertyValue("--font-jetbrains-mono") || "monospace";
  await Promise.allSettled([document.fonts.load(`500 40px ${sans}`), document.fonts.load(`800 40px ${mono}`)]); // the metric fallbacks in these lists reject, the fonts themselves load
  if (signal.aborted) return null;

  // ---- where the digits go
  const say = cut(el.lines, sans, small ? 0.054 : 0.044), name = cut(el.name, sans, small ? 0.06 : 0.052);
  const M = small ? 58 : 84, shot = new OffscreenCanvas(M, M), s2 = shot.getContext("2d")!; s2.drawImage(photo, 0, 0, M, M);
  const face = s2.getImageData(0, 0, M, M).data, second: number[][] = [];
  for (let i = 0; i < name.at.length; i += 3) second.push([name.at[i], name.at[i + 1], name.at[i + 2], 1, 1]);
  for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) {
    const k = (y * M + x) * 4, l = (face[k] * 0.3 + face[k + 1] * 0.59 + face[k + 2] * 0.11) / 255;
    if (face[k + 3] > 150 && !(small && y > M * 0.56)) second.push([(x + 0.5) / M, (y + 0.5) / M, 1.25 / M, 0.1 + l ** 1.25 * 1.25, 2]);
  }
  const first = say.at.length / 3, N = Math.round(Math.max(first, second.length) * 1.12), data = new Float32Array(N * 12);
  const shuffle = (n: number) => { const a = Array.from({ length: n }, (_, i) => i); for (let i = n - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  let fib = "", fa = BigInt(1), fb = BigInt(1);
  while (fib.length < N) { fib += fa; [fa, fb] = [fb, fa + fb]; }
  const one = shuffle(N), two = shuffle(N);
  for (let i = 0; i < N; i++) {
    const o = i * 12, a = one[i], b = second[two[i]];
    if (a < first) data.set([say.at[a * 3], say.at[a * 3 + 1], say.at[a * 3 + 2], 1], o);
    if (b) data.set(b.slice(0, 4), o + 4);
    data.set([+fib[i], b ? b[4] : 0, Math.random(), Math.random()], o + 8);
  }
  const vao = g.createVertexArray(); g.bindVertexArray(vao); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, data, g.STATIC_DRAW);
  for (let i = 0; i < 3; i++) { g.enableVertexAttribArray(i); g.vertexAttribPointer(i, 4, g.FLOAT, false, 48, i * 16); }

  const A = 128, sheet = document.createElement("canvas"), pen = sheet.getContext("2d")!; sheet.width = A * 10; sheet.height = A;
  pen.font = `800 ${A * 1.12}px ${mono}`; pen.fillStyle = "#fff"; pen.textAlign = "center"; pen.textBaseline = "alphabetic";
  for (let i = 0; i < 10; i++) pen.fillText(String(i), A * (i + 0.5), A * 0.91);
  const texture = (unit: number, src: TexImageSource) => {
    g.activeTexture(g.TEXTURE0 + unit); g.bindTexture(g.TEXTURE_2D, g.createTexture()); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, src); g.generateMipmap(g.TEXTURE_2D);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR);
    for (const w of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T]) g.texParameteri(g.TEXTURE_2D, w, g.CLAMP_TO_EDGE);
  };
  texture(0, sheet); texture(1, photo); photo.close();
  const digits = program(g, DIGIT_V, DIGIT_F), sky = program(g, STAR_V, STAR_F), pic = program(g, PIC_V, PIC_F);

  // ---- frame
  const tan = Math.tan(0.28);
  let W = 1, H = 1, aspect = 1, raf = 0, near = false, mx = 0, my = 0, sx = 0, sy = 0, pin = 0, bar = 0.1, roof = 0.45, ledge = 0.85, lost = false, res = 1, last = 0, slow = 0, seen = 0, clock = 0;
  const size = () => {
    const box = el.canvas.getBoundingClientRect(), dpr = Math.min(Math.max(1.5, devicePixelRatio || 1), small ? 2.5 : 2, Math.sqrt(5e6 / Math.max(1, box.width * box.height))) * res;
    W = el.canvas.width = Math.max(1, Math.round(box.width * dpr)); H = el.canvas.height = Math.max(1, Math.round(box.height * dpr)); aspect = W / H;
    bar = (box.height < 480 ? 56 : 80) / box.height; ledge = el.say.offsetTop / box.height; roof = el.panel.offsetTop / box.height;
  };
  const style = (e: HTMLElement, o: number, y: number) => { e.style.opacity = o.toFixed(3); e.style.transform = `translate3d(0,${y.toFixed(1)}px,0)`; e.classList.toggle("on", o > 0.5); };

  const frame = (now: number) => {
    raf = 0;
    if (!near || lost) return;
    raf = requestAnimationFrame(frame);
    // A device that can't keep up gets fewer pixels, in steps, and keeps the motion.
    const dt = now - last; last = now;
    if (dt < 200) { slow += dt; if (++seen === 24) { if (slow / 24 > 23 && res > 0.6) { res *= 0.85; size(); } slow = seen = 0; } }
    clock = (clock + Math.min(dt, 60) / 1000) % 3600;
    const box = el.section.getBoundingClientRect(), want = clamp(-box.top / Math.max(1, box.height - innerHeight));
    pin = Math.abs(want - pin) > 0.2 ? want : pin + (want - pin) * 0.16; // smooths touch steps; a jump lands at once
    const p = pin, tall = aspect < 0.95;
    sx += (mx - sx) * 0.05; sy += (my - sy) * 0.05;

    // The frame is 2 high and 2 x aspect wide. The sentence sits between the site bar and the line of text under it.
    const VW = 2 * aspect, high = say.lead * (el.lines.length - 1) + 0.92, em = Math.min((VW * (tall ? 0.88 : 0.66)) / say.wide, ((ledge - bar - 0.05) * 2) / high);
    const sayX = (-say.wide * em) / 2, sayY = 1 - (bar + ledge) + (high / 2 - 0.72) * em;
    el.say.style.left = tall ? "" : `${((sayX / VW + 0.5) * el.canvas.clientWidth).toFixed(1)}px`; // under the first letter
    // The name and the portrait: beside each other, or the portrait above the name on tall screens.
    const big = (VW * 0.56) / name.wide, foot = 2 * roof, two2 = name.lead + 1;
    const pz = tall ? Math.min(VW * 1.4, 1.12, Math.max(0.6, (foot - big * two2) / 0.52)) : Math.min(2.1, VW * 0.72);
    const px = tall ? VW * 0.02 : VW / 2 - pz * 0.44, py = 1 - pz / 2 + pz * 0.03, top = tall ? pz * 0.52 : 2 * bar;
    const s = Math.min(tall ? big * 1.25 : (VW * 0.36) / name.wide, (foot - top) / two2), nx = -VW / 2 + VW * (tall ? 0.05 : 0.035), ny = 1 - foot + s * (name.lead + 0.24);

    const go = seg(p, 0.23, 0.42), fall = seg(p, 0.54, 0.75), scan = seg(p, 0.73, 0.82), open = soft(seg(p, 0, 0.2)), power = ease(seg(p, 0, 0.03));
    g.viewport(0, 0, W, H); g.clearColor(0, 0, 0, 1); g.clear(g.COLOR_BUFFER_BIT); g.enable(g.BLEND);
    g.blendFunc(g.ONE, g.ONE); g.useProgram(sky.p); g.uniform1f(sky.u.uH, H); g.uniform1f(sky.u.uTime, clock); g.uniform1f(sky.u.uOut, power); g.uniform2f(sky.u.uLook, sx * 0.25, sy * 0.2);
    g.bindVertexArray(null); g.drawArrays(g.POINTS, 0, tall ? 260 : 620);
    if (scan > 0) {
      g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); g.useProgram(pic.p); const u = pic.u;
      g.uniform4f(u.uPic, px, py, pz, 0); g.uniform1f(u.uAsp, aspect); g.uniform1i(u.uPhoto, 1); g.uniform1f(u.uScan, scan); g.uniform1f(u.uLow, tall ? 1 : 0); g.uniform1f(u.uOut, 1);
      g.bindVertexArray(null); g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
    }
    g.blendFunc(g.ONE, g.ONE); g.useProgram(digits.p); const u = digits.u, reach = tall ? 0.8 : 1;
    g.uniform1f(u.uCount, N); g.uniform1f(u.uSpin, clock * 0.05 + p * 2.4); g.uniform1f(u.uZoom, mix(3.4, reach, open)); g.uniform1f(u.uTilt, mix(-1.15, -0.5, open) - sy * 0.12);
    g.uniform1f(u.uGo, go); g.uniform1f(u.uFall, fall); g.uniform1f(u.uScan, scan); g.uniform1f(u.uTime, clock); g.uniform1f(u.uTan, tan); g.uniform1f(u.uAsp, aspect); g.uniform1f(u.uH, H); g.uniform1f(u.uOut, power); g.uniform1f(u.uMin, 2.5);
    g.uniform4f(u.uSay, sayX, sayY, em, 0); g.uniform4f(u.uName, nx, ny, s, 0); g.uniform4f(u.uPic, px, py, pz, 0); g.uniform2f(u.uLook, sx * 0.25, sy * 0.2); g.uniform1i(u.uAtlas, 0); g.uniform1f(u.uFoot, 1 - 2 * ledge); g.uniform1f(u.uDim, tall ? 0.6 : 0.42); g.uniform1f(u.uHue, tall ? 1.1 : 0.42); // the narrow screen shows as many colours
    g.bindVertexArray(vao); g.drawArrays(g.POINTS, 0, N); g.disable(g.BLEND);

    if (!el.canvas.classList.contains("on")) el.canvas.classList.add("on"); // until now the stage is plain black
    const a = ease(seg(p, 0.4, 0.45)) * (1 - ease(seg(p, 0.52, 0.55)));
    style(el.say, a, (1 - ease(seg(p, 0.4, 0.45))) * 24);
    const b = ease(seg(p, 0.75, 0.82)); style(el.panel, b, (1 - b) * 24);
    el.flash.style.opacity = ease(seg(p, 0.945, 0.995)).toFixed(3);
  };
  const wake = () => { if (near && !raf && !document.hidden) raf = requestAnimationFrame(frame); };
  const io = new IntersectionObserver(([e]) => { near = e.isIntersecting; wake(); });
  io.observe(el.section);
  const ro = new ResizeObserver(size); ro.observe(el.canvas); size();
  const move = (e: PointerEvent) => { if (e.pointerType === "mouse") { mx = (e.clientX / innerWidth) * 2 - 1; my = 1 - (e.clientY / innerHeight) * 2; } };
  const stop = (e: Event) => { e.preventDefault(); lost = true; el.section.removeAttribute("data-live"); };
  // Reaching a link by keyboard brings its part of the scene up.
  const focus = () => { const r = el.section.getBoundingClientRect(), at = r.top + scrollY + (r.height - innerHeight) * 0.89; if (Math.abs(scrollY - at) > innerHeight * 0.25) scrollTo({ top: at, behavior: "instant" }); };
  addEventListener("pointermove", move, { passive: true });
  document.addEventListener("visibilitychange", wake);
  el.canvas.addEventListener("webglcontextlost", stop);
  el.panel.addEventListener("focusin", focus);
  return () => {
    near = false; cancelAnimationFrame(raf); io.disconnect(); ro.disconnect();
    removeEventListener("pointermove", move); document.removeEventListener("visibilitychange", wake); el.panel.removeEventListener("focusin", focus);
    el.canvas.removeEventListener("webglcontextlost", stop); g.getExtension("WEBGL_lose_context")?.loseContext();
  };
}
