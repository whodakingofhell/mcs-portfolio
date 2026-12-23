import { sunGlsl } from "./sun";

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
      if (uKind == 3) {
        // Track the oval in the existing Jupiter map as its cloud band drifts.
        vec2 eye = (uv + curl - vec2(.371, .611)) / vec2(.030,.029);
        float r = length(eye);
        float streak = vn(vec3(eye * 5., uTime * .13));
        float storm = 1. - smoothstep(.59, 1.04, r + .18 * (streak - .5));
        base *= mix(vec3(1.), vec3(1.38,.41,.26) * (.84 + .32 * streak), storm);
      }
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
    // Magnetic ovals in the rotating planet frame, brightest on the night side.
    if ((uKind == 1 || uKind == 2) && abs(m.y) > .73) {
      float lon = atan(m.z, m.x), phase = lon * 5. + uTime * .38;
      float lat = length(m.xz) + .028 * sin(phase) + .016 * sin(phase * 2. + m.y);
      float fold = vn(vec3(m.xz * 47., uTime * .48));
      float h = (lat - (uKind == 1 ? .38 : .46) + .026 * fold);
      float width = max(.012, foot * .9);
      float band = exp(-abs(h) / width) + .42 * exp(-abs(h + .026) / .041);
      vec3 hue = uKind == 1 ? vec3(.17,.45,1.) : vec3(.045,1.,.55);
      col += mix(hue, vec3(.52,.14,.86), 1.-smoothstep(-.09,.0,h)) * band
           * (.24 + fold * fold * 1.5) * (1. - .63 * smoothstep(-.3,.6,g)) * smoothstep(.73,.82,abs(m.y));
    }
    al = cover; col *= cover;
  } else if (-b > 0.) {
    vec3 n = normalize(ro + rd * -b); float h = near - 1.;
    col += uTint * uHaze * exp(-h / (.006 + .022 * uHaze)) * .2 * uHaze * smoothstep(-.1, .8, dot(n, sun));
  }
  // Sample the upper atmosphere along the ray so the curtains rise above the limb.
  if ((uKind == 1 || uKind == 2) && -b > 0. && near < 1.075 && near > .4 && px < .025) {
    vec3 light = vec3(0.);
    for (int i = 0; i < 6; ++i) {
      float height = (float(i) + .5) / 6.;
      float radius = 1. + height * .075;
      if (near >= radius) continue;
      vec3 tip = (ro + rd * (-b - sqrt(max(0., D + radius * radius - 1.)))) / radius;
      if (abs(tip.y) < .73) continue;
      float lon = atan(tip.z,tip.x) - uSpin;
      float phase = lon * 5. + uTime * .38;
      float arc = length(tip.xz) + .028 * sin(phase) + .016 * sin(phase * 2. + tip.y);
      float ray = vn(vec3(cos(lon)*41., sin(lon)*41., uTime*.55));
      float h = arc - (uKind == 1 ? .38 : .46) + .018 * ray;
      vec3 hue = uKind == 1 ? vec3(.08,.55,1.) : vec3(.05,1.,.50);
      light += mix(hue,vec3(.54,.12,1.),height) * exp(-abs(h)/.034)
             * (.28 + 2.*ray*ray) * (1.-height) * (1.-.55*smoothstep(-.2,.6,dot(tip,sun)));
    }
    col += light * .46;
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

/** Direct rays through the corona. Only the photosphere occludes the sky. */
export const orbFrag = `${head}
${ray}
${sunGlsl}
void main(){
  vec3 d = dir(), ro = (uCam - uC) / SR;
  float miss = length(cross(ro, d));
  if (dot(d, ro) >= 0. || miss >= 2.8) { o = vec4(0.); return; }
  float at;
  vec4 star = sun(ro, d, uLens.z * length(ro), at);
  vec3 light = max(vec3(0.), star.rgb) * (1. - smoothstep(1.8, 2.8, miss));
  o = vec4(pow(1. - exp(-light * 1.85 * uGain), vec3(1. / 2.2)), star.a);
}`;

/** A tight quad around each meteor keeps the cost proportional to its trail. */
export const meteorFrag = `${head}
in vec2 p; out vec4 o;
uniform vec4 uTrail;
uniform float uGain;
void main(){
  vec2 d = (p - uTrail.xy) * uTrail.zw;
  vec2 axis = normalize(vec2(.86, .51));
  float t = dot(d, axis), r = abs(dot(d, vec2(-axis.y, axis.x)));
  float tail = (1. - smoothstep(0., 145., t)) * smoothstep(-1.5, .5, t);
  float glow = exp(-r * .62) * .27 + exp(-r*r*1.6);
  o = vec4(uGain * (vec3(.58,.81,1.) * tail * glow + vec3(1.,.91,.72) * 1.5 * exp(-dot(d,d)*.28)), 0.);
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

/** A ripple of space itself: it runs outwards from the middle and shifts whatever light is behind it for a moment. */
const swell = `uniform vec3 uHeart; uniform vec2 uSwell; vec3 swell(vec3 d){ float c = dot(d, uHeart), a = (acos(clamp(c, -1., 1.)) - uSwell.x) / .13; return normalize(d - (uHeart - d * c) * uSwell.y * a * exp(-a * a)); }`;
/** The deep sky: a painted strip all the way round (35 degrees up, 50 down) and, in one place, two galaxies running into each other. */
export const heaven = `uniform sampler2D uMap, uPair, uGalaxy; uniform vec2 uSeen; uniform float uGain; ${swell}
const vec3 PZ = ${PAIR.z}, PX = ${PAIR.x}, PY = ${PAIR.y};
vec3 sky(vec3 d){ if (uSwell.y > 0.) d = swell(d);
  float el = asin(clamp(d.y, -1., 1.)) * 57.29578, v = (35. - el) / 85.;
  vec3 c = textureLod(uMap, vec2(atan(d.z, d.x) / 6.2831853 + .5, clamp(v, .002, .998)), 0.).rgb; c *= c; c *= uSeen.x * smoothstep(-.02, .10, v) * smoothstep(1.02, .90, v);
  // A fixed, inclined spiral at infinity, sampled by both the sky and the black hole.
  vec3 pole = normalize(vec3(.435, -.285, 1.));
  float depth = dot(d, pole);
  if (depth > .55) {
    vec3 right = normalize(cross(pole, vec3(0.,1.,0.)));
    vec2 arm = vec2(dot(d,right), dot(d,cross(right,pole))) / depth;
    arm = mat2(.94,-.342,.342,.94) * arm / vec2(.78,.33);
    vec3 dust = textureLod(uGalaxy, clamp(.5 + .5 * arm, .001, .999), 0.).rgb;
    c += dust * dust * .82 * uSeen.x * (1. - smoothstep(.79,1.,length(arm)));
  }
  float z = dot(d, PZ); if (z > .8) { vec2 q = vec2(dot(d, PX), dot(d, PY)) / z / vec2(.25, .125); if (max(abs(q.x), abs(q.y)) < 1.) { vec3 g = textureLod(uPair, q * vec2(.5, -.5) + .5, 0.).rgb; c = c * (1. - .7 * g.r * uSeen.y) + g * g * vec3(1.35, .92, .82) * uSeen.y; } }
  c = pow(c * .55 * uGain, vec3(1. / 1.6)); return c / pow(1. + pow(max(c.r, max(c.g, c.b)) / .72, 4.), .25); }`;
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
