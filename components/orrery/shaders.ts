/** Where the two galaxies stand in the sky: azimuth, height and lean, in degrees. */
const PAIR = (() => {
  const [a, e, l] = [-97.5, 6, -20].map((x) => (x * Math.PI) / 180), v3 = (x: number[]) => `vec3(${x.map((n) => n.toFixed(5)).join(", ")})`;
  const z = [Math.cos(e) * Math.cos(a), Math.sin(e), Math.cos(e) * Math.sin(a)], r = [-Math.sin(a), 0, Math.cos(a)], u = [-Math.sin(e) * Math.cos(a), Math.cos(e), -Math.sin(e) * Math.sin(a)];
  return { z: v3(z), x: v3(r.map((n, i) => n * Math.cos(l) + u[i] * Math.sin(l))), y: v3(u.map((n, i) => n * Math.cos(l) - r[i] * Math.sin(l))) };
})();

/** Shaders for the opening. Every body is ray-traced inside its own small rectangle, so round edges stay round at any size. */
const head = `#version 300 es
precision highp float;`;

/** Rectangle on screen that holds one body. */
export const boxVert = `${head}
in vec2 a; uniform vec4 uBox; out vec2 p;
void main(){ p = mix(uBox.xy, uBox.zw, a); gl_Position = vec4(p, 0., 1.); }`;

/** Noise that every shader shares. */
export const base = `float h1(vec3 q){ q = fract(q * .3183099 + .1); q *= 17.; return fract(q.x * q.y * q.z * (q.x + q.y + q.z)); }
float vn(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
  return mix(mix(mix(h1(i), h1(i + vec3(1,0,0)), f.x), mix(h1(i + vec3(0,1,0)), h1(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h1(i + vec3(0,0,1)), h1(i + vec3(1,0,1)), f.x), mix(h1(i + vec3(0,1,1)), h1(i + vec3(1,1,1)), f.x), f.y), f.z); }`;

/** Craters on a round body, from wide to small until they are thinner than a pixel. xyz: the slope they add; w: how much sunlight reaches the spot past their rims.
    m: place on the unit sphere, s: direction to the sun along the ground, up: height of the sun as a tangent, foot: size of a pixel, few: share that is there, f: the widest are about 1 / (3 f). */
export const pits = `vec3 h3(vec3 q){ q = fract(q * vec3(.1031, .1030, .0973)); q += dot(q, q.yxz + 33.33); return fract((q.xxy + q.yxx) * q.zyx); }
vec4 pits(vec3 m, vec3 s, float up, float foot, float few, float f, int most){
  vec3 g = vec3(0.); float lit = 1.;
  for (int i = 0; i < most; i++, f *= 1.63) {
    float w = smoothstep(.7, 1.9, .28 / (f * foot)); if (w <= 0.) break;
    vec3 x = m * f, c0 = floor(x - .5); float big = 1. - smoothstep(9., 24., f);
    for (int j = 0; j < 8; j++) {
      vec3 c = c0 + vec3(j & 1, (j >> 1) & 1, j >> 2), h = h3(c + f * 3.1), at = c + h; float l = length(at), o = l - f, R = .33 * (.72 + .28 * h.x), R2 = R * R - o * o;
      if (R2 < .004) continue;
      vec3 k = h3(c.zxy + 17.7 + f); if (k.x > few) continue;
      vec3 q = x - at * (f / l); q -= m * dot(q, m); float rad = sqrt(R2), r = length(q) / rad; if (r > 1.5) continue;
      // young ones are deep and sharp, most are old and worn
      float age = .22 + .78 * k.y * k.y, D = mix(.40, .20, big) * age, H = .085 * age, flat0 = .5 * big, y, dy;
      if (r < 1.) { float t = max(0., (r - flat0) / (1. - flat0)); y = H - D * (1. - t * t); dy = 2. * D * t / (1. - flat0); float p = max(0., 1. - r / .2) * big * step(.45, k.z); y += .5 * D * p * p; dy -= 5. * D * p; }
      else { float t = (1.5 - r) * 2.; y = H * t * t; dy = -4. * H * t; }
      g += q * (w * dy / max(r * rad, 1e-4));
      // the rim on the sun's side keeps the light out: how far away is it, and how high?
      float a = dot(q, s) / rad, b2 = r * r - a * a;
      if (b2 < 1. && (r < 1. || a < 0.)) { float T = -a + (r < 1. ? 1. : -1.) * sqrt(1. - b2), e = .012 + .95 * foot * f / rad * (up + .25); lit *= mix(1., smoothstep(-e, e, up * T - (H - y)), w); }
    }
  }
  return vec4(g, lit);
}`;

/** Size of the black hole in the heart of the galaxy, against the glass sphere: its Schwarzschild radius. */
const RS = "0.0215";

const ray = `
in vec2 p; out vec4 o;
uniform vec3 uCam, uR, uU, uF, uC; uniform vec2 uShift; uniform vec3 uLens; uniform float uSize, uTime, uGain, uFade;
vec3 dir(){ return normalize(uF + (p.x - uShift.x) * uLens.x * uR + (p.y - uShift.y) * uLens.y * uU); }
${base}`;

export const planetFrag = `${head}
${ray}
uniform sampler2D uMap, uAir, uRing; uniform mat3 uBody; uniform vec3 uSun, uTint; uniform float uSpin, uHaze, uRock; uniform int uKind;
${pits}
const float PI = 3.14159265;
vec2 around(vec3 n){ return vec2(atan(-n.z, n.x) / (2. * PI) + .5, .5 - asin(clamp(n.y, -1., 1.)) / PI); }
vec4 ring(float r, float wide){ if (r < 1.11 || r > 2.345) return vec4(0.); float t = textureLod(uRing, vec2((r - 1.11) / 1.235, .5), log2(max(1., wide * 1658.))).r; return vec4(vec3(1., .87, .70) * (.62 + .5 * vn(vec3(r * 90., 3., 1.))), t); }
void main(){
  vec3 d = dir(), q = (uCam - uC) / uSize; float px = uLens.z * length(q);
  // everything below happens in the planet's own frame, where its axis is y
  vec3 rd = d * uBody, ro = q * uBody, sun = uSun * uBody;
  float b = dot(ro, rd), c = dot(ro, ro) - 1., D = b * b - c, near = sqrt(max(0., dot(ro, ro) - b * b));
  vec3 col = vec3(0.); float al = 0.;
  bool bare = uKind == 0 && uHaze < .1 && uRock > .5; float cs = cos(uSpin), sn = sin(uSpin), low = 0.; // bare: no air, so hard light and black shadows
  if (bare && near > .985 && near < 1. + px) { vec3 n = normalize(ro - rd * b); n = vec3(cs * n.x + sn * n.z, n.y, cs * n.z - sn * n.x); low = .0052 * (1. - .65 * vn(n * 34.) - .35 * vn(n * 110.)); } // hills along the edge
  float cover = 1. - smoothstep(1. - px, 1. + px * .5, near + low);
  if (cover > 0. && -b > 0.) {
    float t = -b - sqrt(max(D, 0.)); vec3 n = normalize(ro + rd * t);
    vec3 m = vec3(cs * n.x + sn * n.z, n.y, cs * n.z - sn * n.x);
    vec2 uv = around(m); float foot = max(px, .0004) / sqrt(max(.08, -dot(n, rd)));
    // the size of one pixel on the map, worked out by hand so the date line and the edge stay clean
    vec2 gx = vec2(foot / (2. * PI * max(.05, sqrt(1. - m.y * m.y))), 0.), gy = vec2(0., foot / PI);
    vec3 base = pow(textureGrad(uMap, uv, gx * .7, gy * .7).rgb, vec3(2.2));
    if (uKind == 1 || uKind >= 3) {
      // the bands of a gas planet slide past each other: two copies, each fading out before it has stretched too far
      float wind = (sin(m.y * 21.) + .6 * sin(m.y * 47. + 1.)) * .03, f1 = fract(uTime / 30.), f2 = fract(uTime / 30. + .5); vec2 curl = vec2(vn(vec3(m.xy * 9., uTime * .11)) - .5, vn(vec3(m.zy * 9., uTime * .11 + 7.)) - .5) * .007;
      vec3 b1 = textureGrad(uMap, uv + curl + vec2(wind * (f1 - .5), 0.), gx * .7, gy * .7).rgb, b2 = textureGrad(uMap, uv + curl + vec2(wind * (f2 - .5), 0.), gx * .7, gy * .7).rgb;
      base = pow(mix(b1, b2, abs(f1 * 2. - 1.)), vec3(2.2));
      if (uKind == 4) {
        // high white clouds, drawn out by the wind and carried around faster than the planet turns
        float run = uTime * (.05 + .03 * sin(m.y * 5.)), cr = cos(run), sr = sin(run); vec3 h = vec3(cr * m.x + sr * m.z, m.y, cr * m.z - sr * m.x);
        vec3 bend = h + .09 * (vn(h * 3.5 + 3.) - .5); float a = vn(vec3(bend.x * 1.7, bend.y * 11., bend.z * 1.7)) * .58 + vn(vec3(bend.x * 5., bend.y * 27., bend.z * 5.) + 5.) * .28 + vn(vec3(bend.x * 15., bend.y * 58., bend.z * 15.)) * .14, zone = smoothstep(.34, .72, vn(vec3(h.x * 1.4, h.y * 3., h.z * 1.4) + 11.));
        base *= 1. - .38 * smoothstep(.36, .52, a) * (1. - smoothstep(.52, .66, a)) * zone; // the cloud stands high enough to darken what is beside it
        base = mix(base, vec3(.66, .80, .97), smoothstep(.50, .86, a) * zone * .62);
      }
    }
    vec3 e = normalize(vec3(m.z, 0., -m.x) + 1e-5), s = cross(e, m), nm = m;
    float fine = vn(m * 90.) * .5 + vn(m * 210.) * .3 + vn(m * 460.) * .2;
    if (uRock > 0.) {
      vec2 k = vec2(1.2 / 2048., 1.2 / 1024.);
      float a0 = textureGrad(uMap, uv, gx, gy).g, ax = textureGrad(uMap, uv + vec2(k.x, 0.), gx, gy).g, ay = textureGrad(uMap, uv + vec2(0., k.y), gx, gy).g;
      float f2 = vn(m * 90. + e * .5) * .5 + vn(m * 210. + e * .5) * .3 + vn(m * 460. + e * .5) * .2, f3 = vn(m * 90. + s * .5) * .5 + vn(m * 210. + s * .5) * .3 + vn(m * 460. + s * .5) * .2;
      nm = normalize(m - (e * ((ax - a0) * 3.4 + (f2 - fine) * .34) + s * ((ay - a0) * 3.4 + (f3 - fine) * .34)) * uRock);
      base *= .82 + .36 * fine;
    } else base *= .95 + .1 * fine;
    vec3 ls = vec3(cs * sun.x + sn * sun.z, sun.y, cs * sun.z - sn * sun.x);
    float l = dot(nm, ls), g = dot(m, ls), v = max(0., -dot(n, rd)), day = max(0., l) * smoothstep(-.05, .16, g);
    float shade = 1.;
    if (bare && g < -.014) col = vec3(0.);
    else if (bare) {
      // the dark plains are young and smooth, the bright highlands are full of craters
      vec3 su = normalize(ls - m * g + 1e-5); float high = smoothstep(.10, .30, base.g), clump = smoothstep(.25, .75, vn(m * 5. + 3.));
      vec3 worn = normalize(m + .007 * (vec3(vn(m * 38.), vn(m * 38. + 7.3), vn(m * 38. + 19.1)) - .5)); // no rim is a perfect circle
      vec4 k = pits(worn, su, max(g, 0.) / sqrt(max(1e-3, 1. - g * g)), foot, mix(.5, 1., high) * mix(.6, 1., clump), 3.6, 13);
      vec3 nb = normalize(m + (nm - m) * .45 - k.xyz * .95); float lb = max(0., dot(nb, ls)), vb = max(.12, dot(nb, -vec3(cs * rd.x + sn * rd.z, rd.y, cs * rd.z - sn * rd.x)));
      day = 2. * lb / (lb + vb) * smoothstep(-.012, .03, g) * k.w; // dust throws light back, so the disc is as bright at its edge as in the middle
      col = base * day * 1.12 * (.75 + .25 * smoothstep(0., .5, g));
    } else
    if (uKind == 1) { float k = -n.y / sun.y; if (k > 0.) shade = 1. - .82 * ring(length((n + sun * k).xz), .004).a; }
    col = base * day * shade * 1.75 * (.5 + .5 * pow(v, .45));
    if (uKind == 2) {
      vec3 air = textureGrad(uAir, uv, gx * .7, gy * .7).rgb; vec2 wv = uv + vec2(uTime * .0032, 0.) + (vec2(vn(m * 7. + uTime * .03), vn(m * 7. + 9. - uTime * .03)) - .5) * .011; float cl = smoothstep(.12, .85, textureGrad(uAir, wv, gx * .7, gy * .7).g), under = smoothstep(.2, .9, textureGrad(uAir, wv + vec2(dot(ls, e), -dot(ls, s)) * .0035, gx * 2., gy * 2.).g), sea = smoothstep(.02, .10, base.b - base.r * .9);
      col *= 1. - .55 * under; // clouds throw a shadow on the ground
      col += sea * pow(max(0., dot(reflect(rd, n), sun)), 38.) * vec3(1., .82, .6) * .55 * smoothstep(0., .2, g);
      col = mix(col, vec3(1.) * max(0., g) * 1.25, cl * .9);
      col += vec3(1., .72, .36) * smoothstep(.13, .62, air.b) * 1.5 * smoothstep(.10, -.14, g) * (1. - cl * .6);
    }
    float rim = pow(1. - v, 3.2);
    if (!bare) col += uTint * rim * uHaze * (smoothstep(-.35, .5, g) * 1.5 + .04);
    // gold light from the galaxy at the middle of the system
    vec3 home = normalize(-uC) * uBody; if (uKind != 2) col += (base + .04) * vec3(1., .66, .34) * pow(max(0., dot(n, home)), 1.6) * (bare ? .012 : .10);
    al = cover; col *= cover;
  } else if (-b > 0.) {
    vec3 n = normalize(ro + rd * -b); float h = near - 1.;
    col += uTint * uHaze * exp(-h / (.006 + .022 * uHaze)) * .2 * uHaze * smoothstep(-.1, .8, dot(n, sun));
  }
  if (uKind == 1) {
    float t = -ro.y / rd.y; bool front = t > 0. && (al < .5 || t < -b - sqrt(max(D, 0.)));
    if (front) {
      vec3 x = ro + rd * t; float r = length(x.xz); vec4 k = ring(r, px * mix(1., min(14., 1. / abs(rd.y)), abs(dot(normalize(x.xz), normalize(rd.xz)))));
      float bk = dot(x, sun); vec3 off = x - sun * bk; float sh = bk < 0. ? smoothstep(.985, 1.015, length(off)) : 1.;
      bool same = ro.y * sun.y > 0.; float lit = same ? .95 : .30 * (1. - k.a) + .12, a = k.a * .97 * smoothstep(2.345, 2.33, r);
      col = mix(col, k.rgb * lit * (sh * .97 + .03) * a / max(a, .001), a); al = max(al, a);
    }
  }
  col = 1. - exp(-col * 1.55 * uGain); col = pow(col, vec3(1. / 2.2)); col += (h1(vec3(gl_FragCoord.xy, 1.)) - .5) / 255.;
  o = vec4(col * step(.0001, al + col.r + col.g + col.b), al) * uFade;
}`;

/** A black glass sphere with the galaxy turning inside it. The rings of an old star map are cut into the glass. */
export const orbFrag = `${head}
${ray}
uniform sampler2D uMap; uniform mat3 uDisc; uniform vec3 uSun; uniform float uTurn, uDeep;
mat2 spin; vec2 gx, gy;
uniform float uNear; uniform vec2 uWave[4]; const float RS = ${RS}, REACH = .25;
/** Gas on its last rounds, seen where a ray crosses its plane. It shines by heat, brighter and bluer where it comes towards you. */
vec4 gas(vec3 q, vec3 v){
  float r = length(q.xz), x = r / RS; if (x < 2.9 || x > 11.) return vec4(0.);
  float a = atan(q.z, q.x), f1 = fract(uTime / 14.), f2 = fract(uTime / 14. + .5), n = 0.; // two copies that shear and fade in turn, or the gas would wind up for ever
  for (int i = 0; i < 2; i++) { float f = i == 0 ? f1 : f2, w = 1. - abs(f * 2. - 1.), b = a - f * 14. * 7.2 * pow(x, -1.5) + 2.2 * log(x); vec3 e = vec3(cos(b), sin(b), 0.); n += w * (vn(vec3(e.xy * 2.4, x * 2.6 + float(i) * 9.)) * .55 + vn(vec3(e.xy * 6., x * 8. + 4.)) * .45); }
  float speed = sqrt(.5 / (x - 1.)), to = dot(normalize(vec3(-q.z, 0., q.x)), -v), g = sqrt(1. - 1.5 / x) / (1. - speed * to); // Doppler and gravity together
  float heat = pow(3.2 / x, 2.1) * smoothstep(2.9, 3.7, x) * smoothstep(11., 6.5, x), t = clamp(pow(3. / x, .75) * g * .82, 0., 1.4);
  vec3 c = mix(vec3(1., .30, .07), vec3(1., .72, .38), smoothstep(.25, .62, t)); c = mix(c, vec3(.80, .89, 1.), smoothstep(.68, 1.25, t));
  float thick = heat * (.25 + 1.9 * n * n); return vec4(c * thick * pow(g, 3.) * 5.2, clamp(thick * 1.7, 0., .92));
}
vec3 disc(vec2 q, float soft){ q = spin * q; vec3 g = textureGrad(uMap, q * .5 + .5, gx * soft, gy * soft).rgb;
  // up close the picture runs out of detail, so clouds and grains of light take over
  if (uNear > 0.) { float f = vn(vec3(q * 60., soft)) * .5 + vn(vec3(q * 170., soft)) * .3 + vn(vec3(q * 430., soft)) * .2; g *= mix(1., .35 + 1.5 * f * f * 1.6, uNear); }
  float r = length(q), w = 0.; for (int i = 0; i < 4; i++) { float d = (r - uWave[i].x) / .06; w += uWave[i].y * exp(-d * d); }
  return g * g * smoothstep(1., .9, r) * (1. + 3. * w); }
float line(float x, float w){ float f = fwidth(x) + 1e-5; return smoothstep(f * .9 + w, w, abs(x)); }
/** Rings and fine marks, like the edge of an astrolabe. */
float cut(vec3 n){
  float la = asin(clamp(n.y, -1., 1.)), lo = atan(n.z, n.x), v = 0.;
  v += line(la, .0009) + line(la - .085, .0008) + line(la + .62, .0012) * .7 + line(la - .74, .0012) * .7;
  float k = lo * 180. / 6.2831853, big = step(abs(fract(k / 15. + .5) - .5) * 15., .5), m = abs(fract(k + .5) - .5), f = min(fwidth(k), 1.);
  v += smoothstep(.09 + f, .05, m) * step(0., la) * step(la, .032 + .053 * big) * (1. - smoothstep(.35, .9, f));
  vec3 t = normalize(vec3(.42, 1., .18)); v += line(dot(n, t) - .12, .0010) * .8;
  return min(v, 1.);
}
void main(){
  vec3 d = dir(), ro = (uCam - uC) / uSize; float px = uLens.z * length(ro), b = dot(ro, d), near = sqrt(max(0., dot(ro, ro) - b * b)), D = b * b - dot(ro, ro) + 1.;
  float out1 = length(ro), shell = smoothstep(1.02, 1.5, out1); bool in1 = out1 < 1.;
  float cover = in1 ? 1. : 1. - smoothstep(1. - px, 1. + px * .5, near);
  if (cover <= 0.) { float h = near - 1.; o = vec4(vec3(.30, .26, .30) * exp(-h * 26.) * .012 * uGain, 0.); return; }
  if (!in1 && b > 0.) { o = vec4(0.); return; }
  // from outside the ray bends at the glass; once you have flown in, it starts at the eye
  vec3 n = in1 ? ro : normalize(ro + d * (-b - sqrt(max(D, 0.)))), rf = in1 ? d : refract(d, n, 1. / mix(1., 1.16, shell));
  float far = in1 ? -b + sqrt(max(D, 0.)) : -2. * dot(n, rf); vec3 n2 = n + rf * far;
  // the galaxy: a few slices of one disc, so it has thickness when you move past it
  vec3 A = n * uDisc, B = rf * uDisc, g = vec3(0.); 
  spin = mat2(cos(uTurn), sin(uTurn), -sin(uTurn), cos(uTurn));
  vec2 mid = spin * (A + B * clamp(-A.y / B.y, 0., far)).xz / .93 * .5; gx = clamp(dFdx(mid), -.05, .05); gy = clamp(dFdy(mid), -.05, .05);
  // Near the middle light no longer runs straight. The ray is followed step by step around the black hole: it bends, or it never comes back.
  vec3 A2 = A, B2 = B; float mid0 = -dot(A, B), miss = length(A + B * mid0), cut0 = far, far2 = 0., keep = 1., gone = 0.; vec3 hot = vec3(0.), far1 = vec3(0.);
  if (miss < REACH && mid0 + REACH > 0.) {
    cut0 = max(0., mid0 - sqrt(REACH * REACH - miss * miss)); vec3 q, v, Ax = dFdx(A), Ay = dFdy(A), Bx = dFdx(B), By = dFdy(B);
    int rays = abs(miss - 2.75 * RS) < .5 * RS + fwidth(miss) * 2. ? 4 : 1; keep = 0.; // the thin ring of light around the shadow is finer than a pixel: look four times there
    for (int s = 0; s < rays; s++) {
      vec2 j = rays == 1 ? vec2(0.) : vec2(s == 0 || s == 3 ? -.375 : .125, s < 2 ? -.125 : .375) + vec2(s == 3 ? .5 : 0., 0.); vec3 a0 = A + Ax * j.x + Ay * j.y; v = normalize(B + Bx * j.x + By * j.y); q = a0 + v * cut0;
      vec3 L = cross(q, v); float h2 = dot(L, L), k1 = 1., lost = 0., step = mix(.13, .23, smoothstep(3.2 * RS, 7. * RS, miss)); int met = 0;
      for (int i = 0; i < 56; i++) {
        float r2 = dot(q, q), r1 = sqrt(r2); if (r1 < RS * 1.03) { lost = 1.; break; } if (r1 > REACH * 1.001 && dot(q, v) > 0.) break;
        float dt = r1 * step; vec3 q0 = q; v -= 1.5 * RS * h2 * q / (r2 * r2 * r1) * dt; q += v * dt;
        if (q0.y * q.y < 0. && met++ < 2) { vec3 x = mix(q0, q, q0.y / (q0.y - q.y)); vec4 k = gas(x, normalize(v)); hot += min(k1 * k.rgb, vec3(6.)); k1 *= 1. - k.a; far1 += k1 * disc(x.xz / .93, 1.1) * 1.5 * smoothstep(.10, .235, length(x.xz)); }
      }
      keep += k1; gone += lost;
    }
    float share = 1. / float(rays); hot *= share; far1 *= share; keep *= share; gone *= share;
    A2 = q; B2 = normalize(v); float b2 = dot(A2, B2); far2 = -b2 + sqrt(max(0., b2 * b2 - dot(A2, A2) + 1.));
  }
  for (int i = 0; i < 7; i++) {
    float z = (float(i) - 3.) * .017, w = exp(-z * z * 900.) * (i == 3 ? 1. : .17), soft = 1.1 + abs(z) * 90.;
    float t = (z - A.y) / B.y; if (t >= 0. && t < cut0) g += disc((A + B * t).xz / .93, soft) * w;
    if (far2 > 0. && gone < .99) { t = (z - A2.y) / B2.y; if (t >= 0. && t < far2) g += disc((A2 + B2 * t).xz / .93, soft) * w * keep * (1. - gone); }
  }
  g += far1; float bulge = exp(-pow(miss / .10, 1.2)) * smoothstep(.06, .15, mid0 > 0. ? miss : 1.); g += vec3(1., .72, .42) * bulge * mix(.13, .03, uNear) * keep * (1. - gone); g *= mix(1., .45, uDeep); g = mix(g, dot(g, vec3(.45, .4, .15)) * vec3(1., .66, .40), .55 * uNear * smoothstep(.02, .4, g.r - g.b)); g = mix(g, g * .2 / (1. + dot(g, vec3(.22))), uNear);
  g += hot * mix(1., .5, uDeep) * mix(1., .55, uNear);

  float fr = in1 ? 0. : pow(1. - max(0., -dot(n, d)), 4.) * shell;
  vec3 r = reflect(d, n), env = mix(vec3(.010, .012, .022), vec3(.10, .11, .16), smoothstep(-.6, .8, r.y)) + vec3(1., .72, .42) * .5 * pow(max(0., dot(r, normalize(vec3(-.5, .1, -.7)))), 5.);
  vec3 gold = vec3(1., .74, .40); float lit = .35 + .65 * pow(max(0., dot(n, uSun) * .5 + .5), 2.);
  float c1 = cut(n) * shell * mix(1., smoothstep(.05, .20, miss), step(0., mid0)), c2 = cut(n2) * shell * keep * (1. - gone);
  vec3 col = g * 1.25 + gold * c2 * .022 + gold * c1 * lit * .17 + env * (fr * .85 + .004 * shell);
  col = 1. - exp(-col * 1.5 * uGain); col = pow(col, vec3(1. / 2.2)) + (h1(vec3(gl_FragCoord.xy, 2.)) - .5) / 255.;
  o = vec4(col * cover, cover * max(.42 * shell + .5 * fr, max(gone, 1. - keep))); // nothing behind the hole gets through
}`;

/** Bends the light of the far stars around the black hole (hole.ts). The faint second image, on its other side, is left out. */
const lens = `uniform vec3 uEye, uHX, uHY, uHZ; uniform vec3 uWell; // uWell: size of the hole on the sky, its distance, how far out it bends
vec4 lens(vec3 q){ vec3 s = q - uEye; float l = length(s), z = dot(s, uHZ); if (uWell.x <= 0. || l < uWell.y || z < .2 * l) return vec4(q, 1.);
  vec2 b = vec2(dot(s, uHX), dot(s, uHY)) / z / uWell.x; float r = max(length(b), 1e-3), e2 = 2. / uWell.x * (1. - uWell.y / l) * smoothstep(uWell.z, uWell.z * .62, r); vec2 n = b * (.5 + .5 * sqrt(1. + 4. * e2 / (r * r))); r = length(n);
  float on = smoothstep(5.8, 6.8, r) * max(smoothstep(8.6, 10., abs(n.x)), smoothstep(1.3, 2.2, abs(n.y))); // not in front of the glowing disc
  return vec4(uEye + z * (uHZ + uWell.x * (n.x * uHX + n.y * uHY)), on / max(.3, 1. - pow(e2 / (r * r), 2.))); }`;

export const starVert = `${head}
in vec4 a; uniform mat4 uView; uniform vec2 uPix; uniform float uTime; out vec4 k; ${lens}
void main(){ vec4 bent = lens(a.xyz); gl_Position = uView * vec4(bent.xyz, 1.); float s = fract(a.w * 57.31), big = pow(s, 9.), ray = step(.9955, s) * step(8., gl_Position.w);
  gl_PointSize = mix(clamp((.9 + 2.1 * big) * uPix.y, 1., 7. * uPix.y), 34. * (.5 + .5 * fract(a.w * 311.7)) * uPix.y, ray);
  // the colour of a star is its heat: ember, amber, white, blue
  float h = fract(abs(a.w) * 13.7), tw = .86 + .14 * sin(uTime * (1. + 2. * s) + s * 40.); vec3 c = h < .28 ? mix(vec3(1., .46, .20), vec3(1., .72, .42), h / .28) : h < .62 ? mix(vec3(1., .72, .42), vec3(1., .95, .88), (h - .28) / .34) : mix(vec3(1., .95, .88), vec3(.55, .70, 1.), (h - .62) / .38);
  k = vec4(c * (ray > .5 ? 1.1 : .20 + .95 * pow(fract(abs(a.w) * 91.7), 4.)) * tw * bent.w, ray); }`;
/** A far star is a point; the few brightest get the thin cross that a telescope's mirror gives them. */
export const farFrag = `${head}
in vec4 k; out vec4 o; uniform float uGain;
void main(){ vec2 q = gl_PointCoord * 2. - 1.; float r = length(q); if (r > 1.) discard;
  float l = pow(1. - r, 1.4) * 1.5; if (k.w > .5) { vec2 t = abs(vec2(q.x * .966 + q.y * .259, q.y * .966 - q.x * .259)); float n = fwidth(q.x) * .8, f = (1. - r) * (1. - r); l = exp(-r * r * 260.) * 2.4 + .10 * exp(-r * 9.) + .55 * f * f * (n / (n + t.x * t.x / n) + n / (n + t.y * t.y / n)); }
  vec3 c = k.w > .5 ? mix(k.rgb, vec3(1.), exp(-r * r * 200.) * .8) : k.rgb; o = vec4(c * l * uGain, 0.); }`;
export const starFrag = `${head}
in vec3 k; out vec4 o; uniform float uGain;
void main(){ float r = length(gl_PointCoord - .5) * 2.; o = vec4(k * pow(max(0., 1. - r), 1.4) * 1.5 * uGain, 0.); }`;

/** Orbits: ribbons one pixel wide that fade behind the sphere. */
export const orbitVert = `${head}
in vec2 a; uniform mat4 uView; uniform vec4 uOrbit; uniform vec2 uPix; uniform vec3 uCam; out float side, w, ang;
vec3 at(float t){ return vec3(cos(t) * uOrbit.x, uOrbit.y + sin(t + uOrbit.w) * uOrbit.z, sin(t) * uOrbit.x); }
void main(){ vec3 q = at(a.x); vec4 A = uView * vec4(q, 1.), B = uView * vec4(at(a.x + .01), 1.); vec2 d = normalize((B.xy / B.w - A.xy / A.w) * vec2(uPix.x, 1.) + 1e-6);
  side = a.y; w = distance(q, uCam) - length(uCam); ang = a.x; A.xy += vec2(-d.y / uPix.x, d.x) * a.y * A.w * uPix.y; gl_Position = A; }`;
export const orbitFrag = `${head}
in float side, w, ang; out vec4 o; uniform float uSide, uGain, uAt;
void main(){ if ((w > 0.) != (uSide > 0.)) discard; float near = exp(-3.2 * abs(atan(sin(ang - uAt), cos(ang - uAt)))); o = vec4(vec3(1., .78, .50) * (1. - abs(side)) * (.16 + .55 * near) * uGain, 0.); }`;

/** A ripple of space itself: it runs outwards from the hole and shifts whatever light is behind it for a moment. */
const swell = `uniform vec3 uHeart; uniform vec2 uSwell; vec3 swell(vec3 d){ float c = dot(d, uHeart), a = (acos(clamp(c, -1., 1.)) - uSwell.x) / .13; return normalize(d - (uHeart - d * c) * uSwell.y * a * exp(-a * a)); }`;
/** The deep sky: a painted strip all the way round (35 degrees up, 50 down) and, in one place, two galaxies running into each other. */
export const heaven = `uniform sampler2D uMap, uPair; uniform vec2 uSeen; uniform float uGain; ${swell}
const vec3 PZ = ${PAIR.z}, PX = ${PAIR.x}, PY = ${PAIR.y};
vec3 sky(vec3 d){ if (uSwell.y > 0.) d = swell(d);
  float el = asin(clamp(d.y, -1., 1.)) * 57.29578, v = (35. - el) / 85.;
  vec3 c = textureLod(uMap, vec2(atan(d.z, d.x) / 6.2831853 + .5, clamp(v, .002, .998)), 0.).rgb; c *= c; c *= uSeen.x * smoothstep(-.02, .10, v) * smoothstep(1.02, .90, v);
  float z = dot(d, PZ); if (z > .8) { vec2 q = vec2(dot(d, PX), dot(d, PY)) / z / vec2(.25, .125); if (max(abs(q.x), abs(q.y)) < 1.) { vec3 g = textureLod(uPair, q * vec2(.5, -.5) + .5, 0.).rgb; c = c * (1. - .7 * g.r * uSeen.y) + g * g * vec3(1.35, .92, .82) * uSeen.y; } }
  return pow(c * .55 * uGain, vec3(1. / 1.6)); }`;
export const skyFrag = `${head}
in vec2 p; out vec4 o; uniform vec3 uR, uU, uF; uniform vec2 uShift, uTan; ${heaven}
void main(){ vec3 c = sky(normalize(uF + (p.x - uShift.x) * uTan.x * uR + (p.y - uShift.y) * uTan.y * uU));
  float n = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453); o = vec4(max(vec3(0.), c + (n - .5) / 160.), 1.); }`;

/** Rocks too far away to have a shape. They don't twinkle: there is no air. How bright one is depends on how much of its lit side we see. */
export const rockVert = `${head}
in vec4 a; uniform mat4 uView; uniform vec3 uCam, uSun; uniform vec4 uSet; out vec3 k;
void main(){ float t = a.x + uSet.x * .045 * pow(a.y / 3., -1.5), r = a.y * uSet.w; vec3 q = vec3(cos(t) * r, a.z + .05 * sin(t * 2. + 1.), sin(t) * r);
  float w = distance(q, uCam) - length(uCam); gl_Position = uView * vec4(q, 1.); if ((w > 0.) != (uSet.y > 0.)) gl_Position = vec4(9., 9., 9., 1.);
  float big = pow(a.w, 9.), px = (2.2 + 6. * big) / max(.4, gl_Position.w) * uSet.z; gl_PointSize = clamp(px, 1.3, 3.6);
  float ph = .5 + .5 * dot(normalize(uCam - q), uSun);
  k = mix(vec3(.50, .47, .43), vec3(.66, .54, .42), fract(a.w * 41.)) * (.10 + .5 * big) * (.1 + 1.1 * ph * ph) * min(1., px / 1.3) * smoothstep(.12, .5, gl_Position.w); }`;
/** Suns inside the glass. They turn with the picture of the galaxy, the inner ones a little faster. */
export const sunsVert = `${head}
in vec4 a; uniform mat4 uView; uniform mat3 uDisc; uniform vec3 uSet; uniform vec2 uWave[4]; uniform vec3 uEye; out vec3 k; const float RS = ${RS};
void main(){ float r0 = a.y, t = a.x - uSet.y * (1. + .25 * (1. - r0)), y = a.z, dim = 1., red = 0.;
  if (fract(a.w * 7.7) < .045) { // some suns are on their way in: round and round, faster and redder, and then no more
    float f = fract(uSet.x * .035 + a.w * 31.); r0 = mix(.30, RS * 3., pow(f, 1.7)); t -= 1.6 / (1.02 - f); y *= .12 * (1. - f); red = smoothstep(.72, 1., f); dim = smoothstep(0., .1, f) * smoothstep(1., .9, f) * 2.2;
  } else dim = smoothstep(RS * 5., RS * 13., r0);
  vec3 q = uDisc * vec3(cos(t) * r0, y, sin(t) * r0) * .93;
  // the hole bends the light of every sun behind it, away from the middle
  float dl = length(uEye); if (dl > .3) { vec3 z = -uEye / dl, s = q - uEye; float ds = dot(s, z); if (ds > dl) { vec3 off = s - z * ds; float b = length(off) / ds, e2 = 2. * RS * (ds - dl) / (dl * ds), th = .5 * (b + sqrt(b * b + 4. * e2)); q = uEye + z * ds + off / max(length(off), 1e-6) * th * ds; if (th * dl < 2.6 * RS) dim = 0.; } }
  gl_Position = uView * vec4(q, 1.);
  float s = fract(a.w * 57.3), big = pow(s, 14.), px = (2.6 + 9. * big) / max(.5, gl_Position.w) * uSet.z * 2.; float wv = 0.; for (int i = 0; i < 4; i++) { float d = (a.y - uWave[i].x) / .05; wv += uWave[i].y * exp(-d * d); } gl_PointSize = clamp(px * (1. + .8 * min(wv, 1.)), 1.1, 11.);
  vec3 c = mix(vec3(1., .80, .55), vec3(.60, .76, 1.), smoothstep(.12, .62, a.y + (s - .5) * .3)); c = mix(c, vec3(1., .42, .62), step(.955, fract(a.w * 23.1)) * smoothstep(.15, .3, a.y));
  c = mix(c, vec3(1., .16, .05), red); k = dim * c * (1. + 7. * wv) * (.10 + .9 * big + .22 * pow(s, 3.)) * (1. + .5 * smoothstep(2., .6, gl_Position.w)) * (.72 + .28 * sin(uSet.x * (.8 + 2.6 * s) + a.w * 90.)); }`;
