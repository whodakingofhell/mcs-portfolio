/** Ships and species that live around the planets: small meshes, lit by the same light as the planet they belong to. */
import { base } from "./shaders";
import { craftFrag, craftVert } from "./craft";

type V = readonly [number, number, number];
export type Kind = "ark" | "skiff" | "eel" | "manta" | "moth" | "shell" | "medusa" | "leviathan" | "heron";
type Look = { move: number; dark: V; pale: V; glow: V; veil: V; sheen: number };
/** How each kind moves and what it is made of. */
const looks: Record<Kind, Look> = {
  heron: { move: 7, dark: [0, 0, 0], pale: [0, 0, 0], glow: [1, 0.66, 0.34], veil: [0, 0, 0], sheen: 0 },
  leviathan: { move: 6, dark: [0, 0, 0], pale: [0, 0, 0], glow: [1, 0.60, 0.26], veil: [0, 0, 0], sheen: 0 },
  ark: { move: 0, dark: [0.02, 0.022, 0.028], pale: [0.125, 0.118, 0.115], glow: [1, 0.62, 0.28], veil: [0, 0, 0], sheen: 0 },
  skiff: { move: 0, dark: [0.12, 0.1, 0.085], pale: [0.56, 0.47, 0.38], glow: [1, 0.66, 0.34], veil: [0, 0, 0], sheen: 0 },
  eel: { move: 1, dark: [0.045, 0.032, 0.026], pale: [0.34, 0.225, 0.13], glow: [1, 0.72, 0.36], veil: [1, 0.42, 0.12], sheen: 0.5 },
  manta: { move: 2, dark: [0.012, 0.022, 0.05], pale: [0.075, 0.16, 0.27], glow: [0.3, 0.85, 1], veil: [0.2, 0.5, 0.95], sheen: 0.8 },
  moth: { move: 3, dark: [0.05, 0.042, 0.04], pale: [0.62, 0.47, 0.28], glow: [0.7, 0.9, 1], veil: [1, 0.56, 0.17], sheen: 0.55 },
  shell: { move: 4, dark: [0.13, 0.036, 0.018], pale: [0.62, 0.46, 0.33], glow: [1, 0.55, 0.22], veil: [0, 0, 0], sheen: 0.6 },
  medusa: { move: 5, dark: [0.5, 0.09, 0.06], pale: [0.95, 0.36, 0.16], glow: [1, 0.56, 0.3], veil: [1, 0.3, 0.2], sheen: 0.7 },
};

const vert = `#version 300 es
precision highp float;
in vec4 a; in vec3 n; in vec4 x; uniform mat4 uView; uniform mat3 uAxes; uniform vec3 uPos; uniform vec4 uMove; uniform float uSize;
out vec3 w, q, nn, m; flat out float kind;
vec3 bend(vec3 p, float free){
  float t = uMove.y + uMove.z, k = uMove.w; int mode = int(uMove.x);
  if (mode == 1) { float d = (1. - p.x) * .5; p.z += k * .17 * sin(p.x * 4.6 + t * 1.5) * (.12 + d); p.y += k * .12 * sin(p.x * 3.1 + t * 1.05 + 1.) * (.10 + d); }
  else if (mode == 2) { float e = abs(p.z), tail = max(0., -p.x - .3); p.y += k * (.34 * pow(e, 1.6) * sin(t * 1.15 - e * 1.7) - .035 * sin(t * 1.15) + tail * .20 * sin(t * 1.15 + p.x * 3.4)); p.x -= k * .05 * e * cos(t * 1.15 - e * 1.7); p.z += tail * .16 * sin(t * .7 + p.x * 2.6); }
  else if (mode == 3) { float e = abs(p.z), wing = smoothstep(.05, .16, e) * smoothstep(.40, .34, p.x - e * .12), an = k * sign(p.z) * wing * (.30 + .52 * sin(t * 1.9 - e * .9 - p.x * .5)); float c = cos(an), s = sin(an); p.yz = vec2(c * p.y + s * p.z, c * p.z - s * p.y); p.y -= k * .05 * sin(t * 1.9); }
  else if (mode == 4) p += k * free * free * vec3(.05 * sin(t * 1.1 + p.z * 9.), .10 * sin(t * 1.3 + p.z * 14. + free * 3.), .09 * cos(t * .9 + p.y * 12. + free * 3.));
  else if (mode == 5) { float down = max(0., .30 - p.y), beat = sin(t * 1.5 - down * 1.4), rim = smoothstep(.66, .22, p.y) * exp(-down * .8); p.xz *= 1. - k * .15 * rim * beat; p.y += k * .035 * beat; p.x += k * .11 * down * sin(p.y * 4.2 + t * .9); p.z += k * .11 * down * cos(p.y * 3.6 + t * .75); }
  return p;
}
void main(){
  vec3 p = a.xyz * uSize, g = normalize(n + 1e-5), t1 = normalize(abs(g.y) < .9 ? cross(g, vec3(0,1,0)) : cross(g, vec3(1,0,0))), t2 = cross(g, t1);
  vec3 o = bend(p, a.w), g2 = cross(bend(p + t1 * .004, a.w) - o, bend(p + t2 * .004, a.w) - o); if (dot(g2, g2) < 1e-14) g2 = g;
  q = p; w = uPos + uAxes * o; nn = normalize(uAxes * g2); if (dot(cross(t1, t2), g) < 0.) nn = -nn; m = vec3(x.x, x.z, a.w); kind = floor(x.y * 255. + .5); gl_Position = uView * vec4(w, 1.);
}`;
const frag = `#version 300 es
precision highp float;
in vec3 w, q, nn, m; flat in float kind; out vec4 o;
uniform vec3 uCam, uSun, uHome, uDark, uPale, uGlow, uVeil; uniform vec4 uBall[9]; uniform vec2 uMark; uniform vec4 uNear; uniform float uGain, uSheen, uTime, uUnit, uFade, uKey;
${base}
float fb(vec3 p){ return vn(p) * .55 + vn(p * 2.3 + 4.) * .29 + vn(p * 5.1 + 9.) * .16; }
vec2 h2(vec2 c){ return fract(sin(vec2(dot(c, vec2(127.1, 311.7)), dot(c, vec2(269.5, 183.3)))) * 43758.5453); }
void main(){
  vec3 to = w - uCam; float far = length(to); vec3 d = to / far; float px = fwidth(q.x) + fwidth(q.y) + fwidth(q.z), seen = 1.;
  // planets are not in the depth buffer, so each point checks for itself whether one stands in front
  for (int i = 0; i < 9; i++) { vec3 c = uBall[i].xyz - uCam; float r = uBall[i].w, b = dot(c, d), e = sqrt(max(0., dot(c, c) - b * b)); if (r > 0. && b > 0. && b - sqrt(max(0., r * r - e * e)) < far) seen *= smoothstep(r * .997, r * 1.003, e); }
  if (seen < .01) discard;
  if (kind > 3.5) { vec3 c = uGlow * m.y * (.85 + .15 * sin(uTime * 23.)) * 2.6 * uGain; o = vec4(1. - exp(-c), 0.) * seen * uFade; return; }
  vec3 v = -d, n = normalize(nn); bool hull = kind < .5, veil = kind > 2.5;
  if (hull) n = normalize(cross(dFdx(w), dFdy(w)));
  if (dot(n, v) < 0.) n = -n;
  float rough = .5, spec = .05, ao = m.x, detail = 1. - smoothstep(.004, .02, px); vec3 base = uDark, lamp = vec3(0.);
  if (hull) {
    // plates in three sizes, seams between them, and a few lit windows
    vec3 z = abs(nn) * vec3(1.02, 1., 1.); vec2 g = z.x > z.y && z.x > z.z ? q.zy : z.y > z.z ? q.xz : q.xy; float tone = 0., seam = 0.;
    for (int k = 0; k < 3; k++) { float s = k == 0 ? 5. : k == 1 ? 17. : 60.; vec2 c = g * s * vec2(.55, 2.1); c.x += h2(vec2(floor(c.y), float(k))).x * 3.; vec2 f = abs(fract(c) - .5), r = h2(floor(c) + float(k) * 7.); float fade = 1. - smoothstep(.25, .8, px * s * 2.); tone += (r.x - .5) * fade * .34; seam = max(seam, smoothstep(.5 - .02 - px * s * 2., .5, f.y) * fade * step(.35, r.y)); }
    float worn = fb(q * 11.) * .6 + fb(q * 47.) * .4; base = mix(uDark, uPale, clamp(.40 + tone * .42 + (worn - .5) * 1.1, 0., 1.)); base *= 1. - .42 * seam; rough = .36 + .3 * worn; spec = .10;
    vec2 c = g * 150.; vec2 r = h2(floor(c)); float fade = 1. - smoothstep(.3, .9, px * 150.), row = step(.80, h2(vec2(floor(c.y), 3.)).x); lamp = uGlow * step(.55, r.x) * row * step(max(abs(fract(c.x) - .5), abs(fract(c.y) - .5) * 1.8), .32) * 2.4 * fade + uGlow * .05 * row * (1. - fade);
  } else if (!veil) {
    // skin: soft plates, pores and a wet shine that changes colour at the edge
    float e = .0035, s1 = 30., s2 = 95.; vec3 a1 = q * s1, a2 = q * s2; float h0 = vn(a1) + .5 * vn(a2) * detail; vec3 gr = vec3(vn(a1 + vec3(e * s1, 0, 0)) + .5 * vn(a2 + vec3(e * s2, 0, 0)) * detail, vn(a1 + vec3(0, e * s1, 0)) + .5 * vn(a2 + vec3(0, e * s2, 0)) * detail, vn(a1 + vec3(0, 0, e * s1)) + .5 * vn(a2 + vec3(0, 0, e * s2)) * detail) - h0;
    gr -= n * dot(gr, n); n = normalize(n - gr * .55 * (1. - smoothstep(.01, .06, px))); float mark = fb(q * vec3(7., 11., 9.) + 3.); base = mix(uDark, uPale, smoothstep(.30, .80, mark * .8 + (h0 - .75) * .35 - uMark.y * nn.y));
    if (uMark.x > .5 && uMark.x < 1.5) { float an = atan(-q.y, q.x), fl = sin(an * 19. + (mark - .5) * 9.) + (mark - .5) * 1.6; base = mix(uPale, uDark, smoothstep(-.1, .5, fl) * .9 * (1. - m.z)) * (.8 + .3 * h0); rough = .26; } rough = .34 + .2 * h0; spec = .06;
  }
  // light: the sun of the planet, its shadow, the gold of the galaxy and the glow of the planet itself
  vec3 rel = w - uNear.xyz; float b = dot(rel, uSun), side = length(rel - uSun * b), sun = b < 0. && uNear.w > 0. ? smoothstep(uNear.w * .94, uNear.w * 1.06, side) : 1.;
  float l = dot(n, uSun), nv = max(.03, dot(n, v)); vec3 h = normalize(uSun + v); float nh = max(0., dot(n, h)), a2 = rough * rough * rough * rough, D = a2 / (3.14159 * pow(nh * nh * (a2 - 1.) + 1., 2.)), F = spec + (1. - spec) * pow(1. - max(0., dot(h, v)), 5.);
  vec3 key = vec3(1., .95, .88) * 3.4 * sun * uKey, home = normalize(uHome - w), bounce = uNear.w > 0. ? -rel / max(length(rel), 1e-4) : vec3(0., -1., 0.); float close = uNear.w > 0. ? pow(uNear.w / max(length(rel), uNear.w), 2.) : 0.; vec3 col;
  float rim = pow(1. - nv, 3.);
  if (veil) {
    float vein = smoothstep(.10, .0, abs(vn(q * vec3(16., 16., 9.)) - .5)) * .5 + smoothstep(.09, .0, abs(vn(q * 47. + 5.) - .5)) * .4 * detail; if (uMark.x > 1.5) { float an = atan(abs(q.z) - .02, q.x + (q.x < -.02 ? .06 : -.02)), rib = abs(fract(an * 5.6 + .05 * sin(q.z * 9.)) - .5); vein = smoothstep(.10, .02, rib) * .8 + .25 * smoothstep(.10, .0, abs(vn(q * 42.) - .5)) * detail; } float back = max(0., -l) * .85 + pow(max(0., dot(d, uSun)), 3.) * .7;
    col = uVeil * (max(0., l) * .45 + back * .9) * key * .62 * (1. - .55 * vein) + uVeil * vec3(1., .75, .5) * .10 + uVeil * rim * .35 + uGlow * m.y * (.75 + .25 * sin(uTime * 1.7 + q.x * 6.)) * .95 + key * D * .015;
    vec3 shift = .5 + .5 * cos(6.2832 * (vec3(0., .33, .67) + nv * .9 + q.z * .5 + q.y * .7)); col = col * 1.7 * mix(vec3(1.), shift * 1.6, uMark.x > 1.5 ? .12 : .26) + shift * rim * uSheen * .35;
    float al = clamp(.20 + .5 * vein + .55 * rim + m.y * .4, 0., .92) * uFade; col = 1. - exp(-col * 1.55 * uGain); col = pow(col, vec3(1. / 2.2)); o = vec4(col * al, al) * seen; return;
  }
  col = base * max(0., l) * key * mix(1., ao, .45) + key * max(0., l) * D * F * .28 * ao;
  col += base * ao * (vec3(.05, .06, .10) + vec3(1., .66, .34) * .34 * pow(max(0., dot(n, home) * .5 + .5), 2.) + mix(vec3(1.), uGlow, .3) * .45 * close * max(0., dot(n, bounce) * .6 + .4) * smoothstep(-.4, .4, dot(-bounce, uSun)));
  vec3 film = .5 + .5 * cos(6.2832 * (vec3(0., .33, .67) + nv * 1.4 + q.x * .6)); col += film * uSheen * rim * (.10 + .5 * max(0., l) * sun) * ao + vec3(.75, .85, 1.) * rim * .05 * ao;
  col += lamp * ao + (kind > .5 && kind < 1.5 ? uGlow * m.y * 2.6 : uGlow * m.y * (hull ? 1. : 1.25 * (.65 + .35 * sin(uTime * 1.6 + q.x * 7.))));
  col = 1. - exp(-col * 1.55 * uGain); col = pow(col, vec3(1. / 2.2)) + (h1(vec3(gl_FragCoord.xy, 3.)) - .5) / 255.;
  o = vec4(col, 1.) * seen * uFade;
}`;

/** Kinds that carry their own pictures of colour and form. */
const painted = new Set<Kind>(["leviathan", "heron", "manta"]);
type Program = { p: WebGLProgram; u: Record<string, WebGLUniformLocation> };
export type One = { kind: Kind; pos: V; /** nose, up, side */ axes: readonly [V, V, V]; size: number; phase?: number; amp?: number; sun: V; /** the planet it belongs to: centre and radius */ near?: readonly [number, number, number, number]; gain: number; fade?: number };

/** Loads meshes when asked and draws them on top of the finished picture. */
export function crew(gl: WebGL2RenderingContext, link: (v: string, f: string, names?: readonly string[]) => Program, signal: AbortSignal, onLoad: () => void) {
  const plain = link(vert, frag, ["a", "n", "x"]), rich = link(craftVert, craftFrag, ["a", "n", "x", "t"]);
  const fine = Math.min(screen.width, screen.height) > 700 ? 2048 : 1024, sharp = gl.getExtension("EXT_texture_filter_anisotropic");
  const picture = async (url: string) => {
    const r = await fetch(url, { signal });
    if (!r.ok) throw new Error(url);
    const im = await createImageBitmap(await r.blob(), { premultiplyAlpha: "none", colorSpaceConversion: "none" }), tx = gl.createTexture()!;
    if (signal.aborted) throw new Error("gone");
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tx);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, im); im.close();
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (sharp) gl.texParameteri(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    return tx;
  };
  const have: Partial<Record<Kind, { va: WebGLVertexArrayObject; count: number; solid: number; size: number; born: number; look?: WebGLTexture; form?: WebGLTexture }>> = {}, asked = new Set<Kind>();
  const want = async (kind: Kind) => {
    if (asked.has(kind)) return;
    asked.add(kind);
    try {
      const own = painted.has(kind), step = own ? 20 : 16, r = await fetch(`/orrery/${kind}-${own ? "v2" : "v1"}.bin`, { signal });
      if (!r.ok || !r.body) return;
      const raw = await new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
      const [look, form] = own ? await Promise.all(["look", "form"].map((k) => picture(`/orrery/${kind}-v2-${k}-${kind === "heron" ? fine / 2 : fine}.webp`))) : [];
      if (signal.aborted) return;
      const [points, count, solid] = new Uint32Array(raw, 0, 3), size = new Float32Array(raw, 12, 1)[0], va = gl.createVertexArray()!;
      gl.bindVertexArray(va);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(raw, 16, points * step), gl.STATIC_DRAW);
      for (const [i, n, t, at] of [[0, 4, gl.SHORT, 0], [1, 3, gl.BYTE, 8], [2, 4, gl.UNSIGNED_BYTE, 12]] as const) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, t, true, step, at); }
      if (own) { gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 2, gl.UNSIGNED_SHORT, true, step, 16); }
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint8Array(raw, 16 + points * step, count * 2), gl.STATIC_DRAW);
      gl.bindVertexArray(null);
      have[kind] = { va, count, solid, size, born: performance.now(), look, form };
      onLoad();
    } catch { /* offline, or an old browser: the planets are there without company */ }
  };
  /** `balls`: everything round that can stand in front, as centre and radius. */
  const draw = (list: readonly One[], view: Float32Array, cam: V, balls: Float32Array, time: number) => {
    for (const o of list) if (!have[o.kind]) void want(o.kind);
    if (!list.some((o) => have[o.kind])) return;
    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(true);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    for (const { p, u } of [plain, rich]) {
      gl.useProgram(p);
      gl.uniformMatrix4fv(u.uView, false, view);
      gl.uniform3f(u.uCam, ...cam);
      gl.uniform3f(u.uHome, 0, 0, 0);
      gl.uniform4fv(u["uBall[0]"], balls);
      gl.uniform1f(u.uTime, time % 3600);
    }
    for (const o of list) {
      const g = have[o.kind];
      if (!g) continue;
      const k = looks[o.kind], [f, up, s] = o.axes, z = o.size;
      const { p, u } = g.look ? rich : plain;
      gl.useProgram(p);
      gl.bindVertexArray(g.va);
      if (g.look) {
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, g.look); gl.uniform1i(u.uLook, 0);
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, g.form!); gl.uniform1i(u.uForm, 1);
        gl.uniform1f(u.uScale, z); gl.uniform1f(u.uHigh, 0.03); gl.uniform1f(u.uCity, o.kind === "leviathan" ? 1 : 0); gl.uniform1f(u.uSkin, k.sheen > 0 ? 1 : 0); gl.uniform3f(u.uUp, ...up);
      }
      gl.uniformMatrix3fv(u.uAxes, false, [f[0] * z, f[1] * z, f[2] * z, up[0] * z, up[1] * z, up[2] * z, s[0] * z, s[1] * z, s[2] * z]);
      gl.uniform3f(u.uPos, ...o.pos);
      gl.uniform4f(u.uMove, k.move, time % 3600, o.phase ?? 0, o.amp ?? 1);
      gl.uniform1f(u.uSize, g.size);
      gl.uniform3f(u.uSun, ...o.sun);
      gl.uniform3f(u.uDark, ...k.dark); gl.uniform3f(u.uPale, ...k.pale); gl.uniform3f(u.uGlow, ...k.glow); gl.uniform3f(u.uVeil, ...k.veil);
      gl.uniform1f(u.uSheen, k.sheen);
      gl.uniform2f(u.uMark, o.kind === "shell" ? 1 : o.kind === "moth" ? 2 : 0, o.kind === "manta" ? 0.22 : 0);
      gl.uniform4f(u.uNear, ...(o.near ?? [0, 0, 0, 0] as const));
      gl.uniform1f(u.uGain, o.gain);
      gl.uniform1f(u.uKey, 1);
      gl.uniform1f(u.uFade, Math.min(1, (performance.now() - g.born) / 700) * (o.fade ?? 1));
      gl.drawElements(gl.TRIANGLES, g.solid, gl.UNSIGNED_SHORT, 0);
      if (g.count === g.solid) continue;
      // wings and exhaust let light through, so they don't hide what is behind them
      gl.depthMask(false);
      gl.drawElements(gl.TRIANGLES, g.count - g.solid, gl.UNSIGNED_SHORT, g.solid * 2);
      gl.depthMask(true);
    }
    gl.disable(gl.DEPTH_TEST);
  };
  return { want, draw };
}
