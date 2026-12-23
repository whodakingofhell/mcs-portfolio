/** Shaders for the painted ships and creatures: a mesh with a picture of its colour and light, and one of its slopes and heights. */
import { base } from "./shaders";

export const craftVert = `#version 300 es
precision highp float;
in vec4 a; in vec3 n; in vec4 x; in vec2 t; uniform mat4 uView; uniform mat3 uAxes; uniform vec3 uPos; uniform vec4 uMove; uniform float uSize;
out vec3 w, q, nn, m; out vec2 uv; flat out float kind;
vec3 bend(vec3 p, float free){
  float s = uMove.y + uMove.z, k = uMove.w; int mode = int(uMove.x);
  if (mode == 6) { // the great ship breathes: a slow wave lifts and lowers its columns
    p.y += k * free * .022 * sin(p.x * 5.2 - s * .55) + k * .010 * sin(p.x * 1.7 + s * .3); p.z += k * free * .006 * sin(p.x * 9. + s * .4);
  }
  else if (mode == 7) { float beat = s * 1.7 - free * 1.5 + p.x * 1.6; p.y += k * free * .16 * sin(beat); p.x -= k * free * .07 * cos(beat); }
  else if (mode == 2) { float e = abs(p.z), tail = max(0., -p.x - .3); p.y += k * (.36 * pow(e, 1.6) * sin(s * 1.0 - e * 1.8) - .035 * sin(s) + tail * .20 * sin(s + p.x * 3.4)); p.x -= k * .05 * e * cos(s - e * 1.8); p.z += tail * .16 * sin(s * .7 + p.x * 2.6); p.y += k * .035 * smoothstep(.25, .6, p.x) * sin(s * 1.6 + p.z * 9.); }
  else if (mode == 1) { float d = (1. - p.x) * .5; p.z += k * .17 * sin(p.x * 4.6 + s * 1.3) * (.12 + d); p.y += k * .12 * sin(p.x * 3.1 + s * .95 + 1.) * (.10 + d); }
  else if (mode == 3) { float e = abs(p.z), wing = smoothstep(.04, .14, e) * smoothstep(-1.15, -.2, p.x), an = k * sign(p.z) * wing * (.26 + .50 * sin(s * 1.7 - e * .9 + p.x * .9)); float c = cos(an), z = sin(an); p.yz = vec2(c * p.y + z * p.z, c * p.z - z * p.y); p.y -= k * .05 * sin(s * 1.7); float trail = max(0., -p.x - .45); p.y += k * trail * .22 * sin(s * 1.7 + p.x * 4.); p.z += k * trail * .10 * sin(s * 1.1 + p.x * 5.) * sign(p.z); }
  else if (mode == 4) p += k * free * free * vec3(.05 * sin(s * 1.1 + p.z * 9.), .10 * sin(s * 1.3 + p.z * 14. + free * 3.), .09 * cos(s * .9 + p.y * 12. + free * 3.));
  else if (mode == 5) { float down = max(0., .30 - p.y), beat = sin(s * 1.5 - down * 1.4), rim = smoothstep(.66, .22, p.y) * exp(-down * .8); p.xz *= 1. - k * .15 * rim * beat; p.y += k * .035 * beat; p.x += k * .11 * down * sin(p.y * 4.2 + s * .9); p.z += k * .11 * down * cos(p.y * 3.6 + s * .75); }
  return p;
}
void main(){
  vec3 p = a.xyz * uSize, g = normalize(n + 1e-5), t1 = normalize(abs(g.y) < .9 ? cross(g, vec3(0,1,0)) : cross(g, vec3(1,0,0))), t2 = cross(g, t1);
  vec3 o = bend(p, a.w), g2 = cross(bend(p + t1 * .004, a.w) - o, bend(p + t2 * .004, a.w) - o); if (dot(g2, g2) < 1e-14) g2 = g;
  if (dot(cross(t1, t2), g) < 0.) g2 = -g2;
  q = p; w = uPos + uAxes * o; nn = normalize(uAxes * g2); m = vec3(x.x, x.z, a.w); uv = t; kind = floor(x.y * 255. + .5); gl_Position = uView * vec4(w, 1.);
}`;

export const craftFrag = `#version 300 es
precision highp float;
in vec3 w, q, nn, m; in vec2 uv; flat in float kind; out vec4 o;
uniform sampler2D uLook, uForm; uniform vec3 uCam, uSun, uHome, uGlow, uVeil; uniform vec4 uBall[9], uNear; uniform float uGain, uTime, uFade, uScale, uHigh, uCity, uSkin, uSheen; uniform vec3 uUp;
${base}
void main(){
  vec3 to = w - uCam; float far = length(to); vec3 d = to / far, v = -d; float seen = 1.;
  for (int i = 0; i < 9; i++) { vec3 c = uBall[i].xyz - uCam; float r = uBall[i].w, b = dot(c, d), e = sqrt(max(0., dot(c, c) - b * b)); if (r > 0. && b > 0. && b - sqrt(max(0., r * r - e * e)) < far) seen *= smoothstep(r * .997, r * 1.003, e); }
  if (seen < .01) discard;
  // the directions in which the picture runs over the surface
  vec3 px = dFdx(w), py = dFdy(w), N = normalize(nn); vec2 ux = dFdx(uv), uy = dFdy(uv);
  if (dot(N, v) < 0.) N = -N;
  vec3 a1 = cross(py, N), a2 = cross(N, px), T = a1 * ux.x + a2 * uy.x, B = a1 * ux.y + a2 * uy.y; float det = dot(px, a1); T /= det; B /= det; // gradients of u and v
  float lt = length(T) + 1e-9, lb = length(B) + 1e-9; vec3 Tn = T / lt, Bn = B / lb;
  vec4 look = texture(uLook, uv), form = texture(uForm, uv); vec2 sl = form.xy * 2. - 1.; sl /= sqrt(max(.04, 1. - dot(sl, sl)));
  vec3 n = normalize(N - Tn * sl.x - Bn * sl.y), albedo = pow(look.rgb, vec3(2.2)); vec2 grid = vec2(textureSize(uForm, 0)); float lod = max(0., log2(max(length(ux * grid), length(uy * grid)))), light = mix(look.a * look.a, look.a * .85, min(1., lod * .4)), ao = m.x;
  // shadow that raised parts throw on their neighbours
  float up = dot(N, uSun), shade = 1.; if (up > .02) { vec2 run = vec2(dot(uSun, T), dot(uSun, B)) / up; float h = form.z; for (int i = 1; i < 8; i++) { float k = float(i) / 7. * .42; k *= k * 2.4; float over = textureLod(uForm, uv + run * k * uHigh * uScale, lod + .5).z - (h + k); shade = min(shade, 1. - smoothstep(.0, .06, over)); } shade = mix(shade, .82, smoothstep(1.5, 4., lod)); }
  vec3 rel = w - uNear.xyz; float b = dot(rel, uSun), side = length(rel - uSun * b), sun = b < 0. && uNear.w > 0. ? smoothstep(uNear.w * .94, uNear.w * 1.06, side) : 1.;
  shade = mix(.22, 1., shade);
  float l = max(0., dot(n, uSun)) * smoothstep(-.05, .12, up), nv = max(.04, dot(n, v)); vec3 h = normalize(uSun + v); float nh = max(0., dot(n, h)), rough = .56 + .2 * (1. - dot(albedo, vec3(.6))), a4 = rough * rough * rough * rough, D = a4 / (3.14159 * pow(nh * nh * (a4 - 1.) + 1., 2.)), F = .07 + .93 * pow(1. - max(0., dot(h, v)), 5.);
  vec3 key = vec3(1., .94, .85) * 4.6 * sun, home = normalize(uHome - w), bounce = uNear.w > 0. ? -rel / max(length(rel), 1e-4) : vec3(0., -1., 0.); float close = uNear.w > 0. ? pow(uNear.w / max(length(rel), uNear.w), 2.) : 0.;
  vec3 col = (albedo * l + l * D * F * .22) * key * shade * mix(1., ao, .5);
  col += albedo * ao * (vec3(.045, .055, .10) + vec3(1., .62, .30) * .42 * pow(max(0., dot(n, home) * .5 + .5), 2.) + mix(vec3(1.), uGlow, .45) * .5 * close * max(0., dot(n, bounce) * .6 + .4));
  col += pow(1. - nv, 4.) * vec3(.55, .62, .85) * .10 * ao;
  col += albedo * uGlow * uCity * 5. * exp(-abs(q.z) * 17.) * (1. - abs(dot(N, uUp))) * smoothstep(.42, .0, abs(q.y - .02)) * (.6 + .4 * ao); // the city shines between the columns
  if (kind > 2.5 && kind < 3.5) {
    // wings, sails and bells: thin skin that glows where the sun stands behind it. The height is how thick it is.
    float thick = clamp((form.z - .1) * 1.12, 0., 1.), back = max(0., -dot(N, uSun)) * .8 + pow(max(0., dot(d, uSun)), 3.) * .7, rim = pow(1. - nv, 3.); vec3 film = .5 + .5 * cos(6.2832 * (vec3(0., .33, .67) + nv + q.z * .5 + q.y * .7));
    col = albedo * (l * shade + back * (1.25 - .7 * thick)) * key * .72 + albedo * ao * (vec3(.10, .11, .16) + uGlow * .22 * close) + uVeil * rim * .30 + film * rim * .12 + uGlow * light * 3. * (.7 + .3 * sin(uTime * 1.7 + q.x * 6.)) + key * l * D * F * .10;
    float al = clamp(thick + rim * .45 + light, 0., .97) * step(.03, form.z) * uFade; col = 1. - exp(-col * 1.5 * uGain); col = pow(col, vec3(1. / 2.2)); o = vec4(col * al, al) * seen; return;
  }
  if (uSkin > .5) {
    // wet skin: a tight shine, colours that turn with the view, light through the thin edges, and a pulse that runs out along the wings
    float thin = smoothstep(.25, 1., abs(q.z)), through = pow(max(0., dot(d, uSun) * .5 + .5), 2.) * thin; float a5 = .012, D2 = a5 / (3.14159 * pow(nh * nh * (a5 - 1.) + 1., 2.));
    vec3 film = .5 + .5 * cos(6.2832 * (vec3(0., .33, .67) + nv * 1.3 + q.z * .35 + form.z * 1.5)); float rim = pow(1. - nv, 2.5);
    col += key * shade * l * D2 * F * .10 * uSheen + film * uSheen * 1.25 * rim * (.10 + .55 * l * sun) * ao + albedo * (uVeil + .3) * through * 2.2 * sun + (uVeil * .8 + .15) * rim * rim * .34;
    float run = .45 + 1.5 * pow(.5 + .5 * sin(abs(q.z) * 6. - uTime * 1.4 + q.x * 1.5), 5.);
    if (kind > .5 && kind < 1.5) { float lid = smoothstep(.965, .98, fract(uTime * .11)) * smoothstep(1., .985, fract(uTime * .11)); col = mix(col + albedo * .5 + vec3(1., .6, .15) * light * 1.6 + key * pow(nh, 400.) * 1.2, vec3(.02, .03, .05) + key * l * .02, lid); }
    else col += uGlow * light * 3.4 * run;
    col = 1. - exp(-col * 1.5 * uGain); col = pow(col, vec3(1. / 2.2)); o = vec4(col, 1.) * seen * uFade; return;
  }
  float beat = .80 + .20 * sin(uTime * .9 - q.x * 5.) + .35 * pow(.5 + .5 * sin(q.x * 7. + uTime * 1.3), 12.); col += uGlow * light * 5.5 * beat;
  col = 1. - exp(-col * 1.5 * uGain); col = pow(col, vec3(1. / 2.2)) + (h1(vec3(gl_FragCoord.xy, 3.)) - .5) / 255.; o = vec4(col, 1.) * seen * uFade;
}`;
