// Paints the sky the planets hang in: a stretch of the Milky Way, a birthplace of stars with a blue hollow, and a cold rust-coloured cloud.
// Light is followed through real depth: gas shines where a star reaches it, dust in front takes the blue out first.
// usage: node nebula.js WIDTH out.png     covers the full circle, from 50 degrees below the horizon to 35 above
const { chromium } = require("playwright"), fs = require("fs");
const W = +process.argv[2] || 2048, H = Math.round(W * 85 / 360), OUT = process.argv[3], T = 256, STEPS = process.argv[4] || 72;
const FRAG = `#version 300 es
precision highp float; uniform vec2 at; uniform vec2 size; out vec4 o;
uint hu(uvec3 v){ v = v * 1664525u + 1013904223u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; v ^= v >> 16u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; return v.x; }
float h(vec3 i){ return float(hu(uvec3(ivec3(i) + 4096))) / 4294967295.; }
float n(vec3 x){ vec3 i = floor(x), f = x - i; f = f * f * f * (f * (f * 6. - 15.) + 10.); return mix(mix(mix(h(i), h(i + vec3(1,0,0)), f.x), mix(h(i + vec3(0,1,0)), h(i + vec3(1,1,0)), f.x), f.y), mix(mix(h(i + vec3(0,0,1)), h(i + vec3(1,0,1)), f.x), mix(h(i + vec3(0,1,1)), h(i + vec3(1,1,1)), f.x), f.y), f.z); }
const mat3 M = mat3(.00, .80, .60, -.80, .36, -.48, -.60, -.48, .64);
float fb(vec3 x, int k){ float s = 0., a = .5, w = 0.; for (int i = 0; i < k; i++) { s += a * n(x); w += a; x = M * x * 2.03 + 1.7; a *= .52; } return s / w; }
float rid(vec3 x, int k){ float s = 0., a = .5, w = 0., p = 1.; for (int i = 0; i < k; i++) { float v = 1. - abs(n(x) * 2. - 1.); v *= v; s += a * v * p; w += a; p = mix(.35, 1., v); x = M * x * 2.07 + 4.1; a *= .55; } return s / w; }
vec3 dir(float az, float el){ az = radians(az); el = radians(el); return vec3(cos(az) * cos(el), sin(el), sin(az) * cos(el)); }
/** One cloud, seen through its depth. c: where its star is, wide: how large, kind 0 the nursery, 1 the cold one. */
void cloud(vec3 d, vec3 c, float wide, float kind, inout vec3 col, inout vec3 T){
  float near = dot(d, c); if (near < cos(min(3., wide * 2.3))) return;
  float seed = kind * (c.z < 0. ? 83. : 47.); vec3 star = c * 1.62, side = normalize(cross(c, vec3(.2, 1., .1))), up = cross(side, c);
  float t0 = 1., t1 = 2.3, dt = (t1 - t0) / float(${STEPS}); vec3 jit = vec3(h(vec3(gl_FragCoord.xy, 3.)));
  for (int i = 0; i < ${STEPS}; i++) {
    float t = t0 + (float(i) + jit.x) * dt; vec3 p = d * t, q = p - star; float a = dot(q, side), b = dot(q, up), z = dot(q, c), r = length(vec3(a, b, z * .85)) / wide;
    float env = smoothstep(1.30, .25, r * (kind < .5 ? 1. : .9) + 1.7 * (fb(p * 2.3 + seed, 5) - .47) + .5 * (fb(p * 7. + seed, 4) - .5)); if (env < .004) continue;
    // the gas has been combed by the wind of the star: threads run away from it
    vec3 w = p * 5.2 + 1.7 * vec3(fb(p * 3.3 + seed + 9., 5), fb(p * 3.3 + seed + 27., 5), fb(p * 3.3 + seed + 51., 5)); vec3 comb = q / max(r * wide, .02);
    float body = fb(w, 7), thread = rid(w * 1.5 + comb * (kind < .5 ? .55 : .5), 9), billow = fb(w * 2.6 + 13., 6);
    float hollow = kind < .5 ? smoothstep(.30, .50, length(vec3(a * .62 - .03, b * .92 + .30 * wide, z * .8)) / wide + .55 * (body - .5) + .16 * (billow - .5) + .10 * (thread - .4)) : 1.;
    float gas = env * (.10 + 1.6 * pow(thread, 2.6) * 1.5 * smoothstep(.30, .62, body)) * mix(.10, 1., hollow), wall = hollow * (1. - hollow) * 4.;
    float dust = env * smoothstep(.50, .74, fb(w * 1.15 + 70., 7) + .16 * (thread - .5)) * mix(.12, 1., hollow) * (kind < .5 ? 5.5 : 10.);
    float reach = 1. / (.028 + r * r * 1.35), shade = exp(-1.7 * (fb((star + q * .55) * 4.2 + 70. + seed, 4) - .30) * r);
    vec3 glow;
    if (kind < .5) { vec3 blue = vec3(.17, .34, .78), rose = vec3(.80, .22, .34), rust = vec3(.86, .26, .055), white = vec3(1., .86, .74);
      glow = mix(blue, white, smoothstep(.17, .02, r)); glow = mix(glow, rose, clamp(smoothstep(.30, .75, r) * (.5 + .9 * billow) + wall * .55, 0., 1.)); glow = mix(glow, rust, smoothstep(.40, .95, r + .5 * b / wide - .25 * a / wide + .4 * (body - .5)));
      glow *= (gas * (1. + 1.8 * wall) + (.10 + .16 * billow * thread) * env * (1. - hollow)) * mix(reach, 5., .35 * (1. - hollow)) * shade; }
    else { vec3 rust = vec3(.80, .20, .05), wine = vec3(.42, .07, .13), teal = vec3(.06, .24, .34); glow = mix(rust, wine, smoothstep(.25, .8, r + .4 * (body - .5))); glow = mix(glow, teal, smoothstep(.55, .80, billow) * .8); glow *= gas * reach * shade * .8; }
    col += T * glow * dt * 2.1; T *= exp(-(dust * vec3(.62, 1., 1.42) + gas * .35) * dt * 3.4);
  }
}
void main(){
  vec2 u = (gl_FragCoord.xy + at) / size; float az = (u.x - .5) * 6.2831853, el = radians(mix(-50., 35., u.y)); vec3 d = vec3(cos(el) * cos(az), sin(el), cos(el) * sin(az));
  vec3 col = vec3(0.), T = vec3(1.);
  cloud(d, dir(111., -4.), .60, 0., col, T); cloud(d, dir(24., 1.), .56, 1., col, T); cloud(d, dir(-54., -1.), .42, 1., col, T);
  // the Milky Way, far behind the clouds
  vec3 pole = normalize(vec3(-.524, .764, .377)), core = normalize(vec3(.785, .275, .533)); float y0 = dot(d, pole), to = dot(normalize(d - pole * y0), core) * .5 + .5, y = y0 + (fb(d * 2.6 + 4., 5) - .5) * .13;
  vec3 w = d * 7. + 1.6 * vec3(fb(d * 5., 6), fb(d * 5. + 11., 6), fb(d * 5. + 23., 6)); float wide = mix(.085, .17, to * to), band = exp(-y * y / (wide * wide)), lane = smoothstep(.47, .66, fb(w * 1.5 + 20., 9) + .10 * (rid(w * 2., 6) - .4)) * exp(-pow(y / (.55 * wide + .02), 2.));
  float hue = to + .5 * (fb(w, 5) - .5); vec3 mw = mix(mix(vec3(.13, .22, .62), vec3(.52, .20, .42), smoothstep(.40, .74, hue)), vec3(1., .385, .17), smoothstep(.70, 1.02, hue)) * band * (.30 + 1.1 * pow(fb(w * 2.2 + 3., 8), 1.7)) * (.45 + .8 * to) + vec3(.80, .14, .30) * pow(max(0., fb(w * 3. + 40., 7) - .50), 1.8) * band * 7.;
  mw *= exp(-lane * vec3(1.7, 2.3, 3.0)); col += T * mw * .34;
  // thin wisps everywhere, so no part of the way is empty
  vec3 v = d * 3.4 + 1.8 * vec3(fb(d * 3., 6), fb(d * 3. + 7., 6), fb(d * 3. + 19., 6)); float wisp = pow(rid(v * 1.4, 8), 2.) * .55 * smoothstep(.42, .66, fb(d * 1.7 + 31., 4)); col += T * wisp * mix(vec3(.10, .035, .05), vec3(.035, .05, .13), smoothstep(.4, .6, fb(d * 1.3 + 55., 3))) * .8;
  col *= smoothstep(-50., -41., degrees(el)) * smoothstep(35., 27., degrees(el)); col = 1. - exp(-col * 1.25);
  o = vec4(sqrt(col) + (h(vec3(gl_FragCoord.xy + at, 9.)) - .5) / 255., 1.);
}`;
(async () => {
  const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] }), p = await b.newPage(), buf = Buffer.alloc(W * H * 3);
  await p.setContent("<canvas></canvas>");
  await p.evaluate(([f, T, W, H]) => { const c = document.querySelector("canvas"); c.width = c.height = T; const g = (window.g = c.getContext("webgl2", { preserveDrawingBuffer: true })), P = g.createProgram(); for (const [k, s] of [[g.VERTEX_SHADER, "#version 300 es\nvoid main(){ gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., 0., 1.); }"], [g.FRAGMENT_SHADER, f]]) { const q = g.createShader(k); g.shaderSource(q, s); g.compileShader(q); if (!g.getShaderParameter(q, g.COMPILE_STATUS)) throw Error(g.getShaderInfoLog(q)); g.attachShader(P, q); } g.linkProgram(P); g.useProgram(P); window.u = g.getUniformLocation(P, "at"); g.uniform2f(g.getUniformLocation(P, "size"), W, H); }, [FRAG, T, W, H]);
  for (let y = 0; y < H; y += T) for (let x = 0; x < W; x += T) {
    const s = Buffer.from(await p.evaluate(([x, y, T]) => { g.uniform2f(u, x, y); g.drawArrays(g.TRIANGLES, 0, 3); const a = new Uint8Array(T * T * 4); g.readPixels(0, 0, T, T, g.RGBA, g.UNSIGNED_BYTE, a); let s = ""; for (let i = 0; i < a.length; i += 8192) s += String.fromCharCode(...a.subarray(i, i + 8192)); return btoa(s); }, [x, y, T]), "base64");
    for (let j = 0; j < Math.min(T, H - y); j++) for (let i = 0; i < Math.min(T, W - x); i++) { const k = ((H - 1 - y - j) * W + x + i) * 3, q = (j * T + i) * 4; buf[k] = s[q]; buf[k + 1] = s[q + 1]; buf[k + 2] = s[q + 2]; }
  }
  await b.close(); fs.writeFileSync(OUT, Buffer.concat([Buffer.from(`P6\n${W} ${H}\n255\n`), buf]));
})();
