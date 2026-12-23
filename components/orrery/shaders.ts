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

const ray = `
in vec2 p; out vec4 o;
uniform vec3 uCam, uR, uU, uF, uC; uniform vec2 uShift; uniform vec3 uLens; uniform float uSize, uTime, uGain, uFade;
vec3 dir(){ return normalize(uF + (p.x - uShift.x) * uLens.x * uR + (p.y - uShift.y) * uLens.y * uU); }
${base}`;

export const planetFrag = `${head}
${ray}
uniform sampler2D uMap, uAir, uRing; uniform mat3 uBody; uniform vec3 uSun, uTint; uniform float uSpin, uHaze, uRock; uniform int uKind;
const float PI = 3.14159265;
vec2 around(vec3 n){ return vec2(atan(-n.z, n.x) / (2. * PI) + .5, .5 - asin(clamp(n.y, -1., 1.)) / PI); }
vec4 ring(float r, float wide){ if (r < 1.11 || r > 2.345) return vec4(0.); float t = textureLod(uRing, vec2((r - 1.11) / 1.235, .5), log2(max(1., wide * 1658.))).r; return vec4(vec3(1., .87, .70) * (.62 + .5 * vn(vec3(r * 90., 3., 1.))), t); }
void main(){
  vec3 d = dir(), q = (uCam - uC) / uSize; float px = uLens.z * length(q);
  // everything below happens in the planet's own frame, where its axis is y
  vec3 rd = d * uBody, ro = q * uBody, sun = uSun * uBody;
  float b = dot(ro, rd), c = dot(ro, ro) - 1., D = b * b - c, near = sqrt(max(0., dot(ro, ro) - b * b));
  vec3 col = vec3(0.); float al = 0.;
  float cover = 1. - smoothstep(1. - px, 1. + px * .5, near);
  if (cover > 0. && -b > 0.) {
    float t = -b - sqrt(max(D, 0.)); vec3 n = normalize(ro + rd * t);
    float cs = cos(uSpin), sn = sin(uSpin); vec3 m = vec3(cs * n.x + sn * n.z, n.y, cs * n.z - sn * n.x);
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
        vec3 bend = h + .05 * (vn(h * 5. + 3.) - .5); float a = vn(vec3(bend.x * 2.2, bend.y * 26., bend.z * 2.2)) * .55 + vn(vec3(bend.x * 7., bend.y * 60., bend.z * 7.) + 5.) * .3 + vn(vec3(bend.x * 24., bend.y * 130., bend.z * 24.)) * .15, zone = smoothstep(.45, .7, vn(vec3(h.x * 1.6, h.y * 4., h.z * 1.6) + 11.));
        base = mix(base, vec3(.80, .90, 1.), smoothstep(.50, .84, a) * zone * .72);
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
    col += uTint * rim * uHaze * (smoothstep(-.35, .5, g) * 1.5 + .04);
    // gold light from the galaxy at the middle of the system
    vec3 home = normalize(-uC) * uBody; if (uKind != 2) col += (base + .04) * vec3(1., .66, .34) * pow(max(0., dot(n, home)), 1.6) * .10;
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
uniform float uNear; uniform vec2 uWave[4];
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
  for (int i = 0; i < 7; i++) {
    float z = (float(i) - 3.) * .017, t = (z - A.y) / B.y; if (t < 0. || t > far) continue;
    vec2 q = (A + B * t).xz / .93; float w = exp(-z * z * 900.); g += disc(q, 1.1 + abs(z) * 90.) * w * (i == 3 ? 1. : .17);
  }
  float bulge = exp(-pow(length(cross(-A, B)) / .085, 1.3)); g += vec3(1., .72, .42) * bulge * mix(.28, .03, uNear); g *= mix(1., .45, uDeep); g = mix(g, dot(g, vec3(.45, .4, .15)) * vec3(1., .66, .40), .55 * uNear * smoothstep(.02, .4, g.r - g.b)); g = mix(g, g * .2 / (1. + dot(g, vec3(.22))), uNear);
  
  float fr = in1 ? 0. : pow(1. - max(0., -dot(n, d)), 4.) * shell;
  vec3 r = reflect(d, n), env = mix(vec3(.010, .012, .022), vec3(.10, .11, .16), smoothstep(-.6, .8, r.y)) + vec3(1., .72, .42) * .5 * pow(max(0., dot(r, normalize(vec3(-.5, .1, -.7)))), 5.);
  vec3 gold = vec3(1., .74, .40); float lit = .35 + .65 * pow(max(0., dot(n, uSun) * .5 + .5), 2.);
  float c1 = cut(n) * shell, c2 = cut(n2) * shell;
  vec3 col = g * 1.25 + gold * c2 * .022 + gold * c1 * lit * .17 + env * (fr * .85 + .004 * shell);
  col = 1. - exp(-col * 1.5 * uGain); col = pow(col, vec3(1. / 2.2)) + (h1(vec3(gl_FragCoord.xy, 2.)) - .5) / 255.;
  o = vec4(col * cover, cover * (.42 * shell + .5 * fr));
}`;

export const starVert = `${head}
in vec4 a; uniform mat4 uView; uniform vec2 uPix; uniform float uTime; out vec3 k;
void main(){ gl_Position = uView * vec4(a.xyz, 1.); float s = fract(a.w * 57.31);
  gl_PointSize = clamp((a.w < 0. ? 26. / gl_Position.w : (.9 + 2.1 * pow(s, 9.))) * uPix.y, 1., 7. * uPix.y);
  float tw = .72 + .28 * sin(uTime * (1. + 2. * s) + s * 40.); vec3 c = mix(vec3(1., .78, .52), vec3(.62, .76, 1.), fract(abs(a.w) * 13.7));
  k = c * (.26 + .9 * pow(fract(abs(a.w) * 91.7), 4.)) * tw; }`;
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

/** Paints the Milky Way as seen from inside: a band of faint light with dark dust in it. Runs once. */
export const skyBake = `${head}
in vec2 p; out vec4 o;
float h1(vec3 q){ q = fract(q * .3183099 + .1); q *= 17.; return fract(q.x * q.y * q.z * (q.x + q.y + q.z)); }
float vn(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
  return mix(mix(mix(h1(i), h1(i + vec3(1,0,0)), f.x), mix(h1(i + vec3(0,1,0)), h1(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h1(i + vec3(0,0,1)), h1(i + vec3(1,0,1)), f.x), mix(h1(i + vec3(0,1,1)), h1(i + vec3(1,1,1)), f.x), f.y), f.z); }
float fb(vec3 x){ float s = 0., a = .5; for (int i = 0; i < 6; i++) { s += a * vn(x); x = x.zxy * 2.03 + 3.7; a *= .52; } return s; }
void main(){
  float lo = p.x * 3.14159265, la = p.y * 1.5707963; vec3 d = vec3(cos(la) * cos(lo), sin(la), cos(la) * sin(lo));
  vec3 up = normalize(vec3(-.524, .764, .377)), core = normalize(vec3(.785, .275, .533)); float h = dot(d, up), to = dot(normalize(d - up * h), core) * .5 + .5;
  float wob = (fb(d * 2.6 + 4.) - .5) * .16, y = h + wob, wide = mix(.07, .17, to * to), band = exp(-y * y / (wide * wide));
  // folded noise draws threads of gas instead of soft clouds
  vec3 e = d * 9. + 2.4 * vec3(fb(d * 5.), fb(d * 5. + 11.), fb(d * 5. + 23.)); float fil = 1. - abs(fb(e) * 2. - .98), fine = 1. - abs(fb(e * 3.1 + 5.) * 2. - .98);
  float cloud = pow(fil, 5.) * (.45 + .9 * pow(fine, 4.)), dust = smoothstep(.40, .62, fb(e * 1.3 + 20.)) * exp(-pow((h + wob * .7) / (.05 + .05 * to), 2.));
  float grain = pow(h1(floor(d * 900.)), 40.) * band;
  vec3 c = mix(vec3(.20, .30, .72), mix(vec3(.62, .26, .62), vec3(1., .62, .40), smoothstep(.72, .98, to)), smoothstep(.35, .8, to)) * band * (.05 + 1.5 * cloud) * (.35 + to) + grain * vec3(.8, .85, 1.) * .5;
  c += vec3(.85, .16, .46) * pow(max(0., fb(d * 11. + 40.) - .54), 1.3) * band * 3. * fine; c += vec3(.08, .34, .50) * pow(max(0., fb(d * 5. + 70.) - .52), 1.5) * exp(-h * h * 9.) * fine;
  c *= 1. - .82 * dust; o = vec4(sqrt(clamp(c * .6, 0., 1.)), 1.);
}`;
export const skyFrag = `${head}
in vec2 p; out vec4 o; uniform sampler2D uMap; uniform vec3 uR, uU, uF; uniform vec2 uShift, uTan; uniform float uGain;
void main(){ vec3 d = normalize(uF + (p.x - uShift.x) * uTan.x * uR + (p.y - uShift.y) * uTan.y * uU);
  vec3 c = textureLod(uMap, vec2(atan(d.z, d.x) / 6.2831853 + .5, asin(clamp(d.y, -1., 1.)) / 3.14159265 + .5), 0.).rgb; c = c * c * .42 * uGain;
  c = pow(c, vec3(1. / 1.5)); float n = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453); o = vec4(max(vec3(0.), c + (n - .5) / 200.), 1.); }`;

/** Rocks on their own orbits, lit from the same side as the planets. */
export const rockVert = `${head}
in vec4 a; uniform mat4 uView; uniform vec3 uCam; uniform vec4 uSet; out vec3 k;
void main(){ float t = a.x + uSet.x * .045 * pow(a.y / 3., -1.5), r = a.y * uSet.w; vec3 q = vec3(cos(t) * r, a.z + .05 * sin(t * 2. + 1.), sin(t) * r);
  float w = distance(q, uCam) - length(uCam); gl_Position = uView * vec4(q, 1.); if ((w > 0.) != (uSet.y > 0.)) gl_Position = vec4(9., 9., 9., 1.);
  float big = pow(a.w, 7.), px = (4. + 15. * big) / max(.4, gl_Position.w) * uSet.z; gl_PointSize = clamp(px, 1.2, 14.);
  k = mix(vec3(.62, .52, .42), vec3(1., .82, .60), fract(a.w * 41.)) * (.30 + .6 * big) * (.75 + .25 * sin(uSet.x * (1. + 3. * fract(a.w * 17.)) + a.w * 60.)) * min(1., px / 1.2); }`;
/** Suns inside the glass. They turn with the picture of the galaxy, the inner ones a little faster. */
export const sunsVert = `${head}
in vec4 a; uniform mat4 uView; uniform mat3 uDisc; uniform vec3 uSet; uniform vec2 uWave[4]; out vec3 k;
void main(){ float t = a.x - uSet.y * (1. + .25 * (1. - a.y)); vec3 q = uDisc * vec3(cos(t) * a.y, a.z, sin(t) * a.y) * .93; gl_Position = uView * vec4(q, 1.);
  float s = fract(a.w * 57.3), big = pow(s, 14.), px = (2.6 + 9. * big) / max(.5, gl_Position.w) * uSet.z * 2.; float wv = 0.; for (int i = 0; i < 4; i++) { float d = (a.y - uWave[i].x) / .05; wv += uWave[i].y * exp(-d * d); } gl_PointSize = clamp(px * (1. + .8 * min(wv, 1.)), 1.1, 11.);
  vec3 c = mix(vec3(1., .80, .55), vec3(.60, .76, 1.), smoothstep(.12, .62, a.y + (s - .5) * .3)); c = mix(c, vec3(1., .42, .62), step(.955, fract(a.w * 23.1)) * smoothstep(.15, .3, a.y));
  k = c * (1. + 7. * wv) * (.10 + .9 * big + .22 * pow(s, 3.)) * (1. + .5 * smoothstep(2., .6, gl_Position.w)) * (.72 + .28 * sin(uSet.x * (.8 + 2.6 * s) + a.w * 90.)); }`;
