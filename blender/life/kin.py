# The species: painted skins on the same meshes as the ships (craft.py). Original designs.
# usage: python kin.py outdir [names]    Nose +x, up +y, sides z.
import numpy as np, sys, math
from craft import Craft, Skin
from build import LIGHT, SKIN, VEIL, ss, P
from scipy.ndimage import gaussian_filter as blur
rgb=lambda *q: np.array(q,np.float32)
def lay(c,m,q,k=1.): m=(m*k)[...,None].astype(np.float32); c.C=c.C*(1-m)+q*m
def scales(c,nx,ny,tilt=.6):
    """Rows of overlapping scales, the later ones on top. Gives the height of each and its number."""
    best=np.zeros((c.h,c.w),np.float32); num=np.zeros((c.h,c.w),np.float32); r=c.r.random((nx+4,ny+4)).astype(np.float32)
    for o in(0,1):
        a=c.x*nx+.5*o; b=c.y*ny+.5*o; ia,ib=np.floor(a).astype(int),np.floor(b).astype(int); u,v=a-ia-.5,(b-ib-.5)*1.05; d=np.hypot(u*1.05,v); h=np.sqrt(np.clip(1-(d/.72)**2,0,1))*(1-tilt)+tilt*np.clip(.5+u,0,1)*(d<.70); k=h>best; best=np.where(k,h,best); num=np.where(k,r[ia+1,ib+1],num)
    return best.astype(np.float32),num
def dots(c,pts,ring=True,wide=1.):
    """Lamps under the skin: x, y, radius in pixels, brightness."""
    for x,y,R,e in pts:
        s=np.s_[max(0,int(y-4*R)):int(y+4*R),max(0,int(x-4*R*wide)):int(x+4*R*wide)]; d=np.hypot((c.X[s]-x)/wide,c.Y[s]-y)/R; c.E[s]=np.maximum(c.E[s],e*(np.clip(1.25-d,0,1)*.95+.16*np.exp(-d*d*.35))); c.H[s]+=.0022*np.exp(-d**4*.4)
        if ring: c.C[s]*=(1-.5*np.exp(-((d-1.6)/.6)**2))[...,None]
def eye(M,x,y,tone=(.34,.15,.035),n=500,slit=(.17,.25)):
    E=Skin(n,n,2500,9); d=np.hypot(E.x-.5,E.y-.5)*2; an=np.arctan2(E.y-.5,E.x-.5); iris=ss(.66,.60,d); fib=.6+.4*np.sin(an*60+4*np.sin(an*7)+E.noise(40,40,3)*5); E.C=(rgb(.012,.014,.02)*(1-iris[...,None])+rgb(*tone)*(iris*fib*(.35+.9*ss(.15,.6,d)))[...,None]).astype(np.float32); q=ss(1.12,.88,np.hypot((E.x-.5)/slit[0],(E.y-.5)/slit[1])); E.C*=(1-q)[...,None]; E.E=(iris*(1-q)*.16*fib*ss(.1,.5,d)).astype(np.float32); return M.put(E,x,y)
def ball(M,at,o,ax,R,lid,skin):
    """An eye that looks along ax, with a heavy upper and a thin lower lid."""
    o=np.array(o); ax=np.array(ax,float); ax/=np.linalg.norm(ax); sx=np.cross([0,1,0],ax); sx/=np.linalg.norm(sx); sy=np.cross(ax,sx)
    M.sheet(lambda u,v:tuple(o[i]+R*(ax[i]*np.sqrt(np.maximum(0,1-np.minimum(1,((2*u-1)**2+(2*v-1)**2)*.62)))+sx[i]*(2*u-1)*.79+sy[i]*(2*v-1)*.79) for i in range(3)),14,14,at,mat=LIGHT)
    for q in(1,-1): M.tube(lambda t,q=q:tuple(o[i]+ax[i]*R*.35+R*1.15*(sx[i]*np.cos(t*P)+q*sy[i]*np.sin(t*P)*(.62 if q>0 else .8)) for i in range(3)),lambda t,q=q:R*lid*np.sin(np.clip(t,.03,.97)*P)**.5*(1.2 if q>0 else .8),14,7,skin)

def eel():
    """Lives between Saturn's rings: armoured in slate, with a sail that burns like an ember."""
    M=Craft(4096); W,H=4096,1100; c=Skin(W,H,1900,3); t=c.x; back=np.cos((c.y-.25)*2*P)                      # v .25 is the back, .75 the belly
    h,k=scales(c,190,34); big,kb=scales(c,64,9); arm=ss(.15,.75,back); c.H+=.0040*h*(1-arm)+.0115*big*arm+.0014*ss(0,.4,c.cells(60000)[0])
    n=c.noise(30,6,5); slate,deep,gold,pale=rgb(.052,.060,.080),rgb(.014,.016,.024),rgb(.36,.165,.042),rgb(.40,.33,.24)
    c.C=(slate*(1-n[...,None])+deep*n[...,None]).astype(np.float32)*(.65+.7*np.where(arm>.5,kb,k)[...,None]); lay(c,ss(.35,-.5,back),pale,.62); band=ss(.25,.8,np.sin(t*150+3*n))*ss(.75,-.1,back); lay(c,band,deep,.75); lay(c,ss(.72,.95,big)*arm,gold,.75); lay(c,ss(.58,.70,c.noise(60,14,3)),pale,.18)
    pts=[]
    for sg in(-1,1):
        for q in range(170):
            x=.055+.93*q/170; R=(11-6.5*x)*(1.35 if q%5==0 else .75); pts.append((x*W,(.25+sg*(.215+.012*np.sin(q*.7)))*H,R,1.)); 
            if q%3==0: pts.append((x*W+6,(.25+sg*.31)*H,R*.5,.7))
    dots(c,pts); lay(c,ss(.045,.0,t),deep,.5); at=M.put(c,0,0)
    S=Skin(4096,700,1900,4); t,v=S.x,S.y; ray=np.abs(((t*92+v*3.2+.25*np.sin(v*5))%1)-.5)*2; rib=ss(.22,.0,ray); fine=ss(.35,.0,np.abs(((t*92*4+v*9)%1)-.5)*2)*.35; n=S.noise(40,8,5); torn=ss(.985-.13*S.noise(130,2,3),.93-.15*S.noise(130,2,3),v)
    S.C=(rgb(.95,.26,.045)*(1-v[...,None])+rgb(.62,.085,.10)*v[...,None])*(.45+.75*n[...,None]); lay(S,rib,rgb(.10,.035,.03),.8); lay(S,ss(.75,.9,np.sin(t*60+n*5+v*6)),rgb(1.,.62,.20),.5); S.H=(.004+.024*np.clip(.30+.75*rib+fine+.35*(1-v)+.3*(n-.5),0,1)*torn).astype(np.float32); S.E=(ss(.86,.93,v)*torn*(ray<.35)*.8+.22*rib*(1-v)*.5).astype(np.float32); sa=M.put(S,0,1120,rough=0.)
    ea=eye(M,0,1840)
    rad=lambda t:(.074*ss(-.012,.085,t)**.62*(1-.90*ss(.10,1,t)**.86)+.012*np.exp(-((t-.085)/.035)**2)-.012*np.exp(-((t-.135)/.03)**2))+.0018
    M.sheet(lambda u,v:(1-2*u,-rad(u)*np.cos((v-.75)*2*P)*(1.12)*(1-.35*ss(.06,0,u)),rad(u)*np.sin((v-.75)*2*P)*(1+.25*ss(.03,.07,u)*ss(.13,.08,u))),250,25,at,c,rise=.55,mat=SKIN)
    sail=lambda u:np.sin(np.clip(u*1.0,0,1)*P)**.6*(.70+.30*np.exp(-((u-.22)/.2)**2))
    for sg in(1,): M.sheet(lambda u,v:(.83-1.74*u-.10*v*(1+u),rad(np.clip(.085+.87*u,0,1))*.96+v*.185*sail(u),.018*np.sin(u*60)*v),170,7,sa,mat=VEIL)
    M.sheet(lambda u,v:(.66-1.60*u-.07*v,-rad(np.clip(.17+.80*u,0,1))*.96-v*.095*sail(u),.012*np.sin(u*50)*v),110,4,(0,1120,4096,640),mat=VEIL)
    M.sheet(lambda u,v:(-.90-.26*u,(v-.5)*.34*np.sin(np.clip(.08+u*.92,0,1)*P)**.8*(1+.2*np.cos(v*9)),.02*np.sin(u*7+v*3)),16,11,(2600,1120,900,690),mat=VEIL)
    for sg in(-1,1):
        ball(M,ea,(.905,.026,sg*.050),(.42,.30,sg*.86),.0195,.40,(300,150,220,120))
        for q in range(4):                                                                                 # fins like hands behind the gills
            M.sheet(lambda u,v,sg=sg,q=q:(.80-.12*q-.20*u-.09*v,-.022-.05*u-.07*u*v,sg*(.055+.21*u*(1-.35*u)*(1-.16*q)-.03*v)),12,6,(500+700*q,1120,600,640),mat=VEIL)
        for q in range(5): M.tube(lambda t,sg=sg,q=q:(.985-.05*q+.17*np.sin(t*2.3)*(1-.12*q)-.26*t*t,-.018-.11*t+.035*np.sin(t*5+q),sg*(.020+.012*q+.17*np.sin(t*1.5)*(.5+.13*q))),lambda t:.0062*(1-t)**.7+.0008,20,6,(200,60,1200,120))
    for sg in(-1,1): M.tube(lambda t,sg=sg:(.93-.34*t,.050+.13*np.sin(t*1.7),sg*(.028+.085*t)),lambda t:.0135*(1-t)**.8+.001,16,8,(200,200,900,160))
    M.save('eel')

def moth():
    """Feeds on moonlight. Wings of scaled skin that let the light through, with long tails that trail behind."""
    M=Craft(4096)
    def wing(w,h,seed,hind):
        c=Skin(w,h,1700,seed); u,v=c.x,c.y; n=c.noise(9,7,5); f=c.noise(150,70,3); root,mid,edge,ink=rgb(.30,.105,.022),rgb(.40,.215,.060),rgb(.105,.022,.020),rgb(.012,.008,.012)
        c.C=(root*(1-u[...,None])+mid*u[...,None])*(.70+.55*n[...,None]); fan=ss(.05,.0,np.abs(((v*(9 if not hind else 7)+.35*np.sin(u*3+v*2)*(1-u))%1)-.5)*.42/(.35+.65*u)); cross=ss(.10,.0,c.cells(420,.8)[0]); vein=np.maximum(fan,cross*.55*ss(.12,.35,u))
        band=lambda a,b,k=.03:ss(k,0,np.abs(u+.05*np.sin(v*11)+.05*(n-.5)-a)-b); lay(c,band(.30,.012),ink,.8); lay(c,band(.34,.012),rgb(.62,.40,.17),.7); lay(c,band(.80 if not hind else .62,.02),ink,.75); lay(c,band(.845 if not hind else .665,.012),rgb(.62,.40,.17),.7); lay(c,ss(.86,.99,u) if not hind else ss(.74,1,u)*.7,edge,.85); lay(c,ss(.90,1.,v)+ss(.05,0,v),edge,.7)
        ex,ey,er=(.60,.42,.105) if not hind else (.42,.50,.085); d=np.hypot((u-ex)*w,(v-ey)*h*.95)/(er*h*1.9); a=np.arctan2(v-ey,u-ex); lay(c,ss(1.22,1.08,d),ink); lay(c,ss(1.08,.98,d)*ss(.80,1.0,np.hypot((u-ex-.022)*w,(v-ey)*h*.95)/(er*h*1.9)),rgb(.70,.42,.14)); lay(c,ss(.80,.55,d)*(.4+.6*(np.sin(a*46+f*6)>.1)),rgb(.030,.062,.095)); lay(c,vein,edge*.6,.62*1.)
        c.C*=(.72+.56*f)[...,None]; c.E=(np.exp(-((d-.0)/.10)**2)*.8).astype(np.float32); pane=ss(.45,.30,np.hypot((u-ex-.20)/.08,(v-ey)/.24)) if not hind else 0*u
        c.H=(.004+.025*np.clip(.62+.38*vein+.16*(n-.5)-.42*pane+ss(1.2,1.,d)*.3,0,1)+.0008*f).astype(np.float32); c.H*=(ss(1.,.992,v)*ss(0,.008,v)); return c
    F=M.put(wing(4090,1500,3,0),0,0,rough=.0002); B=M.put(wing(4090,1200,5,1),0,1510,rough=.0002)
    c=Skin(3000,900,1900,8); n=c.noise(12,6,4); hair=c.noise(26,220,2); c.H+=.010*hair*ss(.62,.45,c.x)+.004*hair+.006*np.abs(np.sin(c.x*70))*ss(.42,.5,c.x); c.C=(rgb(.46,.30,.14)*(1-c.x[...,None])+rgb(.20,.095,.040)*c.x[...,None])*(.45+1.0*hair[...,None]); lay(c,ss(.35,.0,np.abs(np.sin(c.x*70)))*ss(.42,.5,c.x),rgb(.03,.02,.02),.85); lay(c,ss(.10,.0,c.x),rgb(.10,.05,.03),.6); dots(c,[(c.w*(.46+.5*q/12),c.h*(.25+sg*.23),13-.6*q,1.) for q in range(12) for sg in(-1,1)]); bo=M.put(c,0,2720); ea=eye(M,3100,2720,(.10,.20,.26),500,(.0,.0) if 0 else (.05,.05))
    rad=lambda t:(.030+.062*np.exp(-((t-.27)/.12)**2)+.046*np.exp(-((t-.60)/.24)**2)+.014*np.exp(-((t-.06)/.05)**2))*np.sin(np.clip(t*1.0+.015,0,.997)*P)**.45
    M.sheet(lambda u,v:(.34-.98*u,-.02*np.sin(u*P)-.05*u*u-rad(u)*np.cos((v-.75)*2*P),rad(u)*np.sin((v-.75)*2*P)),90,19,bo,c,rise=.8,mat=SKIN)
    for sg in(-1,1):
        lead=lambda u:.17+.62*u-.52*u**2.6; trail=lambda u:lead(u)-((.34+.42*np.sin(u*2.0))*(1-u**5)**.6*(1-.42*u)+.004)
        M.sheet(lambda u,v,sg=sg:(lead(u)+(trail(u)-lead(u))*v,.035+.13*u*u+.020*np.sin(v*P)*(1-u)+.012*np.sin(v*20+u*4)*u,sg*(.035+1.0*u)),44,20,F,mat=VEIL,flip=sg>0)
        cx=lambda u:-.04-1.22*u**1.12; cz=lambda u:.05+.50*np.sin(np.clip(u*1.45,0,P/2)*1.0)*(1-.50*u**1.6)+.05*np.sin(u*9)*u; wd=lambda u:.30*np.sin(np.clip(u*1.75,0,1)*P)**.75*(u<.60)+.030+.052*np.exp(-((u-.93)/.07)**2)-.028*ss(.95,1,u)
        M.sheet(lambda u,v,sg=sg:(cx(u)+(.5-v)*wd(u)*.55,.018+.05*u*u+.010*np.sin(v*18)*(1-u)-.05*np.sin(u*8)*u,sg*np.maximum(.012,cz(u)+(.5-v)*wd(u)*-1.5)),60,14,B,mat=VEIL,flip=sg<0)
        M.tube(lambda t,sg=sg:(lead(t),.036+.13*t*t,sg*(.035+1.0*t)),lambda t:.0125*(1-t)+.0025,40,7,(200,500,2400,200))
        A=lambda t:(.32+.40*t,.02+.19*np.sin(t*1.8),.02+.26*t*t)
        M.tube(lambda t,sg=sg:(A(t)[0],A(t)[1],sg*A(t)[2]),lambda t:.0052*(1-.7*t),18,6,(300,60,900,120))
        for k in range(24):
            t=(k+2)/26
            for q in(-1,1): M.tube(lambda w,t=t,q=q,sg=sg:(A(t)[0]+.05*w,A(t)[1]+q*.062*w*np.sin(t*P)**.5-.01*w*w,sg*(A(t)[2]+.02*w)),lambda w:.0019*(1-.7*w),4,4,(300,60,300,60))
        for k in range(3): M.tube(lambda t,k=k,sg=sg:(.14-.10*k-.12*t*(k-.6),-.05-.21*np.sin(t*2.1),sg*(.03+.14*np.sin(t*2.6))),lambda t:.0085*(1-.75*t)*(1+.35*np.sin(t*9)**2),16,6,(1500,500,600,140))
        ball(M,ea,(.300,.010,sg*.030),(.45,.18,sg*.86),.0235,.18,(300,60,300,60))
    M.save('moth')

def shell():
    """A nautilus that crosses the glare of Mercury. Old, chipped, with others living on it."""
    M=Craft(4096); turns=2.55; T=lambda u:u*turns*2*P; b=.158; A=.62/np.exp(b*turns*2*P); W,H=4096,1700
    c=Skin(W,H,1500,4); t=T(c.x); n=c.noise(26,8,5); g=c.noise(120,30,3); around=c.y; side=np.abs(np.sin(around*2*P))
    grow=np.sin(t*62+n*7+1.5*np.sin(around*4*P)); rib=np.sin(t*15+.6*np.cos(around*2*P)); c.H+=(.0022*ss(-.4,.9,grow)*ss(.2,.5,c.x)+.0075*ss(-.2,1,rib)*ss(.3,.7,c.x)+.004*n).astype(np.float32)
    cream,rust,umber=rgb(.245,.180,.120),rgb(.155,.045,.016),rgb(.034,.013,.010); c.C=cream*(.62+.62*n[...,None]); w=t*9.5+3.2*np.sin(around*2*P+.8)+4.6*(n-.5)+1.4*np.sin(around*6*P); m=ss(-.15,.35,np.sin(w)); lay(c,m*ss(1.02,.93,c.x),rust); lay(c,ss(.45,.95,np.sin(w))*ss(1.02,.93,c.x),umber,.8); c.C*=(.70+.5*g+.18*grow)[...,None]
    pit=ss(.66,.74,c.noise(90,34,3)); lay(c,pit,rgb(.34,.28,.21),.5); c.H-=(.0028*pit).astype(np.float32); crack=ss(.030,.0,c.cells(120,1.4)[0])*ss(.52,.62,n); lay(c,crack,umber,.8); c.H-=(.003*crack).astype(np.float32)
    for q in range(300):                                                                                 # limpets and barnacles in families
        f=[(.93,.30),(.80,.62),(.88,.05)][q%3]; x=(f[0]+c.r.normal()*.028)*W; y=((f[1]+c.r.normal()*.07)%1)*H; R=6+15*c.r.random()**2; s=np.s_[max(0,int(y-2*R)):int(y+2*R),max(0,int(x-2*R)):min(W,int(x+2*R))]
        if c.X[s].size<9: continue
        d=np.hypot(c.X[s]-x,(c.Y[s]-y))/R; a=np.arctan2(c.Y[s]-y,c.X[s]-x); k=ss(1.15,.9,d); c.H[s]+=(.0085*R/14*ss(1.1,.45,d)*(1-.95*ss(.42,.28,d))*(1+.14*np.sin(a*9))).astype(np.float32); c.C[s]=c.C[s]*(1-k[...,None]*.85)+rgb(.25,.22,.19)*(.9-.7*ss(.4,.25,d))[...,None]*k[...,None]*.85
    at=M.put(c,0,0,rough=.0005)
    s=Skin(3000,900,1500,6); n=s.noise(14,8,5); d,_=s.cells(9000); s.H+=(.006*ss(0,.5,d)+.004*np.abs(np.sin(s.x*160))*ss(.1,.3,s.x)).astype(np.float32); s.C=(rgb(.46,.17,.085)*(1-s.x[...,None])+rgb(.60,.43,.27)*s.x[...,None])*(.5+.8*n[...,None]); lay(s,ss(.56,.66,s.noise(50,12,3)),rgb(.10,.030,.030),.8); lay(s,ss(.55,.9,np.sin(s.x*46))*.8,rgb(.16,.045,.035),.6); dots(s,[(s.w*(.50+.48*q/46),s.h*(.5+.16*(q%2-.5)*2),12-6*q/46,.9) for q in range(46)]); sk=M.put(s,0,1720); ea=eye(M,3100,1720,(.42,.22,.05),500,(.32,.075))
    def f(u,v):
        t=T(u); w=v*2*P; rr=A*np.exp(b*t); tube=rr*.52*(1+.035*ss(.965,1,u)); q=rr*.62+np.cos(w)*tube; an=t-turns*2*P-.55; return q*np.cos(an),-q*np.sin(an),np.sin(w)*tube*1.12
    M.sheet(f,260,41,at,c,rise=.3,mat=SKIN,flip=True)
    an=-.55; rr=A*np.exp(b*turns*2*P); o=np.array([rr*.62*np.cos(an),-rr*.62*np.sin(an),0]); g=f(np.array([.98,.99,1.]),np.zeros(3)); d=np.array([np.gradient(g[0])[1],np.gradient(g[1])[1],0]); d/=np.linalg.norm(d); e=np.array([-d[1],d[0],0]); tb=rr*.52; pt=lambda a,b_,z:(o[0]+d[0]*a+e[0]*b_,o[1]+d[1]*a+e[1]*b_,z)
    M.sheet(lambda u,v:pt(-.06+.20*np.sin(u*P/2),np.cos(v*2*P)*tb*.95*np.cos(u*P/2),np.sin(v*2*P)*tb*1.06*np.cos(u*P/2)),14,25,(0,1720,1400,900),s,rise=.8,mat=SKIN)
    # a leathery hood over the head
    M.sheet(lambda u,v:pt(-.10+.30*u,-(tb*.60+.10*np.sin(u*P))*np.sin(np.clip(v*P,.0,P))*(1-.55*u*u),(tb*1.0)*np.cos(v*P)*(1-.35*u*u)),16,17,(100,1720,1300,900),s,rise=1.,mat=SKIN)
    for sg in(-1,1): ax=np.array([d[0]*.25,d[1]*.25,sg*1.]); ball(M,ea,pt(.02,.03,sg*(tb*.93)),ax,.062,.42,(1500,1800,400,200))
    r=np.random.default_rng(2)
    for k in range(38):
        a=k*2.399; q=.25*math.sqrt((k+.5)/38); L=(.40+.42*r.random())*(1.5 if k%13==5 else 1); h=r.random()*6; cu=r.random()*.8+.2; club=k%13==5
        M.tube(lambda t,a=a,q=q,L=L,h=h,cu=cu:pt(.06+L*t*(1-.25*t*cu),q*math.cos(a)*(1+1.2*t)+.06*np.sin(t*5+h)*t-.10*t*t*cu,q*math.sin(a)*(1+1.3*t)+.06*np.cos(t*4.4+h)*t),lambda t,club=club:(.0185*(1-t)**.75+.0015)*(1 if not club else .6)+(.016*np.exp(-((t-.90)/.06)**2) if club else 0),22,7,(300,1760+(k%6)*120,2600,150),bend=lambda u,v:u)
    M.save('shell')

def medusa():
    """Rises from the storms of Jupiter in herds. The bell is thin enough to see the organs burning inside."""
    M=Craft(4096); W,H=2200,3600
    c=Skin(W,H,1300,5); u,v=c.x,c.y; n=c.noise(6,16,5); seg=(v*16)%1-.5; canal=ss(.035,.0,np.abs(seg)+.02*(n-.5))*ss(.10,.22,u); tree=ss(.07,.0,c.cells(1500,.5)[0])*ss(.45,.75,u); c.C=(rgb(.62,.13,.035)*(1-u[...,None])+rgb(.34,.022,.045)*u[...,None])*(.55+.7*n[...,None]); lay(c,canal,rgb(.90,.40,.12),.8); lay(c,tree,rgb(.80,.24,.10),.45); chev=ss(.05,.0,np.abs(np.abs(seg)*1.5-(u-.36)*1.4)-.06)*ss(.34,.40,u)*ss(.86,.78,u); lay(c,chev,rgb(.060,.006,.014),.85); spot=ss(.62,.70,c.noise(40,90,2)); lay(c,spot,rgb(.85,.50,.28),.40)
    c.H=(.003+.026*np.clip(.16+.40*canal+.30*tree+.42*chev+.24*ss(.90,1,u)+.22*spot+.22*(n-.5),0,1)).astype(np.float32); c.E=(canal*.30*(.5+.5*np.sin(u*60)>.45)).astype(np.float32); dots(c,[(W*.93,H*(q+.5)/48,9 if q%3 else 14,1.) for q in range(48)],False,2.3); be=M.put(c,0,0,rough=.0002)
    s=Skin(1700,1700,1300,7); d,_=s.cells(900,1.); n=s.noise(8,8,4); fold=np.abs(np.sin(s.y*4*P*2+3*np.sin(s.x*7)+n*5)); s.H+=(.014*fold+.004*ss(0,.5,d)).astype(np.float32); s.C=(rgb(.50,.055,.018)*(1-fold[...,None])+rgb(.72,.20,.060)*fold[...,None])*(.55+.6*n[...,None]); s.E=((1-fold)**2*.42+ss(.12,0,d)*.12).astype(np.float32); org=M.put(s,2220,0)
    a=Skin(1800,1200,1300,9); n=a.noise(30,8,5); e=np.abs(a.y-.5)*2; ruf=.5+.5*np.sin(a.x*190+n*9+a.y*8); a.C=(rgb(.70,.20,.085)*(1-e[...,None])+rgb(.36,.025,.055)*e[...,None])*(.5+.8*n[...,None]); lay(a,ruf*e,rgb(.90,.46,.26),.55); a.H=(.003+.025*np.clip(.62*(1-e)+.65*ruf*e*ss(1.,.93,e)+.25*(n-.4),0,1)).astype(np.float32); a.E=(ss(.80,.92,e)*(ruf>.72)*.55).astype(np.float32); ar=M.put(a,2220,1720,rough=.0002)
    tt=Skin(1800,200,1300,2); tt.C=(rgb(.55,.13,.060)*np.ones((200,1800,1))).astype(np.float32); bead=ss(.75,.95,np.sin(tt.x*2*P*36)); tt.H+=.006*bead; lay(tt,bead,rgb(.90,.52,.24),.8); tt.E=(bead*(.35+.6*(np.sin(tt.x*23)>.4))).astype(np.float32); te=M.put(tt,2220,2940)
    pro=lambda u:(np.sin(u*P*.5)**.85*.46*(1+.12*ss(.70,1,u)),.44*np.cos(u*P*.5)**.8-.07*ss(.8,1,u))
    def bell(u,v): r,y=pro(u); w=v*2*P; lob=1+.032*np.cos(w*16+P)*ss(.55,1,u); return r*lob*np.cos(w),y+.034*np.abs(np.sin(w*8))*ss(.85,1,u)+.25,r*lob*np.sin(w)
    M.sheet(bell,36,129,be,mat=VEIL)
    M.sheet(lambda u,v:(np.sin(u*P*.5)*.26*np.cos(v*2*P)*(1+.18*np.cos(v*8*P)*u),.30+.27*np.cos(u*P*.5)*.8,np.sin(u*P*.5)*.26*np.sin(v*2*P)*(1+.18*np.cos(v*8*P)*u)),18,49,org,s,rise=1.,mat=SKIN)
    r=np.random.default_rng(8)
    for k in range(7):
        q=k/7*2*P; h=r.random()*6; L=1.0+.35*r.random(); M.sheet(lambda u,v,q=q,h=h,L=L:((.10+.06*np.sin(u*6+h))*np.cos(q)+(v-.5)*.20*(1-u)**.6*np.cos(q+1.2+u*4)+.022*np.sin(u*52+v*9)*np.abs(2*v-1),.31-L*u,(.10+.06*np.sin(u*6+h))*np.sin(q)+(v-.5)*.20*(1-u)**.6*np.sin(q+1.2+u*4)+.022*np.cos(u*52+v*9)*np.abs(2*v-1)),64,7,ar,mat=VEIL)
    for k in range(40):
        q=k/40*2*P; L=.9+.75*r.random(); h=r.random()*6; pr=.50; M.tube(lambda t,q=q,L=L,h=h:(np.cos(q)*(pr+.06*np.sin(t*4+h)*t-.10*t),.19-L*t,np.sin(q)*(pr+.06*np.cos(t*3.4+h)*t-.10*t)),lambda t:.0040*(1-t)+.0009,24,4,te)
    M.save('medusa')
if __name__=='__main__':
    for f in(eel,moth,shell,medusa):
        if len(sys.argv)<3 or f.__name__ in sys.argv[2:]: f()
