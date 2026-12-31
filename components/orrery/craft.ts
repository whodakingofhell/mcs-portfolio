/** Shaders for the painted ships and creatures: a mesh with a picture of its colour and light, and one of its slopes and heights. */
import { base } from "./shaders";

export const craftVert = `#version 300 es
precision highp float;
in vec4 a; in vec3 n; in vec4 x; in vec2 t; uniform mat4 uView; uniform mat3 uAxes; uniform vec3 uPos; uniform vec4 uMove; uniform float uSize;
uniform mat4 uSunView; out vec3 w, q, nn, m, sh; out vec2 uv; flat out float kind;
vec3 bend(vec3 p, float free){
  float s = uMove.y + uMove.z, k = uMove.w; int mode = int(uMove.x);
  if (mode == 6) { float an = free * s * .21, c = cos(an), z = sin(an); p.yz = vec2(c * p.y - z * p.z, z * p.y + c * p.z); } // the drum turns, so people inside have weight; nothing else on a ship moves by itself
  else if (mode == 2) { float e = length(p.xz); p.y += k * (.055 * e * sin(s * .42 - e * 2.6 + p.z * 1.3) + .30 * free * free * sin(s * .55 - free * 2.4 + p.z * 3.)); p.x -= k * .10 * free * free * cos(s * .47 - free * 2. + p.z * 2.); p.z += k * .12 * free * free * sin(s * .36 - free * 2.6 + p.x * 3.); } // rides on pressure: the lens tilts slowly, sheets and lines follow it late
  else if (mode == 1) { vec2 mid = vec2(.10 * cos(p.x * 2.1) - .05, .10 * sin(p.x * 1.7)); float at = p.x - 1.05 + 2.1 * fract(uMove.y * .021 + uMove.z * .16); p.yz += (p.yz - mid) * 1.1 * exp(-at * at * 260.) * smoothstep(.075, .035, length(p.yz - mid)); p.yz = mid + (p.yz - mid) * (1. + k * .085 * free * sin(s * .55 + p.x * 4.2)); p.y += k * .045 * sin(p.x * 2.4 + s * .43); p.z += k * .060 * sin(p.x * 1.9 + s * .34 + 1.); } // the vaults open and close one after the other, along a spine that hardly bends
  else if (mode == 3) { // the vault breathes: a slow wave winds down the mast, the tips come after the roots and the panes fill last
    float r = length(p.yz), w = atan(p.z, p.y), an = k * .13 * r * sin(s * .42 + p.x * 1.6 - r * 1.5), c = cos(an), z = sin(an); p.yz = vec2(c * p.y - z * p.z, z * p.y + c * p.z);
    p.x += k * r * r * .15 * sin(s * .55 - w + p.x * 2. - r * 1.4) + k * free * .035 * r * sin(s * .8 + p.x * 5. - r * 5.);
    p.yz += k * .05 * vec2(sin(s * .36 + p.x * 1.7), cos(s * .29 + p.x * 1.4)) * (.3 + max(0., -p.x)); }
  else if (mode == 4) { // the whole mass turns; every slab and every blade slides on its own, and the far end of the sheaf comes after
    float own = step(.01, free), tail = max(0., -p.x - .2), an = s * .05585 + k * (own * (1. - min(1., tail * 5.)) * .055 * sin(s * .31 + free * 41.) + tail * .16 * sin(s * .33 - tail * 2.)), c = cos(an), z = sin(an);
    p.yz *= 1. + k * own * .022 * sin(s * .43 + free * 67.); p.x += k * own * (.014 + .03 * min(1., tail * 5.)) * sin(s * .27 + free * 23.); p.yz = vec2(c * p.y - z * p.z, z * p.y + c * p.z); }
  else if (mode == 5) { // the storm organ: the sacs breathe one after the other, the reef rolls slowly, the roots follow late
    if (x.y * 255. > 2.5) p += n * k * free * .042 * (sin(s * .75 - x.z * 11.) + .35 * sin(s * 1.7 + x.z * 23.));
    float down = max(0., -p.y), late = s * .42 - down * 2.2, hang = x.y * 255. > 2.5 ? 0. : free;
    p.x += k * hang * (.055 * sin(late) + .008 * sin(late * 2.3 + p.z * 5.)); p.z += k * hang * (.05 * cos(late * .83 + 1.) + .007 * sin(late * 1.9 + p.x * 5.));
    float tall = max(0., p.y - .12); tall *= tall; p.x += k * .085 * tall * sin(s * .46 - tall * 1.6 - p.z * 1.4); p.z += k * .06 * tall * sin(s * .37 - tall * 1.3 + p.x * 1.8); // the spires lean one after another
    float a = k * .045 * sin(s * .42 + .6), b = k * .035 * sin(s * .31 + 2.); p.xy += a * vec2(-p.y, p.x); p.zy += b * vec2(-p.y, p.z); p.y += k * .02 * sin(s * .42 - p.x * 1.5);
  }
  return p;
}
void main(){
  vec3 p = a.xyz * uSize, g = normalize(n + 1e-5), t1 = normalize(abs(g.y) < .9 ? cross(g, vec3(0,1,0)) : cross(g, vec3(1,0,0))), t2 = cross(g, t1);
  vec3 o = bend(p, a.w), g2 = cross(bend(p + t1 * .004, a.w) - o, bend(p + t2 * .004, a.w) - o); if (dot(g2, g2) < 1e-14) g2 = g;
  if (dot(cross(t1, t2), g) < 0.) g2 = -g2;
  q = p; w = uPos + uAxes * o; nn = normalize(uAxes * g2); m = vec3(x.x, x.z, a.w); uv = t; kind = floor(x.y * 255. + .5); sh = (uSunView * vec4(o, 1.)).xyz * .5 + .5; gl_Position = uView * vec4(w, 1.);
}`;

export const craftFrag = `#version 300 es
precision highp float;
in vec3 w, q, nn, m, sh; in vec2 uv; flat in float kind; out vec4 o;
uniform sampler2D uLook, uForm; uniform vec3 uCam, uSun, uHome, uGlow, uVeil; uniform vec4 uBall[10], uNear; uniform float uGain, uTime, uFade, uScale, uHigh, uBurn, uSkin, uSheen, uLayer; uniform mediump sampler2DArrayShadow uShadow; uniform vec3 uUp; uniform vec4 uMove; uniform mat3 uAxes;
${base}
// the storm organ: discharges that jump from chamber to chamber along its crown. at: place on the crown. Gives their light.
vec3 storm(float at, float s){
  vec3 sum = vec3(0.);
  for (int i = 0; i < 3; i++) {
    float fi = float(i), T = s * .19 + fi / 3. + .07 * sin(s * .13 + fi * 2.1), k = floor(T), f = T - k, a = h1(vec3(k, fi, 4.)), b = h1(vec3(k + 1., fi, 4.)), go = mix(a, b, smoothstep(.02, .30, f)), wide = mix(.035, .085, smoothstep(.1, .6, f));
    float e = (.35 + smoothstep(.16, .30, f) * 1.1) * smoothstep(0., .05, f) * (1. - smoothstep(.46, 1., f)) * (1. + .35 * sin(s * 17. + fi * 2.) * exp(-abs(f - .3) * 14.));
    sum += (i == 0 ? vec3(1., .46, .14) : i == 1 ? vec3(1., .22, .17) : vec3(.95, .17, .21) * .85) * e * exp(-pow((at - go) / wide, 2.));
  }
  return 1.8 * sum;
}
vec3 ember(){ float x = 1.05 - 2.1 * fract(uTime * .021 + uMove.z * .16); return vec3(x, .10 * cos(x * 2.1) - .05, .10 * sin(x * 1.7)) - q; } // where the shepherd carries its one light
void main(){
  vec3 to = w - uCam; float far = length(to); vec3 d = to / far, v = -d; float seen = 1.;
  for (int i = 0; i < 10; i++) { vec3 c = uBall[i].xyz - uCam; float r = uBall[i].w, b = dot(c, d), e = sqrt(max(0., dot(c, c) - b * b)); if (r > 0. && b > 0. && b - sqrt(max(0., r * r - e * e)) < far) seen *= smoothstep(r * .997, r * 1.003, e); }
  if (seen < .01) discard;
  // the directions in which the picture runs over the surface
  vec3 px = dFdx(w), py = dFdy(w), N = normalize(nn); vec2 ux = dFdx(uv), uy = dFdy(uv);
  if (dot(N, v) < 0.) N = -N;
  vec3 a1 = cross(py, N), a2 = cross(N, px), T = a1 * ux.x + a2 * uy.x, B = a1 * ux.y + a2 * uy.y; float det = dot(px, a1); T /= det; B /= det; // gradients of u and v
  float lt = length(T) + 1e-9, lb = length(B) + 1e-9; vec3 Tn = T / lt, Bn = B / lb;
  vec4 look = texture(uLook, uv), form = texture(uForm, uv); vec2 sl = form.xy * 2. - 1.; sl /= sqrt(max(.04, 1. - dot(sl, sl)));
  vec3 n = normalize(N - Tn * sl.x - Bn * sl.y), albedo = pow(look.rgb, vec3(2.2)); vec2 grid = vec2(textureSize(uForm, 0)); float lod = max(0., log2(max(length(ux * grid), length(uy * grid)))), light = mix(look.a * look.a, look.a * .85, min(1., lod * .4)), ao = m.x;
  if (uMove.x == 5.) { ao *= ao; albedo *= .36; }
  // shadow that raised parts throw on their neighbours
  float up = dot(N, uSun), shade = 1.; if (up > .02) { vec2 run = vec2(dot(uSun, T), dot(uSun, B)) / up; float h = form.z; for (int i = 1; i < 8; i++) { float k = float(i) / 7. * .42; k *= k * 2.4; float over = textureLod(uForm, uv + run * k * uHigh * uScale, lod + .5).z - (h + k); shade = min(shade, 1. - smoothstep(.0, .06, over)); } shade = mix(shade, .82, smoothstep(1.5, 4., lod)); }
  vec3 rel = w - uNear.xyz; float b = dot(rel, uSun), side = length(rel - uSun * b), sun = b < 0. && uNear.w > 0. ? smoothstep(uNear.w * .94, uNear.w * 1.06, side) : 1.;
  shade = mix(uSkin > .5 ? .22 : .0, 1., shade);
  if (uLayer > -.5) { // what the ship itself puts in the dark: in space a shadow is black and its edge is sharp
    float bias = .0016 + .004 * (1. - max(0., up)), texel = 1. / float(textureSize(uShadow, 0).x), dark = 0.;
    for (int i = 0; i < 4; i++) dark += texture(uShadow, vec4(sh.xy + (vec2(i & 1, i >> 1) - .5) * texel * 1.3, uLayer, sh.z - bias));
    shade *= dark * .25;
  }
  float l = max(0., dot(n, uSun)) * smoothstep(-.05, .12, up), nv = max(.04, dot(n, v)); vec3 h = normalize(uSun + v); float nh = max(0., dot(n, h)), rough = .56 + .2 * (1. - dot(albedo, vec3(.6))), a4 = rough * rough * rough * rough, D = a4 / (3.14159 * pow(nh * nh * (a4 - 1.) + 1., 2.)), F = .07 + .93 * pow(1. - max(0., dot(h, v)), 5.);
  vec3 key = vec3(1., .94, .85) * 4.6 * sun, home = normalize(uHome - w), bounce = uNear.w > 0. ? -rel / max(length(rel), 1e-4) : vec3(0., -1., 0.); float close = uNear.w > 0. ? pow(uNear.w / max(length(rel), uNear.w), 2.) : 0.;
  vec3 col = (albedo * l + l * D * F * .22) * key * shade * mix(1., ao, .5);
  if (uSkin < .5) { col += albedo * ao * (vec3(.010, .013, .024) + vec3(1., .62, .30) * .16 * pow(max(0., dot(n, home) * .5 + .5), 2.) + mix(vec3(1.), uVeil, .6) * .42 * close * max(0., dot(n, bounce) * .6 + .4)) + pow(1. - nv, 5.) * vec3(.55, .62, .85) * .03 * ao; }
  else col += albedo * ao * (vec3(.045, .055, .10) + vec3(1., .62, .30) * .42 * pow(max(0., dot(n, home) * .5 + .5), 2.) + mix(vec3(1.), uGlow, .45) * .5 * close * max(0., dot(n, bounce) * .6 + .4));
  if (uMove.x == 5.) col = (albedo * l * 1.55 + l * D * F * .5) * key * shade * mix(1., ao, .6) + albedo * ao * (vec3(.022, .026, .05) + vec3(1., .55, .26) * .12 * pow(max(0., dot(n, home) * .5 + .5), 2.) + vec3(1., .62, .36) * .7 * close * max(0., dot(n, bounce) * .6 + .4)); // black where neither the sun nor the planet reaches
  if (uSkin > .5) col += pow(1. - nv, 4.) * vec3(.55, .62, .85) * (uMove.x == 5. ? .03 : .10) * ao;
  if (kind > 3.5) { // gas from the engine: with no air around it, it spreads at once and is almost not there
    float e = m.y, side0 = pow(abs(dot(n, v)), 1.6); o = vec4(mix(vec3(.30, .46, 1.), vec3(1., .86, .74), e * e * e) * e * e * side0 * (.16 + .5 * pow(e, 6.)) * uBurn * uGain * (.92 + .08 * sin(uTime * 47.)), 0.) * seen * uFade; return;
  }
  if (kind > 2.5 && kind < 3.5) {
    // wings, sails and bells: thin skin that glows where the sun stands behind it. The height is how thick it is.
    float thick = clamp((form.z - .1) * 1.12, 0., 1.), back = max(0., -dot(N, uSun)) * .8 + pow(max(0., dot(d, uSun)), 3.) * .7, rim = pow(1. - nv, 3.); vec3 film = .5 + .5 * cos(6.2832 * (vec3(0., .33, .67) + nv + q.z * .5 + q.y * .7)); if (uMove.x < 2.5) film *= .25; // smoked skins of the outer planets are duller
   
    col = albedo * (l * shade + back * (1.25 - .7 * thick)) * key * .72 + albedo * ao * (vec3(.10, .11, .16) + uGlow * .22 * close) + uVeil * rim * .30 + film * rim * .12 + uGlow * light * 3. * (.7 + .3 * sin(uTime * 1.7 + q.x * 6.)) + key * l * D * F * .10;
    if (uMove.x < 1.5) { vec3 e = ember(); vec3 z = normalize(d * uAxes); float b0 = dot(e, z), off = dot(e, e) - b0 * b0; col = col * (.24 + .5 * back) + (albedo + .012) * uGlow * 24. / (1. + dot(e, e) * 75.) + uGlow * step(0., b0) * (3.6 * exp(-off * 300.) + .30 * exp(-off * 26.)); } // the ember behind a smoked window
    else if (uMove.x < 2.5) col *= .30 + .70 * light + .45 * back;
    float al = clamp(thick + rim * .45 + light, 0., .97) * step(.03, form.z) * uFade;
    if (uMove.x == 5.) { // sacs full of storm: dark glass until a discharge passes
      vec3 z = storm(m.y, uTime + uMove.z); float boil = vn(q * 9. + vec3(0., -uTime * .16, uTime * .05)) * .65 + vn(q * 23. - uTime * .11) * .35, open = 1. - thick, bolt = pow(1. - abs(2. * vn(q * 13. + vec3(uTime * .21, -uTime * .5, uTime * .16) + boil * 2.5) - 1.), 14.);
      float calm = .35 + .65 * pow(.5 + .5 * sin(uTime * .5 + uMove.z - m.y * 19.), 2.), cloud = smoothstep(.22, .78, boil);
      vec3 fire = (vec3(1., .25, .09) * .20 * calm + z * (.55 + 7. * bolt) + vec3(1., .72, .5) * dot(z, vec3(1.)) * bolt * bolt * 3.) * (light * light * 3.4 + .04) * open * cloud * (.4 + 1.2 * boil);
      col = albedo * (l * shade + back * (1.25 - .7 * thick)) * key * .8 + albedo * ao * (vec3(.04, .045, .07) + .5 * close) + uVeil * rim * .25 + key * l * D * F * .2;
      al = clamp(thick * .95 + rim * .4 + .10, 0., .97); col = col * al + fire; al = max(al, min(.97, dot(fire, vec3(.5)))) * step(.03, form.z) * uFade; col /= max(al, .02); // light needs no skin to be seen
    } col = 1. - exp(-col * 1.5 * uGain); col = pow(col, vec3(1. / 2.2)); o = vec4(col * al, al) * seen; return;
  }
  if (uSkin > .5) {
    // wet skin: a tight shine, colours that turn with the view, light through the thin edges, and a pulse that runs out along the wings
    float thin = smoothstep(.25, 1., abs(q.z)), through = pow(max(0., dot(d, uSun) * .5 + .5), 2.) * thin; float a5 = .012, D2 = a5 / (3.14159 * pow(nh * nh * (a5 - 1.) + 1., 2.));
    vec3 film = .5 + .5 * cos(6.2832 * (vec3(0., .33, .67) + nv * 1.3 + q.z * .35 + form.z * 1.5)); float rim = pow(1. - nv, 2.5);
    col += key * shade * l * D2 * F * .10 * uSheen + film * uSheen * 1.25 * rim * (.10 + .55 * l * sun) * ao + albedo * (uVeil + .3) * through * 2.2 * sun + (uVeil * .8 + .15) * rim * rim * .34;
    if (uMove.x > 1.5 && uMove.x < 2.5) col = col * .34 + key * shade * l * D2 * F * .16; // black glass: almost all it shows is shine
    float run = .45 + 1.5 * pow(.5 + .5 * sin(abs(q.z) * 6. - uTime * 1.4 + q.x * 1.5), 5.);
    if (kind > .5 && kind < 1.5) { float lid = smoothstep(.965, .98, fract(uTime * .11)) * smoothstep(1., .985, fract(uTime * .11)); col = mix(col + albedo * .5 + vec3(1., .6, .15) * light * 1.6 + key * pow(nh, 400.) * 1.2, vec3(.02, .03, .05) + key * l * .02, lid); }
    else if (uMove.x == 5.) { vec3 z = storm(m.y, uTime + uMove.z - max(0., -q.y) * 1.1); float ember = .12 + .75 * pow(.5 + .5 * sin(m.y * 17. - (uTime + uMove.z) * .55 + sin(q.y * 6. + uTime * .3)), 3.); col += light * (uGlow * ember + z * 6. + dot(z, vec3(.5)) * light * 3.) + albedo * z * z * (.9 * ao + .05); } // the light sinks down the roots late
    else if (uMove.x < 1.5) { // an ember that walks through the nave and lights the vaults from inside
      vec3 e = ember(); float r2 = dot(e, e); col *= .62;
      col += (albedo + .015) * uGlow * pow(dot(n, normalize(uAxes * e)) * .5 + .5, 2.) * 26. / (1. + r2 * 60.) + uGlow * light * (.16 + 60. * exp(-e.x * e.x * 150.) + 3. * exp(-e.x * e.x * 14.)) + uGlow * exp(-r2 * 900.) * 3.;
    } else if (uMove.x < 2.5) { // lightning far below a dark surface: it slides behind the skin as you move
      vec2 deep = vec2(dot(v, T), dot(v, B)) / max(.35, dot(N, v)) * uScale * .035; float glint = texture(uLook, uv - deep).a, haze = textureLod(uLook, uv - deep * 1.6, 5.5).a, on = 0.;
      for (int i = 0; i < 3; i++) { float f = float(i), t = fract(uTime * (.071 + .013 * f) + f * .37 + uMove.z * .1), a = 2.4 + f * 1.15; vec3 c = vec3(.40 * cos(a), .0, .62 * sin(a)) - q; on += (exp(-t * 9.) + .7 * exp(-abs(t - .16) * 26.)) * exp(-dot(c, c) * 7.); }
      col += uGlow * (glint * glint * (1.1 + 9. * on) + haze * haze * (.9 + 7. * on)) * (.45 + .55 * dot(N, v));
    } else col += uGlow * light * 3.4 * run;
    col = 1. - exp(-col * 1.5 * uGain); col = pow(col, vec3(1. / 2.2)); o = vec4(col, 1.) * seen * uFade; return;
  }
  if (kind > .5 && kind < 1.5) { float l2 = light * light; col = col * .55 + (vec3(1., .20, .04) * (.02 + .22 * l2) + vec3(1., .46, .16) * .9 * l2 * l2 + vec3(.70, .84, 1.) * 8. * l2 * l2 * l2) * uBurn; } // hot metal, and the fire itself only deep in the throat
  else if (kind > 1.5) col = vec3(1., .16, .10) * (.05 + 14. * smoothstep(.06, .0, fract(uTime * .55 + dot(q, vec3(1.7, 3.1, 5.3)))));
  else col += uGlow * light * 2.6;
  col = 1. - exp(-col * 1.5 * uGain); col = pow(col, vec3(1. / 2.2)) + (h1(vec3(gl_FragCoord.xy, 3.)) - .5) / 255.; o = vec4(col, 1.) * seen * uFade;
}`;

/** The ship as its sun sees it: only depth, one layer for each ship. */
export const shadeVert = `#version 300 es
precision highp float;
in vec4 a; uniform mat4 uSunView; uniform vec4 uMove; uniform float uSize;
void main(){ vec3 p = a.xyz * uSize; if (uMove.x > 5.5) { float an = a.w * (uMove.y + uMove.z) * .21, c = cos(an), z = sin(an); p.yz = vec2(c * p.y - z * p.z, z * p.y + c * p.z); } gl_Position = uSunView * vec4(p, 1.); }`;
export const shadeFrag = `#version 300 es
precision mediump float; void main(){}`;
