/**
 * The last scene: a black hole in the middle of a galaxy. Tasks ride its orbit in 3D letters, lit by the disk, and are pulled long and swallowed.
 * Then the visitor drops in one of their own. The hole bends the light of the stars behind it by stepping each ray through its gravity.
 */
import { cue } from "@/lib/cue";
import { NEBULA } from "@/lib/milkyWay";
import { LETTER_F, LETTER_V, NOISE, loadLetters, program } from "./letters";

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const seg = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
const ease = (t: number) => t * t * (3 - 2 * t);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

const QUAD_V = `#version 300 es
out vec2 vU; void main(){ vec2 p = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.); vU = p*.5 + .5; gl_Position = vec4(p, 0., 1.); }`;
const HOLE_F = `#version 300 es
precision highp float;
in vec2 vU; out vec4 o;
uniform vec3 uEye, uX, uY, uZ; uniform vec2 uTan; uniform float uUp; uniform float uTime, uSize, uHot, uStar; ${NOISE}${NEBULA}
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
  vec2 s = (vU*2. - 1. - vec2(0., uUp))*uTan; vec3 rd = normalize(uX*s.x + uY*s.y - uZ), ro = uEye/uSize, col = vec3(0.); float lit = 1.;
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
in vec2 vU; out vec4 o; uniform sampler2D uPic; ${NOISE}
void main(){ o = vec4(texture(uPic, vU).rgb + (h3(vec3(gl_FragCoord.xy, 1.)) - .5)/255., 1.); }`;
// The letters, pulled long as they fall, and hidden while they pass behind the shadow.
const FALL_V = LETTER_V.replace("uniform float uQ;", "uniform float uQ, uPull;").replace("gl_Position", `vec3 c = uAt.xyz, n = normalize(c), l = vP - c; float along = dot(l, n), k = uPull/max(.4, dot(c, c));
  vP = c + n*along*(1. + k*9.) + (l - n*along)/(1. + k*2.5);
  gl_Position`);
const FALL_F = LETTER_F.replace("uBase;", `uBase, uShade, uTint, uFlow; ${NEBULA}`).replace("vec3(1.), vF)", "mix(vec3(1.), nebula(vP.x*.16 + uFlow)*1.5, uTint), vF)").replace("vec3(.34,.38,.43)", "nebula(vP.x*.3 + .5)").replace("vec3(.5,.62,.78)*.35", "nebula(vP.x*.3 + .5)*.8").replace("void main(){", `void main(){
  vec3 ray = normalize(vP - uEye); float t = dot(-uEye, ray); if(t > 0. && dot(vP - uEye, ray) > t && length(uEye + ray*t) < uShade) discard;`);
// The galaxy around the hole. Its stars drift in along the arms, and brighten and lift where letters pass.
const DOT_V = `#version 300 es
precision highp float;
layout(location=0) in vec4 aR; // arm and scatter, distance, height, size
uniform mat4 uVP; uniform vec3 uEye; uniform float uPx, uTime, uShade, uLight, uWake, uYaw, uFloor; out vec3 vC; ${NEBULA}
void main(){ float u = fract(aR.y - uTime*.010), r = 5.2 + 17.*u, arm = floor(aR.x*2.), s = fract(aR.x*2.)*2. - 1.;
  float a = arm*3.14159 + 2.5*log(r) + s*abs(s)*1.5 + uTime*.045, near = max(0., cos(a - uYaw)); near *= near*near*smoothstep(11., 6., r)*uWake;
  vec3 p = vec3(sin(a)*r, (aR.z - .5)*(.35 + r*.05) + near*.5*sin(a*9. + uTime*2.), cos(a)*r), d = p - uEye;
  float along = dot(-uEye, d)/dot(d, d); bool hid = along < 1. && along > 0. && length(uEye + d*along) < uShade;
  gl_Position = uVP*vec4(p, 1.); float px = uPx*aR.w/gl_Position.w; gl_PointSize = clamp(px, 1.5, 9.);
  vC = mix(nebula(u*1.3 + s*.3 + fract(aR.w*900.)*.25), vec3(1.), fract(aR.z*37.)*.35)*(.25 + 1.1*fract(aR.x*53.) + near*1.6)*smoothstep(0., .12, u)*smoothstep(1., .75, u)*min(1., px/1.5)*uLight; if(hid) vC = vec3(0.); vC *= smoothstep(uFloor - .1, uFloor + .25, gl_Position.y/gl_Position.w); }`;
const DOT_F = `#version 300 es
precision mediump float;
in vec3 vC; out vec4 o; void main(){ o = vec4(vC*smoothstep(.5, .12, length(gl_PointCoord - .5)), 0.); }`;

export type EndParts = { section: HTMLElement; canvas: HTMLCanvasElement; panel: HTMLElement; notes: HTMLElement[]; tasks: string[][]; ask: string[]; gone: string[]; lost: () => void };
export type EndScene = { stop: () => void; /** Sends the words into the hole and settles once they are gone. No words brings the question back. */ drop: (words: string) => Promise<void> };
type Words = { at: { key: string; x: number; y: number; n: number }[]; wide: number; high: number };

export async function mountEnd(el: EndParts, signal: AbortSignal): Promise<EndScene | null> {
  const g = el.canvas.getContext("webgl2", { antialias: true, alpha: false, powerPreference: "high-performance" });
  if (!g) return null;
  const mesh = await loadLetters(), { head, verts, index } = mesh;
  if (signal.aborted) return null;
  const small = Math.min(innerWidth, innerHeight) < 700, count = small ? 3500 : 9000;
  const hole = program(g, QUAD_V, HOLE_F.replace("STEPS", small ? "52" : "76")), copy = program(g, QUAD_V, COPY_F), fall = program(g, FALL_V, FALL_F), dots = program(g, DOT_V, DOT_F);
  const buffer = (kind: number, data: ArrayBufferView) => { g.bindBuffer(kind, g.createBuffer()); g.bufferData(kind, data, g.STATIC_DRAW); };
  const attr = (i: number, n: number, type: number, norm: boolean, stride: number, at: number) => { g.enableVertexAttribArray(i); g.vertexAttribPointer(i, n, type, norm, stride, at); };
  const letterV = g.createVertexArray();
  g.bindVertexArray(letterV); buffer(g.ARRAY_BUFFER, verts); attr(0, 3, g.SHORT, false, 12, 0); attr(1, 3, g.BYTE, true, 12, 8); buffer(g.ELEMENT_ARRAY_BUFFER, index);

  /** Lines of words in em, centred on 0. n runs 0 to 1 from the last letter to the first: the right end leads on the way round. */
  const LEAD = 0.95;
  const set = (lines: string[]): Words => {
    const at: Words["at"] = []; let wide = 0;
    lines.forEach((line, l) => {
      const row: Words["at"] = []; let x = 0;
      for (const c of line) { if (c === " ") { x += 0.22; continue; } if (!head.g[c]) continue; row.push({ key: c, x, y: ((lines.length - 1) / 2 - l) * LEAD - 0.3, n: 0 }); x += head.g[c][3] - 0.02; }
      for (const r of row) { r.x -= x / 2; at.push(r); }
      wide = Math.max(wide, x);
    });
    for (const r of at) r.n = clamp(0.5 - r.x / wide);
    return { at, wide: Math.max(wide, 1), high: lines.length * LEAD };
  };
  /** A visitor's words, in small letters, broken into short lines. */
  const wrap = (words: string) => {
    const lines: string[] = [], rows = Math.min(3, Math.ceil(words.length / (innerWidth < innerHeight * 0.95 ? 13 : 24))), room = Math.ceil(words.length / rows) + (rows > 1 ? 4 : 1);
    for (const w of words.toLowerCase().split(/\s+/)) { const last = lines.at(-1); if (last !== undefined && last.length + w.length < room) lines[lines.length - 1] = `${last} ${w}`; else lines.push(w); }
    return lines;
  };
  const say = (lines: string[]) => set(innerWidth < innerHeight * 0.95 ? lines : [lines.join(" ")]); // one long arc, or two short ones on a tall screen
  const tasks = el.tasks.map(say), ask = say(el.ask), gone = say(el.gone);

  const data = new Float32Array(count * 4), rnd = Math.random, dotV = g.createVertexArray();
  for (let i = 0; i < count; i++) data.set([rnd(), rnd(), rnd(), 0.022 + rnd() ** 6 * 0.07], i * 4);
  g.bindVertexArray(dotV); buffer(g.ARRAY_BUFFER, data); attr(0, 4, g.FLOAT, false, 16, 0); g.bindVertexArray(null);

  const tan = Math.tan(0.28), RING = 5.5; // the letters' orbit
  // The hole is drawn small and stretched: it is all soft light, and its cost follows its pixels.
  const tex = g.createTexture(), fbo = g.createFramebuffer();
  let W = 1, H = 1, aspect = 1, hw = 1, hh = 1, res = 1, raf = 0, near = false, lost = false, last = 0, slow = 0, seen = 0, mx = 0, my = 0, sx = 0, sy = 0, clock = 0, heat = 0, pin = 0, notes = 0.8, panel = 0.7;
  const size = () => {
    const w = el.canvas.clientWidth, h = el.canvas.clientHeight, dpr = Math.min(devicePixelRatio || 1, small ? 1.75 : 2, Math.sqrt(3.2e6 / Math.max(1, w * h)));
    W = el.canvas.width = Math.max(1, Math.round(w * dpr)); H = el.canvas.height = Math.max(1, Math.round(h * dpr)); aspect = W / H;
    const k = Math.min(1, Math.sqrt((small ? 1.6e5 : 6e5) / (W * H))) * res;
    hw = Math.max(1, Math.round(W * k)); hh = Math.max(1, Math.round(H * k));
    g.bindTexture(g.TEXTURE_2D, tex); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, hw, hh, 0, g.RGBA, g.UNSIGNED_BYTE, null);
    for (const f of [g.TEXTURE_MIN_FILTER, g.TEXTURE_MAG_FILTER]) g.texParameteri(g.TEXTURE_2D, f, g.LINEAR);
    for (const f of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T]) g.texParameteri(g.TEXTURE_2D, f, g.CLAMP_TO_EDGE);
    g.bindFramebuffer(g.FRAMEBUFFER, fbo); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, tex, 0); g.bindFramebuffer(g.FRAMEBUFFER, null);
    notes = Math.min(...el.notes.map((n) => n.offsetTop)) / Math.max(1, h); panel = el.panel.offsetTop / Math.max(1, h); // the letters keep clear of the text under them
  };
  const vp = new Float32Array(16), FROM = 0.02, EACH = 0.18, thump = el.tasks.map((_, i) => cue("core", FROM + EACH * (i + 0.86)));

  // The visitor's turn runs on its own clock, in seconds. Each entry: words, when they arrive and when they fall.
  type Turn = { words: Words; from: number; to: number };
  let turns: Turn[] = [{ words: ask, from: -9, to: Infinity }], turn = 0, settle: (() => void) | null = null, settleAt = Infinity;
  const drop = (words: string) => new Promise<void>((done) => {
    settle?.(); settle = done;
    const now = turns.filter((t) => t.to > turn).slice(-1);
    for (const t of now) t.to = turn;
    const mine = words ? set(wrap(words)) : null;
    if (mine?.at.length) { turns = [...now, { words: mine, from: turn + 1, to: turn + 3.2 }, { words: gone, from: turn + 4.7, to: Infinity }]; settleAt = turn + 5.4; }
    else { turns = [...now, { words: words ? gone : ask, from: turn + 1, to: Infinity }]; settleAt = turn + 1.6; }
    dispatchEvent(new CustomEvent("mcs:sound", { detail: "core" }));
  });

  const frame = (now: number) => {
    raf = 0;
    if (!near || lost) return;
    raf = requestAnimationFrame(frame);
    const dt = Math.min(now - last, 100); last = now;
    if (dt < 100) { slow += dt; if (++seen === 24) { if (slow / 24 > 23 && res > 0.65) { res *= 0.8; size(); } slow = seen = 0; } }
    const box = el.section.getBoundingClientRect(), want = clamp(-box.top / Math.max(1, box.height - innerHeight));
    pin = Math.abs(want - pin) > 0.25 ? want : pin + (want - pin) * 0.2;
    const p = pin; for (const t of thump) t(p);
    sx += (mx - sx) * 0.05; sy += (my - sy) * 0.05;
    clock += (dt / 1000) * (1 + heat * 3); if (p > 0.74) turn += dt / 1000;
    if (turn > settleAt) { settleAt = Infinity; settle?.(); settle = null; }
    const floor = mix(notes, panel, ease(seg(p, 0.74, 0.78))), tall = aspect < 0.95, arrive = ease(clamp((innerHeight - box.top) / innerHeight));

    // Which words are out, how far they have come round (0 to 1) and how far they have fallen (0 to 1).
    const out: { words: Words; come: number; fell: number }[] = [];
    tasks.forEach((words, i) => {
      const t = (p - FROM) / EACH - i, note = ease(seg(t, 0.26, 0.36)) * (1 - ease(seg(t, 0.9, 1)));
      if (t > 0 && t < 1.12) out.push({ words, come: seg(t, 0, 0.36), fell: seg(t, 0.62, 1.1) });
      el.notes[i].style.opacity = note.toFixed(3); el.notes[i].classList.toggle("on", note > 0.5);
    });
    const mine = seg(p, 0.76, 0.86);
    if (mine > 0) for (const t of turns) { const come = Math.min(t.from < 0 ? mine : 1, seg(turn, t.from, t.from + 1.3)), fell = clamp((turn - t.to) / 1.7); if (come > 0 && fell < 1) out.push({ words: t.words, come, fell }); }
    const b = ease(seg(p, 0.84, 0.92)); el.panel.style.opacity = b.toFixed(3); el.panel.classList.toggle("on", b > 0.5);

    // Camera: low over the disk, drifting round. The hole sits in the upper part of the screen, the letters pass under it.
    const D = tall ? 24 : 16.5, el_ = 0.2 + 0.05 * Math.sin(p * 9) + sy * 0.04, yaw = -0.5 + p * 1.1 + sx * 0.14, roll = mix(-0.22, 0.14, p), up = tall ? 0.36 : 0.4;
    const Z = [Math.sin(yaw) * Math.cos(el_), Math.sin(el_), Math.cos(yaw) * Math.cos(el_)], eye = Z.map((v) => v * D);
    const X0 = [Math.cos(yaw), 0, -Math.sin(yaw)], Y0 = [Z[1] * X0[2] - Z[2] * X0[1], Z[2] * X0[0] - Z[0] * X0[2], Z[0] * X0[1] - Z[1] * X0[0]];
    const view = (roll: number) => {
      const cr = Math.cos(roll), sr = Math.sin(roll), X = X0.map((v, i) => v * cr + Y0[i] * sr), Y = Y0.map((v, i) => v * cr - X0[i] * sr);
      const f = 1 / tan, n = 0.1, r = 90, A = (r + n) / (n - r), B = (2 * r * n) / (n - r);
      vp.set([X[0] * f / aspect, Y[0] * f - up * Z[0], Z[0] * A, -Z[0], X[1] * f / aspect, Y[1] * f - up * Z[1], Z[1] * A, -Z[1], X[2] * f / aspect, Y[2] * f - up * Z[2], Z[2] * A, -Z[2], 0, up * D, -D * A + B, D]);
      return [X, Y];
    };
    const [X, Y] = view(roll);

    // The disk flares as it is fed.
    const fed = Math.max(0, ...out.map((o) => Math.sin(Math.PI * clamp((o.fell - 0.3) / 0.7)))); heat += (fed - heat) * 0.08;
    g.disable(g.DEPTH_TEST); g.disable(g.CULL_FACE); g.disable(g.BLEND); g.bindVertexArray(null);
    const wide = tall ? 0.8 : 0.78, shade = 2.45 * wide;
    g.bindFramebuffer(g.FRAMEBUFFER, fbo); g.viewport(0, 0, hw, hh); g.useProgram(hole.p);
    g.uniform3fv(hole.u.uEye, eye); g.uniform3fv(hole.u.uX, X); g.uniform3fv(hole.u.uY, Y); g.uniform3fv(hole.u.uZ, Z); g.uniform2f(hole.u.uTan, tan * aspect, tan); g.uniform1f(hole.u.uUp, up);
    g.uniform1f(hole.u.uTime, clock); g.uniform1f(hole.u.uSize, wide); g.uniform1f(hole.u.uHot, arrive * (0.72 + heat * 1.1)); g.uniform1f(hole.u.uStar, arrive);
    g.drawArrays(g.TRIANGLES, 0, 3);
    g.bindFramebuffer(g.FRAMEBUFFER, null); g.viewport(0, 0, W, H); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT); g.useProgram(copy.p);
    g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, tex); g.uniform1i(copy.u.uPic, 0); g.drawArrays(g.TRIANGLES, 0, 3);

    g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE); g.useProgram(dots.p); g.uniformMatrix4fv(dots.u.uVP, false, vp); g.uniform3fv(dots.u.uEye, eye);
    g.uniform1f(dots.u.uPx, H / 2 / tan); g.uniform1f(dots.u.uTime, clock); g.uniform1f(dots.u.uShade, shade); g.uniform1f(dots.u.uLight, arrive * (0.75 + heat * 0.5)); g.uniform1f(dots.u.uYaw, yaw); g.uniform1f(dots.u.uFloor, 1 - 2 * floor); // the sky clears behind the text
    g.uniform1f(dots.u.uWake, Math.max(0, ...out.map((o) => o.come * (1 - o.fell))));
    g.bindVertexArray(dotV); g.drawArrays(g.POINTS, 0, count); g.disable(g.BLEND);

    if (!out.length) return;
    view(0); // the words stay level while the galaxy leans
    g.enable(g.DEPTH_TEST); g.enable(g.CULL_FACE); g.useProgram(fall.p); g.bindVertexArray(letterV);
    g.uniformMatrix4fv(fall.u.uVP, false, vp); g.uniform1f(fall.u.uQ, head.q); g.uniform3fv(fall.u.uEye, eye); g.uniform1f(fall.u.uShade, shade);
    g.uniform3f(fall.u.uLamp, 0, 0.8, 0); g.uniform1f(fall.u.uScale, 3); g.uniform1f(fall.u.uFlow, clock * 0.09); g.uniform1f(fall.u.uTint, 0.5);
    // Room for the words: under the hole's shadow, above the text.
    const dist = D - RING, roof = up - shade / (tan * D) + (tall ? 0.08 : -0.02), base = 1 - 2 * floor + 0.05, room = roof - base, side = Math.min(0.86, Math.asin(Math.min(1, (tan * aspect * dist * 0.88) / RING)));
    for (const { words, come, fell } of out) {
      const s = Math.min((2 * side * RING) / words.wide, tall ? 9 : 1.55, (room * tan * dist) / words.high);
      const mid = (((roof + base) / 2 - up) * tan * dist + RING * Math.sin(el_)) / Math.cos(el_);
      for (const l of words.at) {
        const c = clamp(come * 1.6 - l.n * 0.6), q = clamp((fell - l.n * 0.5) / 0.5); if (c <= 0 || q >= 1) continue;
        const e = 1 - (1 - c) ** 3, tug = Math.max(0, Math.sin(clock * 0.9 + l.x * 0.8)) ** 6 * (1 - q); // now and then the hole tugs at a letter
        const rad = RING * (1 - q ** 1.8) - tug * 0.25; if (rad < 0.8) continue;
        const th = yaw + (l.x * s) / RING - (1 - e) * 3 + q * q * 5.5, y = mix(mix(0, mid, e) + l.y * s, 0, ease(q)) + 0.05 * Math.sin(clock * 1.1 + l.x);
        const [, first, n] = head.g[l.key];
        g.uniform1f(fall.u.uFog, arrive * Math.min(1, c * 3)); g.uniform1f(fall.u.uPull, q * 1.6 + tug * 0.12); g.uniform1f(fall.u.uBase, mix(0.3, 0.72, e) * (1 - q * 0.4) + tug * 0.3);
        g.uniform4f(fall.u.uAt, Math.sin(th) * rad, y, Math.cos(th) * rad, s * (1 - q * 0.35)); g.uniform3f(fall.u.uRot, q * 1.2, th + q * 1.5, 0);
        g.drawElements(g.TRIANGLES, n, g.UNSIGNED_SHORT, first * 2);
      }
    }
  };
  const wake = () => { if (near && !raf && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  const io = new IntersectionObserver(([e]) => { near = e.isIntersecting; wake(); });
  io.observe(el.section);
  const ro = new ResizeObserver(size); ro.observe(el.canvas); size();
  const ac = new AbortController(), on = { signal: ac.signal, passive: true };
  addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") { mx = (e.clientX / innerWidth) * 2 - 1; my = 1 - (e.clientY / innerHeight) * 2; } }, on);
  document.addEventListener("visibilitychange", wake, on);
  // Reaching a link or the field by keyboard brings its part of the scene up.
  const show = (at: number) => { const r = el.section.getBoundingClientRect(), y = r.top + scrollY + (r.height - innerHeight) * at; if (Math.abs(scrollY - y) > innerHeight * 0.3) scrollTo({ top: y, behavior: "instant" }); };
  el.panel.addEventListener("focusin", () => show(1), on);
  el.notes.forEach((n, i) => n.addEventListener("focusin", () => show(FROM + EACH * (i + 0.5)), on));
  el.canvas.addEventListener("webglcontextlost", () => { lost = true; settle?.(); el.lost(); }, on);
  return { drop, stop: () => { near = false; cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); ac.abort(); settle?.(); g.getExtension("WEBGL_lose_context")?.loseContext(); } };
}
