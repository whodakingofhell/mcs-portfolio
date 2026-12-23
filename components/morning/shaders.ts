/** All the drawing of the last scene. Positions are device pixels from the top left. */
const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
uniform vec2 uRes; uniform float uT, uDpr;
`;
/** The bend in the sky where the ship comes out: a bulge, and the ring that runs outwards. Shared by the stars and the falling code. */
const WARP = `
uniform vec4 uWarp; uniform vec3 uRing; uniform float uUnit;
vec2 warp(vec2 P){
  vec2 d = P - uWarp.xy; float r = length(d)/uUnit;
  vec2 q = P - d*uWarp.z*exp(-r*r*5.);
  float e = length(d/vec2(.46,1.))/uUnit, w = exp(-pow((e - uRing.x)/.07, 2.))*uRing.y;
  return q - normalize(d + 1e-3)*w*uUnit*.10;
}
float ringAt(vec2 P, float wide){ vec2 d = P - uWarp.xy; float e = length(d/vec2(.46,1.))/uUnit, s = length(d/vec2(.2116,1.))/max(e*uUnit,1.); return exp(-pow((e - uRing.x)*uUnit/max(s,.5)/wide, 2.))*uRing.y; }
`;
/** The code: characters on a strict grid, read texel by texel from an atlas drawn at their exact size. */
const CODE = `
uniform sampler2D uAtlas; uniform ivec4 uCells[3]; uniform float uCount;
uint mixer(uint x){ x = x*747796405u + 2891336453u; x = ((x >> ((x >> 28u) + 4u)) ^ x)*277803737u; return (x >> 22u) ^ x; }
float rnd(ivec3 p){ return float(mixer(uint(p.x + 4096) + mixer(uint(p.y + 4096) + mixer(uint(p.z + 64)))) >> 8u)/16777216.; }
// ink of the character in a cell; "quick" cells change many times a second, the others now and then
float ink(ivec2 px, ivec2 cell, int L, float quick){
  float a = rnd(ivec3(cell, 7 + L)), rate = mix(a < .1 ? 7. : .25 + a*.5, 14., quick);
  int g = int(rnd(ivec3(cell, 100 + L*50) + ivec3(0, 0, int(floor(uT*rate + a*9.))*3))*uCount);
  return texelFetch(uAtlas, ivec2(g*uCells[L].x + px.x, uCells[L].z + px.y), 0).r;
}
`;
/** From phosphor green in the dark to gold where the sunlight has reached. */
const TINT = `
uniform vec3 uSun;
float lit(vec2 P){ return uSun.z <= 0. ? 0. : 1. - smoothstep(uSun.z*.55, uSun.z, distance(P, uSun.xy)); }
vec3 tint(float b, float s){
  vec3 g = mix(vec3(.0,.42,.17), vec3(.12,.95,.44), b), w = mix(vec3(.50,.22,.06), vec3(1.,.72,.34), b);
  return mix(g, w, s)*b;
}
`;
export const FULL_V = `#version 300 es
uniform vec4 uBox; uniform vec2 uRes;
void main(){ vec2 c = vec2(gl_VertexID & 1, gl_VertexID >> 1); vec2 p = mix(uBox.xy, uBox.zw, c)/uRes*2. - 1.; gl_Position = vec4(p.x, -p.y, 0., 1.); }`;

/** The stars of the film, bent and pulled into streaks round the point of arrival. */
export const SKY_F = `${HEAD}${WARP}
uniform sampler2D uFilm; uniform vec4 uFit; uniform vec2 uAxis; uniform float uPull, uShow; uniform vec4 uEarth; out vec4 o;
void main(){
  vec2 P = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y), d = P - uWarp.xy; float r = length(d)/uUnit;
  float w = (1. - smoothstep(.75, 1.15, r))*uShow*smoothstep(-2.*uDpr, 14.*uDpr, distance(P, uEarth.xy) - uEarth.z); if(w <= 0.) discard;
  vec2 q = warp(P), dir = normalize(uAxis + d/uUnit*vec2(.0,.35))*min(uPull*uUnit, 72.*uDpr)*exp(-r*r*2.6)*(1. - .92*uWarp.z*exp(-r*r*5.));
  vec3 c = vec3(0.);
  for(int i = 0; i < 48; i++){ float k = float(i)/47. - .5; vec3 s = textureLod(uFilm, (q + dir*k)*uFit.xy + uFit.zw, 0.).rgb; c = max(c, s*(1. - abs(k)*1.1)); }
  float near = exp(-r*r*2.6);
  c = c*(1. + uPull*3.*near*smoothstep(.05,.3,max(c.r,c.b))) ;
  c = mix(c, c*vec3(.8,.95,1.25), clamp(uPull*near*2.,0.,1.));
  o = vec4(c, 1.)*w;
}`;

export const RAIN_F = `${HEAD}${WARP}${CODE}${TINT}
uniform vec4 uEarth, uCalm; uniform float uDens, uQuiet, uFoot; out vec4 o;
vec2 layer(int L, vec2 P, float speed, float dens){
  ivec4 c = uCells[L]; ivec2 at = ivec2(floor(P)), cell = at/c.xy, px = at - cell*c.xy; float rows = uRes.y/float(c.y);
  float a = rnd(ivec3(cell.x, 1, L)), b = rnd(ivec3(cell.x, 2, L)), len = rows*mix(.16,.52,b), span = rows*1.05 + len;
  float v = floor(uT*speed*mix(.65,1.35,a) + b*span*6.) - float(cell.y), n = floor(v/span), d = v - n*span;
  float on = clamp((dens - rnd(ivec3(cell.x, int(n) + 9, L)))*14., 0., 1.); if(d >= len || on <= 0.) return vec2(0.);
  float tail = 1. - d/len, i = ink(px, cell, L, d < 2. ? 1. : 0.);
  return vec2(i*pow(tail,1.35)*mix(.55,1.,rnd(ivec3(cell, L))), d < 1. ? i : 0.)*on;
}
void main(){
  vec2 P0 = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y), P = warp(P0);
  float edge = distance(P0, uEarth.xy) - uEarth.z, sky = smoothstep(0., 3.*uDpr, edge), s = lit(P0), hit = ringAt(P0, 26.*uDpr);
  vec2 f = layer(0, P, 9., uDens*.8)*sky, m = layer(1, P, 11., uDens*.6), n = layer(2, P, 13., uDens*.26);
  // over the Earth the code is thinner, so the towns stay the light down there
  m *= mix(.5, 1., sky); n *= mix(.6, 1., sky);
  float keep = 1. + hit*1.6;
  // the headline and the words below get a quiet place
  vec2 e = abs(P0 - uCalm.xy)/uCalm.zw; keep *= 1. - uQuiet*(1. - smoothstep(.8, 1.25, max(e.x, e.y)));
  keep *= 1. - uFoot*smoothstep(.62, .78, P0.y/uRes.y);
  vec3 c = tint(f.x*.55, s) + tint(m.x*.85, s) + tint(n.x, s);
  vec3 tip = mix(vec3(.72,1.,.80), vec3(1.,.93,.78), s);
  c += tip*(f.y*.4 + m.y*.85 + n.y*1.);
  o = vec4(min(c, 1.)*keep, 0.);
}`;

/** Light: the line that opens, the flash, the streaks beside it, the ring and the wake. x runs along the way the ship flies. */
export const FX_F = `${HEAD}${WARP}
uniform vec2 uAxis; uniform vec4 uLine, uAdd; uniform vec4 uTail, uEarth; out vec4 o;
float h1(float x){ return fract(sin(x*127.1)*43758.5453); }
void main(){
  vec2 P = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y), d = P - uWarp.xy;
  vec2 q = vec2(dot(d, uAxis), dot(d, vec2(-uAxis.y, uAxis.x)));
  float px = uDpr, x = q.x/uUnit, y = abs(q.y); float over = smoothstep(0., 40.*uDpr, distance(P, uEarth.xy) - uEarth.z); vec3 c = vec3(0.);
  // ahead of the ship light is pushed to blue, behind it to red
  vec3 shift = x > 0. ? mix(vec3(1.), vec3(.42,.68,1.), clamp(x*1.6,0.,1.)) : mix(vec3(1.), vec3(1.,.34,.14), clamp(-x*1.1,0.,1.));
  float reach = 1. - smoothstep(uLine.x*.35, uLine.x, abs(x));
  c += shift*reach*uLine.y*(exp(-y*y/(px*px*.55)) + .20*exp(-y/(px*5.)) + .05*exp(-y/(px*26.)));
  // thin streaks of far stars, one to a row
  if(uAdd.x > 0.){
    float row = floor(q.y/(px*3.)), a = h1(row), b = h1(row + 91.), len = uAdd.x*mix(.15,1.,b), at = (a*2. - 1.)*1.05, k = (x - at)/max(len,.001) + .5;
    float on = step(h1(row + 7.), .34)*step(0.,k)*step(k,1.)*sin(3.1416*clamp(k,0.,1.));
    c += mix(vec3(.62,.78,1.), vec3(1.,.86,.72), h1(row + 33.))*on*over*exp(-pow((fract(q.y/(px*3.)) - .5)*2.6, 2.))*uAdd.y*exp(-pow(q.y/(uUnit*.42), 2.));
  }
  // the opening itself: a small hard star, wider along the line
  float r = length(q*vec2(.35,1.))/uUnit; c += vec3(.86,.93,1.)*uAdd.z*(.0016/(r*r + .0012) + .10*exp(-r*7.));
  c += vec3(.66,.83,1.)*(ringAt(P, 1.3*uDpr) + .16*ringAt(P, 11.*uDpr))*uAdd.w*over*(.25 + .75*pow(abs(d.y)/max(length(d),1.), 2.));
  // the wake: from the engines back along the way it came
  vec2 w = vec2(dot(P - uTail.xy, uAxis), dot(P - uTail.xy, vec2(-uAxis.y, uAxis.x)))/uUnit;
  if(w.x < 0. && uTail.z + uTail.w > 0.){
    float wy = abs(w.y), far = -w.x;
    c += mix(vec3(.55,.80,1.), vec3(.95,.45,.25), clamp(far*1.1,0.,1.))*uTail.z*exp(-far*2.2)*(.55*exp(-pow(wy/(.004 + far*.012), 2.)) + .16*exp(-pow(wy/(.03 + far*.05), 2.)));
    c += vec3(.45,.72,1.)*uTail.w*exp(-far*30.)*exp(-pow(wy/.028, 2.));
  }
  o = vec4(c, 0.);
}`;

/** A ship as a strip along its length: far too long at first, the nose already here and the tail still catching up. */
export const SHIP_V = `#version 300 es
precision highp float;
uniform vec4 uAt; uniform vec4 uForm; uniform vec2 uTurn, uRes; out vec2 vUv; out float vBack;
void main(){
  float k = float(gl_VertexID >> 1)/48., v = float(gl_VertexID & 1), back = 1. - k; vUv = vec2(k, v); vBack = back;
  // uForm: stretch, thickness, slope of its axis, height of the nose
  float len = back + uForm.x*(back*.35 + back*back), axis = uForm.w - uForm.z*back;
  vec2 p = vec2(.5 - len, uForm.w - uForm.z*len + (v - axis)*uForm.y - .5)*uAt.zw;
  p = vec2(p.x*uTurn.x - p.y*uTurn.y, p.x*uTurn.y + p.y*uTurn.x) + uAt.xy;
  gl_Position = vec4(p.x/uRes.x*2. - 1., 1. - p.y/uRes.y*2., 0., 1.);
}`;
export const SHIP_F = `#version 300 es
precision highp float;
uniform sampler2D uShip; uniform vec4 uHeat; uniform vec3 uLight; in vec2 vUv; in float vBack; out vec4 o;
void main(){
  // uHeat: pure light, glowing hull, stretch, how much is there. While it is stretched the detail runs out along its length.
  float run = clamp(uHeat.z*.5, 0., 1.); vec4 t = vec4(0.);
  for(int i = 0; i < 15; i++) t += texture(uShip, vUv + vec2((float(i) - 7.)*.0105*run*(.3 + vBack), 0.))/15.;
  float body = textureLod(uShip, vUv, 4.5).a, rim = t.a*clamp(1.3 - body*1.3, 0., 1.), lum = dot(t.rgb, vec3(.3,.6,.1));
  // light from the dawn below the edge of the Earth, and the lamps on board
  vec3 c = t.rgb*uLight + rim*vec3(.30,.42,.62)*.5*uLight.b + t.a*smoothstep(.55,.85,lum/max(t.a,.01))*vec3(1.,.88,.66)*.7;
  vec3 fast = vBack < .4 ? mix(vec3(.50,.76,1.3), vec3(1.2,1.25,1.3), vBack/.4) : mix(vec3(1.2,1.25,1.3), vec3(1.3,.32,.10), smoothstep(.5,1.,vBack));
  // the nose and the edges are hottest, the dark panels cool first
  float h = uHeat.y*(1.25 - vBack*.6)*(.12 + 2.1*lum + rim*.9);
  vec3 hot = vec3(.95,.26,.07)*smoothstep(.12,.6,h) + vec3(.45,.62,.22)*smoothstep(.35,.85,h) + vec3(.1,.35,.75)*smoothstep(.65,1.1,h);
  c += t.a*hot*(.10 + lum*1.5 + rim*.8);
  c = mix(c, t.a*fast*(1.05 + lum*1.9 + rim*.5), uHeat.x);
  t.a *= mix(1., exp(-vBack*2.6)*(1. - smoothstep(.7,1.,vBack)), run); c *= mix(1., exp(-vBack*2.2)*(1. - smoothstep(.7,1.,vBack)), run);
  o = vec4(c, t.a)*uHeat.w;
}`;

/** One letter of the headline, or one character it runs through, as a window on the code that then fills with solid light. */
export const TYPE_V = `#version 300 es
precision highp float;
layout(location=0) in vec3 aP; uniform vec4 uAt; uniform vec4 uBox; uniform float uQ, uMode; uniform vec2 uRes; out vec2 vUv;
void main(){
  vec2 c = vec2(gl_VertexID & 1, gl_VertexID >> 1), p = uMode < .5 ? uAt.xy + vec2(aP.x, -aP.y)/uQ*uAt.z : mix(uBox.xy, uBox.zw, c); vUv = c;
  gl_Position = vec4(p.x/uRes.x*2. - 1., 1. - p.y/uRes.y*2., 0., 1.);
}`;
export const TYPE_F = `${HEAD}${CODE}${TINT}
uniform sampler2D uBig; uniform vec4 uCut, uFrom, uTo, uBox; uniform float uMode, uFill, uShow, uHeadY; uniform vec2 uSpan; in vec2 vUv; out vec4 o;
void main(){
  vec2 P = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y); ivec2 at = ivec2(P), c = uCells[0].xy, cell = at/c, px = at - cell*c; float s = lit(P);
  if(uMode > 1.5){ // the drops that fall on a letter's place
    float a = rnd(ivec3(cell.x, 5, 3)), b = rnd(ivec3(cell.x, 6, 3)), d = floor((uHeadY - a*uBox.w*.22)/float(c.y)) - float(cell.y), len = mix(9.,30.,b);
    if(d < 0. || d >= len || a > .8) discard;
    float k = 1. - d/len, i = ink(px, cell, 0, d < 3. ? 1. : 0.);
    o = vec4((tint(k*k, s) + (d < 1. ? mix(vec3(.72,1.,.8), vec3(1.,.93,.78), s) : vec3(0.)))*i*uShow, 0.); return;
  }
  float a = uMode < .5 ? 1. : texture(uBig, mix(uCut.xy, uCut.zw, vUv)).r; if(a <= 0.) discard;
  float i = ink(px, cell, 0, .8);
  vec3 code = mix(vec3(.02,.24,.11), vec3(.30,.16,.05), s) + mix(vec3(.45,1.,.62), vec3(1.,.84,.55), s)*i*.95;
  vec3 solid = mix(uFrom.rgb, uTo.rgb, clamp((P.x - uSpan.x)/(uSpan.y - uSpan.x), 0., 1.));
  // the solid letter is written from the top, row by row on the grid, behind one bright row
  float row = float(cell.y*c.y) - uFill; vec3 col = row < 0. ? solid : row < float(c.y) ? vec3(1.) : code;
  o = vec4(col, 1.)*a*uShow;
}`;
