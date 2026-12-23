# The storm organ (kind "medusa"): a floating reef that lives on the lightning of Jupiter. Original design.
# usage: python kin_C.py outdir [names]    Nose +x, up +y, sides z. The glow of a point is its place along the crown (for the discharges), its bend is how freely it hangs.
import numpy as np, sys
from craft import Craft, Skin
from build import SKIN, VEIL, ss, P
from scipy.ndimage import gaussian_filter as blur
from kin import rgb, lay
BLACK,SLATE,BONE,RUST,ROSE,AMBER=rgb(.012,.013,.018),rgb(.050,.054,.068),rgb(.33,.27,.21),rgb(.17,.062,.028),rgb(.34,.045,.060),rgb(.60,.27,.09)
def around(c):
    """The two long edges of the picture meet on a tube: make them equal."""
    w=ss(.86,1,c.y); c.H=(c.H*(1-w)+c.H[::-1]*w).astype(np.float32); c.E=(c.E*(1-w)+c.E[::-1]*w).astype(np.float32); c.C=(c.C*(1-w[...,None])+c.C[::-1]*w[...,None]).astype(np.float32)
def rings(c,n,uneven,seed):
    """Growth rings of different widths along x: 0 in the groove, 1 on the crest; and a number for each."""
    r=np.random.default_rng(seed); e=np.r_[0,np.cumsum(.35+r.random(n)**1.5*uneven)]; e/=e[-1]; x=np.clip(c.x+(c.noise(10,5,3)-.5)*.022,0,.9999); i=np.searchsorted(e,x,side='right')-1; t=(x-e[i])/(e[i+1]-e[i]); return (np.sin(np.clip(t,0,1)*P)**.6).astype(np.float32),r.random(n+1)[i].astype(np.float32),t
def crust(c,n,where,R0=4,R1=15):
    """Small open cups that settled on the skin, in colonies. A few still have light in them."""
    r=c.r; k=0
    while k<n:
        x0,y0=r.random()*c.w,r.random()*c.h
        if r.random()>where(x0/c.w,y0/c.h): k+=1; continue
        for _ in range(int(4+r.random()**2*30)):
            k+=1; R=R0+(R1-R0)*r.random()**2.5; x,y=x0+r.normal()*70,y0+r.normal()*45; a,b=int(x-2*R),int(y-2*R)
            if a<0 or b<0 or x+2*R>=c.w or y+2*R>=c.h: continue
            s=np.s_[b:int(y+2*R),a:int(x+2*R)]; d=np.hypot(c.X[s]-x,c.Y[s]-y)/R; m=ss(1.1,.85,d); c.H[s]+=(.0050*ss(1.1,.5,d)*(1-1.2*ss(.45,.25,d))*R/12).astype(np.float32); c.C[s]=c.C[s]*(1-.7*m[...,None])+(BONE*(1.0-.85*ss(.45,.25,d))[...,None])*.7*m[...,None]
            if r.random()<.07: c.E[s]=np.maximum(c.E[s],.7*ss(.5,.1,d))
def hide(w,h,s,seed,n,uneven=2.2,slits=0.,flute=9,rough=.5,band=1.):
    """Skin of the organ: rings over long folds, pores, pale worn crests, rust in the hollows, slits with the fire behind them."""
    c=Skin(w,h,s,seed); g,k,t=rings(c,n,uneven,seed); no=c.noise(12,6,5); fold=.5+.5*np.sin(c.y*2*P*flute+(no-.5)*9+c.x*5); fine,idf=c.cells(w*h//900,1.6); big,idb=c.cells(w*h//14000,2.); vein=c.noise(26,18,4,ridge=True)
    zone=ss(.38,.62,c.noise(9,4,4)); g=g*(.25+.75*zone)+.62*(1-zone)*.75; g=g*band+.55*(1-band); c.H+=.0095*g*(.55+.6*k)+.0055*fold*g+.0016*ss(0,.4,fine)+.0030*ss(0,.35,big)*rough+.0030*ss(.72,.95,vein)
    c.C=(BLACK+(SLATE-BLACK)*np.clip(.15+.9*no*g+.35*(k-.5),0,1)[...,None])*(.7+.6*idf[...,None]); lay(c,ss(.50,.72,c.noise(9,7,5))*(1-.6*g),RUST,.75); edge=ss(.45,.98,np.abs(np.cos(c.y*2*P)))*(.55+.45*np.cos(c.y*2*P)); c.C*=(.55+.9*ss(.3,.7,c.noise(4,3,3))+.5*c.x**2)[...,None]; lay(c,ss(.55,1,c.x+.35*(no-.5)),rgb(.15,.125,.105),.55); lay(c,g**3*ss(.35,.75,fold)*ss(.42,.70,c.noise(40,16,4))*ss(.25,.6,k)*(.18+.82*edge),BONE,.75); lay(c,ss(.62,.80,c.noise(60,24,4))*edge,rgb(.24,.25,.28),.5); lay(c,ss(.76,.93,vein)*(1-g*.5),ROSE,.4)
    if slits:
        open_=ss(.55,.62,k)*slits*ss(.80,.93,np.abs(np.sin(c.y*P*flute*1.7+(no-.5)*7+k*9))**1.5*np.sin(np.clip(t,0,1)*P)**.35)*ss(.40,.55,c.noise(16,7,3)); c.H-=(.011*open_).astype(np.float32); lay(c,open_,rgb(.12,.022,.016),.9); c.E=np.maximum(c.E,(open_**2*(.35+.65*c.noise(50,30,3))).astype(np.float32))
        lay(c,np.clip(blur(open_,9)*1.4-open_,0,1),BONE,.35)
    pore=(c.cells(w*h//5200,1.)[0]>.93)*ss(.45,.6,c.noise(14,8,3)); c.H-=(.0040*blur(pore.astype(np.float32),1.6)).astype(np.float32); return c
def path(pts,n=240):
    """A smooth curve through some points, evenly walked, with a frame that never twists."""
    from scipy.interpolate import CubicSpline
    p=np.array(pts,float); L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))]; s=CubicSpline(L/L[-1],p)(np.linspace(0,1,n)); L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(s,axis=0),axis=1))]; s=np.stack([np.interp(np.linspace(0,L[-1],n),L,s[:,i]) for i in range(3)],1)
    d=np.gradient(s,axis=0); d/=np.linalg.norm(d,axis=1,keepdims=True); a=np.cross(d[0],[.3,.1,.95]); a/=np.linalg.norm(a); A=[a]
    for q in d[1:]: a=A[-1]-q*np.dot(A[-1],q); A.append(a/np.linalg.norm(a))
    A=np.array(A); return s,A,np.cross(d,A)
def limb(M,c,rad,nu,nv,at,paint=None,rise=0.,bend=None,glow=0.,flat=1.):
    """A stem on a path; rad(u,angle); flat: how much thinner it is across than along the first direction of its frame."""
    s,A,B=c; g=np.linspace(0,1,len(s)); I=lambda a,u:np.stack([np.interp(u,g,a[:,i]) for i in range(3)],-1)
    def f(u,v): w=v*2*P; q=I(s,u)+(I(A,u)*np.cos(w)[...,None]+I(B,u)*np.sin(w)[...,None]*flat)*np.asarray(rad(u,w))[...,None]; return q[...,0],q[...,1],q[...,2]
    M.sheet(f,nu,nv+1,at,paint,mat=SKIN,rise=rise,bend=bend,glow=glow,flip=True)
def pack(f):
    """Fewer, rounder numbers in the columns pack better; the eye does not see the difference."""
    import gzip
    d=gzip.decompress(open(f,'rb').read()); n=int(np.frombuffer(d,'<u4',1)[0]); o=[d[:16]]; a=16
    for k in(16,16,16,1,1,1): q=np.frombuffer(d,np.uint8,2*n,a).astype(np.int64); q=np.cumsum(q[:n]+256*q[n:])&65535; q=np.clip(np.round(((q+32768)%65536-32768)/k)*k,-32752,32752).astype(np.int64) if k>1 else q; q=np.diff(q,prepend=0)&65535; o+=[(q&255).astype(np.uint8).tobytes(),(q>>8).astype(np.uint8).tobytes()]; a+=2*n
    for k in(6,6,6,17,1,1): q=np.cumsum(np.frombuffer(d,np.uint8,n,a).astype(np.int64))&255; s=k==6; q=(q+128)%256-128 if s else q; q=np.clip(np.round(q/k)*k,-127 if s else 0,127 if s else 255).astype(np.int64); o.append((np.diff(q,prepend=0)&255).astype(np.uint8).tobytes()); a+=n
    open(f,'wb').write(gzip.compress(b''.join(o)+d[a:],9,mtime=0))
def medusa():
    M=Craft(4096); r=np.random.default_rng(23)
    # ---- skins
    A=hide(1900,1000,2600,31,64,1.8,slits=1.,flute=7); crust(A,500,lambda x,y:(1-x)*.8,3,9); around(A); pa=M.put(A,0,0,rough=.0003)
    B=hide(1900,1000,2600,32,90,1.4,slits=.9,flute=5); crust(B,300,lambda x,y:.5,3,8); around(B); pb=M.put(B,0,1010,rough=.0003)
    S=hide(2150,760,2000,33,40,3.,slits=.9,flute=7,rough=1.8,band=.12); crust(S,1500,lambda x,y:.8,3,11); around(S); sp=M.put(S,1920,0,rough=.0003)
    R=hide(2150,460,1500,34,120,2.5,flute=5,rough=.3); R.E=np.maximum(R.E,(ss(.90,.97,R.noise(50,7,3,ridge=True))*.6*ss(.45,.65,R.noise(16,3,2))).astype(np.float32)); around(R); ro=M.put(R,1920,770,rough=.0003)
    C=hide(2150,300,1500,35,60,1.8,flute=3,rough=.3); lay(C,ss(.4,.7,C.noise(30,3,3)),BONE,.35); around(C); ar=M.put(C,1920,1240,rough=.0003)
    veils=[]
    for k in range(3):                                                                              # sacs: u from the root to the arch, v from pier to pier
        c=Skin(1350,1250,1300,50+k); no=c.noise(5,5,5); d1,_=c.cells(46,2.2); d2,_=c.cells(900,1.3); d3,_=c.cells(7000,1.); v1,v2,v3=ss(.07,.0,d1),ss(.10,.0,d2),ss(.16,.0,d3); rim=ss(.09,.0,np.minimum(np.minimum(c.y,1-c.y),np.minimum(c.x,1-c.x))+.05*(no-.5)); milk=ss(.45,.80,c.noise(4,4,5)); clot=ss(.68,.78,c.noise(26,26,3))
        m=(3,4,5)[k]; fan=np.abs(((c.y-.5)*(1-.35*c.x)*m+m*.5+.10*np.sin(c.x*7+k))%1-.5)*2; bar=ss(.09,.045,1-fan)*ss(.02,.10,c.x); hoop=ss(.10,.04,np.abs(((c.x+.10*np.abs(fan-.5))*7+.6*no)%1-.5)*2); frame=np.clip(bar+hoop*.7*(1-bar),0,1)    # the sac is held by ribs of its own, like a window
        c.C=(rgb(.085,.030,.040)*(1-milk[...,None])+rgb(.20,.085,.075)*milk[...,None])*(.5+.7*no[...,None]); lay(c,v2,rgb(.05,.010,.014),.7); lay(c,v1,BLACK*1.6,.85); lay(c,clot,BLACK*2,.6); lay(c,np.clip(rim+frame,0,1),SLATE*.8,.95)
        c.H=(.0035+.0265*np.clip(.03+.10*milk+.05*no+.05*v3+.17*v2+.50*v1+.30*clot+.85*np.maximum(rim,frame*.95),0,1)).astype(np.float32); c.E=np.clip((.16+.95*milk*no+.25*v3*no)*(1-v2*.75)*(1-v1)*(1-rim)*(1-frame),0,1).astype(np.float32); veils.append(M.put(c,k*1360,2030,rough=.0002))
    # ---- the plan: a drifting mountain of chambers. The high spires stand off the middle, two rings of lower ones around them; no front and no back
    ring=lambda n,R,a0,j:[(R*(1+j*r.normal()),a0+2*P*(k+.22*r.normal())/n) for k in range(n)]
    pol=ring(9,.56,.35,.07)+ring(6,.33,.9,.07)+[(.05,.6),(.19,2.7),(.17,-1.2)]; N=len(pol); xz=np.array([[R*np.cos(a)*1.06,R*np.sin(a)*.94] for R,a in pol])+[[.03,-.03]]
    tall=np.array([.22,.44,.18,.30,.50,.20,.38,.16,.33, .48,.70,.40,.60,.38,.55, .90,.68,.79]); fat=.034+.044*tall; T=np.r_[np.linspace(0,.5,9),np.linspace(.12,.62,6),.80,.88,.96]
    level=lambda x,z:.07+.13*x+.05*z+.035*np.sin(x*7+z*4)                                         # the whole reef lies a little askew
    base=np.array([[x,level(x,z),z] for x,z in xz]); out=np.array([[x,0,z] for x,z in xz]); out/=np.linalg.norm(out,axis=1,keepdims=True)
    piers=[]
    for i in range(N):                                                                              # upright, only a slow lean that all of them share
        h=tall[i]; b=base[i]; w=r.normal(size=3)*[.008,0,.008]*h; ln=np.array([-.07,0,.03])*h; c=path([b+[0,-.12,0],b+[0,.10*h,0],b+out[i]*.02*h+[0,.42*h,0]+ln*.4+w,b+out[i]*.02*h+[0,.74*h,0]+ln*.72-w*.6,b+out[i]*.02*h+[0,1.0*h,0]+ln])
        d=np.gradient(c[0],axis=0); d/=np.linalg.norm(d,axis=1,keepdims=True); A1=out[i]-d*(d@out[i])[:,None]; A1/=np.linalg.norm(A1,axis=1,keepdims=True); c=(c[0],A1,np.cross(d,A1)); piers.append(c); f=fat[i]; ph=r.random()*6; n=2+h*7
        def ra(u,w,f=f,ph=ph,n=n): z=np.clip(u,0,1); return f*(.9*np.exp(-((z-.10)/.10)**2)+1.15*(1-z)**.85+.05)*(.3+.7*ss(0,.10,z))*(1+.24*np.abs(np.sin(z**1.1*n*P))**.6*(1-z))*(1+.10*np.cos(w*3+ph+z*4))
        limb(M,c,ra,27 if h>.45 else 17,11,(pa if i%2 else pb),A if i%2 else B,rise=.9,glow=T[i]*.9+.05,flat=.66)
        for q in range((0,2,3,5)[int(ss(.22,.68,h)*3)]):                                              # pinnacles that grow close to the high ones, all straight up
            a=ph+q*2.4; k=int((.16+.11*q+.05*r.random())*239); o=c[0][k]; l=h*(.46-.05*q)*(.75+.5*r.random()); sd=np.array([np.cos(a),0,np.sin(a)])*min(f*.8,l*.16); limb(M,path([o,o+sd*1.25+[0,l*.22,0],o+sd*1.5+ln*.25+[0,l*.6,0],o+sd*1.55+ln*.45+[0,l,0]]),lambda u,w,f=f,q=q:f*(.52-.04*q)*((1-np.clip(u,0,1))**.8+.05)*(1+.16*np.abs(np.sin(u*9))),11,6,pa,glow=T[i]*.9+.05)
    at_=lambda i,k:piers[i][0][int(np.clip(k,0,1)*239)]
    # ---- the rock they stand on: a broken plate, deep below the high side
    def disc(u,v): a,b=2*u-1,2*v-1; X,Z=a*np.sqrt(1-b*b/2),b*np.sqrt(1-a*a/2); q=np.hypot(X,Z); th=np.arctan2(Z,X); e=.66*(1+.09*np.cos(2*th+1)+.07*np.cos(3*th-.6)+.06*np.cos(5*th+2)+.035*np.cos(11*th)-.22*np.exp(-((np.angle(np.exp(1j*(th-2.2))))/.22)**2)); return X*e*1.06+.02,Z*e*.94-.02,np.clip(q,0,1)
    def upper(u,v): x,z,q=disc(u,v); return x,level(x,z)-.03+.07*(1-q**2)**.7+.012*np.sin(x*31)*np.sin(z*27),z
    def under(u,v): x,z,q=disc(u,v); return x,level(x,z)-.03-(.05+.40*(1-q)**1.25+.05*np.sin(x*13+1)*np.sin(z*12)+.03*np.sin(x*24+z*17))*np.sqrt(np.clip(1-q**4,0,1)),z
    gd=lambda u,v:.05+.45*((np.arctan2(2*v-1,2*u-1)-.35)/(2*P)%1)
    for f,up in((upper,1),(under,-1)):
        z=lambda u,v:np.array([float(np.ravel(a)[0]) for a in f(np.array([[u]]),np.array([[v]]))]); nn=np.cross(z(.53,.5)-z(.5,.5),z(.5,.53)-z(.5,.5)); M.sheet(f,23,23,sp,S,mat=SKIN,rise=.8,flip=nn[1]*up<0,glow=gd)
    # ---- arches, and the sacs they hold
    def bow(a,b,up,push): m=(a+b)/2; L=np.linalg.norm(b-a); o=m*[1,0,1]; o=o/(np.linalg.norm(o)+1e-9); return path([a,a*.80+b*.20+[0,up*L*.72,0]+o*push*.6,m+[0,up*L,0]+o*push,a*.2+b*.8+[0,up*L*.72,0]+o*push*.6,b],120)
    links=[(i,(i+1)%9) for i in range(9) if i!=5]+[(9+i,9+(i+1)%6) for i in range(6)]+[(15,10),(16,12),(17,14)]
    for i,j in links:
        k=.44+.14*r.random(); lo=min(tall[i],tall[j]); a,b=at_(i,k*min(1,lo/tall[i]*1.25)),at_(j,k*min(1,lo/tall[j]*1.25)); L=np.linalg.norm(b-a); c=bow(a,b,.34+.22*r.random(),.02+.04*r.random()); gl=(T[i]+T[j])*.45+.05 if abs(T[i]-T[j])<.3 else T[i]*.9+.05
        limb(M,c,lambda u,w:.0150*(1.7-1.0*np.sin(np.clip(u,0,1)*P)**.5)*(1+.3*np.cos(w*2+u*4)),15,6,ar,glow=gl)
        S0=lambda v:np.stack([np.interp(v,[0,1],[at_(i,.06)[q],at_(j,.06)[q]]) for q in range(3)],-1); g=np.linspace(0,1,120); nrm=np.cross(b-a,[0,1,0]); nrm/=np.linalg.norm(nrm); nrm*=np.sign(np.dot(nrm,out[i]+out[j])); fatn=min(.15,(.34+.22*r.random())*L); hang=r.random()*.03
        for sg in(-1,1):
            def sac(u,v): top=np.stack([np.interp(v,g,c[0][:,q]) for q in range(3)],-1); lo_=S0(v); e=u[...,None]; side=np.sin(np.clip(v,0,1)*P)**.6*np.sin(np.clip(u,0,1)**.75*P)**.6*(1+.22*np.sin(u*7+i*2+sg)+.14*np.sin(v*9+i)); q=lo_*(1-e)+top*e+nrm*(sg*side*fatn*(1. if sg>0 else .5))[...,None]; return q[...,0],q[...,1]-hang*side,q[...,2]
            z=lambda u,v:np.array([float(np.ravel(a)[0]) for a in sac(np.array([[u]]),np.array([[v]]))]); nn=np.cross(z(.51,.5)-z(.5,.5),z(.5,.51)-z(.5,.5))
            M.sheet(sac,13,10,veils[(i+(sg>0))%3],mat=VEIL,flip=np.dot(nn,nrm)*sg<0,bend=lambda u,v:np.sin(u*P)*np.sin(v*P),glow=gl)
    for i,j in((0,14),(1,9),(3,10),(4,11),(6,12),(7,13),(9,15),(11,16),(13,17)):                        # buttresses climb from ring to ring
        limb(M,bow(at_(i,.80),at_(j,.62),.10,.0),lambda u,w:.0135*(1.5-.6*np.sin(np.clip(u,0,1)*P)**.5)*(1+.25*np.cos(w*2+u*6)),12,6,ar,glow=T[i]*.9+.05)
    # ---- roots: few and heavy, from the whole underside, straight down with one slow lean, longer than the crown is high
    for k,(x,z,tip,f) in enumerate(((.10,.02,-1.04,.120),(-.10,.09,-.90,.095),(.20,.17,-.78,.074),(-.03,-.18,-.82,.082),(-.27,-.10,-.62,.066),(.32,-.08,-.66,.064),(.04,.33,-.56,.056),(-.36,.18,-.44,.050),(.24,-.32,-.46,.050),(.47,.12,-.36,.042))):
        q=np.hypot(x,z)/.66; y=level(x,z)-.06-.26*(1-q)**1.25; L=y-tip; ph=r.random()*6; w=r.normal(size=(2,3))*[.010,0,.010]; ln=np.array([-.09-.20*x,0,.03-.20*z])*L; c=path([[x,y,z],[x,y-.33*L,z]+ln*.28+w[0],[x,y-.67*L,z]+ln*.62+w[1],[x,tip,z]+ln])
        limb(M,c,lambda u,w,f=f,ph=ph:f*(.74*(1-np.clip(u,0,1))**1.05*(1+.13*np.sin(u*15+ph)+.06*np.sin(u*41+ph))+.62*np.exp(-(u/.16)**2)+.02)*(1+.16*np.cos(w*3+u*6+ph)+.07*np.cos(w*5-u*9)),38,11,ro,R,rise=.6,bend=lambda u,v,L=L:np.clip(u*L,0,1),glow=T[np.argmin(np.hypot(*(xz-[x,z]).T))]*.9+.05)
    M.t=[np.round(q*65535/16)*16/65535 for q in M.t]; M.save('medusa'); pack(f'{sys.argv[1]}/medusa-v2.bin')
    from PIL import Image
    for tag,w,qa,al in(('form',2048,54,0),('form',1024,25,0),('look',2048,68,40),('look',1024,60,20)): f=f'{sys.argv[1]}/medusa-v2-{tag}-{w}.webp'; Image.open(f).save(f,quality=qa,method=6,alpha_quality=al,exact=True)
if __name__=='__main__': medusa()
