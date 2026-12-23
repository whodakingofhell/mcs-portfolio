/** The Sun in the heart of the galaxy, as the ultraviolet cameras of NASA's Solar Dynamics Observatory see it:
    a red, mottled chromosphere (304 angstrom), thin loops of million-degree gas over the spots (171), dark holes at the poles (193). */

type V = [number, number, number];
type Program = { p: WebGLProgram; u: Record<string, WebGLUniformLocation> };

/** Radius in world units. */
export const SR = 0.49;
const SPIN = 0.034, LAG = 0.22, AR = 6, PR = 5; // the equator goes around in three minutes, the poles are slower
const rad = Math.PI / 180, dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const mix3 = (...q: [V, number][]): V => [0, 1, 2].map((i) => q.reduce((s, [v, k]) => s + v[i] * k, 0)) as unknown as V;
const unit = (a: V): V => { const l = Math.hypot(...a); return [a[0] / l, a[1] / l, a[2] / l]; };
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** Its axis leans 7.25 degrees from that of the planets' orbits, as the real one does. */
const SY: V = unit([0.09, 1, 0.09]), SX = unit(cross(SY, [0, 0, 1])), SZ = cross(SX, SY);
const g3 = (v: V) => `vec3(${v.map((n) => n.toFixed(5)).join(", ")})`;

/** Painted once, on the visitor's own card: the skin of the quiet Sun. r: the bright net between the big convection cells, g: small grains, b: wide light and dark patches, a: threads. */
const skinFrag = `#version 300 es
precision highp float; in vec2 p; out vec4 o;
vec3 h3(vec3 q){ q = fract(q * vec3(.1031, .1030, .0973)); q += dot(q, q.yxz + 33.33); return fract((q.xxy + q.yxx) * q.zyx); }
float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * f * (f * (f * 6. - 15.) + 10.); float s[8]; for (int j = 0; j < 8; j++) s[j] = h3(i + vec3(j & 1, (j >> 1) & 1, j >> 2) + 60.).x;
  return mix(mix(mix(s[0], s[1], f.x), mix(s[2], s[3], f.x), f.y), mix(mix(s[4], s[5], f.x), mix(s[6], s[7], f.x), f.y), f.z); }
const mat3 TW = mat3(0., .8, .6, -.8, .36, -.48, -.6, -.48, .64); // turned between octaves, or the grid of the noise shows
float fbm(vec3 x, int n){ float a = .5, s = 0., w = 0.; for (int i = 0; i < n; i++) { x = TW * x * (i == 0 ? 1. : 2.03) + 7.1; s += a * n3(x); w += a; a *= .55; } return s / w; }
vec2 cells(vec3 x){ vec3 i = floor(x); vec2 d = vec2(9.); for (int a = -1; a < 2; a++) for (int b = -1; b < 2; b++) for (int c = -1; c < 2; c++) { vec3 k = i + vec3(a, b, c), e = k + h3(k + 80.) - x; float l = dot(e, e); d = l < d.x ? vec2(l, d.x) : vec2(d.x, min(d.y, l)); } return sqrt(d); }
void main(){
  float lo = p.x * 3.14159265, la = p.y * 1.57079633; vec3 m = vec3(cos(la) * cos(lo), sin(la), cos(la) * sin(lo));
  vec3 w = vec3(fbm(m * 11., 4), fbm(m * 11. + 31., 4), fbm(m * 11. + 67., 4)) - .5;
  vec2 c = cells((m + w * .10) * 25.), k = cells((m + w * .03) * 74.);
  float mott = fbm(m * 17. + w * 5., 6), wisp = 1. - abs(2. * fbm(m * 46. + w * 26., 5) - 1.), net = (.35 + .65 * smoothstep(.42, .0, c.y - c.x)) * smoothstep(.30, .72, mott) * .75 + .45 * smoothstep(.62, 1., wisp) * smoothstep(.3, .6, mott) + .28 * smoothstep(.3, .75, fbm(m * 120., 4));
  float big = fbm(m * 2.6 + w * 1.4 + 5., 6), rid = 1. - abs(2. * fbm(m * 26. + w * 14., 5) - 1.);
  o = vec4(clamp(net, 0., 1.), clamp(.5 * smoothstep(.0, .5, k.y - k.x) + .5 * smoothstep(.2, .8, fbm(m * 150., 3)), 0., 1.), smoothstep(.27, .73, big), smoothstep(.45, 1., rid)); }`;

/** Everything happens in units of the Sun's radius, in the directions of the scene. */
export const sunGlsl = `
uniform sampler2D uSkin; uniform vec4 uAr[${AR}], uAx[${AR}], uPr[${PR}], uPx[${PR}], uFl;
uniform float uFine; const float SR = ${SR}; const mat3 SB = mat3(${g3(SX)}, ${g3(SY)}, ${g3(SZ)});
float hs(float n){ return fract(sin(n * 12.9898) * 43758.5453); }
/** The skin at a place on the ball. It is sheared by the slow poles, so two copies take turns. */
vec3 spot(vec3 m){ vec3 k = m * SB; vec2 uv = vec2(atan(k.z, k.x) / 6.2831853 + ${(SPIN / 2 / Math.PI).toFixed(6)} * uTime, asin(clamp(k.y, -1., 1.)) / 3.14159265 + .5); return vec3(uv, k.y); }
vec4 skin(vec3 uv, float foot, float fine){
  float f = fract(uTime / 44.), w = abs(f * 2. - 1.), lag = uv.z * uv.z * ${((SPIN * LAG * 44) / 2 / Math.PI).toFixed(5)}; float lod = log2(max(1., foot * fine * uFine * .26));
  float y = fine > 1. ? .22 + .56 * abs(fract(uv.y * fine * .89) * 2. - 1.) : uv.y; vec4 a = textureLod(uSkin, vec2((uv.x - lag * (f - .5)) * fine, y), lod), b = textureLod(uSkin, vec2((uv.x - lag * (fract(f + .5) - .5) + .37) * fine, y), lod);
  return clamp(.45 + (mix(a, b, w) - .45) / sqrt(w * w + (1. - w) * (1. - w)), 0., 1.); }
vec3 heat(float v){ return mix(mix(vec3(.012, .0008, .0003), vec3(.40, .034, .004), smoothstep(0., .5, v)), mix(vec3(.92, .21, .022), vec3(2.1, 1.15, .40), smoothstep(.95, 2.1, v)), smoothstep(.42, 1.22, v)); }
/** Loops of gas over a pair of spots. Lines of the field between two opposite poles lie in planes through both, so a ray meets each loop's plane once: no marching. */
vec3 arcade(int i, vec3 ro, vec3 rd, float end, float foot, bool flare){
  vec3 P = uAr[i].xyz, E = uAx[i].xyz, S = cross(P, E), c = ro - P * .985; float a = uAr[i].w, id = float(i) * 7.3; vec3 sum = vec3(0.);
  vec3 q0 = vec3(dot(c, E), dot(c, P), dot(c, S)), v = vec3(dot(rd, E), dot(rd, P), dot(rd, S));
  float age = uFl.y, up = .35 + 1.5 * (1. - exp(-age * .16)), post = flare ? uFl.z * smoothstep(.5, 3., age) * exp(-max(0., age - 5.) * .13) : 0.;
  int most = uFine > 1500. ? 13 : 10; for (int k = 0; k < most; k++) { // fewer on a phone
    float n = float(k), h = hs(id + n + .5), h2 = fract(h * 91.7), h3 = fract(h * 517.3), g = (n - 6.) * .13 + (h - .5) * .5, sg = sin(g), cg = cos(g), z0 = a * ((n - 6.) * .145 + (h2 - .5) * .3), dn = v.y * sg - v.z * cg;
    float t = -(q0.y * sg - (q0.z - z0) * cg) / (abs(dn) < 1e-3 ? 1e-3 : dn); if (t < 0. || t > end) continue;
    vec3 q = q0 + v * t; float r = q.y * cg + (q.z - z0) * sg, A = a * (.55 + .75 * h3); if (r <= 0. || r > 2.35 * A || abs(q.x) > 2.6 * A) continue;
    float x = q.x + (h2 - .5) * a * .5 + r * (h - .5) * .9 + .06 * a * sin(r / a * 5. + h * 40.), m1 = 1. / length(vec2(x + A, r)), m2 = 1. / length(vec2(x - A, r)), psi = (x + A) * m1 - (x - A) * m2;
    if (psi < .8) continue; float s = 1.57 - 1.57 * x * inversesqrt(x * x + r * r), L = sqrt(max(1e-4, 4. / (psi * psi) - 1.)); if (L > 2.3) continue; // height of this line over the spots, in half distances between them
    m1 *= m1 * m1; m2 *= m2 * m2; float B = r * length(vec2((x + A) * m1 - (x - A) * m2, r * (m1 - m2))), dL = 4. / (psi * psi * psi * L) * B, blur = foot * dL * min(2., .55 + .45 / max(.2, abs(dn)));
    float K = 8., u = (L * (1. + .05 * sin(s * 2.7 + h * 40.))) * K, cell = floor(u), hh = hs(id + float(k) * 11. + cell * 1.7), d = fract(u) - .5 - (hh - .5) * .4, w = .0021 * dL * K, wb = min(.5, sqrt(w * w + blur * blur * K * K)), share = min(1., w / wb);
    float life = .5 + .5 * sin(uTime * (.10 + .22 * hh) + hh * 60.), top = smoothstep(2.3, 1.2, L), slant = min(2.4, 1. / max(.3, abs(dn)));
    float flow = .72 + .28 * sin(s * 15. - uTime * (1.2 + hh * 2.) + hh * 30.);
    float line = exp(-d * d / (wb * wb)) * share * (.02 + 3.4 * pow(hh, 5.) * life) * flow * (.6 + .9 * exp(-r / (a * .35)));
    sum += slant * top * (line * mix(vec3(1.25, .50, .09), vec3(1.5, .95, .40), smoothstep(.3, .95, hs(hh * 9.) * (1.3 - .4 * L))) + .010 * vec3(1., .45, .12));
    if (post > 0.) { float K2 = 11., e = fract(L * K2) - .5, w2 = min(.5, sqrt(pow(.0024 * dL * K2, 2.) + blur * blur * K2 * K2)), on = smoothstep(up + .06, up - .05, L) * smoothstep(up - .75, up - .2, L); sum += min(slant, 1.3) * post * on * (.25 + 1.5 * hs(floor(L * K2) * 3.3 + h * 40.)) * min(1., .0030 * dL * K2 / w2) * exp(-e * e / (w2 * w2)) * mix(vec3(.90, .38, .08), vec3(1.25, 1.0, .62), smoothstep(up - .5, up, L)) ; }
  }
  return sum * uAx[i].w * 1.9;
}
/** A sheet of cool gas that hangs in the field: red flames over the edge, a dark thread against the disc. Returns light and how much it hides. */
vec4 sheet(int i, vec3 ro, vec3 rd, float end, float foot){
  vec3 P = uPr[i].xyz, U = uPx[i].xyz, S = cross(P, U); float wide = uPr[i].w, H = uPx[i].w, id = float(i) * 3.7, dn = dot(rd, S), th = 0.; if (abs(dn) < .02) dn = dn < 0. ? -.02 : .02;
  vec3 q; float t; for (int k = 0; k < 2; k++) { t = (.028 * sin(th * 13. + id) + .012 * sin(th * 31. + id * 2.) - dot(ro, S)) / dn; q = ro + rd * t; th = atan(dot(q, U), dot(q, P)); }
  float h = length(q) - 1.; if (t < 0. || t > end || h < -.004 || abs(th) > wide * 1.35 || h > H * 1.5) return vec4(0.);
  float x = th / wide, y = h / H, m, lod = log2(max(1., foot * 330.)) + .8; bool arch = (i & 1) == 1;
  if (arch) { // a rope of gas from foot to foot, wound around itself
    float r = length(vec2(x, y)), an = atan(max(y, 0.), x); vec4 n = textureLod(uSkin, vec2(an * .09 + id, r * .12 + uTime * .0011), lod + 1.); float e = r - .84 + (n.b - .5) * .36, k = e / .15;
    vec4 f = textureLod(uSkin, vec2(an * .10 + e * .30 - uTime * .0012, .5 + e * .75 + .05 * sin(an * 4. + e * 6. + id)), lod); m = exp(-k * k) * (.10 + 1.0 * f.r * f.g + .7 * f.a * f.g + .35 * n.r) + .22 * exp(-k * k * .3) * f.r;
    m += .55 * smoothstep(.26, 0., abs(abs(x) - .80)) * smoothstep(.5, 0., y) * f.r;
  } else { // a hedge of threads that rise and rain back
    vec4 n = textureLod(uSkin, vec2(th * .55 + id, .5 + h * .10 + uTime * .0009), lod + 1.), f = textureLod(uSkin, vec2(th * 1.5 + .35 * h * sin(th * 9. + id + uTime * .05) + .07 * (n.b - .5) + .02 * n.r + id, .5 + h * .34 + uTime * .0026), lod);
    float env = (1. - x * x) * (.35 + 1.3 * n.b); m = smoothstep(env, env * .1, y) * (.06 + .75 * f.r + .45 * f.a * f.g) * smoothstep(1.1, .7, abs(x)); m *= .35 + 1.1 * smoothstep(.1, .7, abs(fract(x * 1.6 + n.b * .8) - .5) * 2.);
  }
  m *= smoothstep(1.5, 1., y) * min(1.8, .75 / max(.3, abs(dn))); return vec4(mix(vec3(.75, .055, .006), vec3(1.5, .42, .07), smoothstep(.35, 1.4, m)) * m * 1.2, clamp(m * 1.1, 0., .85));
}
/** The Sun along one ray. foot: size of a pixel. rgb: light, a: how much of what is behind it is hidden. at: where the ray stops. */
vec4 sun(vec3 ro, vec3 rd, float foot, out float at){
  float tb = -dot(ro, rd), D = tb * tb - dot(ro, ro) + 1., miss = sqrt(max(0., 1. - D)); at = 1e3; if (D > 1.) miss = 0.;
  bool hit = D > 0. && tb > 0.; float end = hit ? tb - sqrt(D) : 1e3, edge = clamp((1. - miss) / foot + .5, 0., 1.); vec3 col = vec3(0.), air = vec3(0.); float afar = smoothstep(.003, .020, foot); // small on screen it has to say Sun at once: hotter, with more air
  if (tb < 0.) return vec4(0.);
  float fa = hit && uFl.z > 0. ? 1. : 0., age = uFl.y, blaze = uFl.z * smoothstep(0., .5, age) * exp(-max(0., age - .9) * .42);
  if (hit) {
    at = end; vec3 m = ro + rd * end; float mu = max(.02, -dot(m, rd)), f = foot / sqrt(mu); vec3 at0 = spot(m); vec4 a = skin(at0, f, 1.), b = skin(at0, f, 3.); float la = abs(at0.z);
    float close = smoothstep(.02, .004, foot), net = a.r * mix(1., .55 + .9 * b.r, close), v = (.12 + .95 * net) * (.24 + .95 * a.b) * mix(1., .62 + .76 * mix(a.g, b.g, .5), smoothstep(.03, .008, foot));
    // Resolve the cellular network down to a pixel, fading filaments at a distance.
    float detail = 1. - smoothstep(.008, .034, f);
    v *= 1. + detail * (.62 * (a.g - .5) + .36 * (a.a - .5));
    v = max(.015, (v - .32) * 1.24 + .32);
    v = mix(v, .10 + .30 * net + .25 * a.g * net, smoothstep(.80, .92, la + (a.b - .5) * .22)); // the poles are open: gas escapes and it is dark there
    float dark = 1., hot = 0.; vec3 fl = vec3(0.);
    for (int i = 0; i < ${AR}; i++) {
      vec3 P = uAr[i].xyz; float A = uAr[i].w; vec3 e = m - P; if (dot(e, e) > A * A * 7.) continue;
      vec2 k = vec2(dot(e, uAx[i].xyz), dot(e, cross(P, uAx[i].xyz))) / A + (vec2(a.b, a.a) - .5) * .5; float g = uAx[i].w, d1 = length(k - vec2(1., .1)), d2 = length((k + vec2(1.05, -.12)) * vec2(1., .8)), far = length(k * vec2(.62, .8));
      hot += g * (1.05 * exp(-far * far * 1.25) * (.25 + .9 * net + .5 * a.a) + .55 * (exp(-d1 * d1 * 2.6) + exp(-d2 * d2 * 2.2)) * (.35 + a.g));
      dark *= 1. - g * .90 * max(smoothstep(.40, .20, d1), .8 * smoothstep(.30, .12, d2)); dark *= 1. - .55 * g * exp(-pow((k.x + .16 * sin(k.y * 3. + float(i))) * 7., 2.)) * smoothstep(1.5, .9, abs(k.y));
      if (i == int(uFl.x) && blaze > 0.) { float o1 = .16 + .42 * (1. - exp(-age * .35)), bend = .13 * sin(k.y * 4. + 1.) + .1 * (a.a - .5), r1 = (abs(k.x + bend) - o1) / max(.075, foot / A), ends = smoothstep(1.35, .8, abs(k.y)); fl += blaze * (exp(-r1 * r1) * ends * vec3(5., 4., 2.9) * (.5 + a.a) + .75 * exp(-far * far * 1.5) * vec3(1.6, .75, .22)); }
    }
    for (int i = 0; i < ${PR}; i++) { vec3 P = uPr[i].xyz, e = m - P; float W = uPr[i].w; if (dot(e, e) > W * W * 2.) continue; float x = dot(m, uPx[i].xyz), s = dot(m, cross(P, uPx[i].xyz)) - .028 * sin(x * 13. + float(i) * 3.7) - .012 * sin(x * 31. + float(i) * 7.4), w = .010 + .012 * b.b + foot * .6; dark *= 1. - .85 * min(1., .02 / w) * exp(-s * s / (w * w)) * smoothstep(W * 1.05, W * .8, abs(x)) * smoothstep(.1, .45, a.b + b.a * .5); }
    v = (v * (1. + .5 * afar) + hot * (1. + .4 * afar)) * dark; col = heat(v * mix(.62, 1.06, pow(mu, .55))) + fl + afar * vec3(.20, .055, .005) * pow(mu, .7); col += vec3(.60, .09, .010) * pow(1. - mu, 9.) * (.4 + a.r);
  }
  // the thin air around it, taken where the ray comes closest
  vec3 near = normalize(ro + rd * tb); float h = max(0., miss - 1.);
  if (miss > .96) {
    vec3 n0 = spot(near); float pole = smoothstep(.72, .93, abs(n0.z));
    vec4 c = skin(n0, .006 + h * .02, 1.), s = h < .035 ? skin(n0, foot * .8, 3.) : c;
    float spic = .005 + .020 * s.a * s.a + .005 * s.r, j = (1. - smoothstep(spic * .2, spic + foot, h)) * (hit ? smoothstep(.990, 1., miss) : 1.); air += vec3(.62, .060, .004) * j * (.10 + 1.5 * s.a * s.a + .5 * s.g) * mix(1., .45, h / (spic + foot)); // spicules
    float ray = mix(.45 + .9 * c.b, .25 + 1.1 * s.a * s.a + .3 * c.a, pole), arm = mix(.55 + 1.1 * c.b * c.b, .55, pole);
    air += vec3(1., .38, .085) * (.20 * exp(-h * 22.) * (.5 + c.b) + .085 * exp(-h * 4.4) * ray) * (hit ? smoothstep(.985, 1., miss) : 1.) * mix(1., .45, pole) + vec3(1., .46, .17) * .024 * arm * (.4 + .9 * c.a) * pow(miss, -3.4) * (hit ? 0. : 1.); air += afar * (hit ? smoothstep(.985, 1., miss) : 1.) * vec3(1., .44, .10) * (.62 * exp(-h * 6.5) + .26 * exp(-h * 2.4) * ray * ray + .05 * pow(miss, -3.) * arm);
  }
  float hide = 0.; vec3 fire = vec3(0.);
  if (miss > .95 && miss < 1.55) for (int i = 0; i < ${PR}; i++) { vec3 e = uPr[i].xyz * 1.06 - ro; float b = dot(e, rd), R = uPr[i].w * 1.35 + uPx[i].w; if (dot(e, e) - b * b > R * R) continue; vec4 k = sheet(i, ro, rd, end, foot) * (hit ? smoothstep(.95, .995, miss) : 1.); fire = fire * (1. - k.a) + k.rgb * (hit ? .4 : 1.); hide = 1. - (1. - hide) * (1. - k.a); }
  col = col * (1. - hide * .85) * (hit ? 1. : 0.);
  vec3 arcs = vec3(0.); if (miss < 1.55) for (int i = 0; i < ${AR}; i++) { vec3 P = uAr[i].xyz, e = P * (1. + uAr[i].w * .8) - ro; float A = uAr[i].w, b = dot(e, rd), d2 = dot(e, e) - b * b, R = 2.2 * A; if (d2 > R * R || b > end + R) continue; arcs += arcade(i, ro, rd, end, foot * (1. + 1.4 * afar), i == int(uFl.x)) + uAx[i].w * vec3(1., .46, .13) * .12 * exp(-d2 / (A * A * .8)) * (hit ? .35 : smoothstep(-R, 0., dot(P, -rd) + .25)); }
  // a cloud thrown off by the flare: a bright front, a dark hollow, and the torn thread inside
  if (uFl.z > 0. && age > 1.) {
    float g = age - 1., go = 1. - exp(-g * .16), R = .16 + 1.05 * go; vec3 P = uAr[int(uFl.x)].xyz, C = P * (1.06 + 1.25 * go), e = C - ro; float tc = dot(e, rd); vec3 k = ro + rd * tc - C; float d = length(k), side = dot(k / max(d, 1e-4), P);
    if (d < R * 1.5 && tc < end + .2) { vec3 dir = normalize(k + P * .3); vec3 d0 = spot(dir); vec4 n = skin(d0, .09, 1.), f = skin(d0, .008, 3.); n.b = mix(.5, n.b, .55); float thin = uFl.z * exp(-g * .15) * smoothstep(0., 1.2, g), sum = 0.;
      for (int j = 0; j < 3; j++) { float rr = R * (.80 + .11 * float(j) + .20 * (n.b - .5)), w = (d - rr) / (.012 + .020 * R), w1 = max(0., w) * 1.6 + max(0., -w) * .45; sum += exp(-w1 * w1) * (.30 + .35 * float(j)); } // the front is several shells of thin threads
      vec3 core = k + P * R * .35; float cd = length(core) / (.10 + .30 * R); arcs += thin * (vec3(1., .36, .08) * .55 * sum * n.r * n.b * smoothstep(-.6, .6, side) * (.10 + 1.5 * f.a * f.a + .5 * f.r) + vec3(1., .15, .02) * 1.1 * exp(-cd * cd * 2.) * (.3 * n.r + f.r * n.a)); }
  }
  vec3 c = mix(air + fire, col + air * .5 + fire, edge) + arcs; c = mix(c, vec3(dot(c, vec3(.4, .45, .15))) * vec3(1.25, .95, .60), smoothstep(1.5, 5., c.r) * .35);
  return vec4(c, max(edge * (hit ? 1. : 0.), hide));
}`;

/** latitude, longitude, half distance between the two spots, strength. Spots come in pairs in two belts beside the equator, the leading one nearer to it. */
const pairs = [[17, 62, 0.15, 1], [-19, 100, 0.12, 0.9], [14, 172, 0.12, 0.95], [-15, 225, 0.155, 1], [22, 285, 0.13, 0.9], [-23, 338, 0.11, 0.8]];
/** latitude, longitude, half length and height of the clouds that hang over the surface, and how they lie. */
const ropes = [[38, 20, 0.24, 0.17, 12], [-34, 62, 0.19, 0.27, -70], [33, 128, 0.21, 0.15, 60], [6, 205, 0.17, 0.30, 80], [-41, 280, 0.27, 0.19, -20]];

export function makeSun(gl: WebGL2RenderingContext, link: (v: string, f: string) => Program, vert: string, quad: WebGLVertexArrayObject, small: boolean) {
  const skin = gl.createTexture()!, W = small ? 1024 : 2048, paint = link(vert, skinFrag), fb = gl.createFramebuffer();
  gl.bindTexture(gl.TEXTURE_2D, skin);
  gl.texStorage2D(gl.TEXTURE_2D, W === 2048 ? 12 : 11, gl.RGBA8, W, W / 2);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT);
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, skin, 0);
  gl.viewport(0, 0, W, W / 2);
  gl.useProgram(paint.p);
  gl.bindVertexArray(quad);
  gl.uniform4f(paint.u.uBox, -1, -1, 1, 1);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.deleteFramebuffer(fb);
  gl.deleteProgram(paint.p);
  gl.generateMipmap(gl.TEXTURE_2D);

  const ar = new Float32Array(AR * 4), ax = new Float32Array(AR * 4), pr = new Float32Array(PR * 4), px = new Float32Array(PR * 4), flare = { i: 0, t: -1e3, k: 0 };
  let next = -1, turn = 0;
  const spot = (la: number, lo: number, t: number, lean: number): [V, V] => {
    const s = Math.sin(la * rad), l = lo * rad - SPIN * (1 - LAG * s * s) * t, c = Math.cos(la * rad), e = mix3([SX, Math.sin(l)], [SZ, -Math.cos(l)]);
    const p = mix3([SX, c * Math.cos(l)], [SY, s], [SZ, c * Math.sin(l)]); return [p, mix3([e, Math.cos(lean * rad)], [cross(p, e), Math.sin(lean * rad)])];
  };
  return {
    /** Sends the state of the Sun to the shader that draws the glass sphere. `eye`: the camera, `ask`: when the visitor last sent a wave. */
    set(u: Program["u"], s: number, eye: V, ask: number) {
      const t = s % 3600, look = unit(eye);
      pairs.forEach(([la, lo, a, k], i) => { const [p, e] = spot(la, lo, t, la > 0 ? -11 : 11), breath = Math.sin(t * 0.021 + i * 1.9); ar.set([...p, a * (1 + 0.08 * breath)], i * 4); ax.set([...e, k * (0.86 + 0.14 * Math.sin(t * 0.05 + i * 2.4))], i * 4); });
      ropes.forEach(([la, lo, w, h, lean], i) => { const [p, e] = spot(la, lo, t, lean); pr.set([...p, w], i * 4); px.set([...e, h * (0.86 + 0.24 * Math.sin(t * 0.045 + i * 2.1))], i * 4); });
      if (next < 0) next = s + 5;
      if (s > next || (ask > flare.t + 3 && s - ask < 1)) {
        // the pair that shows best: on our side, not quite in the middle
        const best = pairs.map((_, i) => { const c = dot([ar[i * 4], ar[i * 4 + 1], ar[i * 4 + 2]], look); return { i, v: Math.abs(c - 0.42) + (i === flare.i ? 0.25 : 0) }; }).sort((a, b) => a.v - b.v)[0].i;
        flare.i = best; flare.t = s; flare.k = 0.8 + 0.2 * Math.sin(++turn * 2.3); next = s + 26 + 9 * Math.sin(turn * 1.7);
      }
      const age = Math.max(0, s - flare.t);
      gl.uniform4fv(u["uAr[0]"], ar); gl.uniform4fv(u["uAx[0]"], ax); gl.uniform4fv(u["uPr[0]"], pr); gl.uniform4fv(u["uPx[0]"], px);
      gl.uniform4f(u.uFl, flare.i, age, age < 24 ? flare.k * Math.min(1, (24 - age) / 4) : 0, 0);
      gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, skin); gl.uniform1i(u.uSkin, 3); gl.uniform1f(u.uFine, W); gl.activeTexture(gl.TEXTURE0);
    },
  };
}
