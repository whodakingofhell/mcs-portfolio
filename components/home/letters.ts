/** The 3D letters used by the introduction and the section headings. Meshes come from blender/type/build.py. */
const TYPE = "/hello/type-v5.bin";
/** g: first vertex, first index, index count and width in em of each character. asc: height of the line box above the baseline. */
export type Head = { q: number; asc: number; mid: number; n: number; g: Record<string, [vertex: number, index: number, count: number, advance: number]> };
export type Letters = { head: Head; verts: Int16Array<ArrayBuffer>; index: Uint16Array<ArrayBuffer> };

let file: Promise<Letters> | undefined;
export function loadLetters() {
  return (file ??= (async () => {
    const r = await fetch(TYPE);
    if (!r.ok) throw Error(`${TYPE} ${r.status}`);
    const raw = await new Response(r.body!.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
    const len = new DataView(raw).getUint32(0, true), head: Head = JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 4, len)));
    const from = 4 + len, mid = from + head.n * 12;
    return { head, verts: new Int16Array(raw.slice(from, mid)), index: new Uint16Array(raw.slice(mid)) };
  })().catch((e) => { file = undefined; throw e; }));
}

/** A random point on a letter, mostly on its front, in em. */
export function facePoint({ head, verts, index }: Letters, key: string) {
  const [, first, n] = head.g[key], rnd = Math.random;
  let best = -1, V = [0, 0, 0];
  for (let k = 0; k < 6; k++) { // prefer larger triangles
    const f = first + (((rnd() * n) / 3) | 0) * 3, [a, b, c] = [index[f] * 6, index[f + 1] * 6, index[f + 2] * 6];
    const area = Math.abs((verts[b] - verts[a]) * (verts[c + 1] - verts[a + 1]) - (verts[c] - verts[a]) * (verts[b + 1] - verts[a + 1])) * (verts[a + 2] > 0 ? 1 : 0.3);
    if (area > best) { best = area; V = [a, b, c]; }
  }
  let r = rnd(), s = rnd();
  if (r + s > 1) { r = 1 - r; s = 1 - s; }
  return [0, 1, 2].map((j) => (verts[V[0] + j] * (1 - r - s) + verts[V[1] + j] * r + verts[V[2] + j] * s) / head.q);
}

export function program(g: WebGL2RenderingContext, v: string, f: string) {
  const p = g.createProgram()!;
  for (const [t, s] of [[g.VERTEX_SHADER, v], [g.FRAGMENT_SHADER, f]] as const) { const sh = g.createShader(t)!; g.shaderSource(sh, s); g.compileShader(sh); g.attachShader(p, sh); }
  g.linkProgram(p);
  if (!g.getProgramParameter(p, g.LINK_STATUS) && !g.isContextLost()) throw Error(g.getProgramInfoLog(p) || "shader");
  const u: Record<string, WebGLUniformLocation> = {};
  for (let i = 0; i < g.getProgramParameter(p, g.ACTIVE_UNIFORMS); i++) { const n = g.getActiveUniform(p, i)!.name; u[n] = g.getUniformLocation(p, n)!; }
  return { p, u };
}

export const NOISE = `float h3(vec3 p){ p = fract(p*vec3(.1031,.1030,.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y)*p.z); }`;
export const LETTER_V = `#version 300 es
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
export const LETTER_F = `#version 300 es
precision highp float;
in vec3 vP, vN, vL; in float vF; out vec4 o;
uniform vec3 uEye, uLamp; uniform float uWhite, uFog, uGone, uScale, uInk, uBase; ${NOISE}
void main(){
  float n = h3(floor(vL*90.) + 7.);
  if(n < uGone) discard;
  vec3 N = normalize(vN), E = normalize(uEye - vP), L = uLamp - vP;
  float d = length(L)/uScale; L = normalize(L);
  float lamp = max(dot(N,L),0.)*2.6/(1. + d*d*.35), sky = .5 + .5*N.y;
  vec3 body = mix(vec3(.34,.38,.43), vec3(1.), vF);
  vec3 c = body*(vec3(.055,.065,.08)*(.6 + sky) + vF*(.13 + uBase) + lamp*vec3(1.,.985,.96));
  c += pow(max(dot(N, normalize(L + E)),0.), 46.)*.7/(1. + d*d*.3);
  c += pow(1. - max(dot(N,E),0.), 3.)*vec3(.5,.62,.78)*.35*(1. - vF);
  c = c/(1. + max(max(c.r,c.g),c.b)*.12)*uFog;
  if(uInk > .5){ // black letters for the white sections: dark fronts, lighter sides, the same lamp
    float gloss = pow(max(dot(N, normalize(L + E)),0.), 22.)/(1. + d*d*.25);
    c = mix(vec3(.50,.55,.60) + vec3(.34,.35,.36)*(lamp*.3 + sky*.4), vec3(.012,.014,.017), vF) + gloss*mix(.45, .30, vF);
  }
  c += smoothstep(.09, 0., n - uGone)*step(.001, uGone)*vec3(.9,.95,1.);
  o = vec4(mix(c, vec3(1.), uWhite), 1.);
}`;
