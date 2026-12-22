/**
 * The introduction in WebGL. The sentence is cut into a black stone wall and one light moves along it. The cuts are real depth:
 * each pixel's view and shadow are traced through a map of the letters. The light then travels on to Chester's portrait and name.
 * Map: blender/type/carve.py. Portrait and depth: scripts/cut-photos.py.
 */
import { NOISE, program } from "./letters";

const CARVED = "/hello/carved-v1.bin";
type Block = { x: number; y: number; w: number; h: number; wide: number; px: [number, number, number, number] };
type Carved = { w: number; h: number; range: number; lead: number; blocks: [Block, Block] };

const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const seg = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
const ease = (t: number) => t * t * (3 - 2 * t);
const soft = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

const WALL_V = `#version 300 es
out vec2 vS; void main(){ vec2 p = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.); vS = p; gl_Position = vec4(p, 0., 1.); }`;
const WALL_F = `#version 300 es
precision highp float;
in vec2 vS; out vec4 o;
uniform vec3 uEye, uX, uY, uZ, uLamp; uniform vec2 uTan; uniform float uPower, uReach, uShade, uFill;
uniform highp sampler2D uMap; uniform sampler2D uStone, uPhoto;
uniform vec4 uBoxA, uUvA, uBoxB, uUvB, uPic; uniform vec2 uDeep; uniform float uLow; ${NOISE}
const float DEEP = .072, WALL = 9.; // depth of the cut in em, and how steep its sides are
// How far inside a letter's edge a point of the wall lies: above 0 in the cut, below 0 on the face.
float one(vec2 w, vec4 box, vec4 uv, float s){ vec2 q = (w - box.xy)/box.zw; return q.x < 0. || q.y < 0. || q.x > 1. || q.y > 1. ? -.08*s : textureLod(uMap, uv.xy + q*uv.zw, 0.).r*s; }
float inside(vec2 w){ return max(one(w, uBoxA, uUvA, uDeep.x), one(w, uBoxB, uUvB, uDeep.y)); }
float scale(vec2 w){ return abs(w.x - uBoxA.x - uBoxA.z*.5) < uBoxA.z*.5 && abs(w.y - uBoxA.y - uBoxA.w*.5) < -uBoxA.w*.5 ? uDeep.x : uDeep.y; }
void main(){
  vec3 rd = normalize(uX*vS.x*uTan.x + uY*vS.y*uTan.y - uZ);
  if(rd.z > -.02){ o = vec4(0., 0., 0., 1.); return; }
  vec3 P = uEye + rd*(-uEye.z/rd.z); vec2 face = P.xy;
  float d = inside(P.xy), px = length(uEye - P)*uTan.y*2.*uShade; // one pixel on the wall
  float s = scale(P.xy), floor_ = DEEP*s;
  if(d > 0.){ // follow the view down into the cut
    float a = 0., b = 0., most = floor_*1.02/-rd.z, stp = most/18.;
    for(int i = 0; i < 18; i++){ b += stp; vec3 q = P + rd*b; if(-q.z > min(floor_, max(0., inside(q.xy))*WALL)) break; a = b; }
    for(int i = 0; i < 6; i++){ float m = .5*(a + b); vec3 q = P + rd*m; if(-q.z > min(floor_, max(0., inside(q.xy))*WALL)) b = m; else a = m; }
    P += rd*b; d = inside(P.xy);
  }
  float e = .0022*s + px*.35, cut = smoothstep(-px*.6, px*.6, d), side = cut*(1. - smoothstep(floor_/WALL - px*.5, floor_/WALL + px*.5, d));
  vec2 grad = vec2(inside(P.xy + vec2(e, 0.)) - inside(P.xy - vec2(e, 0.)), inside(P.xy + vec2(0., e)) - inside(P.xy - vec2(0., e)))/(2.*e);
  // Honed black stone: broad clouds and grain. The fresh cut is pale.
  vec4 big = texture(uStone, P.xy*.11), mid = texture(uStone, P.xy*.47 + .3), fine = texture(uStone, P.xy*2.3);
  float bump = .0028; vec2 rough = vec2(texture(uStone, P.xy*2.3 + vec2(bump, 0.)).g - fine.g, texture(uStone, P.xy*2.3 + vec2(0., bump)).g - fine.g);
  float lip = smoothstep(-.009*s, 0., d)*(1. - cut); // the edge is worn a little round
  vec3 N = normalize(vec3(grad*WALL*side - grad*lip*.55 - rough*mix(.7, .5, cut), 1.));
  vec3 stone = vec3(.036,.041,.047)*(.55 + big.r*.55 + mid.g*.3 + (fine.b - .5)*.7);
  vec3 pale = vec3(.80,.815,.83)*(.80 + mid.r*.2 + (fine.b - .5)*.2);
  vec3 base = mix(stone, pale, cut);
  vec3 to = uLamp - P; float far = length(to); vec3 L = to/far; float fall = 1./(1. + far*far/(uReach*uReach)); fall *= fall;
  float sun = 1.;
  if(d > 0.){ // the shadow the rim throws across the floor of the cut, soft with distance
    vec2 way = normalize(L.xy + 1e-5); float reach = -P.z*length(L.xy)/max(L.z, .02), k = .003*s;
    for(int i = 0; i < 16; i++){ if(k > reach) break; float q = inside(P.xy + way*k); sun = min(sun, .5 + q*6./k); if(sun <= 0.) break; k += max(q, .006*s); }
    sun = clamp(sun, 0., 1.); sun = sun*sun*(3. - 2.*sun);
  }
  // Chester stands in front of the wall and shades it.
  vec2 pq = (P.xy + L.xy/max(L.z, .2)*uPic.w - uPic.xy)/uPic.z; float body = pq.x < -.5 || pq.x > .5 || abs(pq.y) > .5 ? 0. : textureLod(uPhoto, vec2(pq.x + .5, .5 - pq.y), 5.).a;
  sun *= 1. - body*.8*(1. - uLow*smoothstep(-.02, -.2, pq.y));
  float lit = max(dot(N, L), 0.)*sun;
  vec3 H = normalize(L - rd); float gloss = pow(max(dot(N, H), 0.), mix(38., 14., cut))*sun*mix(.075 + fine.b*.05, .0, cut);
  float spark = step(.985, fine.a)*pow(max(dot(N, H), 0.), 7.)*.5*(1. - cut)*sun;
  float hollow = mix(1., .45 + .55*smoothstep(0., .05*s, d), cut);
  vec3 c = (base*(lit*3.1 + (.14 + uFill*cut)*hollow) + gloss + spark)*fall*uPower*vec3(1.,.988,.965);
  c = c/(1. + max(c.r, max(c.g, c.b))*.42);
  o = vec4(pow(c, vec3(.86)) + (h3(vec3(gl_FragCoord.xy, 1.)) - .5)/255., 1.);
}`;
const PIC_V = `#version 300 es
precision highp float;
layout(location=0) in vec2 aU; uniform mat4 uVP; uniform vec4 uPic; uniform float uRound; uniform highp sampler2D uDepth; out vec2 vU; out vec3 vP;
void main(){ vU = aU; vP = vec3(uPic.x + (aU.x - .5)*uPic.z, uPic.y + (.5 - aU.y)*uPic.z, uPic.w + textureLod(uDepth, aU, 0.).r*uRound); gl_Position = uVP*vec4(vP, 1.); }`;
const PIC_F = `#version 300 es
precision highp float;
in vec2 vU; in vec3 vP; out vec4 o; uniform sampler2D uPhoto; uniform highp sampler2D uDepth; uniform vec3 uLamp; uniform float uPower, uReach, uLow;
void main(){
  vec4 c = texture(uPhoto, vU); float g = dot(c.rgb, vec3(.299,.587,.114)); g = pow(g, 1.1)*1.12;
  vec3 to = uLamp - vP; float far = length(to), fall = 1./(1. + far*far/(uReach*uReach)); fall *= fall;
  float e = .03; vec2 t = vec2(textureLod(uDepth, vU + vec2(e, 0.), 0.).r - textureLod(uDepth, vU - vec2(e, 0.), 0.).r, textureLod(uDepth, vU - vec2(0., e), 0.).r - textureLod(uDepth, vU + vec2(0., e), 0.).r);
  float side = .42 + .62*clamp(dot(normalize(vec3(-t*1.1, 1.)), to/far)*1.35, 0., 1.25);
  float low = 1. - uLow*smoothstep(.42, .6, vU.y);
  g = min(1., g*fall*uPower*side*1.55); o = vec4(vec3(1.,.992,.975)*g*c.a*low, c.a*low);
}`;

export type HelloParts = { section: HTMLElement; canvas: HTMLCanvasElement; say: HTMLElement; panel: HTMLElement; flash: HTMLElement };

/** Draws nothing and returns null if WebGL2 is missing. Rejects if a file fails, and the caller falls back to the plain layout. */
export async function mountHello(el: HelloParts, signal: AbortSignal): Promise<(() => void) | null> {
  const g = el.canvas.getContext("webgl2", { antialias: true, alpha: false, powerPreference: "high-performance" });
  if (!g) return null;
  const small = Math.min(innerWidth, innerHeight) < 700;
  const get = async (url: string) => { const r = await fetch(url, { signal }); if (!r.ok) throw Error(`${url} ${r.status}`); return r; };
  const pic = async (url: string) => createImageBitmap(await (await get(url)).blob(), { premultiplyAlpha: "none" });
  const [raw, photo, depth] = await Promise.all([
    get(CARVED).then((r) => new Response(r.body!.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer()),
    pic(`/hello/cover-${small ? 800 : 1440}.webp`), pic("/hello/cover-depth.webp"),
  ]);
  if (signal.aborted) return null;
  const len = new DataView(raw).getUint32(0, true), map: Carved = JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 4, len))), [say, name] = map.blocks;
  const total = map.w * map.h, hi = new Uint8Array(raw, 4 + len, total), lo = new Uint8Array(raw, 4 + len + total, total), dist = new Float32Array(total);
  for (let y = 0, i = 0; y < map.h; y++) for (let x = 0, v = 0; x < map.w; x++, i++) { v = (v + hi[i] * 256 + lo[i]) & 65535; dist[i] = (v / 32767.5 - 1) * map.range; }

  const wallP = program(g, WALL_V, WALL_F), picP = program(g, PIC_V, PIC_F);
  const texture = (unit: number, put: () => void, min: number, wrap: number) => {
    g.activeTexture(g.TEXTURE0 + unit); g.bindTexture(g.TEXTURE_2D, g.createTexture()); put();
    if (min === g.LINEAR_MIPMAP_LINEAR) g.generateMipmap(g.TEXTURE_2D);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, min); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR);
    for (const w of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T]) g.texParameteri(g.TEXTURE_2D, w, wrap);
  };
  const image = (src: ImageBitmap) => () => { g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, src); src.close(); };
  texture(0, image(photo), g.LINEAR_MIPMAP_LINEAR, g.CLAMP_TO_EDGE); texture(1, image(depth), g.LINEAR, g.CLAMP_TO_EDGE);
  texture(2, () => g.texImage2D(g.TEXTURE_2D, 0, g.R16F, map.w, map.h, 0, g.RED, g.FLOAT, dist), g.LINEAR, g.CLAMP_TO_EDGE);
  // The stone, one tile that repeats: clouds, finer clouds, grain, loose specks.
  const T = 512, tile = new Uint8Array(T * T * 4), cloud = (from: number, steps: number) => {
    const sum = new Float32Array(T * T); let amp = 1, all = 0;
    for (let k = 0, n = from; k < steps; k++, n *= 2, amp *= 0.55) {
      const grid = Float32Array.from({ length: n * n }, Math.random); all += amp;
      for (let y = 0; y < T; y++) { const v = (y / T) * n, y0 = v | 0, fy = ease(v - y0), a = y0 * n, b = ((y0 + 1) % n) * n;
        for (let x = 0; x < T; x++) { const u = (x / T) * n, x0 = u | 0, x1 = (x0 + 1) % n, fx = ease(u - x0); sum[y * T + x] += amp * mix(mix(grid[a + x0], grid[a + x1], fx), mix(grid[b + x0], grid[b + x1], fx), fy); } }
    }
    return sum.map((v) => v / all);
  };
  const c0 = cloud(4, 5), c1 = cloud(16, 5);
  for (let i = 0; i < T * T; i++) { tile[i * 4] = clamp((c0[i] - 0.5) * 1.9 + 0.5) * 255; tile[i * 4 + 1] = clamp((c1[i] - 0.5) * 1.9 + 0.5) * 255; tile[i * 4 + 2] = Math.random() * 255; tile[i * 4 + 3] = Math.random() * 255; }
  texture(3, () => g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, T, T, 0, g.RGBA, g.UNSIGNED_BYTE, tile), g.LINEAR_MIPMAP_LINEAR, g.REPEAT);
  const sharp = g.getExtension("EXT_texture_filter_anisotropic"); if (sharp) g.texParameterf(g.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 8);

  // ---- the photo, on a sheet that follows its depth
  const N = 96, uv = new Float32Array((N + 1) ** 2 * 2), tri = new Uint16Array(N * N * 6);
  for (let y = 0, k = 0, t = 0; y <= N; y++) for (let x = 0; x <= N; x++) {
    uv[k++] = x / N; uv[k++] = y / N;
    if (x < N && y < N) { const a = y * (N + 1) + x, b = a + N + 1; tri.set([a, b, a + 1, a + 1, b, b + 1], t); t += 6; }
  }
  const picV = g.createVertexArray();
  g.bindVertexArray(picV); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, uv, g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 8, 0);
  g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ELEMENT_ARRAY_BUFFER, tri, g.STATIC_DRAW); g.bindVertexArray(null);

  // ---- frame
  const FOV = 0.56, tan = Math.tan(FOV / 2), vp = new Float32Array(16);
  let W = 1, H = 1, aspect = 1, raf = 0, near = false, mx = 0, my = 0, sx = 0, sy = 0, pin = 0, bar = 0.1, roof = 0.45, ledge = 0.85, lost = false, res = 1, last = 0, slow = 0, seen = 0;
  const size = () => {
    const box = el.canvas.getBoundingClientRect(), dpr = Math.min(Math.max(1.5, devicePixelRatio || 1), small ? 1.75 : 2, Math.sqrt(3.4e6 / Math.max(1, box.width * box.height))) * res;
    W = el.canvas.width = Math.max(1, Math.round(box.width * dpr)); H = el.canvas.height = Math.max(1, Math.round(box.height * dpr)); aspect = W / H;
    bar = (box.height < 480 ? 56 : 80) / box.height; ledge = el.say.offsetTop / box.height; roof = el.panel.offsetTop / box.height;
  };
  const style = (e: HTMLElement, o: number, y: number) => { e.style.opacity = o.toFixed(3); e.style.transform = `translate3d(0,${y.toFixed(1)}px,0)`; e.classList.toggle("on", o > 0.5); };
  const spot = (b: Block) => [b.px[0] / map.w, b.px[1] / map.h, b.px[2] / map.w, b.px[3] / map.h] as const;
  const LEAD = map.lead, tallA = 2 * LEAD + 0.92; // top of the capitals to the foot of the last line's tails

  const frame = (now: number) => {
    raf = 0;
    if (!near || lost) return;
    raf = requestAnimationFrame(frame);
    // A device that can't keep up gets fewer pixels, in steps, and keeps the motion.
    const dt = now - last; last = now;
    if (dt < 200) { slow += dt; if (++seen === 24) { if (slow / 24 > 23 && res > 0.6) { res *= 0.85; size(); } slow = seen = 0; } }
    const box = el.section.getBoundingClientRect(), want = clamp(-box.top / Math.max(1, box.height - innerHeight));
    pin = Math.abs(want - pin) > 0.2 ? want : pin + (want - pin) * 0.16; // smooths touch steps; a jump lands at once
    const p = pin, t = now / 1000, tall = aspect < 0.95;
    sx += (mx - sx) * 0.05; sy += (my - sy) * 0.05;

    // The sentence sits between the site bar and the line of text under it, centred on the wall's origin.
    const room = Math.max(0.3, ledge - bar - 0.05), fit = Math.max(say.wide / (tall ? 0.88 : 0.66) / aspect, tallA / room) / (2 * tan);
    const VH = 2 * fit * tan, VW = VH * aspect, up = (0.5 - (bar + ledge) / 2) * VH;
    const midX = say.wide / 2, midY = 0.72 - tallA / 2;
    // The portrait has its own stretch of wall, further along.
    const cx = tall ? VW * 1.5 : VW * 1.25;
    const big = (VW * 0.56) / name.wide, foot = VH * roof; // on tall screens the name keeps its size and the portrait gives way
    const pz = tall ? Math.min(VW * 1.4, VH * 0.56, Math.max(VH * 0.3, (foot - big * (LEAD + 1.0)) / 0.52)) : Math.min(VH * 1.05, VW * 0.72);
    const px0 = cx + (tall ? VW * 0.02 : VW / 2 - pz * 0.44), py0 = VH / 2 - pz / 2 + pz * 0.03;
    const top = tall ? pz * 0.52 : VH * bar, space = foot - top; // between the site bar, or the chin, and the panel
    const s = Math.min(tall ? big * 1.25 : (VW * 0.36) / name.wide, space / (LEAD + 1.0));
    const nx = cx - VW / 2 + VW * (tall ? 0.05 : 0.035), ny = VH * 0.5 - VH * roof + s * (LEAD + 0.24);

    // Camera: starts low beside the first letter, looking along the wall; draws back until the sentence stands square; then moves on.
    const open = soft(seg(p, 0, 0.32)), go = soft(seg(p, 0.5, 0.7)), drift = seg(p, 0.2, 0.55), still = 1 - go;
    const yaw = mix(-1.08, 0, open) + mix(0, 0.1, ease(drift)) * still + Math.sin(go * Math.PI) * 0.3 + sx * 0.07;
    const tilt = mix(-0.2, 0, open) + sy * 0.04;
    const dist = fit * mix(0.34, mix(1, 0.965, ease(drift) * still), open);
    const at = [mix(mix(-midX + 0.75, 0, open), cx, go), mix(mix(LEAD * 0.9, -up, open), 0, go), 0];
    const Z = [Math.sin(yaw) * Math.cos(tilt), Math.sin(tilt), Math.cos(yaw) * Math.cos(tilt)], eye = Z.map((v, i) => at[i] + v * dist);
    const X = [Math.cos(yaw), 0, -Math.sin(yaw)], Y = [Z[1] * X[2], Z[2] * X[0] - Z[0] * X[2], -Z[1] * X[0]];

    // The one light: grazes the wall, rises over the sentence, leads the way to the portrait and goes out.
    const rise = soft(seg(p, 0.03, 0.33)), lead = soft(seg(p, 0.47, 0.66)), span = Math.max(VW, VH) * 0.5;
    const lamp = [
      mix(mix(-midX - 0.9, -midX * 0.35, rise), nx + s * name.wide * (tall ? 0.5 : 0.75), lead) + (sx * 0.5 + Math.sin(t * 0.3) * 0.12) * rise,
      mix(mix(0.9, 1.5, rise), VH * (tall ? 0.24 : 0.3), lead) + (sy * 0.35 + Math.cos(t * 0.23) * 0.08) * rise,
      mix(mix(0.3, span * 1.12, rise), fit * 0.42, lead) + Math.sin(go * Math.PI) * 0.3,
    ];
    const reach = mix(mix(1.7, span * 2.5, rise), span * 1.9, lead), power = ease(seg(p, 0.0, 0.05)) * mix(1.1, 1.15, lead);

    g.viewport(0, 0, W, H); g.disable(g.BLEND); g.disable(g.DEPTH_TEST);
    g.useProgram(wallP.p); const u = wallP.u;
    g.uniform3fv(u.uEye, eye); g.uniform3fv(u.uX, X); g.uniform3fv(u.uY, Y); g.uniform3fv(u.uZ, Z); g.uniform3fv(u.uLamp, lamp);
    g.uniform2f(u.uTan, tan * aspect, tan); g.uniform1f(u.uPower, power); g.uniform1f(u.uReach, reach); g.uniform1f(u.uShade, 1 / H); g.uniform1f(u.uFill, mix(0.05, 0.3, ease(seg(p, 0.16, 0.34))) + (tall ? 0.25 * lead : 0));
    g.uniform1i(u.uPhoto, 0); g.uniform1i(u.uMap, 2); g.uniform1i(u.uStone, 3);
    g.uniform4f(u.uBoxA, say.x - midX, say.y - midY, say.w, -say.h); g.uniform4f(u.uUvA, ...spot(say));
    g.uniform4f(u.uBoxB, nx + name.x * s, ny + name.y * s, name.w * s, -name.h * s); g.uniform4f(u.uUvB, ...spot(name));
    g.uniform2f(u.uDeep, 1, s); g.uniform1f(u.uLow, tall ? 1 : 0); g.uniform4f(u.uPic, px0, py0, pz, pz * 0.1);
    g.bindVertexArray(null); g.drawArrays(g.TRIANGLES, 0, 3);

    if (go > 0) {
      const f = 1 / tan, n = 0.05, r = 80, a = (r + n) / (n - r), b = (2 * r * n) / (n - r), d = (v: number[]) => -(v[0] * eye[0] + v[1] * eye[1] + v[2] * eye[2]);
      vp.set([X[0] * f / aspect, Y[0] * f, Z[0] * a, -Z[0], X[1] * f / aspect, Y[1] * f, Z[1] * a, -Z[1], X[2] * f / aspect, Y[2] * f, Z[2] * a, -Z[2], d(X) * f / aspect, d(Y) * f, d(Z) * a + b, -d(Z)]);
      g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); g.useProgram(picP.p);
      g.uniformMatrix4fv(picP.u.uVP, false, vp); g.uniform4f(picP.u.uPic, px0, py0, pz, pz * 0.1); g.uniform1f(picP.u.uRound, pz * 0.16);
      g.uniform1i(picP.u.uPhoto, 0); g.uniform1i(picP.u.uDepth, 1); g.uniform3fv(picP.u.uLamp, lamp); g.uniform1f(picP.u.uPower, power); g.uniform1f(picP.u.uReach, reach); g.uniform1f(picP.u.uLow, tall ? 1 : 0);
      g.bindVertexArray(picV); g.drawElements(g.TRIANGLES, tri.length, g.UNSIGNED_SHORT, 0);
    }

    if (!el.canvas.classList.contains("on")) el.canvas.classList.add("on"); // until now the stage is plain black
    const a = ease(seg(p, 0.33, 0.39)) * (1 - ease(seg(p, 0.48, 0.52)));
    style(el.say, a, (1 - ease(seg(p, 0.33, 0.39))) * 24);
    const b = ease(seg(p, 0.7, 0.78)); style(el.panel, b, (1 - b) * 24);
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
