/**
 * The introduction in WebGL. White light turns out to be the face of a giant letter; the camera pulls back to the sentence;
 * the repeated word closes into one; the letters break into stars; the stars settle into Chester's portrait.
 * Letters: blender/type/build.py. Portrait and depth: scripts/cut-photos.py.
 */
const TYPE = "/hello/type-v1.bin";
type Head = { q: number; mid: number; n: number; g: Record<string, [vertex: number, index: number, count: number, advance: number]> };
type Letter = { key: string; x: number; y: number; line: number; i: number; echo: boolean };

const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const seg = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
const ease = (t: number) => t * t * (3 - 2 * t);
const out = (t: number) => 1 - (1 - t) ** 3;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

const NOISE = `float h3(vec3 p){ p = fract(p*vec3(.1031,.1030,.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y)*p.z); }`;
const LETTER_V = `#version 300 es
precision highp float;
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN;
uniform mat4 uVP; uniform vec4 uAt; uniform vec3 uRot; uniform float uQ;
out vec3 vP, vN, vL; out float vF;
mat3 turn(vec3 r){ vec3 s = sin(r), c = cos(r);
  return mat3(c.y,0.,-s.y, 0.,1.,0., s.y,0.,c.y)*mat3(1.,0.,0., 0.,c.x,s.x, 0.,-s.x,c.x)*mat3(c.z,s.z,0., -s.z,c.z,0., 0.,0.,1.); }
void main(){
  vL = aP/uQ; mat3 R = turn(uRot); vec3 mid = vec3(.24,.3,0.);
  vP = (R*(vL - mid) + mid)*uAt.w + uAt.xyz; vN = R*aN; vF = smoothstep(.8,.99,abs(aN.z));
  gl_Position = uVP*vec4(vP,1.);
}`;
const LETTER_F = `#version 300 es
precision highp float;
in vec3 vP, vN, vL; in float vF; out vec4 o;
uniform vec3 uEye, uLamp; uniform float uWhite, uFog, uGone, uScale; ${NOISE}
void main(){
  float n = h3(floor(vL*90.) + 7.);
  if(n < uGone) discard;
  vec3 N = normalize(vN), E = normalize(uEye - vP), L = uLamp - vP;
  float d = length(L)/uScale; L = normalize(L);
  float lamp = max(dot(N,L),0.)*2.6/(1. + d*d*.35), sky = .5 + .5*N.y;
  vec3 body = mix(vec3(.34,.38,.43), vec3(1.), vF);
  vec3 c = body*(vec3(.055,.065,.08)*(.6 + sky) + vF*.13 + lamp*vec3(1.,.985,.96));
  c += pow(max(dot(N, normalize(L + E)),0.), 46.)*.7/(1. + d*d*.3);
  c += pow(1. - max(dot(N,E),0.), 3.)*vec3(.5,.62,.78)*.35*(1. - vF);
  c = c/(1. + max(max(c.r,c.g),c.b)*.12)*uFog;
  c += smoothstep(.09, 0., n - uGone)*step(.001, uGone)*vec3(.9,.95,1.);
  o = vec4(mix(c, vec3(1.), uWhite), 1.);
}`;
const DOT_V = `#version 300 es
precision highp float;
layout(location=0) in vec3 aA; layout(location=1) in vec3 aB; layout(location=2) in vec4 aR; // from, to, (delay, size, light, free star)
uniform mat4 uVP; uniform float uT, uForm, uTime, uPx, uFade; uniform vec4 uPic; out float vA;
void main(){
  float e = clamp((uForm*1.55 - aR.x*.55), 0., 1.); e = e*e*(3. - 2.*e);
  vec3 b = aR.w > .5 ? aB : vec3(aB.xy*uPic.z + uPic.xy, aB.z*uPic.w), p = mix(aA, b, e);
  float a = 6.2832*aR.x + e*3.4, s = sin(3.14159*e);
  p += s*vec3(cos(a)*.9, sin(a*1.3)*.7, sin(a)*1.5)*(.35 + aR.x);
  p += (aR.w > .5 ? .05 : .004)*vec3(sin(uTime*.4 + aR.x*40.), cos(uTime*.33 + aR.x*70.), 0.);
  gl_Position = uVP*vec4(p,1.);
  float w = gl_Position.w;
  gl_PointSize = clamp(uPx*aR.y*(1. + s*.7)/w, 1., 14.);
  float on = smoothstep(0., .06, uT - aR.x*.12);
  vA = on*mix(1., aR.z, aR.w > .5 ? 1. : e)*(aR.w > .5 ? 1. : uFade)*min(1., uPx*aR.y/w);
}`;
const DOT_F = `#version 300 es
precision mediump float;
in float vA; out vec4 o;
void main(){ float d = length(gl_PointCoord - .5); float a = smoothstep(.5,.1,d)*vA; o = vec4(vec3(.93,.97,1.)*a, 0.); }`;
const PIC_V = `#version 300 es
precision highp float;
layout(location=0) in vec2 aU; uniform mat4 uVP; uniform vec4 uPic; uniform highp sampler2D uDepth; out vec2 vU; out float vZ;
void main(){ vU = aU; vZ = textureLod(uDepth, aU, 0.).r; gl_Position = uVP*vec4(uPic.x + (aU.x - .5)*uPic.z, uPic.y + (.5 - aU.y)*uPic.z, (vZ - .5)*uPic.w, 1.); }`;
const PIC_F = `#version 300 es
precision highp float;
in vec2 vU; in float vZ; out vec4 o; uniform sampler2D uPhoto; uniform float uShow, uLow; uniform vec2 uLight; ${NOISE}
void main(){
  vec4 c = texture(uPhoto, vU); float n = h3(vec3(floor(vU*420.), 3.));
  float g = dot(c.rgb, vec3(.299,.587,.114)); g = pow(g, 1.12)*1.06;
  g *= .8 + .32*exp(-dot(vU - uLight, vU - uLight)*7.);
  float show = smoothstep(n*.7, n*.7 + .3, uShow*1.02);
  show *= 1. - uLow*smoothstep(.5, .92, vU.y);
  float a = c.a*show; o = vec4(g*vec3(.985,.995,1.01)*a, a);
}`;
const BACK_V = `#version 300 es
void main(){ vec2 p = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.); gl_Position = vec4(p, 0., 1.); }`;
const BACK_F = `#version 300 es
precision highp float;
out vec4 o; uniform vec2 uRes, uGlow; uniform float uAmp; ${NOISE}
void main(){ vec2 p = (gl_FragCoord.xy/uRes - uGlow)*vec2(uRes.x/uRes.y, 1.); float g = exp(-dot(p,p)*2.4)*uAmp;
  o = vec4(vec3(.17,.21,.26)*g + (h3(vec3(gl_FragCoord.xy, 1.)) - .5)/255., 1.); }`;

export type HelloParts = { section: HTMLElement; canvas: HTMLCanvasElement; say: HTMLElement; panel: HTMLElement; flash: HTMLElement; lines: string[]; name: string[]; echo: string };

/** Draws nothing and returns null if WebGL2 is missing. Rejects if a file fails, and the caller falls back to the plain layout. */
export async function mountHello(el: HelloParts, signal: AbortSignal): Promise<(() => void) | null> {
  const g = el.canvas.getContext("webgl2", { antialias: true, alpha: false, powerPreference: "high-performance" });
  if (!g) return null;
  const small = Math.min(innerWidth, innerHeight) < 700, count = small ? 18000 : 46000;
  const pic = async (url: string) => createImageBitmap(await (await get(url)).blob(), { premultiplyAlpha: "none" });
  const get = async (url: string) => { const r = await fetch(url, { signal }); if (!r.ok) throw Error(`${url} ${r.status}`); return r; };
  const [raw, photo, depth] = await Promise.all([
    get(TYPE).then((r) => new Response(r.body!.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer()),
    pic(`/hello/cover-${small ? 800 : 1440}.webp`), pic("/hello/cover-depth.webp"),
  ]);
  if (signal.aborted) return null;

  const len = new DataView(raw).getUint32(0, true), head: Head = JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 4, len)));
  const from = 4 + len, verts = new Int16Array(raw.slice(from, from + head.n * 12)), index = new Uint16Array(raw.slice(from + head.n * 12));

  const make = (v: string, f: string) => {
    const p = g.createProgram()!;
    for (const [t, s] of [[g.VERTEX_SHADER, v], [g.FRAGMENT_SHADER, f]] as const) { const sh = g.createShader(t)!; g.shaderSource(sh, s); g.compileShader(sh); g.attachShader(p, sh); }
    g.linkProgram(p);
    if (!g.getProgramParameter(p, g.LINK_STATUS) && !g.isContextLost()) throw Error(g.getProgramInfoLog(p) || "shader");
    const u: Record<string, WebGLUniformLocation> = {};
    for (let i = 0; i < g.getProgramParameter(p, g.ACTIVE_UNIFORMS); i++) { const n = g.getActiveUniform(p, i)!.name; u[n] = g.getUniformLocation(p, n)!; }
    return { p, u };
  };
  const letterP = make(LETTER_V, LETTER_F), dotP = make(DOT_V, DOT_F), picP = make(PIC_V, PIC_F), backP = make(BACK_V, BACK_F);
  const buffer = (kind: number, data: ArrayBufferView) => { g.bindBuffer(kind, g.createBuffer()); g.bufferData(kind, data, g.STATIC_DRAW); };
  const attr = (i: number, n: number, type: number, norm: boolean, stride: number, at: number) => { g.enableVertexAttribArray(i); g.vertexAttribPointer(i, n, type, norm, stride, at); };

  // ---- letters
  const LEAD = 0.92, tight = -0.03;
  const lay = (lines: string[]) => {
    const all: Letter[] = []; let wide = 0;
    lines.forEach((line, l) => {
      let x = 0; const row: Letter[] = [], at = line.indexOf(el.echo);
      [...line].forEach((c, i) => {
        if (c === " ") { x += 0.2; return; }
        row.push({ key: c, x, y: -l * LEAD, line: l, i, echo: at >= 0 && i >= at });
        x += head.g[c][3] + tight;
      });
      wide = Math.max(wide, x); all.push(...row);
    });
    return { all, wide };
  };
  const say = lay(el.lines), name = lay(el.name);
  const midX = say.wide / 2, midY = 0.36 - ((el.lines.length - 1) * LEAD) / 2;
  for (const l of say.all) { l.x -= midX; l.y -= midY; }
  const letterV = g.createVertexArray();
  g.bindVertexArray(letterV); buffer(g.ARRAY_BUFFER, verts); attr(0, 3, g.SHORT, false, 12, 0); attr(1, 3, g.BYTE, true, 12, 8); buffer(g.ELEMENT_ARRAY_BUFFER, index);

  // ---- stars: they start on the letters' faces and end on the portrait
  const S = 200, pad = new OffscreenCanvas(S, S).getContext("2d", { willReadFrequently: true })!;
  pad.drawImage(photo, 0, 0, S, S); const px = pad.getImageData(0, 0, S, S).data;
  pad.clearRect(0, 0, S, S); pad.drawImage(depth, 0, 0, S, S); const dz = pad.getImageData(0, 0, S, S).data;
  const rnd = Math.random, data = new Float32Array(count * 10), free = count * 0.07;
  const lum = (k: number) => (px[k] * 0.3 + px[k + 1] * 0.59 + px[k + 2] * 0.11) / 255;
  for (let i = 0, o = 0; i < count; i++, o += 10) {
    const L = say.all[(rnd() * say.all.length) | 0], [, first, n] = head.g[L.key];
    let t = 0, V = [0, 0, 0];
    for (let k = 0; k < 6; k++) { // prefer larger triangles on the front
      const f = first + ((rnd() * n) / 3 | 0) * 3, [a, b, c] = [index[f] * 6, index[f + 1] * 6, index[f + 2] * 6];
      const area = Math.abs((verts[b] - verts[a]) * (verts[c + 1] - verts[a + 1]) - (verts[c] - verts[a]) * (verts[b + 1] - verts[a + 1])) * (verts[a + 2] > 0 ? 1 : 0.3);
      if (area >= t) { t = area; V = [a, b, c]; }
    }
    let r = rnd(), s = rnd(); if (r + s > 1) { r = 1 - r; s = 1 - s; }
    const at = (j: number) => (verts[V[0] + j] * (1 - r - s) + verts[V[1] + j] * r + verts[V[2] + j] * s) / head.q;
    data[o] = L.x + at(0); data[o + 1] = L.y + at(1); data[o + 2] = at(2);
    if (i < free) {
      data.set([(rnd() - 0.5) * 16, (rnd() - 0.5) * 10, -1 - rnd() * 7, rnd(), 0.012 + rnd() ** 3 * 0.03, 0.2 + rnd() * 0.7, 1], o + 3);
    } else {
      let x = 0, y = 0, k = 0;
      for (let j = 0; j < 60; j++) { x = rnd(); y = rnd(); k = (((y * S) | 0) * S + ((x * S) | 0)) * 4; if (px[k + 3] > 128 && rnd() < 0.14 + lum(k) ** 1.4) break; }
      data.set([x - 0.5, 0.5 - y, dz[k] / 255 - 0.5, rnd(), 0.009 + rnd() * 0.006, 0.12 + lum(k) * 0.75, 0], o + 3);
    }
  }
  const dotV = g.createVertexArray();
  g.bindVertexArray(dotV); buffer(g.ARRAY_BUFFER, data); attr(0, 3, g.FLOAT, false, 40, 0); attr(1, 3, g.FLOAT, false, 40, 12); attr(2, 4, g.FLOAT, false, 40, 24);

  // ---- the photo, on a sheet that follows its depth
  const N = 96, uv = new Float32Array((N + 1) ** 2 * 2), tri = new Uint16Array(N * N * 6);
  for (let y = 0, k = 0, t = 0; y <= N; y++) for (let x = 0; x <= N; x++) {
    uv[k++] = x / N; uv[k++] = y / N;
    if (x < N && y < N) { const a = y * (N + 1) + x, b = a + N + 1; tri.set([a, b, a + 1, a + 1, b, b + 1], t); t += 6; }
  }
  const picV = g.createVertexArray();
  g.bindVertexArray(picV); buffer(g.ARRAY_BUFFER, uv); attr(0, 2, g.FLOAT, false, 8, 0); buffer(g.ELEMENT_ARRAY_BUFFER, tri);
  g.bindVertexArray(null);
  const texture = (unit: number, src: ImageBitmap, mip: boolean) => {
    g.activeTexture(g.TEXTURE0 + unit); g.bindTexture(g.TEXTURE_2D, g.createTexture());
    g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, src); src.close();
    if (mip) g.generateMipmap(g.TEXTURE_2D);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, mip ? g.LINEAR_MIPMAP_LINEAR : g.LINEAR);
    for (const w of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T]) g.texParameteri(g.TEXTURE_2D, w, g.CLAMP_TO_EDGE);
  };
  texture(0, photo, true); texture(1, depth, false);

  // ---- frame
  const FOV = 0.56, tan = Math.tan(FOV / 2), vp = new Float32Array(16);
  let W = 1, H = 1, aspect = 1, raf = 0, near = false, mx = 0, my = 0, sx = 0, sy = 0, pin = 0, bar = 0.1, roof = 0.45, lost = false;
  const size = () => {
    const box = el.canvas.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, small ? 1.75 : 2, Math.sqrt(3.4e6 / Math.max(1, box.width * box.height)));
    W = el.canvas.width = Math.max(1, Math.round(box.width * dpr)); H = el.canvas.height = Math.max(1, Math.round(box.height * dpr)); aspect = W / H;
    bar = 80 / box.height; roof = el.panel.offsetTop / box.height;
  };
  /** View and projection for a camera at `e` that looks at `t`. */
  const look = (e: number[], t: number[]) => {
    let z = [e[0] - t[0], e[1] - t[1], e[2] - t[2]]; const zl = Math.hypot(...z); z = z.map((v) => v / zl);
    const xl = Math.hypot(z[2], z[0]), x = [z[2] / xl, 0, -z[0] / xl], y = [z[1] * x[2], z[2] * x[0] - z[0] * x[2], -z[1] * x[0]];
    const f = 1 / tan, n = 0.01, r = 60, a = (r + n) / (n - r), b = (2 * r * n) / (n - r), d = (v: number[]) => -(v[0] * e[0] + v[1] * e[1] + v[2] * e[2]);
    vp.set([x[0] * f / aspect, y[0] * f, z[0] * a, -z[0], x[1] * f / aspect, y[1] * f, z[1] * a, -z[1], x[2] * f / aspect, y[2] * f, z[2] * a, -z[2], d(x) * f / aspect, d(y) * f, d(z) * a + b, -d(z)]);
  };
  const letters = (list: Letter[], at: (l: Letter) => [number, number, number, number, number, number, number]) => {
    for (const l of list) {
      const [x, y, z, s, rx, ry, rz] = at(l), [, first, n] = head.g[l.key];
      g.uniform4f(letterP.u.uAt, x, y, z, s); g.uniform3f(letterP.u.uRot, rx, ry, rz);
      g.drawElements(g.TRIANGLES, n, g.UNSIGNED_SHORT, first * 2);
    }
  };
  const style = (e: HTMLElement, o: number, y: number) => { e.style.opacity = o.toFixed(3); e.style.transform = `translate3d(0,${y.toFixed(1)}px,0)`; e.classList.toggle("on", o > 0.5); };

  const frame = (now: number) => {
    raf = 0;
    if (!near || lost) return;
    raf = requestAnimationFrame(frame);
    const box = el.section.getBoundingClientRect(), want = clamp(-box.top / Math.max(1, box.height - innerHeight));
    pin = Math.abs(want - pin) > 0.2 ? want : pin + (want - pin) * 0.22; // smooths touch steps; a jump lands at once
    const p = pin, t = now / 1000, tall = aspect < 0.95;
    sx += (mx - sx) * 0.06; sy += (my - sy) * 0.06;

    // The sentence fills most of the frame, whatever its shape.
    const fit = Math.max(say.wide / (tall ? 0.88 : 0.7) / aspect, (el.lines.length * LEAD) / 0.74) / (2 * tan);
    const pull = ease(seg(p, 0, 0.2)), go = ease(seg(p, 0.5, 0.64));
    const start = say.all[0], sX = start.x + 0.116, sY = start.y + 0.36;
    const dist = 0.13 * (fit / 0.13) ** out(pull), q = 1 - (dist / fit) ** 1.6, turn = seg(p, 0.03, 0.2) * (1 - go);
    const yaw = turn * mix(-0.62, 0.5, ease(seg(p, 0.1, 0.5))) + sx * 0.1, tilt = turn * mix(-0.22, 0.12, ease(seg(p, 0.1, 0.44))) + sy * 0.05;
    const shut = ease(seg(p, 0.25, 0.36)), far = pull * (1 - shut);
    const up = (far * -0.3 + ease(seg(p, 0.35, 0.42)) * (1 - go) * -0.34) * (tall ? 1.6 : 1);
    const target = [sX * q, sY * q + up, 0], eye = [target[0] + Math.sin(yaw) * Math.cos(tilt) * dist, target[1] + Math.sin(tilt) * dist, 0.11 * (1 - Math.min(1, dist / fit * 8)) + Math.cos(yaw) * Math.cos(tilt) * dist];
    look(eye, target);
    const VH = 2 * fit * tan, VW = VH * aspect; // what the camera sees at z = 0 once it has settled

    g.viewport(0, 0, W, H); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT);
    g.disable(g.DEPTH_TEST); g.disable(g.BLEND); g.disable(g.CULL_FACE);
    g.useProgram(backP.p); g.uniform2f(backP.u.uRes, W, H); g.uniform2f(backP.u.uGlow, mix(0.5, tall ? 0.5 : 0.72, go), mix(0.45, tall ? 0.72 : 0.6, go)); g.uniform1f(backP.u.uAmp, pull * 0.8);
    g.bindVertexArray(null); g.drawArrays(g.TRIANGLES, 0, 3);

    // Portrait frame: fills the right side on wide screens, the top on tall ones.
    const pz = tall ? Math.min(VW * 1.5, VH * 0.7) : Math.min(VH * 1.05, VW * 0.72);
    const px0 = tall ? VW * 0.02 : VW / 2 - pz * 0.44, py0 = VH / 2 - pz / 2 + pz * 0.03, deep = pz * 0.2;

    const lamp = [Math.sin(t * 0.35 + p * 9) * fit * 0.45, fit * 0.2 + Math.cos(t * 0.27) * 0.4, fit * 0.34];
    const gone = seg(p, 0.5, 0.62), named = seg(p, 0.68, 0.8);
    const show = seg(p, 0.66, 0.78);
    if (gone > 0) {
      g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE);
      g.useProgram(dotP.p); g.uniformMatrix4fv(dotP.u.uVP, false, vp); g.uniform4f(dotP.u.uPic, px0, py0, pz, deep);
      g.uniform1f(dotP.u.uT, gone * 1.2); g.uniform1f(dotP.u.uForm, seg(p, 0.515, 0.7)); g.uniform1f(dotP.u.uTime, t);
      g.uniform1f(dotP.u.uPx, (H / 2 / tan) * (small ? 1.5 : 1)); g.uniform1f(dotP.u.uFade, 1 - show);
      g.bindVertexArray(dotV); g.drawArrays(g.POINTS, 0, count);
    }
    if (show > 0) {
      g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
      g.useProgram(picP.p); g.uniformMatrix4fv(picP.u.uVP, false, vp); g.uniform4f(picP.u.uPic, px0, py0, pz, deep);
      g.uniform1i(picP.u.uPhoto, 0); g.uniform1i(picP.u.uDepth, 1); g.uniform1f(picP.u.uShow, show); g.uniform1f(picP.u.uLow, tall ? 1 : 0);
      g.uniform2f(picP.u.uLight, 0.46 + sx * 0.25 + Math.sin(t * 0.4) * 0.08, 0.3 + sy * -0.15);
      g.bindVertexArray(picV); g.drawElements(g.TRIANGLES, tri.length, g.UNSIGNED_SHORT, 0);
    }

    g.disable(g.BLEND); g.enable(g.DEPTH_TEST); g.enable(g.CULL_FACE);
    g.useProgram(letterP.p); g.uniformMatrix4fv(letterP.u.uVP, false, vp); g.uniform1f(letterP.u.uQ, head.q);
    g.uniform3fv(letterP.u.uEye, eye); g.uniform3fv(letterP.u.uLamp, lamp); g.uniform1f(letterP.u.uScale, fit * 0.3);
    g.uniform1f(letterP.u.uWhite, 1 - ease(seg(p, 0.015, 0.1))); g.bindVertexArray(letterV);
    if (gone < 1) {
      g.uniform1f(letterP.u.uGone, gone); g.uniform1f(letterP.u.uFog, 1);
      letters(say.all, (l) => [l.x, l.y, 0, 1, 0, 0, 0]);
      // The same word over and over, then once.
      if (far > 0.002) for (let k = 1; k <= 9; k++) {
        g.uniform1f(letterP.u.uFog, 0.8 * 0.8 ** k * Math.min(1, far * 3));
        const z = -k * 0.55 * far, drop = -k * 0.24 * far;
        letters(say.all.filter((l) => l.echo), (l) => [l.x, l.y + drop, z, 1, 0, 0, 0]);
      }
    }
    if (named > 0) {
      const top = tall ? pz * 0.4 : VH * bar, room = VH * roof - top; // between the site bar, or the chin, and the panel
      const s = Math.min((tall ? VW * 0.9 : VW * 0.36) / name.wide, room / (el.name.length * LEAD)), x0 = -VW / 2 + (tall ? VW * 0.05 : VW * 0.035);
      const y0 = VH * 0.5 - VH * roof + s * ((el.name.length - 1) * LEAD + 0.2);
      g.uniform1f(letterP.u.uGone, 0); g.uniform1f(letterP.u.uWhite, 0); g.uniform1f(letterP.u.uScale, fit * 0.42);
      g.uniform3f(letterP.u.uLamp, x0 + VW * (0.2 + Math.sin(t * 0.4) * 0.16), y0 + VH * 0.16, fit * 0.36); g.uniform1f(letterP.u.uFog, 1);
      letters(name.all, (l) => {
        const e = out(seg(named, 0.05 * l.i + l.line * 0.12, 0.05 * l.i + l.line * 0.12 + 0.5)), f = 1 - e;
        return [x0 + l.x * s, y0 + l.y * s * 0.98 - f * VH * 0.25, f * fit * 0.55 + 0.05, s * (e > 0 ? 1 : 0), -f * 1.5, f * 0.7 + sx * 0.14, 0];
      });
    }

    const a = ease(seg(p, 0.36, 0.42)) * (1 - ease(seg(p, 0.5, 0.54)));
    style(el.say, a, (1 - ease(seg(p, 0.36, 0.42))) * 40 - ease(seg(p, 0.5, 0.54)) * 40);
    const b = ease(seg(p, 0.77, 0.84)); style(el.panel, b, (1 - b) * 36);
    const f = seg(p, 0.94, 0.995); el.flash.style.transform = `translate(-50%, -50%) scale(${(ease(f) * Math.hypot(innerWidth, innerHeight) * 2.1 / 1000).toFixed(3)})`; el.flash.style.visibility = f > 0 ? "visible" : "hidden";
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
