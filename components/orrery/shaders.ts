/** Shaders for the opening. Every body is ray-traced inside its own small rectangle, so round edges stay round at any size. */
const head = `#version 300 es
precision highp float;`;

/** Rectangle on screen that holds one body. */
export const boxVert = `${head}
in vec2 a; uniform vec4 uBox; out vec2 p;
void main(){ p = mix(uBox.xy, uBox.zw, a); gl_Position = vec4(p, 0., 1.); }`;

const ray = `
in vec2 p; out vec4 o;
uniform vec3 uCam, uR, uU, uF, uC; uniform vec2 uShift; uniform vec3 uLens; uniform float uSize, uTime, uGain;
vec3 dir(){ return normalize(uF + (p.x - uShift.x) * uLens.x * uR + (p.y - uShift.y) * uLens.y * uU); }
float h1(vec3 q){ q = fract(q * .3183099 + .1); q *= 17.; return fract(q.x * q.y * q.z * (q.x + q.y + q.z)); }
float vn(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
  return mix(mix(mix(h1(i), h1(i + vec3(1,0,0)), f.x), mix(h1(i + vec3(0,1,0)), h1(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h1(i + vec3(0,0,1)), h1(i + vec3(1,0,1)), f.x), mix(h1(i + vec3(0,1,1)), h1(i + vec3(1,1,1)), f.x), f.y), f.z); }`;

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
      vec3 air = textureGrad(uAir, uv, gx * .7, gy * .7).rgb; float cl = smoothstep(.12, .85, air.g), sea = smoothstep(.02, .10, base.b - base.r * .9);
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
  o = vec4(col * step(.0001, al + col.r + col.g + col.b), al);
}`;

/** A black glass sphere with the galaxy turning inside it. The rings of an old star map are cut into the glass. */
export const orbFrag = `${head}
${ray}
uniform sampler2D uMap; uniform mat3 uDisc; uniform vec3 uSun; uniform float uTurn, uDeep;
mat2 spin; vec2 gx, gy;
vec3 disc(vec2 q, float soft){ q = spin * q; vec3 g = textureGrad(uMap, q * .5 + .5, gx * soft, gy * soft).rgb; return g * g * smoothstep(1., .9, length(q)); }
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
  float cover = 1. - smoothstep(1. - px, 1. + px * .5, near);
  if (cover <= 0.) { float h = near - 1.; o = vec4(vec3(.30, .26, .30) * exp(-h * 26.) * .012 * uGain, 0.); return; }
  vec3 n = normalize(ro + d * (-b - sqrt(max(D, 0.)))), rf = refract(d, n, 1. / 1.16);
  float far = -2. * dot(n, rf); vec3 n2 = n + rf * far;
  // the galaxy: a few slices of one disc, so it has thickness when you move past it
  vec3 A = n * uDisc, B = rf * uDisc, g = vec3(0.); 
  spin = mat2(cos(uTurn), sin(uTurn), -sin(uTurn), cos(uTurn));
  vec2 mid = spin * (A + B * clamp(-A.y / B.y, 0., far)).xz / .93 * .5; gx = clamp(dFdx(mid), -.05, .05); gy = clamp(dFdy(mid), -.05, .05);
  for (int i = 0; i < 7; i++) {
    float z = (float(i) - 3.) * .017, t = (z - A.y) / B.y; if (t < 0. || t > far) continue;
    vec2 q = (A + B * t).xz / .93; float w = exp(-z * z * 900.); g += disc(q, 1.1 + abs(z) * 90.) * w * (i == 3 ? 1. : .17);
  }
  float bulge = exp(-pow(length(cross(-A, B)) / .085, 1.3)); g += vec3(1., .72, .42) * bulge * .28; g *= mix(1., .45, uDeep);
  
  float fr = pow(1. - max(0., -dot(n, d)), 4.);
  vec3 r = reflect(d, n), env = mix(vec3(.010, .012, .022), vec3(.10, .11, .16), smoothstep(-.6, .8, r.y)) + vec3(1., .72, .42) * .5 * pow(max(0., dot(r, normalize(vec3(-.5, .1, -.7)))), 5.);
  vec3 gold = vec3(1., .74, .40); float lit = .35 + .65 * pow(max(0., dot(n, uSun) * .5 + .5), 2.);
  float c1 = cut(n), c2 = cut(n2);
  vec3 col = g * 1.25 + gold * c2 * .022 + gold * c1 * lit * .17 + env * (fr * .85 + .004);
  col = 1. - exp(-col * 1.5 * uGain); col = pow(col, vec3(1. / 2.2)) + (h1(vec3(gl_FragCoord.xy, 2.)) - .5) / 255.;
  o = vec4(col * cover, cover * (.42 + .5 * fr));
}`;

export const starVert = `${head}
in vec4 a; uniform mat4 uView; uniform vec2 uPix; uniform float uTime; out vec3 k;
void main(){ gl_Position = uView * vec4(a.xyz, 1.); float s = fract(a.w * 57.31);
  gl_PointSize = clamp((a.w < 0. ? 26. / gl_Position.w : (.9 + 2.1 * pow(s, 9.))) * uPix.y, 1., 7. * uPix.y);
  float tw = .72 + .28 * sin(uTime * (1. + 2. * s) + s * 40.); vec3 c = mix(vec3(1., .78, .52), vec3(.62, .76, 1.), fract(abs(a.w) * 13.7));
  k = c * (.18 + .82 * pow(fract(abs(a.w) * 91.7), 5.)) * tw; }`;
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
