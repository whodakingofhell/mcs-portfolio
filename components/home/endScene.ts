/**
 * The last scene: a black hole with the page's own words in orbit. Scrolling feeds them to it, it falls into itself,
 * and out of the burst the thank-you turns to face the visitor, letter by letter. The hole bends the light of the stars behind it by stepping each ray through its gravity.
 */
import { cue } from "@/lib/cue";
import { NEBULA } from "@/lib/milkyWay";
import { LETTER_F, LETTER_V, NOISE, loadLetters, program } from "./letters";

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const seg = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
const ease = (t: number) => t * t * (3 - 2 * t);
const out = (t: number) => 1 - (1 - t) ** 3;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

const QUAD_V = `#version 300 es
out vec2 vU; void main(){ vec2 p = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.); vU = p*.5 + .5; gl_Position = vec4(p, 0., 1.); }`;
const HOLE_F = `#version 300 es
precision highp float;
in vec2 vU; out vec4 o;
uniform vec3 uEye, uX, uY, uZ; uniform vec2 uTan; uniform float uTime, uSize, uHot, uStar; ${NOISE}${NEBULA}
float vn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3. - 2.*f);
  return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
vec3 stars(vec3 d){ vec3 c = vec3(0.);
  for(int k = 0; k < 2; k++){ float s = k == 0 ? 46. : 90.; vec3 q = d*s, i = floor(q); float r = h3(i + float(k)*31.);
    if(r > .955){ vec3 at = i + .5 + (vec3(h3(i+3.), h3(i+5.), h3(i+7.)) - .5)*.5; c += mix(nebula(h3(i+9.)), vec3(.9,.95,1.), .4)*smoothstep(.17, 0., length(q - at))*(r - .955)*(k == 0 ? 26. : 16.); } }
  return c; }
vec4 disk(vec3 p, vec3 v){ float r = length(p.xz); if(r < 2.5 || r > 7.5) return vec4(0.);
  float a = atan(p.z, p.x) + uTime*2.6/pow(r, 1.5) + log(r)*1.7;
  float n = vn(vec3(cos(a)*2.2, sin(a)*2.2, r*3.4))*.55 + vn(vec3(cos(a)*5., sin(a)*5., r*9.))*.45;
  float edge = smoothstep(2.5, 3., r)*smoothstep(7.5, 4.2, r), heat = pow(3./r, 2.1);
  vec3 go = normalize(vec3(-p.z, 0., p.x)); float beam = pow(1. - .5*dot(go, normalize(v)), 3.);
  float l = edge*heat*(.18 + n*n*2.4)*beam*uHot;
  return vec4(mix(nebula(clamp((r - 2.6)/4.2, 0., 1.) + (n - .5)*.35)*1.25, vec3(1.,.985,.96), clamp(l*.55 - .15, 0., 1.))*l, clamp(edge*(.25 + n*.7), 0., 1.)); }
void main(){
  vec2 s = (vU*2. - 1.)*uTan; vec3 rd = normalize(uX*s.x + uY*s.y - uZ), ro = uEye/uSize, col = vec3(0.); float lit = 1.;
  // Far from the hole light runs straight, so start where the pull begins.
  float R = 14., b = dot(ro, rd), q = b*b - dot(ro, ro) + R*R; bool in_ = false;
  if(q > 0. && -b + sqrt(q) > 0.){
    in_ = true; vec3 p = ro + rd*max(0., -b - sqrt(q)), v = rd; vec3 L = cross(p, v); float h2 = dot(L, L); float dead = 0.;
    for(int i = 0; i < STEPS; i++){
      float r2 = dot(p, p), r = sqrt(r2), dt = clamp(r*.17, .07, 1.6);
      if(r < 1.){ dead = 1.; break; }
      if(r > R + .1 && dot(p, v) > 0.) break;
      vec3 was = p; v += -1.5*h2*p/(r2*r2*r)*dt; p += v*dt;
      if(was.y*p.y < 0.){ vec4 d = disk(mix(was, p, was.y/(was.y - p.y)), v); col += d.rgb*lit; lit *= 1. - d.a*.75; }
    }
    if(dead > .5) lit = 0.; rd = normalize(v);
  }
  col += stars(rd)*lit*uStar; col = 1. - exp(-col*1.35);
  o = vec4(col, 1.);
}`;
const COPY_F = `#version 300 es
precision mediump float;
in vec2 vU; out vec4 o; uniform sampler2D uPic; uniform float uFlash, uAsp; ${NOISE}${NEBULA}
void main(){ vec2 p = (vU - .5)*vec2(uAsp, 1.); o = vec4(texture(uPic, vU).rgb + uFlash*mix(vec3(1.), nebula(length(p)*3.2), clamp(length(p)*5., 0., .85))*exp(-length(p)*(5. + 22.*(1. - uFlash))) + (h3(vec3(gl_FragCoord.xy, 1.)) - .5)/255., 1.); }`;
// The letters, pulled long as they fall, and hidden while they pass behind the shadow.
const FALL_V = LETTER_V.replace("uniform float uQ;", "uniform float uQ, uPull;").replace("gl_Position", `vec3 c = uAt.xyz, n = normalize(c), l = vP - c; float along = dot(l, n), k = uPull/max(.4, dot(c, c));
  vP = c + n*along*(1. + k*9.) + (l - n*along)/(1. + k*2.5);
  gl_Position`);
const FALL_F = LETTER_F.replace("uBase;", `uBase, uShade; uniform vec3 uFwd; ${NEBULA}`).replace("vec3(.34,.38,.43)", "nebula(vP.x*.3 + .5)").replace("vec3(.5,.62,.78)*.35", "nebula(vP.x*.3 + .5)*.8").replace("void main(){", `void main(){
  vec3 ray = normalize(vP - uEye); float t = dot(-uEye, ray); if(t > 0. && dot(vP - uEye, ray) > t && length(uEye + ray*t) < uShade) discard;`);
const DOT_V = `#version 300 es
precision highp float;
layout(location=0) in vec3 aTo; layout(location=1) in vec4 aR; // to, (direction, height, delay, size)
uniform mat4 uVP; uniform float uGo, uSet, uPx, uTime, uDrawn; out float vA; out vec3 vC; ${NEBULA}
void main(){ vC = mix(nebula(aR.x*2. + aR.y*.5), vec3(.93,.97,1.), aTo.z > 0. ? 1. : .1)*(aTo.z > 0. ? 1. : 2.2); float e = clamp(uGo*1.3 - aR.z*.3, 0., 1.), b = 1. - pow(1. - e, 3.), s = clamp(uSet*1.5 - aR.z*.5, 0., 1.); s = s*s*(3. - 2.*s);
  float a = aR.x*6.2832 + s*1.6 + b*.5, u = aR.y*2. - 1., far = 1.5 + 9.*fract(aR.x*17.31 + aR.z);
  vec3 burst = vec3(cos(a)*sqrt(1. - u*u), u*.7, sin(a)*sqrt(1. - u*u)*.8)*far*b, p = aTo.z < 1. ? burst : mix(burst, vec3(aTo.xy, 0.), s);
  p += .006*vec3(sin(uTime + aR.x*90.), cos(uTime*.8 + aR.y*90.), 0.);
  gl_Position = uVP*vec4(p, 1.); gl_PointSize = clamp(uPx*aR.w/gl_Position.w, 1., 12.); vA = step(.001, uGo)*(.35 + .65*aR.z)*min(1., uPx*aR.w/gl_Position.w); if(aTo.z > 0.) vA *= 1. - uDrawn; }`;
const DOT_F = `#version 300 es
precision mediump float;
in float vA; in vec3 vC; out vec4 o; uniform float uFade; void main(){ o = vec4(vC*smoothstep(.5,.1,length(gl_PointCoord - .5))*vA*uFade, 0.); }`;

export type EndParts = { section: HTMLElement; canvas: HTMLCanvasElement; panel: HTMLElement; works: HTMLElement; hold: HTMLButtonElement; lines: string[]; orbit: string };

export async function mountEnd(el: EndParts, signal: AbortSignal): Promise<(() => void) | null> {
  const g = el.canvas.getContext("webgl2", { antialias: true, alpha: false, powerPreference: "high-performance" });
  if (!g) return null;
  const mesh = await loadLetters(), { head, verts, index } = mesh;
  if (signal.aborted) return null;
  const small = Math.min(innerWidth, innerHeight) < 700, count = small ? 2600 : 6000;
  const hole = program(g, QUAD_V, HOLE_F.replace("STEPS", small ? "52" : "76")), copy = program(g, QUAD_V, COPY_F), fall = program(g, FALL_V, FALL_F), dots = program(g, DOT_V, DOT_F);
  const buffer = (kind: number, data: ArrayBufferView) => { g.bindBuffer(kind, g.createBuffer()); g.bufferData(kind, data, g.STATIC_DRAW); };
  const attr = (i: number, n: number, type: number, norm: boolean, stride: number, at: number) => { g.enableVertexAttribArray(i); g.vertexAttribPointer(i, n, type, norm, stride, at); };
  const letterV = g.createVertexArray();
  g.bindVertexArray(letterV); buffer(g.ARRAY_BUFFER, verts); attr(0, 3, g.SHORT, false, 12, 0); attr(1, 3, g.BYTE, true, 12, 8); buffer(g.ELEMENT_ARRAY_BUFFER, index);

  // The thank-you, centred on the hole, one unit per em.
  const LEAD = 0.95, thanks: { key: string; x: number; y: number }[] = [];
  let wide = 0;
  el.lines.forEach((line, l) => {
    const row: typeof thanks = []; let x = 0;
    for (const c of line) { if (c === " ") { x += 0.2; continue; } row.push({ key: c, x, y: (el.lines.length / 2 - l) * LEAD - 0.72 }); x += head.g[c][3] - 0.03; }
    for (const r of row) r.x -= x / 2;
    wide = Math.max(wide, x); thanks.push(...row);
  });
  const orbit = [...el.orbit].filter((c) => c !== " " && c !== ".").map((key, i, all) => ({ key, a: i * 2.39996, r: 3.6 + 4.6 * (((i * 7) % all.length) / all.length), up: Math.sin(i * 1.7) * 0.5, s: 0.5 + ((i * 5) % 7) * 0.07, late: ((i * 11) % all.length) / all.length }));

  const data = new Float32Array(count * 7), rnd = Math.random;
  for (let i = 0, o = 0; i < count; i++, o += 7) {
    data.set([0, 0, 0, rnd(), rnd(), rnd(), 0.008 + rnd() ** 3 * 0.016], o); // flies out and stays as the sky
  }
  // These settle on the project constellations, wherever the layout put them.
  const knots = [...el.works.querySelectorAll("circle")], EACH = 12, dotB = g.createBuffer(), dotV = g.createVertexArray();
  g.bindVertexArray(dotV); g.bindBuffer(g.ARRAY_BUFFER, dotB); g.bufferData(g.ARRAY_BUFFER, data, g.DYNAMIC_DRAW); attr(0, 3, g.FLOAT, false, 28, 0); attr(1, 4, g.FLOAT, false, 28, 12);
  g.bindVertexArray(null);

  const tan = Math.tan(0.28), high = (el.lines.length - 1) * LEAD + 0.9, middle = (el.lines.length / 2) * LEAD - 0.02 - high / 2;
  let reach = 10, rise = 0; // camera distance and lift that seat the thank-you between the constellations and the panel
  // The hole is drawn small and stretched: it is all soft light, and its cost follows its pixels.
  const tex = g.createTexture(), fbo = g.createFramebuffer();
  let W = 1, H = 1, aspect = 1, hw = 1, hh = 1, res = 1, raf = 0, near = false, lost = false, last = 0, slow = 0, seen = 0, mx = 0, my = 0, sx = 0, sy = 0, clock = 0, rush = 0, held = false, pin = 0;
  const size = () => {
    const w = el.canvas.clientWidth, h = el.canvas.clientHeight, dpr = Math.min(devicePixelRatio || 1, small ? 1.75 : 2, Math.sqrt(3.2e6 / Math.max(1, w * h)));
    W = el.canvas.width = Math.max(1, Math.round(w * dpr)); H = el.canvas.height = Math.max(1, Math.round(h * dpr)); aspect = W / H;
    const k = Math.min(1, Math.sqrt((small ? 1.6e5 : 6e5) / (W * H))) * res;
    hw = Math.max(1, Math.round(W * k)); hh = Math.max(1, Math.round(H * k));
    g.bindTexture(g.TEXTURE_2D, tex); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, hw, hh, 0, g.RGBA, g.UNSIGNED_BYTE, null);
    for (const f of [g.TEXTURE_MIN_FILTER, g.TEXTURE_MAG_FILTER]) g.texParameteri(g.TEXTURE_2D, f, g.LINEAR);
    for (const f of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T]) g.texParameteri(g.TEXTURE_2D, f, g.CLAMP_TO_EDGE);
    g.bindFramebuffer(g.FRAMEBUFFER, fbo); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, tex, 0); g.bindFramebuffer(g.FRAMEBUFFER, null);
    const tall = aspect < 0.95, box = el.canvas.getBoundingClientRect(), rects = [...el.works.children].map((e) => e.getBoundingClientRect());
    const roof = Math.max(...rects.filter((r) => tall || Math.abs(r.left + r.width / 2 - box.left - w / 2) < w * 0.25).map((r) => r.bottom - box.top)), floor = el.panel.getBoundingClientRect().top - box.top, room = Math.max(0.12, (floor - roof) / h - 0.05);
    const D = (reach = Math.max(wide / (tall ? 0.86 : 0.5) / aspect, high / room) / (2 * tan));
    rise = 1 - (roof + floor) / h - middle / (tan * D);
    knots.forEach((k, i) => {
      const r = k.getBoundingClientRect(), x = (((r.left + r.width / 2 - box.left) / w) * 2 - 1) * aspect * tan * D, y = (1 - ((r.top + r.height / 2 - box.top) / h) * 2 - rise) * tan * D;
      for (let j = 0; j < EACH; j++) { const o = (i * EACH + j) * 7, a = rnd() * 6.28, e = rnd() ** 2 * 0.06; data[o] = x + Math.cos(a) * e; data[o + 1] = y + Math.sin(a) * e; data[o + 2] = 1; }
    });
    g.bindBuffer(g.ARRAY_BUFFER, dotB); g.bufferSubData(g.ARRAY_BUFFER, 0, data);
  };
  const vp = new Float32Array(16), burst = cue("core", 0.6);

  const frame = (now: number) => {
    raf = 0;
    if (!near || lost) return;
    raf = requestAnimationFrame(frame);
    const dt = Math.min(now - last, 100); last = now;
    if (dt < 100) { slow += dt; if (++seen === 24) { if (slow / 24 > 23 && res > 0.65) { res *= 0.8; size(); } slow = seen = 0; } }
    const box = el.section.getBoundingClientRect(), want = clamp(-box.top / Math.max(1, box.height - innerHeight));
    pin = Math.abs(want - pin) > 0.25 ? want : pin + (want - pin) * 0.2;
    const p = pin; burst(p);
    sx += (mx - sx) * 0.05; sy += (my - sy) * 0.05; rush += ((held ? 1 : 0) - rush) * 0.06;
    clock += (dt / 1000) * (1 + rush * 7);
    const tall = aspect < 0.95, arrive = ease(clamp((innerHeight - box.top) / innerHeight));

    // Camera: comes down towards the disk's edge while the words fall in, then straight on for the thank-you.
    const swallow = seg(p, 0.05, 0.5), close = ease(seg(p, 0.47, 0.55)), go = seg(p, 0.6, 0.76), set = seg(p, 0.69, 0.86), front = ease(seg(p, 0.55, 0.72)); // black from .55 to .6, then the burst
    const D = mix(tall ? 27 : 17, reach, front), el_ = mix(mix(0.34, 0.13, ease(swallow)), 0, front) + sy * 0.05, yaw = mix(-0.35 + p * 0.6, 0, front) + sx * 0.12, roll = mix(-0.3, 0, front);
    const Z = [Math.sin(yaw) * Math.cos(el_), Math.sin(el_), Math.cos(yaw) * Math.cos(el_)], eye = Z.map((v) => v * D);
    const X0 = [Math.cos(yaw), 0, -Math.sin(yaw)], Y0 = [Z[1] * X0[2] - Z[2] * X0[1], Z[2] * X0[0] - Z[0] * X0[2], Z[0] * X0[1] - Z[1] * X0[0]];
    const cr = Math.cos(roll), sr = Math.sin(roll), X = X0.map((v, i) => v * cr + Y0[i] * sr), Y = Y0.map((v, i) => v * cr - X0[i] * sr);
    const f = 1 / tan, n = 0.1, r = 90, A = (r + n) / (n - r), B = (2 * r * n) / (n - r), up = front * rise;
    vp.set([X[0] * f / aspect, Y[0] * f - up * Z[0], Z[0] * A, -Z[0], X[1] * f / aspect, Y[1] * f - up * Z[1], Z[1] * A, -Z[1], X[2] * f / aspect, Y[2] * f - up * Z[2], Z[2] * A, -Z[2], 0, up * D, -D * A + B, D]);

    g.disable(g.DEPTH_TEST); g.disable(g.CULL_FACE); g.disable(g.BLEND); g.bindVertexArray(null);
    const alive = 1 - close;
    g.bindFramebuffer(g.FRAMEBUFFER, fbo); g.viewport(0, 0, hw, hh); g.useProgram(hole.p);
    g.uniform3fv(hole.u.uEye, eye); g.uniform3fv(hole.u.uX, X); g.uniform3fv(hole.u.uY, Y); g.uniform3fv(hole.u.uZ, Z); g.uniform2f(hole.u.uTan, tan * aspect, tan);
    g.uniform1f(hole.u.uTime, clock); g.uniform1f(hole.u.uSize, Math.max(0.02, alive * (0.82 + swallow * 0.28))); g.uniform1f(hole.u.uHot, arrive * (0.75 + swallow * 0.7 + rush * 0.9 + close * 3) * (close < 1 ? 1 : 0)); g.uniform1f(hole.u.uStar, arrive * Math.max(1 - close, seg(p, 0.7, 0.85)));
    g.drawArrays(g.TRIANGLES, 0, 3);
    g.bindFramebuffer(g.FRAMEBUFFER, null); g.viewport(0, 0, W, H); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT); g.useProgram(copy.p);
    g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, tex); g.uniform1i(copy.u.uPic, 0); g.uniform1f(copy.u.uFlash, 0.8 * seg(p, 0.598, 0.604) * (1 - seg(p, 0.604, 0.665)) ** 2); g.uniform1f(copy.u.uAsp, aspect); g.drawArrays(g.TRIANGLES, 0, 3);

    if (go > 0) {
      g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE); g.useProgram(dots.p); g.uniformMatrix4fv(dots.u.uVP, false, vp);
      g.uniform1f(dots.u.uGo, go); g.uniform1f(dots.u.uSet, set); g.uniform1f(dots.u.uPx, (H / 2 / tan) * (small ? 1.6 : 1.1)); g.uniform1f(dots.u.uTime, clock); g.uniform1f(dots.u.uDrawn, seg(p, 0.87, 0.93)); g.uniform1f(dots.u.uFade, 1 - 0.75 * seg(p, 0.86, 0.93));
      g.bindVertexArray(dotV); g.drawArrays(g.POINTS, 0, count); g.disable(g.BLEND);
    }
    g.enable(g.DEPTH_TEST); g.enable(g.CULL_FACE); g.useProgram(fall.p); g.bindVertexArray(letterV);
    g.uniformMatrix4fv(fall.u.uVP, false, vp); g.uniform1f(fall.u.uQ, head.q); g.uniform3fv(fall.u.uEye, eye);
    const letter = (key: string, x: number, y: number, z: number, s: number, rx: number, ry: number, rz: number) => {
      const [, first, c] = head.g[key];
      g.uniform4f(fall.u.uAt, x, y, z, s); g.uniform3f(fall.u.uRot, rx, ry, rz); g.drawElements(g.TRIANGLES, c, g.UNSIGNED_SHORT, first * 2);
    };
    if (swallow < 1) {
      // Lit by the disk itself.
      g.uniform3f(fall.u.uLamp, 0, 0.6, 0); g.uniform1f(fall.u.uScale, 3); g.uniform1f(fall.u.uBase, 0.38); g.uniform1f(fall.u.uFog, arrive); g.uniform1f(fall.u.uPull, 1); g.uniform1f(fall.u.uShade, 2.4 * (0.82 + swallow * 0.28));
      for (const o of orbit) {
        const q = clamp((swallow - o.late * 0.62) / 0.38), rad = o.r * (1 - q ** 1.7) * (tall ? 0.94 : 1.12);
        if (rad < 0.9) continue;
        const a = o.a - (clock * 1.5) / o.r ** 1.1 - q * q * 5;
        letter(o.key, Math.cos(a) * rad, o.up * (1 - q) * (rad / 5), Math.sin(a) * rad, o.s * (tall ? 1.25 : 1), clock * 0.3 + o.a, clock * 0.24 + o.a * 2, 0);
      }
    }
    const made = seg(p, 0.68, 0.88);
    if (made > 0) {
      // Each letter starts edge-on, a thin line of light, and turns as the lamp passes it.
      const pass = ease(seg(p, 0.68, 0.86)), rest = ease(seg(p, 0.8, 0.92));
      g.uniform3f(fall.u.uLamp, mix(mix(-wide * 0.75, wide * 0.6, pass), Math.sin(clock * 0.4) * wide * 0.4 + sx, rest), mix(0.5, 1.4, rest), mix(1.1, 2.6, rest));
      g.uniform1f(fall.u.uScale, mix(0.8, 1.6, rest)); g.uniform1f(fall.u.uBase, 0.2 * rest); g.uniform1f(fall.u.uPull, 0); g.uniform1f(fall.u.uShade, 0);
      for (const t of thanks) {
        const k = clamp(made * 1.7 - (t.x / wide + 0.5) * 0.7), turn = (1 - k) ** 3; // eases out as it comes to face the page
        if (k <= 0) continue;
        g.uniform1f(fall.u.uFog, ease(clamp(k * 4)));
        letter(t.key, t.x, t.y, 0, 1, 0, turn * -1.62 + (sx * 0.25 + Math.sin(clock * 0.3) * 0.12) * rest, 0);
      }
    }
    const o = ease(seg(p, 0.86, 0.94)); el.panel.style.opacity = o.toFixed(3); el.works.style.opacity = o.toFixed(3); for (const e of [el.panel, el.works]) e.classList.toggle("on", o > 0.5);
    const h = arrive * (1 - seg(p, 0.4, 0.48)) * seg(p, 0, 0.03); el.hold.style.opacity = h.toFixed(3); el.hold.style.visibility = h < 0.02 ? "hidden" : "visible";
  };
  const wake = () => { if (near && !raf && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  const io = new IntersectionObserver(([e]) => { near = e.isIntersecting; wake(); });
  io.observe(el.section);
  const ro = new ResizeObserver(size); ro.observe(el.canvas); size();
  const ac = new AbortController(), on = { signal: ac.signal, passive: true };
  addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") { mx = (e.clientX / innerWidth) * 2 - 1; my = 1 - (e.clientY / innerHeight) * 2; } }, on);
  document.addEventListener("visibilitychange", wake, on);
  el.hold.addEventListener("pointerdown", () => { held = true; }, on);
  el.hold.addEventListener("keydown", (e) => { if (e.key === " " || e.key === "Enter") held = true; }, on);
  for (const n of ["pointerup", "pointercancel", "keyup", "blur"]) addEventListener(n, () => { held = false; }, on);
  for (const e of [el.panel, el.works]) e.addEventListener("focusin", () => { const r = el.section.getBoundingClientRect(), at = r.bottom + scrollY - innerHeight; if (Math.abs(scrollY - at) > innerHeight * 0.3) scrollTo({ top: at, behavior: "instant" }); }, on);
  el.canvas.addEventListener("webglcontextlost", () => { lost = true; el.section.removeAttribute("data-live"); }, on);
  return () => { near = false; cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); ac.abort(); g.getExtension("WEBGL_lose_context")?.loseContext(); };
}
