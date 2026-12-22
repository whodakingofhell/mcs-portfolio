/** Shaders for the opening shot (GLSL ES 3.00). */
const COMMON = `#version 300 es
precision highp float;
uniform mat4 uView, uProj;
uniform float uTime, uGain, uStars, uPx, uWell;
uniform vec2 uLamp;              // orbiting glow, in the disc plane
const float TAU = 6.2831853;

const float FALL = .03;                                         // how fast matter drifts inward
// Every particle spirals in from its own outer edge, then starts again. x: radius, y: brightness (0 at both ends).
vec2 infall(float phase, float edge){
  float R = 1.1 + 6.2*pow(edge, 1.5), u = fract(phase - uTime*FALL/R);
  return vec2(u*R, smoothstep(0., .04, u)*smoothstep(1., .86, u));
}
// Angle for an orbit whose speed is .34/(r + .45) while r shrinks at FALL. Exact, so nothing drifts or jumps.
float orbit(float a0, float r){ return a0 + .34/FALL*log(r + .45); }

// Arms are a density wave: a fixed pattern that brightens whatever passes through it,
// so the spiral never winds itself up however long the page stays open.
float arms(float r, float a){
  float ph = a + log(r)*2.7 - uTime*.035;
  float two = pow(.5 + .5*cos(ph*2.), 5.);
  float four = pow(.5 + .5*cos(ph*4. + 1.1), 7.);
  return two*1.25 + four*.4;
}
// The fall: the middle of the disc sinks into a well, steeper towards the centre.
float well(float r){ return uWell*.52/(r + .20)*exp(-r*.5); }
float wall(float r){ return 1. + uWell*2.4*exp(-r*1.7); }           // matter crowds and brightens on its way down
vec3 place(float r, float a, float y){ float w = r + .015 + .13*uWell*exp(-r*2.); return vec3(cos(a)*w, y*(1. - .8*uWell) - well(r), sin(a)*w); }
// Milky Way colours, the same families as the numbers in the introduction (lib/milkyWay.ts): gold core, blue arms, violet rim, and rose knots of gas along the arms.
vec3 tint(float r, float h, float arm){
  vec3 c = mix(vec3(1., .74, .38), vec3(1., .48, .46), smoothstep(.15, 1.1, r));
  c = mix(c, vec3(.30, .58, 1.), smoothstep(.7, 2.2, r));
  c = mix(c, vec3(.55, .36, 1.), smoothstep(2.8, 5.6, r));
  c = mix(c, vec3(1., .27, .55), step(.80, h)*smoothstep(.25, .9, arm)*smoothstep(.5, 1.3, r));
  return mix(c, vec3(1.), .30*step(.55, fract(h*7.3)))*1.7;             // some stars stay nearly white, as in the sky
}
float lamp(vec3 p){ vec2 d = p.xz - uLamp; return exp(-dot(d,d)*2.6); }
`;
export const DUST_V = COMMON + `
layout(location=0) in vec4 aSeed;
out float vA;
out vec3 vC;
float hash(float n){ return fract(sin(n*91.345)*47453.5453); }
void main(){
  vec3 p; float b, s, gain = uGain;
  if(aSeed.w > .985){                                           // distant field stars
    float a = aSeed.x*TAU, z = aSeed.y*2. - 1.;
    if(aSeed.z > .4) z = z*z*z*.45 + .5*sin(a + 1.);              // more than half sit in a band across the sky
    float q = sqrt(1. - z*z);
    p = vec3(cos(a)*q, z, sin(a)*q)*(14. + aSeed.z*8.);
    gain = uStars; b = .25 + .5*hash(aSeed.x); s = 5. + 13.*pow(hash(aSeed.z), 5.);
    float w = hash(aSeed.y*3.3); vC = mix(vec3(1.), w > .6 ? vec3(.66, .80, 1.) : vec3(1., .84, .66), step(.3, abs(w - .5))*.8);
  } else {
    float h = hash(aSeed.w);
    vec2 q = infall(aSeed.x, hash(aSeed.w + 3.7));
    float r = q.x, a = orbit(aSeed.y*TAU, r), g = aSeed.z*2. - 1.;
    float thick = .04 + .34*exp(-r*2.6);                          // thin disc, round bulge
    p = place(r, a, g*abs(g)*thick);
    float arm = arms(r, a + (h - .5)*.5);
    vC = tint(r, h, arm);
    b = .07 + arm*.72 + exp(-r*2.2)*.75 + lamp(p)*.5;
    b *= .35 + .65*h; b *= q.y*smoothstep(7., 3.2, r)*wall(r);
    s = (1.3 + 4.2*h*h*h*h + arm*.8)*(1. - .42*uWell);
  }
  vec4 v = uView*vec4(p, 1.);
  gl_Position = uProj*v;
  float d = max(-v.z, .05);
  float px = s*uPx/d;
  vA = b*gain*min(1., px*px)*smoothstep(.05, .5, d);           // sub-pixel stars dim instead of flickering
  gl_PointSize = clamp(px, 1., 2.6*uPx);
}`;
/** The same stars, able to leave home for a place in a word. aTo: x and y in CSS pixels from the middle, 1 when it has a place, its turn. */
export const WORD_V = DUST_V.replace("out float vA;", "layout(location=1) in vec4 aTo; uniform vec2 uCss, uMouse; uniform float uK, uDot;\nout float vA;").replace(/}\s*$/, `
  float k = clamp(uK*1.55 - aTo.w*.55, 0., 1.); k = k*k*(3. - 2.*k)*aTo.z;
  if(k > 0.){
    float an = (1. - k)*1.1, c = cos(an), n = sin(an), w = max(gl_Position.w, .3);
    vec2 to = mat2(c, n, -n, c)*aTo.xy;                           // the word winds up the way the galaxy turns
    vec2 at = mix(gl_Position.xy/w*uCss*.5, to, k);
    float h = hash(aSeed.w*3.1 + aSeed.x), h2 = hash(aSeed.y + aSeed.z*7.);
    at += k*vec2(sin(uTime*.9 + h*40.), cos(uTime*1.1 + h2*40.))*.45;
    vec2 e = at - uMouse; float l = length(e) + .01;
    at += e/l*k*30.*exp(-l*l/3600.);                              // they part around the pointer
    float front = smoothstep(.2, .6, gl_Position.w), big = step(.965, h);
    gl_Position = vec4(at/(uCss*.5), 0., 1.);
    vC = mix(vC, mix(vec3(1.), vC, .45), k);                      // a greeting reads near white, still touched by its colour
    vA = mix(vA*front, (.66 + .34*h2)*(.86 + .14*sin(uTime*(1.5 + 3.*h) + h2*40.)) + big*.5, k);
    gl_PointSize = mix(gl_PointSize, uDot*(1. + .35*h2 + big*1.3), k);
  }
}`);
export const DUST_F = `#version 300 es
precision highp float;
in float vA; in vec3 vC; out vec4 o;
void main(){ vec2 c = gl_PointCoord - .5; float k = smoothstep(.5, .12, length(c)); o = vec4(vC*vA*k, 1.); }`;
export const STREAK_V = COMMON + `
layout(location=0) in vec4 aSeed;
out float vA;
out vec3 vC;
const float SEG = 15.;
void main(){
  float k = float(gl_VertexID)/SEG;
  vec2 q = infall(aSeed.x, fract(aSeed.w*57.31));
  float r = q.x;
  float len = mix(.16, 1.25, aSeed.z*aSeed.z);
  float a = orbit(aSeed.y*TAU, r) + k*len;                // the tail trails behind the head
  vec3 p = place(r, a, (aSeed.w - .5)*.09);
  float b = .09 + arms(r, a)*.42 + lamp(p)*.3 + exp(-r*2.2)*.34;
  vC = tint(r, fract(aSeed.x*31.7), arms(r, a));
  vec4 v = uView*vec4(p, 1.);
  gl_Position = uProj*v;
  vA = b*q.y*wall(r)*(1. + uWell*1.5*exp(-r*.8))*uGain*pow(1. - k, 1.4)*smoothstep(0., .06, k + .02)*smoothstep(7., 3.4, r)*smoothstep(.04, .4, -v.z);
}`;
export const STREAK_F = `#version 300 es
precision highp float;
in float vA; in vec3 vC; out vec4 o; void main(){ o = vec4(vC*vA, 1.); }`;
export const GLOW_V = `#version 300 es
void main(){ vec2 p = vec2((gl_VertexID<<1)&2, gl_VertexID&2); gl_Position = vec4(p*2. - 1., 0., 1.); }`;
export const GLOW_F = `#version 300 es
precision highp float;
uniform vec2 uRes, uCore; uniform float uGlow, uSquash, uGain, uDusk, uSize, uWarp, uRush, uFlash;
out vec4 o;
float n(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)))*43758.5453); }
void main(){
  vec2 d = (gl_FragCoord.xy - uCore)/uRes.y; d.y /= uSquash;
  float l = length(d)/uSize;
  vec3 g = uGlow*(.80*exp(-l*l*700.)*vec3(1., .97, .90) + .42*exp(-l*15.)*vec3(1.08, .84, .56) + .11*exp(-l*3.4)*vec3(1.05, .60, .72));
  vec3 dusk = vec3(.135,.172,.205)*uDusk*pow(smoothstep(.62, -.05, gl_FragCoord.y/uRes.y), 1.25);
  // Stars smear into thin light trails while the camera rushes from the core to Earth.
  vec3 w = vec3(0.);
  if(uWarp > 0.){
    vec2 e = (gl_FragCoord.xy - .5*uRes)/uRes.y; float rad = length(e), th = atan(e.y, e.x)/6.2831853 + .5;
    for(int i = 0; i < 3; i++){
      float N = 150. + 90.*float(i), id = floor(th*N), h1 = n(vec2(id, 3. + float(i))), h2 = n(vec2(id, 9. + float(i)));
      float across = abs(fract(th*N) - .2 - .6*h2)*rad*6.2831853/N*uRes.y;       // distance to the ray in pixels
      float z = fract(h1*7. - uRush*(.6 + h2)), at = .05/(z + .035), len = at*(.10 + .55*uWarp);
      float along = (rad - at)/len;
      w += mix(vec3(.55, .76, 1.), h2 > .8 ? vec3(1., .55, .74) : vec3(1., .86, .64), step(.6, h2))*step(.45, h1)*smoothstep(1.3, .3, across)*smoothstep(0., .12, along)*smoothstep(1., .2, along)*(1. - z)*(.35 + .65*h2);
    }
  }
  // Through the light at the core: a burst of rays that leaves the corners black, never a grey wash over the picture.
  float burst = 0., bl = 0.;
  if(uFlash > 0.){
    vec2 fd = (gl_FragCoord.xy - uCore)/min(uRes.x*1.3, uRes.y); float fl = length(fd), ray = 0.; bl = fl;
    for(float i = 0.; i < 3.; i++){                                            // uneven spokes, long and short, that thin out with distance
      float k = floor(26.*exp2(i*1.3)), a = (atan(fd.y, fd.x)/6.2831853 + .5)*k, f = fract(a), c0 = n(vec2(mod(floor(a), k), i + 3.)), c1 = n(vec2(mod(floor(a) + 1., k), i + 3.));
      ray += mix(c0, c1, f*f*(3. - 2.*f))*.4;
    }
    burst = uFlash*(.85*exp(-fl*fl*46.) + .30*exp(-fl*4.2) + .75*pow(ray, 3.)*exp(-fl*2.6)*smoothstep(0., .16, fl));
    burst /= 1. + burst*.35;
  }
  o = vec4(dusk + burst*mix(vec3(1.05, .93, .74), mix(vec3(1., .56, .70), vec3(.48, .70, 1.15), smoothstep(.25, .7, bl)), smoothstep(.06, .30, bl)) + g*uGain + w*uWarp + (n(gl_FragCoord.xy) - .5)/200., 0.);  // noise hides 8-bit banding
}`;
// Earth is ray-traced, so its edge stays sharp at any size. The same pass closes the cloud deck at the end.
export const EARTH_F = `#version 300 es
precision highp float;
uniform vec2 uRes; uniform float uF, uClose, uTime, uReady, uTexW;
uniform vec3 uC, uSun, uLand; uniform mat3 uRot; uniform sampler2D uMap, uRegion; uniform vec4 uBox; uniform float uNear, uPing;
out vec4 o;
float h3(vec3 p){ p = fract(p*.3183099 + .1); p *= 17.; return fract(p.x*p.y*p.z*(p.x + p.y + p.z)); }
float vn(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3. - 2.*f);
  return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ float a = .5, s = 0.; for(int i = 0; i < OCTAVES; i++){ s += a*vn(p); p = p*2.03 + 7.1; a *= .5; } return s; }
vec3 map(vec3 q, float lod){ return textureLod(uMap, vec2(atan(q.x, q.z)/6.2831853 + .5, .5 - asin(clamp(q.y,-1.,1.))/3.14159265), lod).rgb; }
void main(){
  vec3 rd = normalize(vec3((gl_FragCoord.xy*2. - uRes)/uRes.y/uF, -1.));
  float b = dot(rd, uC), c2 = dot(uC,uC), l = sqrt(max(c2 - b*b, 0.)), px = 2.*b/(uRes.y*uF);
  vec3 col = vec3(0.); float al = 0.;
  if(b > 0.){
    vec3 nearN = normalize(rd*b - uC);
    float lit = smoothstep(-.35, .8, dot(nearN, uSun));
    float edge = smoothstep(1. + px, 1. - px, l);
    if(l < 1.){
      float t = b - sqrt(max(1. - l*l, 0.));
      vec3 n = rd*t - uC, q = uRot*n, sl = uRot*uSun;
      float ndv = max(-dot(n, rd), .02), ndl = dot(n, uSun);
      float foot = 2.*t/(uRes.y*uF)/sqrt(ndv), lod = clamp(log2(uTexW/6.2831853*foot), 0., 7.);
      float cs = cos(uTime*.004), sn = sin(uTime*.004);
      mat3 drift = mat3(cs,0.,-sn, 0.,1.,0., sn,0.,cs);              // clouds slide over the ground
      // The clouds are a shell above the ground, so they shift against it as the camera moves.
      float hc = max(1.018*1.018 - l*l, 0.);
      vec3 qc = drift*(uRot*normalize(rd*(b - sqrt(hc)) - uC));
      vec3 m = map(q, lod);
      float ground = mix(.18, m.r, uReady), city = m.b*uReady;
      // Around the Philippines a sharper map takes over, with real mountains and sea floor.
      vec2 ll = vec2(atan(q.x, q.z), asin(clamp(q.y, -1., 1.))), uv = (ll - uBox.xy)/uBox.zw;
      vec2 e2 = smoothstep(vec2(0.), vec2(.14), uv)*smoothstep(vec2(1.), vec2(.86), uv);
      float reg = e2.x*e2.y*uNear;
      vec3 N = n; float ours = 0.;
      if(reg > 0.){
        vec3 pm = textureLod(uRegion, vec2(uv.x, 1. - uv.y), clamp(log2(float(textureSize(uRegion, 0).x)/uBox.z*foot) - .3, 0., 8.)).rgb;
        ground = mix(ground, pm.r, reg);
        // The islands of the Philippines catch the light. Cut off: Taiwan, Borneo, Sulawesi.
        vec2 d = ll*57.29578;
        ours = smoothstep(.24, .34, pm.r)*reg*smoothstep(116.6, 117., d.x)*smoothstep(127.2, 126.9, d.x)*smoothstep(4.5, 4.7, d.y)*smoothstep(21.3, 21., d.y)
          *(1. - step(d.x, 119.4)*step(d.y, 7.7));
        vec2 sl2 = (pm.gb - .5)*3.4*reg;
        vec3 east = normalize(vec3(q.z, 0., -q.x)), north = cross(q, east);
        N = transpose(uRot)*normalize(q - east*sl2.x - north*sl2.y);
      }
      float raised = dot(N, uSun), shown = ours*smoothstep(.0, 1., uNear);
      float open = exp(-pow(distance(q, uLand - vec3(0., .035, 0.))/.36, 2.))*uNear;       // the weather clears over the Philippines
      float fine = fbm(qc*34.);
      float raw = mix(fbm(qc*4.)*.8, map(qc, lod).g, uReady);
      float cloud = smoothstep(.12, .66, raw + (fine - .5)*.75*smoothstep(.03, .35, raw))*(1. - .97*open);
      float shade = mix(1., .42, smoothstep(.2, .8, mix(raw, map(normalize(drift*(q + sl*.022)), lod).g, uReady))*(1. - .8*open));
      float day = smoothstep(-.10, .32, ndl), sea = smoothstep(.27, .19, ground);
      ground *= mix(.75 + .5*fbm(q*90.), 1., max(sea, reg));          // grain, so land holds up close
      vec3 land = ground*mix(vec3(.92,.97,1.), vec3(.42,.66,1.), sea)*shade;
      vec3 hv = normalize(uSun - rd);
      land += sea*pow(max(dot(n, hv), 0.), 26.)*vec3(.16,.20,.25)*(1. - cloud);
      float relief = .74 + .75*(fine - .35);
      vec3 sky = vec3(.95,.98,1.)*relief;
      vec3 lit3 = land*1.05*day*(.16 + 1.15*max(raised, 0.));
      col = mix(lit3, sky*.98*day*(.20 + .98*max(ndl, 0.)), cloud*.96);
      col = mix(col, vec3(1.,.90,.72)*(.30 + 1.05*max(raised, 0.))*(.55 + ground), shown*.8);
      col += vec3(1.,.93,.82)*pow(city, 1.3)*1.5*(1. - day)*(1. - cloud*.8);
      // The light the whole shot follows, waiting at the landing point.
      float ld = distance(q, uLand), ring = abs(ld - uPing*.075)/.0022;
      col += vec3(1.,.90,.74)*uNear*(1.5*exp(-ld*ld*90000.) + .5*exp(-ld*60.) + .55*exp(-ring*ring)*(1. - uPing));
      float rim = pow(1. - ndv, 3.2);
      col = mix(col, vec3(.50,.68,.92)*day, rim*.75);
      col = col/(1. + col*.12);
      al = edge; col *= edge;
    }
    float halo = exp(-max(l - 1., 0.)*(26./max(1., 4.2 - length(uC))))*lit*(1. - edge);
    col += vec3(.36,.54,.82)*halo*.75; al = max(al, halo*.6);
  }
  if(uClose > 0.){                                                   // night cloud closes over the lens, then the light goes
    vec2 u = (gl_FragCoord.xy - .5*uRes)/uRes.y;
    float f = fbm(vec3(u*(4.6 - 3.4*uClose), uTime*.05 + uClose*.7));
    float w = smoothstep(0., .42, uClose*1.55 - f*1.15 - length(u)*.25*(1. - uClose));
    vec3 cl = vec3(.17,.23,.31)*(.25 + 1.3*f)*(1. - smoothstep(.45, .97, uClose));
    col = mix(col, cl, w); al = mix(al, 1., w);
  }
  o = vec4(col, al);
}`;

/**
 * The pointer: a steel dial lying on the globe at the landing point, a brass gimbal inside it, and a needle that leans towards the
 * satellite with a lamp at its head. Solid shapes, traced per pixel in the small box of screen they cover, lit by the Earth's own sun.
 * Local space: the landing point is the origin and y is straight up from the ground.
 */
export const POINTER_F = `#version 300 es
precision highp float;
uniform vec2 uRes; uniform float uF, uSize, uLock, uTime, uShow;
uniform vec3 uAt, uSun, uLean; uniform mat3 uB; // uB: rows are the local axes in view space
out vec4 o;
vec2 pick(vec2 a, vec2 b){ return a.x < b.x ? a : b; }
float torus(vec3 p, float r, float t){ return length(vec2(length(p.xz) - r, p.y)) - t; }
float band(vec3 p, float r, float w, float h, float e){ vec2 q = abs(vec2(length(p.xz) - r, p.y)) - vec2(w, h) + e; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - e; }
mat3 frame(vec3 y){ vec3 x = normalize(cross(y, vec3(.31,.17,.94))); return mat3(x, y, cross(x, y)); }
mat2 rot(float a){ float s = sin(a), c = cos(a); return mat2(c, -s, s, c); }
mat3 along; vec3 lampAt; float spin;
// x: distance, y: material. 1 steel dial, 2 brass, 3 needle, 4 lamp
vec2 map(vec3 p){
  float up = 1. - uLock, k = 1. + up*.7;
  vec3 d = p - vec3(0., .055 + up*.5, 0.); d.xz *= rot(up*2.4); d /= k;
  vec2 r = vec2(band(d, .62, .062, .026, .010)*k, 1.);
  float a = atan(d.z, d.x), s4 = floor(a/1.5707963 + .5)*1.5707963; vec3 l = d; l.xz *= rot(s4); 
  vec3 lug = abs(l - vec3(.700, 0., 0.)) - vec3(.030, .017, .030); r = pick(r, vec2((length(max(lug, 0.)) + min(max(lug.x, max(lug.y, lug.z)), 0.) - .004)*k, 2.));
  vec3 g = d - vec3(0., .15, 0.); g.xz *= rot(spin); g.xy *= rot(.36 + up); r = pick(r, vec2(band(g, .47, .010, .022, .006)*k, 2.));
  vec3 q = (p - uLean*(.02 + up*1.3))*along;                                  // needle: y runs up it
  float y = clamp(q.y, 0., 1.04), w = .004 + .030*smoothstep(0., .8, y) - .014*smoothstep(.8, 1.04, y);
  r = pick(r, vec2((length(q - vec3(0., y, 0.)) - w)*.9, 3.));
  r = pick(r, vec2(torus(q - vec3(0., .80, 0.), .036, .014), 2.));
  vec3 c = q - vec3(0., 1.20, 0.);
  r = pick(r, vec2(length(c) - .112, 4.));
  vec3 m = c; m.xz *= rot(spin*1.3); r = pick(r, vec2(torus(m.xzy, .166, .0075), 2.));
  m.xz *= rot(1.5707963); r = pick(r, vec2(torus(m.xzy, .166, .0075), 2.)); r = pick(r, vec2(torus(c, .166, .0095), 2.));
  return r;
}
vec3 normal(vec3 p){ vec2 e = vec2(.0012, -.0012); return normalize(e.xyy*map(p + e.xyy).x + e.yyx*map(p + e.yyx).x + e.yxy*map(p + e.yxy).x + e.xxx*map(p + e.xxx).x); }
float shade(vec3 p, vec3 l, float far){ float t = .02, s = 1.; for(int i = 0; i < 18; i++){ float d = map(p + l*t).x; s = min(s, 9.*d/t); t += clamp(d, .02, .16); if(s < .02 || t > far) break; } return clamp(s, 0., 1.); }
// What polished metal sees up here: black sky, a long cold panel, a warm lamp, and the bright sea below.
vec3 around(vec3 d, vec3 l, float soft){
  vec3 c = vec3(.012,.016,.022);
  c += vec3(.20,.32,.48)*smoothstep(.25, -.7, d.y);
  c += vec3(.95,1.,1.05)*1.15*smoothstep(.30 + soft, .02, abs(d.x*.8 + d.y*.55 - .52))*smoothstep(-.2, .3, d.y);
  c += vec3(.55,.68,.85)*.7*smoothstep(.20 + soft, .02, abs(d.z*.7 - d.x*.6 + .30));
  float s = max(dot(d, l), 0.); c += vec3(1.,.97,.92)*(5.*pow(s, mix(420., 60., soft*3.)) + .9*pow(s, 9.));
  return c;
}
void main(){
  vec3 rv = normalize(vec3((gl_FragCoord.xy*2. - uRes)/uRes.y/uF, -1.)), ro = uB*(-uAt)/uSize, rd = uB*rv, l = normalize(uB*uSun);
  along = frame(uLean); spin = uTime*.55; lampAt = uLean*(1.22 + (1. - uLock)*1.3);
  float px = 2./(uRes.y*uF), b = dot(ro, rd), R = 2.9, q = b*b - dot(ro, ro) + R*R;
  if(q <= 0.) discard;
  float t = max(-b - sqrt(q), 0.), end = -b + sqrt(q), near = 1e3, nt = t; vec2 m = vec2(1.);
  float G = 1./uSize, gb = dot(ro + vec3(0., G, 0.), rd), gd = gb*gb - dot(ro + vec3(0., G, 0.), ro + vec3(0., G, 0.)) + G*G, tg = gd > 0. ? -gb - sqrt(gd) : 1e5;
  end = min(end, tg);
  bool hit = false;
  // Most of the box is empty: only trace rays that pass the dial's ball or the needle's line.
  float up = 1. - uLock; vec3 mid = vec3(0., .14 + up*.5, 0.); vec3 w0 = ro - uLean*(up*1.3);
  float s0 = clamp((dot(uLean, w0) - dot(rd, uLean)*dot(rd, w0))/max(1. - dot(rd, uLean)*dot(rd, uLean), 1e-3), 0., 1.4);
  float line = length(cross(w0 - uLean*s0, rd));
  bool may = length(cross(ro - mid, rd)) < .80*(1. + up*.7) || line < .24;
  if(may) for(int i = 0; i < 72; i++){
    m = map(ro + rd*t); float r = m.x/(t*px);
    if(r < near){ near = r; nt = t; }
    if(m.x < .0006){ hit = true; break; }
    t += m.x; if(t > end) break;
  }
  vec3 col = vec3(0.); float al = 0.;
  if(tg < 1e4){                                                                 // its shadow and the lamp's light on the ground
    vec3 g = ro + rd*tg; float far = smoothstep(2.3, .9, length(g));
    if(length(g.xz) < 1.75 + up*1.2) al = .62*(1. - shade(g + vec3(0., .012, 0.), l, 2.4))*far;
    vec3 v = lampAt - g; float n = max(v.y, 0.)/length(v)/(1. + 2.2*dot(v, v));
    col += vec3(1.,.80,.52)*n*.34*far;
  }
  float cover = hit ? 1. : clamp(1. - near, 0., 1.);
  if(cover > 0.){
    vec3 p = ro + rd*(hit ? t : nt), n = normal(p), e = reflect(rd, n); float id = map(p).y, ndl = max(dot(n, l), 0.), f = pow(1. - max(-dot(n, rd), 0.), 5.);
    vec3 v = lampAt - p; float ld = dot(v, v); vec3 c;
    if(id > 3.5) c = mix(vec3(.62,.40,.20), vec3(1.75,1.55,1.28), pow(max(-dot(n, rd), 0.), 1.2));
    else {
      vec3 tint = id < 1.5 ? vec3(.30,.32,.35) : id < 2.5 ? vec3(.80,.60,.36) : vec3(.86,.89,.93);
      float soft = id < 1.5 ? .22 : .10, sh = ndl > 0. ? shade(p + n*.012, l, 1.8) : 0.;
      if(id < 1.5 && n.y > .8){                                                 // the dial's scale, cut into the steel
        float up = 1. - uLock; vec3 d = p; d.xz *= rot(up*2.4); d.xz /= 1. + up*.7;
        float a = atan(d.z, d.x)*(72./6.2831853), i = floor(a + .5), w = abs(a - i)/72.*6.2831853*.62, r = length(d.xz);
        float major = step(abs(mod(i + .5, 6.) - .5), .2), sheen = pow(abs(cos(atan(p.z, p.x) - .9)), 14.), aa = max(px*nt*1.2, .0015);
        float cut = smoothstep(.0022 + .0026*major + aa, .0022 + .0026*major - aa, w)*smoothstep(.628 - .034*major - aa, .628 - .034*major + aa, r)*smoothstep(.668 + aa, .668 - aa, r);
        float groove = smoothstep(.0035 + aa, .0035 - aa, abs(r - .578));
        tint = mix(vec3(.075,.080,.088) + sheen*vec3(.55,.57,.60), vec3(.93,.95,.98)*(.62 + .3*major), max(cut, groove*.35)); soft = .3;
        e = normalize(e + .05*sin(r*900.)*normalize(vec3(p.x, 0., p.z)));
      }
      c = tint*(around(e, l, soft)*mix(.45, 1., sh) + ndl*sh*vec3(1.,.97,.92)*.62 + .02) + f*vec3(.35,.45,.6)*.5;
      c += tint*vec3(1.,.80,.52)*(max(dot(n, normalize(v)), 0.) + .25)*.30/(.25 + ld*3.);
    }
    c = c/(1. + max(c.r, max(c.g, c.b))*.18);
    col = mix(col, c, cover); al = mix(al, 1., cover);
  }
  vec3 w = ro + rd*max(dot(lampAt - ro, rd), 0.) - lampAt; float g = length(w);   // the lamp's glow in the air
  col += vec3(1.,.86,.64)*(.34*exp(-g*9.) + .10*exp(-g*3.2))*smoothstep(1.5, .6, g);
  o = vec4(col, al)*uShow;
}`;
