/** One sky for each inner page, drawn from maths alone, so there is nothing to download. Each returns light for a point on the screen. */

const head = `#version 300 es
precision highp float;
uniform vec2 uSize; // canvas size in pixels
uniform vec3 uAt;   // where the body sits and its radius, in units of the canvas height
uniform vec2 uLook; // eased pointer, -1 to 1
uniform float uT;
uniform float uGo;  // how far down the page the reader is, 0 to 1
out vec4 o;
float h1(float n){ return fract(sin(n*127.1)*43758.5453); }
float h2(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float h3(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float n3(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f);
  return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
const mat3 M=mat3(0.,.8,.6,-.8,.36,-.48,-.6,-.48,.64);
float fbm(vec3 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*n3(p); p=M*p*2.03; a*=.5; } return s; }
float fbm3(vec3 p){ float a=.5,s=0.; for(int i=0;i<3;i++){ s+=a*n3(p); p=M*p*2.03; a*=.5; } return s; }
mat2 rot(float a){ float c=cos(a),s=sin(a); return mat2(c,-s,s,c); }
vec3 stars(vec2 p){ vec3 c=vec3(0); for(float k=0.;k<2.;k++){ float s=26.+k*30.; vec2 q=p*s+k*17.3, i=floor(q), f=fract(q)-.5; float r=h2(i);
  if(r>.86){ vec2 d=f-(vec2(h2(i+3.1),h2(i+7.7))-.5)*.7; float b=pow(h2(i+1.7),5.)*(.75+.25*sin(uT*(.5+2.*h2(i+9.))+r*90.));
    c+=b*exp(-dot(d,d)*s*7.)*mix(vec3(.72,.82,1.),vec3(1.,.86,.72),h2(i+5.)); } } return c; }
vec3 tone(vec3 c){ c=max(c,0.); c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14); return pow(clamp(c,0.,1.),vec3(1./2.2)); }
`;

const tail = `
void main(){
  vec2 p=(gl_FragCoord.xy-.5*uSize)/uSize.y;
  vec3 c=sky(p);
  float y=gl_FragCoord.y/uSize.y;
  c*=smoothstep(0.,.3,y);           // the page takes over at the foot
  c=tone(c);
  c+=(h2(gl_FragCoord.xy+fract(uT)*61.)-.5)/255.; // keeps the dark gradients from banding
  o=vec4(c,1.);
}`;

/** The Lab: a star, because everything there is an experiment that runs hot. */
const star = `
vec3 fire(float t){ vec3 c=mix(vec3(.05,.003,.006),vec3(.42,.035,.008),smoothstep(0.,.3,t)); c=mix(c,vec3(1.0,.20,.022),smoothstep(.22,.58,t)); c=mix(c,vec3(1.75,.72,.17),smoothstep(.54,.84,t)); return mix(c,vec3(2.7,1.9,1.05),smoothstep(.82,1.08,t)); }
vec3 sky(vec2 p){
  vec2 q=(p-uAt.xy)/uAt.z; float r=length(q), t=uT; vec3 c=stars(p);
  if(r<1.){
    vec3 n=vec3(q,sqrt(1.-r*r)), s=n; s.yz*=rot(-.22+uLook.y*.16); s.xz*=rot(t*.03+uLook.x*.3);
    vec3 w=vec3(fbm3(s*2.6+t*.05),fbm3(s*2.6+7.+t*.04),fbm3(s*2.6+13.-t*.05));
    float big=fbm(s*2.1+w*1.9), cell=fbm(s*26.+w*3.+vec3(0,0,t*.2)), grit=n3(s*110.+w*6.+t*.3), fil=1.-abs(2.*fbm(s*4.2+w*3.6-t*.03)-1.);
    float act=smoothstep(.50,.70,fbm3(s*1.7+4.)), spot=smoothstep(.60,.68,fbm3(s*2.6+31.)+.10*(cell-.5));
    float e=.02+.62*big+.75*(cell-.46)+.13*(grit-.5)+act*(.24+.42*pow(fil,10.))-.16*pow(1.-fil,3.); e*=1.-.85*spot;
    float mu=n.z; c=fire(max(e,0.))*(.16+.98*pow(mu,.7));
    c+=vec3(1.05,.17,.03)*pow(1.-mu,3.)*(.35+.9*cell);
  }
  float a=atan(q.y,q.x), d=max(r-1.,0.); vec2 u=q/max(r,.001);
  if(r>.97){
    float ray=fbm(vec3(u*2.4,t*.05)+vec3(0,0,-d*.8)), thin=fbm3(vec3(u*9.,d*1.6-t*.12));
    float edge=smoothstep(.97,1.01,r);
    c+=edge*vec3(1.25,.36,.10)*exp(-d*(5.2-3.2*ray))*(.18+.9*ray*thin);
    c+=edge*vec3(.42,.10,.26)*exp(-d*1.7)*.22*(.4+ray);
    // gas thrown off the edge, falling back along its own arcs
    float an=a+.10*sin(d*9.+t*.09), hot=smoothstep(.56,.80,fbm3(vec3(u*2.1,t*.018+3.))); float jet=fbm(vec3(cos(an)*13.,sin(an)*13.,d*9.-t*.16));
    c+=edge*vec3(1.7,.30,.07)*hot*pow(smoothstep(.34,.80,jet),1.6)*exp(-d*(10.-5.*hot))*2.1;
    c+=edge*vec3(1.6,.36,.10)*exp(-d*60.)*.7;
  }
  return c;
}`;

/** Design: a ringed giant seen from just above its rings. Thousands of fine lines that only work together. */
const rings = `
float band(float x){ float d=.30+.42*n3(vec3(x*9.,1.,0.))+.34*(n3(vec3(x*41.,2.,0.))-.5)+.30*(n3(vec3(x*150.,3.,0.))-.5)+.22*(n3(vec3(x*420.,5.,0.))-.5);
  d*=smoothstep(1.26,1.36,x)*(1.-smoothstep(2.6,2.7,x)); d*=1.-.94*smoothstep(1.985,2.0,x)*(1.-smoothstep(2.075,2.09,x)); d*=1.-.8*smoothstep(2.44,2.446,x)*(1.-smoothstep(2.462,2.468,x));
  return clamp(d*mix(.55,1.25,smoothstep(1.3,1.62,x)),0.,1.); }
vec3 dust(float x){ return mix(vec3(.62,.52,.62),mix(vec3(1.,.84,.66),vec3(.62,.72,.95),smoothstep(1.95,2.6,x)),smoothstep(1.3,1.7,x)); }
vec3 sky(vec2 p){
  vec3 c=stars(p); vec2 q=(p-uAt.xy)/uAt.z; q*=rot(-.24);
  float tilt=.235+uLook.y*.05; q.x+=uLook.x*.03;
  vec3 up=vec3(0.,cos(tilt),sin(tilt)), L=normalize(vec3(-.62+uLook.x*.25,.36,.52));
  float r=length(q), t=uT;
  bool hit=r<1.; vec3 n=vec3(q,hit?sqrt(1.-r*r):0.);
  vec3 body=vec3(0);
  if(hit){
    float lat=dot(n,up); vec3 e=normalize(cross(up,vec3(0,0,1))), f=cross(e,up); float lon=atan(dot(n,f),dot(n,e))+t*.035;
    vec3 s=vec3(cos(lon),lat*3.4,sin(lon)); float w=fbm3(s*vec3(1.6,2.6,1.6)+t*.012);
    float b=.5+.5*sin(lat*19.+w*3.3)*.55+.35*(fbm(vec3(cos(lon)*3.,lat*24.+w*2.4,sin(lon)*3.))-.5);
    vec3 col=mix(vec3(.10,.23,.36),vec3(.44,.66,.74),b); col=mix(col,vec3(.62,.50,.70),.34*smoothstep(.35,.95,abs(lat))); col=mix(col,vec3(.92,.86,.78),.18*pow(b,4.));
    float day=dot(n,L); float lit=smoothstep(-.10,.55,day)*max(day+.12,0.);
    float k=-dot(n,up)/dot(L,up); if(k>0.){ float x=length(n+L*k); lit*=1.-.86*band(x); }
    body=pow(col,vec3(1.55))*lit*1.25; body+=vec3(.16,.42,.78)*pow(1.-n.z,3.)*smoothstep(-.12,.5,day)*.8;
    c=mix(c,body,smoothstep(1.,.992,r));
  }
  // the ring plane
  float z=-dot(vec3(q,0.),up)/up.z; vec3 w=vec3(q,z); float x=length(w);
  if(x>1.2&&x<2.75&&!(hit&&z<n.z)){
    float px=fwidth(x), d=band(x); d=mix(d,.42*smoothstep(1.3,1.6,x),smoothstep(.004,.03,px));
    float back=dot(w,L); float miss=length(w-L*back); float sh=back<0.?smoothstep(.965,1.03,miss):1.;
    vec3 e=normalize(cross(up,vec3(0,0,1))), f=cross(e,up); float a=atan(dot(w,f),dot(w,e))+t*.14/pow(x,1.5);
    vec2 g=vec2(a*90.,x*70.), gi=floor(g); float ice=pow(h2(gi),26.)*exp(-14.*dot(fract(g)-.5,fract(g)-.5))*(.5+.5*sin(t*2.+h2(gi+4.)*60.));
    float spoke=.86+.28*fbm3(vec3(cos(a*1.)*5.,sin(a*1.)*5.,x*1.4));
    vec3 col=dust(x)*(.05+.92*d*d+.12*d)*spoke*sh*(.82+.4*smoothstep(-1.,2.5,back)); col+=ice*vec3(2.4,2.5,2.8)*sh*d;
    float al=clamp(d*1.12,0.,.96); c=mix(c,col*.95,al);
  }
  return c;
}`;

/** Notes: a comet. Things that broke, and the trail they left. */
const comet = `
vec3 sky(vec2 p){
  vec3 c=stars(p+vec2(uT*.0035,0.)); float t=uT; vec2 q=(p-uAt.xy-uLook*vec2(.012,.008))/uAt.z;
  q*=rot(-.52); // the tails run up and to the right
  float x=q.x, y=q.y;
  // gas: straight, blue, in fine threads that stream away
  float ax=max(x,0.), wid=.05+ax*.075;
  float wob=(fbm3(vec3(ax*1.5-t*.3,1.,t*.05))-.45)*.13*smoothstep(.4,3.,ax);
  float yy=(y-wob)/wid; float threads=fbm(vec3(ax*.42-t*.30,yy*5.2+wob*3.,t*.03)); threads=pow(smoothstep(.22,.86,threads),1.7);
  float ion=smoothstep(-.12,.25,x)*exp(-yy*yy*1.25)*exp(-ax*.36)*(.12+2.1*threads);
  // dust: wide, gold, bending behind it
  float bend=y+.055*ax*ax+.05*ax, dw=.08+ax*.25; float dy=bend/dw; float grain=fbm(vec3(ax*1.2-t*.12,dy*2.2,9.+t*.02));
  float str=.72+.55*sin(dy*9.+grain*6.); float dst=smoothstep(-.15,.4,x)*exp(-dy*dy*(dy>0.?3.2:.85))*exp(-ax*.42)*(.35+1.05*grain)*mix(1.,str,.35);
  c*=1.-.5*clamp(ion+dst,0.,1.);
  c+=vec3(.16,.46,1.05)*ion*.92; c+=vec3(1.02,.66,.36)*dst*.62;
  // head
  float r=length(q), a=atan(y,x); float jets=fbm3(vec3(cos(a+t*.05)*2.6,sin(a+t*.05)*2.6,r*3.-t*.35));
  c+=vec3(.42,.86,.80)*exp(-r*5.4)*(.62+.35*jets)*.72; c+=vec3(1.5,1.35,1.12)*exp(-r*r*420.)*2.; c+=vec3(.9,.95,1.)*exp(-r*15.)*.8;
  // crumbs that fall behind
  for(float k=0.;k<16.;k++){ float s=h1(k+1.), life=fract(t*(.018+.03*s)+h1(k+40.)); float lx=life*(2.6+s*2.4), ly=-.05*lx*lx-.05*lx+(h1(k+9.)-.62)*(.06+lx*.22);
    vec2 d=q-vec2(lx,ly); c+=vec3(1.3,1.,.72)*exp(-dot(d,d)*(5200.+9000.*s))*(1.-life)*smoothstep(0.,.06,life)*1.3; }
  return c;
}`;

/** Page not found: the light has gone behind something. */
const eclipse = `
vec3 sky(vec2 p){
  vec3 c=stars(p); vec2 q=(p-uAt.xy)/uAt.z; float r=length(q), t=uT; vec2 u=q/max(r,.001);
  if(r<.995) c*=0.;
  float d=max(r-1.,0.), out1=smoothstep(.992,1.004,r);
  vec2 v=u*rot(t*.006);
  float big=fbm(vec3(v*1.7,t*.02)), fine=fbm(vec3(v*11.,d*.7-t*.03)), hair=fbm3(vec3(v*34.,d*1.1-t*.05));
  float reach=mix(1.1,5.6,1.-smoothstep(.34,.66,big));
  float cor=exp(-d*reach)*(.10+.95*pow(fine,1.5))*(.62+.75*hair);
  c+=out1*mix(vec3(.72,.82,1.),vec3(1.,.93,.86),exp(-d*3.))*cor*.95;
  c+=out1*vec3(1.,.95,.9)*exp(-d*26.)*.62;
  c+=out1*vec3(1.15,.24,.30)*exp(-d*85.)*smoothstep(.45,.72,fbm3(vec3(u*7.,t*.04)))*1.5;
  // the last bead of light, which the pointer can move
  float a=.86+uLook.x*.35+.05*sin(t*.17); vec2 b=vec2(cos(a),sin(a))*1.002; vec2 e=q-b; float l=length(e), an=atan(e.y,e.x);
  float sp=pow(abs(cos(an*3.+.4)),60.)+.6*pow(abs(cos(an*2.+1.1)),90.);
  c+=vec3(1.,.96,.9)*(exp(-l*l*900.)*4.+exp(-l*15.)*.75+exp(-l*3.4)*.12+sp*exp(-l*7.)*.32)*(.93+.07*sin(t*1.3));
  return c;
}`;

/** Design work: a nebula, colour with a structure underneath. Young stars light a hollow in the dust. */
const nebula = `
float gas(vec3 s){ vec3 w=vec3(fbm3(s*1.1+3.),fbm3(s*1.1+11.),fbm3(s*1.1+23.))-.45; return fbm(s*1.5+w*1.9); }
vec3 sky(vec2 p){
  float t=uT; vec3 c=stars(p)*.8; vec2 q=(p-uAt.xy)/uAt.z; vec2 l=uLook;
  float r=length(q*vec2(.82,1.)), hollow=0.;
  vec3 through=vec3(1.); // light that still reaches us from behind each sheet
  vec3 glow=vec3(0);
  for(float k=0.;k<4.;k++){
    float z=k*.55; vec2 s=q*(1.-.07*k)+l*(.015+.02*k);
    float g=gas(vec3(s*1.15,z+t*.006)); 
    float wall=smoothstep(.12,1.05,r+(g-.45)*2.6);           // dust piles up around the hollow
    float fade=1.-smoothstep(1.2,2.5,r+(g-.5)*1.1);
    float rim=smoothstep(.34,.52,g)*(1.-smoothstep(.52,.70,g));
    float light=1./(.42+r*r*1.1);
    vec3 hot=mix(vec3(.16,.50,.62),vec3(.95,.30,.13),smoothstep(.25,.85,r+(g-.5)*.9)); hot=mix(hot,vec3(.55,.14,.34),smoothstep(.95,1.7,r));
    glow+=through*hot*(pow(rim,2.4)*1.5*wall+1.5*pow(g,3.6)*(1.-wall))*light*fade*.40;
    float dust=smoothstep(.53,.74,g)*wall*fade; through*=1.-dust*vec3(.62,.74,.84);
    if(k<1.) hollow=wall;
  }
  float fine=fbm(vec3(q*7.,t*.02)); glow*=.25+1.5*fine*fine+.35*fine; glow*=mix(1.,.55+1.1*fbm3(vec3(q*2.3+4.,1.)),.8);
  c=c*through*mix(1.,.55,hollow)+glow*.95;
  // the young stars that do the lighting
  for(float k=0.;k<9.;k++){ float a=h1(k+2.)*6.283, d=.36*pow(h1(k+20.),.8); vec2 e=q-vec2(cos(a),sin(a))*d+l*.03; float m=.35+.65*h1(k+50.); float ll=length(e);
    float sp=exp(-abs(e.x)*46.)*exp(-abs(e.y)*900.)+exp(-abs(e.y)*46.)*exp(-abs(e.x)*900.);
    c+=vec3(.74,.86,1.)*m*(exp(-ll*ll*9000.)*3.+exp(-ll*42.)*.55+sp*.7)*(.92+.08*sin(t*(.6+m)+k*4.)); }
  return c;
}`;

/** About: the Milky Way across the whole page. It turns overhead as the reader goes down, and its dust drifts. */
const river = `
float dense(vec2 p, float s, float b){ vec2 q=p*s, i=floor(q), f=fract(q)-.5; float r=h2(i); if(r<1.-b) return 0.; vec2 d=f-(vec2(h2(i+3.1),h2(i+7.7))-.5)*.6; return exp(-dot(d,d)*26.)*pow(h2(i+1.7),3.)*(.8+.2*sin(uT*(.4+2.*r)+r*400.)); }
vec3 sky(vec2 p){
  float t=uT; vec2 q=(p+uLook*vec2(.018,.012))*rot(uAt.x-uGo*1.15); q.x+=uGo*1.5-.55; q.y+=uAt.y*sin(uGo*5.);
  float to=exp(-pow((q.x-.15)/.95,2.)), h=q.y+.10*(fbm3(vec3(q*1.7,3.))-.45); // to: 1 at the bright middle of the galaxy
  float w=uAt.z*(.62+.75*to), band=exp(-h*h/(w*w));
  vec3 e=vec3(q*vec2(2.6,3.4),t*.008); vec3 g=vec3(fbm3(e*1.3),fbm3(e*1.3+11.),0.)-.45;
  float fil=1.-abs(2.*fbm(e*1.5+g*1.5)-.98), fine=1.-abs(2.*fbm3(e*5.2+g*3.+5.)-.98);
  float lane=smoothstep(.40,.56,fbm(e*1.15+g*1.8+20.+vec3(t*.004,0.,0.)))*exp(-pow((h+.015)/(w*.62),2.));
  float grit=smoothstep(.45,.75,fbm3(e*9.+7.));
  vec3 col=mix(vec3(.16,.27,.66),mix(vec3(.60,.24,.56),vec3(1.,.56,.38),smoothstep(.55,1.,to)),smoothstep(.12,.62,to));
  vec3 c=col*band*(.07+.42*to*band+1.05*pow(fil,4.)*(.35+.9*pow(fine,3.)))*(.45+.75*to)*(.75+.5*grit);
  c+=vec3(.95,.16,.42)*pow(max(0.,fbm3(e*2.3+40.)-.56),1.2)*band*2.2*fine;
  c+=vec3(.05,.30,.44)*pow(max(0.,fbm3(e*1.2+70.)-.50),1.4)*exp(-h*h*5.)*1.3;
  c*=(1.-.93*lane)*.21; c*=mix(vec3(1.),vec3(1.08,.86,.80),to); // dim: the words of the page stand on it
  float open=1.-.8*lane; c+=stars(p)*open*.9;
  c+=(dense(p,120.,.10+.45*band)*.5+dense(p+3.,210.,.05+.45*band)*.34)*open*mix(vec3(.75,.84,1.),vec3(1.,.88,.72),to)*(.25+band);
  return c;
}`;

const wrap = (s: string) => head + s + tail;
/** For a sky that stays behind a whole page: no dark foot. */
const wrapWhole = (s: string) => head + s + tail.replace(/ *c\*=smoothstep.*\n/, "");
export const skies = { river: wrapWhole(river), star: wrap(star), rings: wrap(rings), comet: wrap(comet), eclipse: wrap(eclipse), nebula: wrap(nebula) } as const;
export type SkyKind = keyof typeof skies;
export const vertex = `#version 300 es
void main(){ vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.); gl_Position=vec4(p,0.,1.); }`;

/** Where each body sits: across and up from the middle, and its radius, in canvas heights. The first is for wide screens, the second for tall ones. */
export const place: Record<SkyKind, readonly [(aspect: number) => [number, number, number], (aspect: number) => [number, number, number]]> = {
  // for the river: its angle, its sway and its width
  river: [() => [-0.5, 0.05, 0.2], () => [-1.05, 0.05, 0.115]],
  star: [(a) => [a * 0.24, 0.06, 0.34], (a) => [a * 0.2, 0.2, a * 0.42]],
  rings: [(a) => [a * 0.22, 0.1, 0.25], (a) => [a * 0.14, 0.22, a * 0.25]],
  comet: [(a) => [a * 0.06, 0.0, 0.34], (a) => [-a * 0.2, 0.1, a * 0.5]],
  eclipse: [(a) => [a * 0.24, 0.08, 0.26], (a) => [a * 0.08, 0.2, a * 0.33]],
  nebula: [(a) => [a * 0.2, 0.06, 0.4], (a) => [a * 0.1, 0.2, a * 0.5]],
};
