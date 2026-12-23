import { base, heaven } from "./shaders";

/**
 * A black hole behind the galaxy. Lengths are in its own radius: 1 is the event horizon, 1.5 the photon sphere, 3 the last safe orbit.
 * Light is followed backwards from the eye with the exact path equation of a hole that does not spin. Spin is added as the first term
 * of frame dragging, which is not exact: at spin 0.6 the edge of the shadow is within 2 percent of the true (Kerr) one, seen from this side.
 */
type V = [number, number, number];
type Program = { p: WebGLProgram; u: Record<string, WebGLUniformLocation> };
type Link = (v: string, f: string, names?: readonly string[]) => Program;
const add = (a: V, b: V, k = 1): V => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a: V) => Math.hypot(...a);
const unit = (a: V): V => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const clamp = (x: number) => Math.min(1, Math.max(0, x));
const soft = (a: number, b: number, x: number) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };

/** How far above the disc we are, how the disc leans on screen, and how fast time runs here: radii that light crosses in a second. */
const INC = 0.15, ROLL = 0.27, PACE = 5, SPIN = 0.6, OUT = 9.5;
const ci = Math.cos(INC), si = Math.sin(INC);
/** Last stable orbit for a spin of `a` (Bardeen, Press and Teukolsky, 1972). */
const isco = (a: number) => { const z1 = 1 + Math.cbrt(1 - a * a) * (Math.cbrt(1 + a) + Math.cbrt(1 - a)), z2 = Math.sqrt(3 * a * a + z1 * z1); return (3 + z2 - Math.sqrt((3 - z1) * (3 + z1 + 2 * z2))) / 2; };
/** How fast a clock that hovers at `r` runs, as seen from far away. */
export const rate = (r: number) => Math.sqrt(Math.max(0, 1 - 1 / r));
/** Where on screen a glow at `q` is seen, since its light bends too (Beloborodov, 2002). Our eye is far away along -z. */
const seen = (q: V): [number, number] => { const r = len(q), c = 1 - (1 + q[2] / r) * (1 - 1 / r), b = r * Math.sqrt(Math.max(0, 1 - c * c)) / Math.sqrt(1 - 1 / Math.max(r, 1.0001)), l = Math.hypot(q[0], q[1]) || 1; return [q[0] / l * b, q[1] / l * b]; };
const away = (b: number) => (Math.sqrt(1 + 4 * b * b) - 1) / 2; // the same, backwards, for a glow beside the hole

const head = `#version 300 es
precision highp float;`;
const quadVert = `${head}
in vec2 a; uniform vec4 uBox; out vec2 p; void main(){ p = mix(uBox.xy, uBox.zw, a); gl_Position = vec4(p, 0., 1.); }`;

/** Streaks of gas, drawn once: around the disc from left to right, outwards from top to bottom. It repeats after a full turn. */
const gasFrag = `${head}
in vec2 p; out vec4 o; ${base}
float turn(vec2 q, float n, float m, float s){ q *= vec2(n, m); float x = floor(q.x), f = fract(q.x); f = f * f * (3. - 2. * f); return mix(vn(vec3(mod(x, n) * 7.31, q.y, s)), vn(vec3(mod(x + 1., n) * 7.31, q.y, s)), f); }
void main(){ vec2 q = p * .5 + .5; q.x += .9 * q.y; q.y += (turn(q, 7., 5., 1.) - .5) * .13 + (turn(q, 19., 14., 2.) - .5) * .045 + (turn(q, 41., 37., 4.) - .5) * .014;
  float a = turn(q, 6., 11., 3.) * .40 + turn(q, 15., 29., 5.) * .29 + turn(q, 34., 71., 7.) * .19 + turn(q, 78., 160., 9.) * .12;
  float f = turn(q, 17., 44., 11.) * .46 + turn(q, 41., 112., 13.) * .32 + turn(q, 90., 260., 15.) * .22, big = turn(q, 4., 4., 17.) * .55 + turn(q, 11., 9., 19.) * .45;
  o = vec4(smoothstep(.27, .75, a), smoothstep(.27, .75, f), smoothstep(.2, .8, big), 1.); }`;

/** The paths of light only depend on the hole, not on where it stands on screen. So this picture is drawn in the hole's own frame, a band
 *  of it on each frame, and laid into the sky afterwards. uHole: spin, inner edge; uDim: pixel size, blur of the gas, step near the hole. */
const FAR = 14, EDGE = 10.6;
const traceFrag = (way: boolean) => `${head}
in vec2 p; out vec4 o; uniform vec3 uHole, uDim; uniform vec4 uHit[4]; uniform sampler2D uGas; uniform int uRays, uSteps; ${base}
const float FAR = ${FAR}., EDGE = ${EDGE}, OUT = ${OUT};
uniform float uTime;
float erfy(float x){ return tanh(1.2 * x * (1. + .12 * x * x)); }
/** Colour of glowing gas by its heat, from ember to blue-white. */
vec3 heat(float t){ vec3 c = mix(vec3(1., .26, .06), vec3(1., .50, .20), smoothstep(.18, .42, t)); c = mix(c, vec3(1., .80, .57), smoothstep(.40, .95, t)); return mix(c, vec3(.78, .88, 1.), smoothstep(1., 1.6, t)); }
/** One piece of the way through the gas. x: distance, bz: turn of the light around the axis, w: how much gas lies on it, no: how often it has gone round. */
vec4 glow(vec3 q, float x, float bz, float w, float no){
  float v = (x - 1.6) / (OUT - 1.6), a = atan(q.z, q.x) / 6.2831853, run = ${PACE.toFixed(1)} / 6.2831853 * .7071 * pow(x, -1.5), T = 10., f1 = fract(uTime / T), f2 = fract(uTime / T + .5), lod = uDim.y + no * 1.2;
  // two copies of the gas that shear and fade in turn, or it would wind up for ever
  vec3 n1 = textureLod(uGas, vec2(a - run * T * (f1 - .5), v), lod).rgb, n2 = textureLod(uGas, vec2(a - run * T * (f2 - .5) + .37, v + .003), lod).rgb, n = mix(n1, n2, abs(f1 * 2. - 1.));
  float R = 2. * x, R15 = pow(R, 1.5), s = uHole.x; // Kerr, circular orbit: gravity and motion together shift the light by g
  float ut = (1. + s / R15) / sqrt(max(.02, 1. - 3. / R + 2. * s / R15)), g = 1. / (ut * max(.12, 1. - 2. * bz / (R15 + s)));
  float rag = v + (n.b - .5) * .3 + (n.r - .5) * .22, rim = smoothstep(1., .5, rag) * smoothstep(uHole.y * .985, uHole.y * 1.10, x), dens = rim * (.05 + 1.3 * n.r * n.r) * (.35 + n.g) * (.45 + n.b);
  float t = pow(uHole.y * 1.25 / x, .75) * g; float hit = 0.; for (int i = 0; i < 4; i++) if (uHit[i].z > 0.) { float dx = x - uHit[i].x, da = a * 6.2831853 - uHit[i].y; da = atan(sin(da), cos(da)) * x; hit += uHit[i].z * exp(-(dx * dx * 2.2 + da * da * .5) / uHit[i].w); }
  float al = 1. - exp(-w * dens * 6.5), I = pow(uHole.y / x, 1.15) * g * g * g * (.08 + 1.5 * n.g * n.g + .55 * n.r);
  return vec4(heat(t + hit * .25) * I * (1. + 3. * hit) * al, al); }
/** Follows one ray. rgb: light of the gas, k: what is left of the light from behind, d1: where the ray goes in the end. */
vec4 trace(vec2 b, out vec3 v){
  float r0 = dot(b, b); vec3 X = vec3(1., 0., 0.), Y = vec3(0., ${ci.toFixed(5)}, ${si.toFixed(5)}), Z = vec3(0., ${(-si).toFixed(5)}, ${ci.toFixed(5)}), q = b.x * X + b.y * Y - Z * sqrt(FAR * FAR - r0);
  v = Z; float bz = -b.x * ${ci.toFixed(5)}, k = 1., turned = 0.; vec3 c = vec3(0.), was = normalize(q);
  for (int i = 0; i < uSteps; i++) {
    float r1 = length(q); if (r1 < 1.03) { k = 0.; break; } if (r1 > FAR * 1.001 && dot(q, v) > 0.) break;
    float dt = r1 * mix(uDim.z, .22, smoothstep(2., 7., r1)), x0 = length(q.xz), H = .020 * x0 + .030; float sv = v.y < 0. ? -1. : 1., lev = q.y * sv / H; vec3 a = q;
    // in the gas the steps end on fixed levels, the same for neighbouring pixels, so its streaks stay whole
    if (lev < 1.98 && x0 < OUT * 1.1) { float to = lev < -2.02 ? -2. : -2. + .8 * floor((lev + 2.) / .8 + 1.03); dt = min(dt, max((to - lev) * H / max(abs(v.y), .02), .02 * r1)); } q += v * dt * .5;
    float r2 = dot(q, q), r = sqrt(r2), r3 = r2 * r; vec3 L = cross(q, v), B = (3. * q.y / r2 * q - vec3(0., 1., 0.)) / r3;
    v -= (1.5 * dot(L, L) / (r3 * r2) * q + uHole.x * cross(v, B)) * dt; q += v * dt * .5;
    vec3 is = normalize(q); turned += acos(clamp(dot(is, was), -1., 1.)); was = is;
    // the gas is a soft layer around the plane of the disc; how much of it this step went through can be worked out, so nothing shows in bands
    float x1 = length(q.xz); if (min(x0, x1) < OUT && max(x0, x1) > uHole.y && k > .02) {
      float dy = q.y - a.y, f0 = erfy(a.y / H), f1 = erfy(q.y / H), df = f1 - f0; bool flat0 = abs(dy) < 2e-3 * H || abs(df) < 1e-4;
      float mean = flat0 ? a.y : .5642 * H * (exp(-a.y * a.y / (H * H)) - exp(-q.y * q.y / (H * H))) / df, w = flat0 ? exp(-a.y * a.y / (H * H)) * dt : dt * H * .886 * df / dy; // where most of that gas is, and how much
      vec3 m = mix(a, q, flat0 ? .5 : clamp((mean - a.y) / dy, 0., 1.)); float x = length(m.xz); if (x > uHole.y * .985 && x < OUT) {
        if (w > .002) { vec4 s = glow(m, x, bz, w, floor(turned / 3.14159)); c += k * s.rgb; k *= 1. - s.a; } } }
  }
  return vec4(c, k); }
void main(){
  vec2 b = p * EDGE; float r = length(b), px = uDim.x; if (r > EDGE) { o = vec4(0., 0., 0., ${way ? "0." : "1."}); return; }
  ${way ? "vec3 v; trace(b, v); o = vec4(v, 1.);" : `// the thin ring of light at the edge of the shadow is finer than a pixel, so it is looked at more often
  int n = abs(r - 2.6 - uHole.x * 1.02 * b.x / max(r, .01)) < .28 + px * 1.5 ? uRays : 1; vec4 c = vec4(0.);
  for (int i = 0; i < n; i++) { vec2 j = n == 1 ? vec2(0.) : n == 2 ? vec2(i == 0 ? -.25 : .25) : vec2(i == 0 ? -.375 : i == 1 ? .125 : i == 2 ? -.125 : .375, i == 0 ? -.125 : i == 1 ? -.375 : i == 2 ? .375 : .125); vec3 v; c += trace(b + j * px, v); }
  c /= float(n); vec3 g = c.rgb / (1. + .20 * dot(c.rgb, vec3(.4))) * 4.4; o = vec4(pow(1. - exp(-g), vec3(1. / 2.2)), c.a);`} }`;

/** Lays that picture into the sky and bends the sky around it. uLit: share of the texture in use, half a pixel, the same share in the picture before it; uMix: how far the new picture has come through; uWell: size on the sky, reach, brightness, is there a map of the paths? */
const holeFrag = `${head}
in vec2 p; out vec4 o; uniform vec3 uR, uU, uF, uX, uY, uZ; uniform vec2 uShift, uTan; uniform vec3 uLit; uniform vec4 uWell; uniform sampler2D uGas, uGlow, uOld, uWay; uniform float uMix; uniform float uTime; ${base} ${heaven}
void main(){
  vec3 d = normalize(uF + (p.x - uShift.x) * uTan.x * uR + (p.y - uShift.y) * uTan.y * uU); float z = dot(d, uZ); if (z < .2) discard;
  vec2 b = vec2(dot(d, uX), dot(d, uY)) / z / uWell.x; float r = length(b), wide = uWell.y; if (r > wide) discard;
  vec2 e = b / max(r, 1e-4), uv = b / ${(2 * EDGE).toFixed(1)} + .5; float pull = 2. / r + 2.945 / (r * r), in1 = smoothstep(${EDGE}, ${EDGE - 0.2}, r);
  vec4 c = in1 > 0. ? mix(vec4(0., 0., 0., 1.), mix(textureLod(uOld, clamp(uv * uLit.z, uLit.y, uLit.z - uLit.y), 0.), textureLod(uGlow, clamp(uv * uLit.x, uLit.y, uLit.x - uLit.y), 0.), uMix), in1) : vec4(0., 0., 0., 1.); vec3 bent = -(e.x * uX + e.y * uY) * min(pull, 2.5);
  if (in1 > 0. && uWell.w > 0.) { vec3 v = textureLod(uWay, uv, 0.).xyz; float s = sqrt(max(0., 1. - r * r / ${(FAR * FAR).toFixed(1)}));
    // the map holds the way out in the frame of the disc; the last term is the bit of the bend outside the part that is followed
    bent = mix(bent, v.x * uX + (v.y * ${ci.toFixed(5)} + v.z * ${si.toFixed(5)}) * uY + (v.z * ${ci.toFixed(5)} - v.y * ${si.toFixed(5)} - 1.) * uZ - (e.x * uX + e.y * uY) * pull * (1. - s * (3. - s * s) * .5), in1); }
  // far out the bend is let go, so the edge of this picture meets the rest of the sky
  vec3 far = sky(normalize(d + bent * smoothstep(wide, wide * .62, r))) * c.a;
  // two faint jets along the axis: clear gas, so what we see is the sum along a straight line through a cone
  float h = b.y * ${(1 / ci).toFixed(4)}, ah = abs(h), wd = .20 + .075 * ah, n = textureLod(uGas, vec2(ah * .021 - uTime * .035 + (h > 0. ? 0. : .5), .5 + b.x / wd * .06), 2.).b, jet = exp(-b.x * b.x / (wd * wd)) / wd * smoothstep(1.2, 3.2, ah) * exp(-ah * .21) * (.4 + 1.1 * n) * smoothstep(wide, wide * .6, r);
  vec3 g = vec3(.42, .58, 1.) * jet * .034 * c.a * (h > 0. ? 1. : .7) + vec3(1., .55, .26) * .012 * exp(-r * .16) * smoothstep(wide, wide * .5, r) * smoothstep(3., 6., r);
  g = (1. - (1. - c.rgb) * (1. - pow(1. - exp(-g), vec3(1. / 2.2)))) * pow(uWell.z, .45);
  o = vec4(max(vec3(0.), far + g * (1. - far) + (h1(vec3(gl_FragCoord.xy, 3.)) - .5) / 200.), 1.); }`;

/** Trails, sparks and streams: triangles that are built here for every frame. */
const lineVert = `${head}
in vec2 a; in vec2 b; in vec3 c; out vec2 q; out vec3 k; void main(){ q = b; k = c; gl_Position = vec4(a, 0., 1.); }`;
const lineFrag = `${head}
in vec2 q; in vec3 k; out vec4 o; void main(){ float r = dot(q, q); if (r > 1.) discard; o = vec4(k * (1. - r) * (1. - r), 0.); }`;

/** Suns and gas that leave the rim of the galaxy for the hole. */
const leanVert = `${head}
in vec4 a; uniform vec4 uFrom, uSet; uniform vec2 uTo, uMid; out vec3 k;
void main(){ float t = fract(a.x + uSet.x * .016 * (.7 + .6 * a.w)), s = pow(t, 1.35), u = 1. - s; vec2 q = u * u * uFrom.xy + 2. * u * s * uMid + s * s * uTo, d = normalize((2. * u * (uMid - uFrom.xy) + 2. * s * (uTo - uMid)) * vec2(uSet.y, 1.));
  float big = step(.93, a.w), wd = mix(uFrom.z, .012, pow(s, .6)); q += vec2(-d.y / uSet.y, d.x) * (a.y + a.z - 1.) * wd * (1. + .6 * big) + d / vec2(uSet.y, 1.) * (a.z - .5) * .04; gl_Position = vec4(q, 0., 1.);
  gl_PointSize = big > .5 ? 26. * uSet.z * (1. - .6 * s) : (1. + 1.5 * pow(fract(a.w * 57.), 6.)) * uSet.z;
  vec3 c = mix(vec3(.52, .60, 1.), vec3(1., .62, .34), smoothstep(.25, .95, s + (a.z - .5) * .3)); k = c * (big > .5 ? .030 : .16 + .6 * pow(fract(a.w * 91.), 4.)) * smoothstep(0., .10, t) * smoothstep(1., .90, t) * uSet.w; }`;
const leanFrag = `${head}
in vec3 k; out vec4 o; void main(){ float r = length(gl_PointCoord - .5) * 2.; o = vec4(k * pow(max(0., 1. - r), 1.4) * 1.5, 0.); }`;

type Spark = { q: V; v: V; heavy: boolean; path: [number, number][]; k: number; age: number; tint: V; gone: number; hit: boolean };
type Thread = { bits: { q: V; v: V; k: number }[]; age: number; tint: V; wide: number };
export type HoleView = { cam: V; R: V; U: V; F: V; at: readonly [number, number]; tx: number; tan: number };
export type HoleSpot = { x: number; y: number; /** pixels to one radius */ s: number; on: number; near: number };

export function makeHole(gl: WebGL2RenderingContext, link: Link, quad: WebGLVertexArrayObject, weak: boolean) {
  const main = link(quadVert, holeFrag), light = link(quadVert, traceFrag(false)), ways = link(quadVert, traceFrag(true)), gasP = link(quadVert, gasFrag), line = link(lineVert, lineFrag, ["a", "b", "c"]), lean = link(leanVert, leanFrag);
  // the gas, once
  const gw = 1024, gh = weak ? 512 : 1024, gas = gl.createTexture()!, fb = gl.createFramebuffer();
  gl.bindTexture(gl.TEXTURE_2D, gas);
  gl.texStorage2D(gl.TEXTURE_2D, 11, gl.RGBA8, gw, gh);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, gas, 0);
  gl.viewport(0, 0, gw, gh); gl.disable(gl.BLEND);
  gl.useProgram(gasP.p); gl.bindVertexArray(quad); gl.uniform4f(gasP.u.uBox, -1, -1, 1, 1); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  gl.generateMipmap(gl.TEXTURE_2D);
  // the hole in its own frame: three pictures (one is drawn, a band in each frame, while the last one fades into the one after it, so no seam ever shows), and a small map of where light goes
  const sheet = (n: number, kind: number) => { const t = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, kind, n, n); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR); return t; };
  const most = weak ? 1024 : 1792, pages = [0, 1, 2].map(() => ({ t: sheet(most, gl.RGBA8), n: 0 })), wn = weak ? 320 : 512, float = !!(gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float")), map = sheet(float ? wn : 1, float ? gl.RGBA16F : gl.RGBA8);
  let pass = { s: 0, spin: 0, hit: new Float32Array(16) }, page = 0, past = 0, band = 0, mapped = -1, turnC = 0, rest = weak ? 2 : 1, moved = 0;
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  // trails: x y, across along, colour
  const room = 9000, mesh = new Float32Array(room * 7), va = gl.createVertexArray(), vb = gl.createBuffer();
  let used = 0;
  gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, mesh.byteLength, gl.DYNAMIC_DRAW);
  [2, 2, 3].reduce((o, n, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 28, o * 4); return o + n; }, 0);
  const crowd = new Float32Array((weak ? 420 : 900) * 4).map(() => Math.random()), cva = gl.createVertexArray();
  gl.bindVertexArray(cva); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, crowd, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);

  // ---- where it is
  let P: V = [0, 0, 0], rs = 0.27, X: V = [1, 0, 0], Y: V = [0, 1, 0], Z: V = [0, 0, 1], ang = 0.02, dist = 12, on = 0, near = 0, want = false, W = 1, H = 1, wide = 18, view: HoleView | null = null, spot: HoleSpot = { x: 0, y: 0, s: 1, on: 0, near: 0 };
  const sparks: Spark[] = [], threads: Thread[] = [], hits: { x: number; a: number; k: number }[] = [];
  let shed = 0, turnB = 0, next = 7, wave = -9, big = 0, probe = 8, clock = 0, hold = false;
  /** Sky position of a point of the picture, in radii, on the screen from -1 to 1. */
  const put = (x: number, y: number): [number, number, number] => { const w = view!, d = add(add(Z, X, x * ang), Y, y * ang), z = dot(d, w.F); return [dot(d, w.R) / z / w.tx + w.at[0], dot(d, w.U) / z / w.tan + w.at[1], z]; };
  /** The other way round: which part of the picture is under this pixel. */
  const under = (mx: number, my: number): [number, number] | null => { if (!view) return null; const w = view, d = add(add(w.F, w.R, ((mx / W) * 2 - 1 - w.at[0]) * w.tx), w.U, (1 - (my / H) * 2 - w.at[1]) * w.tan), z = dot(d, Z); return z <= 0 ? null : [dot(d, X) / z / ang, dot(d, Y) / z / ang]; };

  // ---- paths. Everything is in the frame of the picture: x right, y up along the axis as we see it, z away from us.
  const G: V = [0, ci, -si]; // the axis of the disc
  /** One step of a free fall. `t` is time far away, so whatever nears the horizon slows down and never gets there, as we would see it. */
  const fall = (o: { q: V; v: V }, t: number, heavy: boolean) => {
    for (let n = 0; t > 0 && n < 40; n++) {
      const r = len(o.q), slow = 1 - 1 / r; if (r < 1.004 || r > 60) return;
      const dt = Math.min(t, (0.09 * r) / (heavy ? Math.max(0.3, len(o.v)) : 1) / Math.max(slow, 0.02)), k = dt * slow;
      const q = add(o.q, o.v, k / 2), l = len(q), h = cross(q, o.v), h2 = dot(h, h), a = heavy ? -(0.5 / l ** 3) * (1 + (3 * h2) / (l * l)) : (-1.5 * h2) / l ** 5;
      o.v = add(o.v, q, a * k); o.q = add(q, o.v, k / 2); t -= dt;
      if (len(o.q) < 1.003) o.q = unit(o.q).map((x) => x * 1.003) as unknown as V;
    }
  };
  /** Which way light must leave `q` to pass the middle at a distance `b`. */
  const aim = (q: V, b: number, tilt: number): V => { const r = len(q), n = unit(q), s = unit(cross(n, unit([n[1] * tilt, -n[0] * tilt, 1]))), k = b / r; return add([-n[0], -n[1], -n[2]].map((x) => x * Math.sqrt(Math.max(0, 1 + (b * b) / r ** 3 - k * k))) as unknown as V, s, k); };
  const LIGHT: V = [0.72, 0.86, 1];
  const throwLight = (x: number, y: number, n: number) => {
    const b = Math.hypot(x, y); if (b < 1.6) return;
    const r = away(b), q: V = [(x / b) * r, (y / b) * r, 0];
    for (let i = 0; i < n && sparks.length < (weak ? 44 : 80); i++) {
      // a fan of light: some rays fall in, some graze the photon sphere (2.598 out) and go round it, some get away
      const plan = [2.61, -1.6, 4.2, 0.5, -2.605, 6, 2.2, -3.4, 2.7, -5.2, 1.3, -2.64], w = plan[turnB++ % plan.length], lim = r * 0.92;
      sparks.push({ q: [...q], v: aim(q, Math.max(-lim, Math.min(lim, w + (Math.abs(Math.abs(w) - 2.62) < 0.1 ? 0 : (Math.random() - 0.5) * 0.8))), (Math.random() - 0.5) * 1.4), heavy: false, path: [], k: 1, age: -i * 0.012, tint: LIGHT, gone: 0, hit: false });
    }
  };
  /** A star that came too close: its near side falls faster than its far side, so it is drawn out into a stream. */
  const lose = (s: number) => {
    const rock = big++ % 3 === 2, side = big % 2 ? 1 : -1, from: V = [side * 11.5, 7.5, 3], b = rock ? 3.6 : 4.5, r = len(from), n = unit(from), across = unit(cross(cross(n, [0.25 * side, 0.35, 1]), n)), v0 = Math.sqrt(1 / r), vt = (b * Math.SQRT1_2 * 0.98) / r;
    const v = add([-n[0], -n[1], -n[2]].map((x) => x * Math.sqrt(Math.max(0, v0 * v0 - vt * vt))) as unknown as V, across, vt), rows = rock ? 1 : 3, m = rock ? 22 : 54, R = rock ? 0.10 : 0.34;
    for (let i = 0; i < rows; i++) threads.push({ age: 0, wide: rock ? 0.07 : 0.16, tint: rock ? [0.75, 0.55, 0.42] : [1, 0.86, 0.66], bits: Array.from({ length: m }, (_, j) => { const u = (j / (m - 1)) * 2 - 1, w = (i - (rows - 1) / 2) * 0.55 * Math.sqrt(1 - u * u * 0.98), q = add(add([...from], n, -u * R), across, w * R); return { q, v: [...v] as V, k: Math.sqrt(1.02 - u * u) }; }) });
    next = s + 26 + Math.random() * 10;
  };
  const quadOf = (a: number[], b: number[], c: number[], d: number[]) => { if (used + 6 > room) return; for (const v of [a, b, c, c, b, d]) mesh.set(v, used++ * 7); };
  /** A soft round light at a place on the picture; `long` draws it out towards the middle. */
  const dotAt = (x: number, y: number, size: number, c: V, long = 1) => { const [u, v] = put(x, y), a = W / H, dx = put(x * 1.01, y * 1.01), l = Math.hypot((dx[0] - u) * a, dx[1] - v) || 1, ex = ((dx[0] - u) * a) / l, ey = (dx[1] - v) / l, s = size * (2 / H), t = s * long, k = (i: number, j: number) => [u + (ex * t * i - ey * s * j) / a, v + ey * t * i + ex * s * j, i, j, ...c]; quadOf(k(-1, -1), k(1, -1), k(-1, 1), k(1, 1)); };
  const strip = (pts: { x: number; y: number; w: number; c: V }[]) => {
    const a = W / H, e = pts.map((p) => put(p.x, p.y)), row = pts.map((p, i) => { const f = e[Math.max(0, i - 1)], g = e[Math.min(e.length - 1, i + 1)], dx = (g[0] - f[0]) * a, dy = g[1] - f[1], l = Math.hypot(dx, dy) || 1, s = (p.w * 2) / H; return [[e[i][0] - (dy / l) * s / a, e[i][1] + (dx / l) * s, -1, 0, ...p.c], [e[i][0] + (dy / l) * s / a, e[i][1] - (dx / l) * s, 1, 0, ...p.c]]; });
    for (let i = 1; i < row.length; i++) quadOf(row[i - 1][0], row[i - 1][1], row[i][0], row[i][1]);
  };
  const behind = (q: V, p: [number, number]) => q[2] > 0 && Math.hypot(...p) < 2.6;
  const arrive = (q: V, k: number) => {
    const y: V = [0, si, ci], x = Math.hypot(q[0], dot(q, y)), a = Math.atan2(dot(q, y), q[0]); // the frame of the gas in the shader
    if (hits.length > 3) hits.sort((m, n) => m.k - n.k).shift();
    hits.push({ x, a, k });
  };

  return {
    /** Puts it in the sky so that it stands at `ndc` in this view. */
    place(v: HoleView, ndc: readonly [number, number], far: number, size: number) { P = add(v.cam, unit(add(add(v.F, v.R, (ndc[0] - v.at[0]) * v.tx), v.U, (ndc[1] - v.at[1]) * v.tan)), far); rs = size * far; },
    /** The close view, on or off. */
    near(yes: boolean) { want = yes; if (yes) clock = 0; else hold = false; },
    busy: () => want || near > 0.02,
    set(r: number) { probe = r; },
    /** Where the pointer drags the probe to, or nothing. */
    drag(mx: number, my: number, start: boolean): number | null {
      const p = near > 0.9 ? under(mx, my) : null; if (!p) return null;
      if (start) { const b = seen([probe * Math.cos(line0()), probe * Math.sin(line0()), 0]); hold = Math.hypot(p[0] - b[0], p[1] - b[1]) * spot.s < 34; }
      if (!hold) return null;
      return Math.max(1.001, Math.min(9, away(Math.max(1.415, p[0] * Math.cos(line0()) + p[1] * Math.sin(line0())))));
    },
    drop() { hold = false; },
    /** A few rays from the pointer; true when it was near enough. */
    shine(mx: number, my: number, burst: boolean, s: number) {
      const p = on > 0.3 && !hold ? under(mx, my) : null, r = p ? Math.hypot(...p) : 99;
      if (!p || r > (near > 0.5 ? 16 : 13)) return false;
      if (burst) { throwLight(p[0], p[1], weak ? 14 : 26); wave = s; }
      else { const t = Math.min(3, Math.floor((s - shed) / 0.045)); if (t > 0) { shed = s; throwLight(p[0], p[1], t); } }
      return true;
    },
    /** The ripple that a burst sends through the sky: how far it has run and how strong it is. */
    swell(s: number): [number, number] { const g = (s - wave) / 3; return g < 1 ? [g * 1.5, 0.06 * (1 - g) ** 1.2 * Math.min(1, g * 10)] : [0, 0]; },
    dir: () => Z,
    /** How often the disc is worked out again: 1 is in every frame. */
    pace(n: number) { rest = n; },
    /** The part of the screen that its picture is sure to fill, from -1 to 1. The sky under it needn't be drawn. */
    cover(): [number, number, number, number] | null {
      if (on <= 0 || !view) return null;
      const e = wide * spot.s * 0.64, c = (v: number) => Math.min(1, Math.max(-1, v)), b: [number, number, number, number] = [c(((spot.x - e) / W) * 2 - 1), c(1 - ((spot.y + e) / H) * 2), c(((spot.x + e) / W) * 2 - 1), c(1 - ((spot.y - e) / H) * 2)];
      return (b[2] - b[0]) * (b[3] - b[1]) > 0.5 ? b : null;
    },
    /** Moves the camera for the close view, and works out where the hole is on this frame. */
    look(v: HoleView, dt: number, w: number, h: number, tall: boolean, gain: number): HoleView {
      W = w; H = h;
      near += ((want ? 1 : 0) - near) * (1 - Math.exp(-dt * 2.4)); if (Math.abs(near - (want ? 1 : 0)) < 0.0015) near = want ? 1 : 0;
      if (near > 0) {
        const k = near * near * (3 - 2 * near), d0 = add(P, v.cam, -1), d = unit(d0), goal = 2.3, go = Math.max(0, len(d0) - goal) * k, F = unit(add(v.F, add(d, v.F, -1), k)), R = unit(cross(F, add(v.U, [0, 1, 0], k * 0.5)));
        v = { ...v, cam: add(v.cam, d, go), F, R, U: cross(R, F), at: [v.at[0] * (1 - k), v.at[1] * (1 - k) + (tall ? 0.36 : 0.26) * k] };
      }
      const to = add(P, v.cam, -1); dist = len(to); Z = unit(to); const k = near * near * (3 - 2 * near); ang = Math.min(0.075, rs / dist * (1 - k) + (tall ? 0.027 : 0.041) * k); // close by it is seen through a wider lens, past the planets
      const r = unit(cross(Z, [0, 1, 0])), u = cross(r, Z); X = add(r.map((q) => q * Math.cos(ROLL)) as unknown as V, u, Math.sin(ROLL)); Y = add(u.map((q) => q * Math.cos(ROLL)) as unknown as V, r, -Math.sin(ROLL));
      view = v; wide = Math.min(16, 0.9 / ang);
      const c = put(0, 0), s = (ang / v.tan) * H * 0.5; spot = { x: (c[0] * 0.5 + 0.5) * W, y: (0.5 - c[1] * 0.5) * H, s, near, on: 0 };
      const inside = c[2] > 0.15 && spot.x > -wide * s && spot.x < W + wide * s && spot.y > -wide * s && spot.y < H + wide * s;
      on = spot.on = inside ? gain : 0;
      return v;
    },
    spot: () => spot,
    /** Its light, drawn over the painted sky. `sky` sets the uniforms that both share. */
    draw(s: number, dt: number, ratio: number, gain: number, sky: (u: Program["u"]) => void) {
      if (on <= 0 || !view) return;
      const v = view, spin = SPIN * (1 - near), e = wide * spot.s, box = [spot.x - e, spot.y + e, spot.x + e, spot.y - e], u = main.u, back = [gl.drawingBufferWidth, gl.drawingBufferHeight] as const;
      hits.forEach((h) => { h.k *= Math.exp(-dt * 1.1); h.a += PACE * Math.SQRT1_2 * h.x ** -1.5 * dt; });
      while (hits.length && hits[0].k < 0.02) hits.shift();
      gl.disable(gl.BLEND); gl.bindVertexArray(quad); gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, gas);
      const now = () => ({ s, spin, hit: new Float32Array(16).map((_, i) => { const h = hits[i >> 2]; return h ? [h.x, h.a, h.k, 1 + (1 - h.k) * 2][i & 3] : 0; }) });
      const follow = (o: Program, t: WebGLTexture, n: number, y0: number, y1: number, pass: ReturnType<typeof now>) => {
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.viewport(0, 0, n, n);
        gl.useProgram(o.p); gl.uniform1i(o.u.uGas, 2); gl.uniform4f(o.u.uBox, -1, y0, 1, y1); gl.uniform1i(o.u.uRays, weak ? 2 : 4); gl.uniform1i(o.u.uSteps, weak ? 46 : 64); gl.uniform1f(o.u.uTime, pass.s % 3600);
        gl.uniform3f(o.u.uHole, pass.spin, isco(pass.spin) / 2, 0); gl.uniform3f(o.u.uDim, (2 * EDGE) / n, Math.max(0, Math.log2((gh / 7.9) * ((2 * EDGE) / n)) - 0.6), weak ? 0.17 : 0.14);
        gl.uniform4fv(o.u["uHit[0]"], pass.hit);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      };
      if (float && Math.abs(spin - mapped) > (near % 1 ? 0.03 : 0)) { mapped = spin; follow(ways, map, wn, -1, 1, now()); }
      const want0 = Math.max(256, Math.min(most, Math.ceil((2 * EDGE * spot.s * ratio * 1.06) / 128) * 128)), old = pages[page].n, fresh = !old || want0 > old || want0 < old * 0.7;
      const free = old ? [0, 1, 2].find((i) => i !== page && i !== past)! : 0, to = pages[free], n = fresh ? want0 : old; if (to.n !== n) { to.n = n; band = 0; }
      const parts = Math.min(weak ? 6 : 5, Math.max(1, Math.round((n * n) / (weak ? 80000 : 140000))));
      const every = near > 0 ? 1 : rest; // a phone draws a band in every other frame, a slow one less often still
      for (let i = 0; i < (!old ? parts : turnC++ % every ? 0 : 1); i++) { const k = band % parts; if (!k) pass = now(); // every band of one picture shows the same moment
        const cut = (q: number) => Math.round((q / parts) * n) / n * 2 - 1; follow(light, to.t, n, cut(k), cut(k + 1), pass); band = k + 1; if (band === parts) { past = old ? page : free; page = free; band = 0; moved = 0; } }
      moved = Math.min(1, moved + 1 / (parts * every));
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, ...back);
      gl.useProgram(main.p); sky(u);
      gl.uniform4f(u.uBox, Math.max(-1, (box[0] / W) * 2 - 1), Math.max(-1, 1 - (box[1] / H) * 2), Math.min(1, (box[2] / W) * 2 - 1), Math.min(1, 1 - (box[3] / H) * 2));
      gl.uniform3f(u.uR, ...v.R); gl.uniform3f(u.uU, ...v.U); gl.uniform3f(u.uF, ...v.F); gl.uniform3f(u.uX, ...X); gl.uniform3f(u.uY, ...Y); gl.uniform3f(u.uZ, ...Z);
      gl.uniform2f(u.uShift, ...v.at); gl.uniform2f(u.uTan, v.tx, v.tan); gl.uniform1f(u.uTime, s % 3600);
      gl.uniform4f(u.uWell, ang, wide, gain, float ? 1 : 0); gl.uniform3f(u.uLit, pages[page].n / most, 0.5 / most, pages[past].n / most); gl.uniform1f(u.uMix, moved);
      gl.uniform1i(u.uGas, 2); gl.uniform1i(u.uGlow, 3); gl.uniform1i(u.uWay, 4); gl.uniform1i(u.uOld, 5);
      gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, pages[page].t); gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, map); gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, pages[past].t); gl.activeTexture(gl.TEXTURE0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.enable(gl.BLEND);
    },
    /** For the shader that places the far stars. */
    bend(u: Program["u"]) { gl.uniform3f(u.uEye, ...view!.cam); gl.uniform3f(u.uHX, ...X); gl.uniform3f(u.uHY, ...Y); gl.uniform3f(u.uHZ, ...Z); gl.uniform3f(u.uWell, on > 0 ? ang : 0, dist, wide); },
    /** Everything that falls: light the visitor throws, stars that came too close, the probe, and the stream that leaves the galaxy. */
    falls(s: number, dt: number, ratio: number, gain: number, rim: { x: number; y: number; r: number } | null) {
      if (on <= 0) { sparks.length = threads.length = 0; next = Math.max(next, s + 5); return; }
      used = 0; const t = dt * PACE, fine = Math.max(0.8, Math.min(1.7, spot.s / 34)), G0 = gain;
      if (s > next) lose(s);
      for (let i = sparks.length - 1; i >= 0; i--) {
        const o = sparks[i]; o.age += dt; if (o.age < 0) continue;
        const was = dot(o.q, G); fall(o, t, false); const r = len(o.q), g = rate(Math.max(1.0005, r)), p = seen(o.q), side = dot(o.q, G);
        if (!o.hit && was * side < 0 && r > 2.4 && r < 7.5 && Math.random() < 0.3) { o.hit = true; o.gone = Math.max(o.gone, 0.01); arrive(o.q, 0.5); }
        if (r < 1.02) o.gone += dt * 0.5; if (r > 17 || o.age > 9) o.gone += dt * 2; if (o.hit) o.gone += dt * 3;
        if (o.gone >= 1) { sparks.splice(i, 1); continue; }
        const last = o.path[o.path.length - 1]; if (!last || Math.hypot(last[0] - p[0], last[1] - p[1]) > 0.14) { o.path.push(p); if (o.path.length > 34) o.path.shift(); } else if (r < 1.5 && o.path.length > 2 && Math.random() < dt * 8) o.path.shift();
        const hide = behind(o.q, p) ? 0 : 1, k = Math.pow(g, 1.6) * (1 - o.gone) * G0 * hide * clamp(o.age * 5), c: V = [k, k * o.tint[1] * (0.10 + 0.9 * g ** 1.5), k * o.tint[2] * g ** 3];
        c[0] *= 0.72 + 0.28 * (1 - g); dotAt(p[0], p[1], 2.4 * fine, [c[0] * 1.1, c[1] * 1.1, c[2] * 1.1]); dotAt(p[0], p[1], 9 * fine, [c[0] * 0.10, c[1] * 0.10, c[2] * 0.10]);
        const n = o.path.length; if (n > 1) strip(o.path.concat([p]).map(([x, y], j) => { const f = (j / n) ** 1.6 * 0.62; return { x, y, w: 1.3 * fine, c: [c[0] * f, c[1] * f, c[2] * f] }; }));
      }
      for (let i = threads.length - 1; i >= 0; i--) {
        const o = threads[i]; o.age += dt;
        const fade = soft(0, 1.6, o.age) * (1 - soft(15, 20, o.age)) * G0; if (o.age > 20) { threads.splice(i, 1); continue; }
        o.bits.forEach((b, j) => { const was = dot(b.q, G); fall(b, t, true); const r = len(b.q); if (was * dot(b.q, G) < 0 && r > 2.4 && r < 8 && j % 13 === 6) arrive(b.q, 0.75); });
        const e = o.bits.map((b) => seen(b.q)), mid = e[e.length >> 1], long = Math.hypot(e[0][0] - e[e.length - 1][0], e[0][1] - e[e.length - 1][1]), whole = (1 - soft(1.1, 3, long)) * fade; // round until the tide wins
        if (whole > 0 && !behind(o.bits[e.length >> 1].q, mid)) for (const [z, k] of [[o.wide * 26, 1.5], [o.wide * 90, 0.16]]) dotAt(mid[0], mid[1], z * fine, o.tint.map((q) => q * whole * k) as unknown as V, 1 + long * 0.25);
        strip(o.bits.map((b, j) => {
          const r = len(b.q), g = rate(Math.max(1.0005, r)), a = e[Math.max(0, j - 1)], c = e[Math.min(e.length - 1, j + 1)], gap = Math.hypot(a[0] - c[0], a[1] - c[1]) / (j && j < e.length - 1 ? 2 : 1), thin = Math.min(1, 0.03 / Math.max(gap, 1e-3)) ** 0.38; // the same light over a longer piece
          const k = b.k * fade * g ** 1.6 * soft(0.8, 2.2, long) * (0.14 + 0.86 * thin) * (gap > 5 ? 0 : 1) * (behind(b.q, e[j]) ? 0 : 1), hot = soft(7, 2.5, r);
          return { x: e[j][0], y: e[j][1], w: Math.max(1, o.wide * spot.s * (0.35 + 0.65 * thin)), c: [k * o.tint[0], k * (o.tint[1] + 0.08 * hot) * (0.12 + 0.88 * g ** 1.5), k * (o.tint[2] + 0.35 * hot) * g ** 3] as V };
        }));
      }
      if (near > 0.5) {
        // the probe on its line. It blinks once in a second of its own time.
        const a = line0(), k = soft(0.6, 1, near), g = rate(probe), ca = Math.cos(a), sa = Math.sin(a), at = (r: number) => { const b = Math.sqrt(r * r + r); return [b * ca, b * sa] as const; }, p = at(probe);
        clock += dt * g; const beat = Math.exp(-(clock % 1) * 5);
        const seg = [1.02, 1.2, 1.5, 2, 3, 4, 6, 9].map((r) => { const [x, y] = at(r); return { x, y, w: 0.9, c: [0.22 * k, 0.24 * k, 0.26 * k] as V }; }); strip(seg);
        for (const r of [1.5, 3]) { const [x, y] = at(r), l = 5 / spot.s; strip([-1, 1].map((m) => ({ x: x - sa * m * l, y: y + ca * m * l, w: 1, c: [0.5 * k, 0.55 * k, 0.6 * k] as V }))); }
        const c: V = [(0.82 + 0.18 * (1 - g)) * k, (0.92 * g ** 1.7 + 0.05) * k, g ** 3.4 * k], b = (0.35 + 0.65 * g) * (0.55 + 0.75 * beat), long = 1 + 2.6 / probe ** 3;
        dotAt(p[0], p[1], 6.5 * Math.min(1, fine), [c[0] * b * 1.6, c[1] * b * 1.6, c[2] * b * 1.6], long); dotAt(p[0], p[1], 26 * Math.min(1, fine), [c[0] * b * 0.42, c[1] * b * 0.42, c[2] * b * 0.42], long);
      }
      if (rim && near < 0.5) {
        const e = put(-OUT * 0.93, -0.5), a = W / H, dx = (e[0] - rim.x) * a, dy = e[1] - rim.y, l = Math.hypot(dx, dy) || 1, f: [number, number] = [rim.x + (dx / l) * rim.r * 0.9 / a, rim.y + (dy / l) * rim.r * 0.9];
        gl.useProgram(lean.p); gl.bindVertexArray(cva);
        gl.uniform4f(lean.u.uFrom, f[0], f[1], rim.r * 0.34, 0); gl.uniform2f(lean.u.uTo, e[0], e[1]); gl.uniform2f(lean.u.uMid, (f[0] + e[0]) / 2 - (dy / a) * 0.42, (f[1] + e[1]) / 2 + dx * 0.42);
        gl.uniform4f(lean.u.uSet, s, a, ratio * H / 900, gain * (1 - near * 2)); gl.drawArrays(gl.POINTS, 0, crowd.length / 4);
      }
      if (!used) return;
      gl.useProgram(line.p); gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, mesh, 0, used * 7); gl.drawArrays(gl.TRIANGLES, 0, used);
    },
  };
  /** The angle on screen of the line that the probe moves along. */
  function line0() { return W / H < 0.8 ? 0.78 - ROLL : 0.62 - ROLL; }
}
export type Hole = ReturnType<typeof makeHole>;
