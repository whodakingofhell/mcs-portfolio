# Two species of the outer planets. Neither has a face or a relative on Earth. Original designs, on the tools of craft.py.
# usage: python kin_A.py outdir [names]    Nose +x, up +y, sides z. Writes <name>-v2.*; the site keeps them as -v3.
import numpy as np, sys, math, os
from craft import Craft, Skin
from kin import rgb, lay
from build import SKIN, VEIL, ss, P
from scipy.ndimage import gaussian_filter as blur
RAYS=int(os.environ.get('RAYS',90))
from PIL import Image
_save=Image.Image.save
def lean(im,to,**k):                                                                              # thin bones and rags fill the picture with edges: pack it a little harder
    if str(to).endswith('.webp'): k['quality']={'look-2048':74,'form-2048':68,'look-1024':56,'form-1024':42}[to[-14:-5]]
    _save(im,to,**k)
Image.Image.save=lean
nrm=lambda a: a/(np.linalg.norm(a,axis=-1,keepdims=True)+1e-9)
def blade(M,c,ref,w,d,nv,at,bend=None,sharp=1.):
    """A bone: points c, broad side along ref, half width w, half thickness d at each point."""
    nu=len(c); t=nrm(np.gradient(c,axis=0)); a=nrm(ref-t*(ref*t).sum(-1,keepdims=True)); b=np.cross(t,a); w,d=[np.broadcast_to(q,(nu,)) for q in(w,d)]
    def f(u,v): i=np.round(u*(nu-1)).astype(int); k=v*2*P; cs,sn=np.cos(k),np.sin(k); q=c[i]+a[i]*(np.sign(cs)*np.abs(cs)**sharp*w[i])[...,None]+b[i]*(sn*d[i])[...,None]; return q[...,0],q[...,1],q[...,2]
    M.sheet(f,nu,nv+1,at,mat=SKIN,bend=None if bend is None else (lambda u,v:bend[np.round(u*(nu-1)).astype(int)]))
def snap(M):
    """Places snap to a fine net, so the file packs smaller."""
    z=max(np.abs(q).max() for q in M.p); M.p=[np.round(q/z*8191)/8191*z for q in M.p]; M.t=[np.round(q*8191)/8191 for q in M.t]
def bolt(c,x,y,an,L,wide,e,deep=0):
    """Lightning that divides again and again, drawn into the light of a skin."""
    n=int(L/7); r=c.r
    for i in range(n):
        an+=r.normal()*.23; x1,y1=x+7*math.cos(an),y+7*math.sin(an); k=1-i/n*.7; R=max(1.,wide*k)
        if not(6<x1<c.w-7 and 6<y1<c.h-7): return
        g=int(R+2); s=np.s_[int(y1)-g:int(y1)+g+1,int(x1)-g:int(x1)+g+1]
        if c.X[s].size: 
            dx,dy=x1-x,y1-y; q=np.clip(((c.X[s]-x)*dx+(c.Y[s]-y)*dy)/49,0,1); m=np.clip(1.4-np.hypot(c.X[s]-x-dx*q,c.Y[s]-y-dy*q)/R,0,1)*e*k; c.E[s]=np.maximum(c.E[s],m)
        x,y=x1,y1
        if deep<4 and r.random()<.075: bolt(c,x,y,an+(.5+.6*r.random())*(1 if r.random()<.5 else -1),L*(.3+.4*r.random())*k,wide*.62,e*.72,deep+1)

def eel():
    """Shepherd of the ring: a hollow ark of bone, broken open at both ends. Ice from the ring settles on its keel; one ember walks through the nave behind smoked windows."""
    M=Craft(4096); r=np.random.default_rng(4)
    mid=lambda x:np.stack([x,.10*np.cos(x*2.1)-.05,.10*np.sin(x*1.7)],-1)
    around=lambda a:np.stack([0*a,np.cos(a),np.sin(a)],-1)
    # ---- bone: long grain, pores, cracks, soot at the root, frost at the tip
    ivory,ash,soot,ice=rgb(.200,.186,.170),rgb(.040,.043,.054),rgb(.012,.010,.011),rgb(.40,.46,.53); bones=[]
    for k in range(4):
        c=Skin(2600,330,2300,20+k); u=c.x; g=c.noise(9,60,4); g2=c.noise(30,120,3); n=c.noise(14,5,5); ring=np.sin(u*(150+20*k)+n*9); round_=.5-.5*np.cos(c.y*4*P)
        c.H+=(.0010*g+.0010*g2+.0045*n).astype(np.float32); worn=np.clip(.12+.95*np.abs(np.cos(c.y*2*P))**5+1.5*(n-.52)+.5*(g-.5),0,1)[...,None]; c.C=(ivory*worn+ash*(1-worn))*(.75+.40*g[...,None]); lay(c,ss(.58,.85,g2)*.35,soot)
        q0,q1=c.cells(16000,1.2); pore=ss(.50,.85,q0)*(q1>.80)*ss(.46,.60,c.noise(20,4,3)); c.H-=(.0034*pore).astype(np.float32); lay(c,pore,soot,.9)
        crack=ss(.05,0,c.cells(60,7.)[0])*ss(.45,.6,n); c.H-=(.0030*crack).astype(np.float32); lay(c,crack,soot,.8)
        cut=np.sort(c.r.random(34)); i=np.searchsorted(cut,u+.004*np.sin(c.y*4*P)+.002*(n-.5)); lo=np.concatenate([[0],cut])[i]; hi=np.concatenate([cut,[1]])[i]; gap=np.minimum(u-lo,hi-u); c.H+=(.0040*ss(.0002,.0022,gap)+.0035*c.r.random(35)[i]).astype(np.float32); c.C*=(.62+.62*c.r.random(35)[i])[...,None]; lay(c,ss(.0016,.0004,gap),soot,.95)      # it grew in blocks, like the stones of an arch
        for y0 in(.13,.37,.63,.87): m=np.exp(-((c.y-y0)/.018)**2); c.H-=(.0045*m).astype(np.float32); lay(c,m,soot,.55)
        lay(c,ss(.55,.75,c.noise(7,3,4)),soot,.6); fr=ss(.50,.80,c.noise(70,14,5)*.55+.62*ss(.24,.05,np.abs(u-.5))+.30*(n-.5)-.12); lay(c,fr,ice,.70); c.H+=(.0022*fr*c.noise(200,60,2)).astype(np.float32)
        slit=ss(.030,.012,np.abs(c.y-.5))*ss(.05,.12,u)*ss(.72,.5,u)*ss(.42,.55,c.noise(46,2,2)); c.H-=(.006*slit).astype(np.float32); c.E=np.maximum(c.E,.5*slit).astype(np.float32); lay(c,slit,soot,.8); bones.append(M.put(c,0,k*340,rough=.0005))
    # ---- the keel: worn plates, open seams, and a crust of ice along the bottom (v .5)
    c=Skin(4090,900,1900,3); u,v=c.x,c.y; n=c.noise(16,6,6); g=c.noise(140,20,4); pl,ip=c.cells(700,5.); sm,iq=c.cells(9000,2.5); seam=ss(.09,0,pl); worn=np.clip((n-.40)*2.2,0,1)[...,None]
    c.H+=(.0090*ip*ss(0,.12,pl)+.0030*ss(0,.12,pl)+.0012*iq*ss(0,.1,sm)*(ip>.6)+.0060*n+.0016*g).astype(np.float32); c.C=(ivory*.8*worn+ash*(1-worn))*(.40+.85*ip[...,None])*(.75+.5*g[...,None]); lay(c,seam,soot,.9); lay(c,ss(.55,.75,c.noise(12,5,5)),soot,.55)
    lump,_=c.cells(1500,1.2); fr=ss(.42,.62,c.noise(26,7,6)*.75+.50*ss(.36,.04,np.abs(v-.5))-.10); lay(c,fr,ice*(1.15),.85); c.H+=(.0100*fr*(.4+.6*ss(0,.6,lump))).astype(np.float32); sp=M.put(c,0,1370,rough=.0010)
    # ---- smoked skin between the ribs. Its free edge is torn, and ice sits in the folds
    films=[]
    for k in range(4):
        c=Skin(1000,1500,2200,40+k); u,v=c.x,c.y; n=c.noise(5,7,5); wv=lambda f,w,a:ss(w,0,np.abs(((u*f+a*np.sin(v*5+n*7)+.9*(n-.5)+u*(1-u)*np.sin(v*2.3+k)*3)%1)-.5)); vein=np.maximum(np.maximum(wv(4,.045,.35),.6*wv(15,.10,.6)),.45*ss(.62,.78,c.noise(26,30,4,True))); fold=np.sin(v*46+5*n+4*np.abs(u-.5)); pane=np.minimum.reduce([c.blob(x_*1000,y_*1500,rx*1000,ry*1500) for x_,y_,rx,ry in((.52,.60,.30,.21),(.40,.20,.17,.085))[:(1,2,1,2)[k]]])+.9*(c.noise(5,7,4)-.5)+.25*(c.noise(24,30,3)-.5) if k!=2 else 9+0*u      # a window torn into the skin
        hole=ss(1.0,.975,pane); edge=1.02+0*v; keep=1-hole; rim=np.exp(-((pane-1.03)/.05)**2)
        smoke,amber,rose=rgb(.016,.017,.023),rgb(.034,.028,.030),rgb(.028,.024,.036); c.C=(smoke*(1-n[...,None])+(amber if k%2 else rose)*n[...,None])*(.6+.6*c.noise(50,60,2)[...,None]); lay(c,vein,rgb(.060,.055,.056),.6); fr=ss(.50,.95,c.noise(5,7,6)*.70+.40*ss(.55,1.,v)+.10*rim); lay(c,fr,ice,.60)
        c.H=((.0045+.0245*np.clip(.74+.40*(n-.5)+.30*vein+.10*fold+.45*fr+.4*rim,0,1))*keep).astype(np.float32); films.append(M.put(c,k*1010,2290,rough=0.))
    # ---- the cord: strands that carry the ember
    C=Skin(4090,260,2000,7); c=C; w=np.sin((c.y*5+c.x*46)*2*P); n=c.noise(120,6,4); c.H+=(.006*w+.004*n).astype(np.float32); c.C=(rgb(.085,.040,.026)*np.ones((c.h,c.w,1)))*(.5+n[...,None]); c.E=(ss(.5,-.8,w)*(.35+.8*ss(.35,.65,n))).astype(np.float32); co=M.put(C,0,3800)
    # ================ shape: th runs around the nave, 0 at the ridge, pi at the keel
    X=np.array([.88,.66,.45,.13,-.13,-.40,-.64,-.90]); G=np.array([.70,1.02,.90,1.34,1.08,1.22,.86,.80]); W=np.array([.044,.066,.040,.092,.046,.074,.042,.058]); T=np.array([.34,-.10,.16,-.08,.20,.08,-.22,-.36]); F=np.array([.66,.84,.94,1.04,1.02,.98,.82,.74]); N=len(X)
    ease=lambda th:.22*(.5+.5*np.cos(th))                                                          # only the roof breathes
    def ring(x,k_,tilt,th,h=0.,low=None):
        """A hoop: a pointed arch over a round keel, a little out of true."""
        if low is not None: k_=low+(k_-low)*(.20+.80*(.5+.5*np.cos(th))**.8)                       # tall above the roof, grown into the keel below
        R=.312*k_*(1+.15*np.exp(-(np.angle(np.exp(1j*th))/.42)**2)+.13*np.exp(-(np.angle(np.exp(1j*(th-P)))/.30)**2)+.022*np.sin(th*3+h)+.008*np.sin(th*7+h*2)); m=mid(np.asarray(x)+0*th); q=m+np.stack([0*th,np.cos(th)*R*np.where(np.cos(th)<0,.92,1.05),np.sin(th)*R*.86],-1); q[...,0]+=tilt*np.cos(th+.35*np.sin(h))*R; return q
    def stump(t,e=.012): return np.concatenate([[t[0]-1e-3],t,[t[-1]+1e-3]]),np.concatenate([[.25],np.ones(len(t)),[.25]])     # a broken end: blunt
    def bone(c,w,d,nv,at,free): blade(M,c,c-mid(c[:,0]),w,d,nv,at,free,sharp=.85)
    spans=[(-.62*P,1.20*P),None,(-.86*P,.40*P),None,None,None,(-.30*P,1.12*P),(-1.22*P,.55*P)]      # some hoops lost a piece long ago
    for i in range(N):
        th=np.linspace(0,2*P,56) if spans[i] is None else np.linspace(*spans[i],46); k_=np.ones(len(th))
        if spans[i] is not None: th,k_=stump(th)
        q=ring(X[i],G[i],T[i],th,i*1.7,F[i]*1.07); sh=np.abs(np.angle(np.exp(1j*th))); w=W[i]*k_*(.62+.60*np.exp(-((sh-1.75)/.55)**2)+.30*np.exp(-(sh/.16)**2)+.05*np.sin(th*9+i*3)); bone(q,w,.30*w+.006*k_,10,bones[i%4],ease(th))
    # long beams tie the hoops together: ridge, two on each flank, and the lips of the keel. They break off short beyond the last hoop
    Q=lambda x,th,f=1.:(lambda s:ring(x,s*f,np.interp(x,X[::-1],T[::-1]),th,np.interp(x,X[::-1],(np.arange(N)*1.7)[::-1])))(np.interp(x,X[::-1],F[::-1]))
    for th0,x0,x1,w in((0.,.72,-.22,.026),(.04,-.34,-.95,.022),(.98,.86,-.55,.013),(-.90,.76,-.90,.014),(1.86,.90,-.92,.024),(-1.86,.88,-.94,.024)):
        t,k_=stump(np.linspace(0,1,44)); x=x0+(x1-x0)*t; th=th0+.07*np.sin(x*5+th0*3); q=Q(x,th,1.03); ww=w*k_*(1+.10*np.sin(x*17+th0)); bone(q,ww*1.25,ww*.62,8,bones[int(abs(th0)*7)%4],ease(th))
    # the keel, two layers thick
    lip=lambda u,s:1.84+.07*np.sin(u*13+s)+.05*np.sin(u*29+s*2)
    def hull(f):
        def g(u,v): 
            e=.10*np.sin(v*9+1)+.05*np.sin(v*23); x=(.93+.6*e)-(1.84+.6*e+.5*(.08*np.sin(v*7)+.04*np.sin(v*31)))*u; th=lip(u,0)*(1-v)+(2*P-lip(u,2))*v; q=Q(x,th,f+.022*np.sin(u*37+v*11)*np.sin(v*19+u*8)*np.sin(v*P)); return q[...,0],q[...,1],q[...,2]
        return g
    M.sheet(hull(1.03),100,29,sp,None,mat=SKIN); M.sheet(hull(.955),50,14,sp,None,mat=SKIN,flip=True)
    # smoked skin over the bays
    for i in range(N-1):
        for j,(a0,a1) in enumerate(((.0,1.0),(1.0,1.90),(-.0,-.92),(-.92,-1.90))):
            if (i,j) in((2,0),(4,3),(0,1),(5,2)): continue                                         # a few bays stand open
            fx=films[(2,0,2,1,2,3,2)[(i*3+j*2)%7]]
            def g(u,v,i=i,a0=a0,a1=a1):
                th=a0+(a1-a0)*v; a=ring(X[i],F[i],T[i],th,i*1.7); b=ring(X[i+1],F[i+1],T[i+1],th,(i+1)*1.7); q=a*(1-u[...,None])+b*u[...,None]; q=q+(mid(q[...,0])-q)*(.13*np.sin(u*P)*(.75+.25*np.sin(v*9+i)))[...,None]; return q[...,0],q[...,1],q[...,2]
            M.sheet(g,8,11,fx,mat=VEIL,bend=lambda u,v,a0=a0,a1=a1:ease(a0+(a1-a0)*v))
    # tracery: fine arches in every bay, tied by finer bars. They give the windows their scale
    for i in range(N-1):
        for f in((.33,.67) if X[i]-X[i+1]>.24 else (.5,)):
            th=np.linspace(-1.9,1.9,27); q=ring(X[i],F[i],T[i],th,i*1.7)*(1-f)+ring(X[i+1],F[i+1],T[i+1],th,(i+1)*1.7)*f; m=mid(q[:,0]); q=q+(m-q)*.085; s=.0062*(1+.5*np.abs(th/1.9)**3); blade(M,q,q-m,s*1.4,s,5,bones[(i+1)%4],ease(th))
        for th0 in(-1.45,-.52,.50,1.42):
            f=np.linspace(0,1,6); q=np.stack([ring(X[i],F[i],T[i],np.array([th0]),i*1.7)[0]*(1-g_)+ring(X[i+1],F[i+1],T[i+1],np.array([th0]),(i+1)*1.7)[0]*g_ for g_ in f]); m=mid(q[:,0]); q=q+(m-q)*(.10*np.sin(f*P))[:,None]; blade(M,q,q-m,.0045,.0038,4,(bones[i%4][0]+700,bones[i%4][1],700,330),np.full(6,ease(th0)))
    # piers inside the nave, from the keel up into the vault
    for i in range(1,N-1):
        for sg in(1,-1):
            p=ring(X[i],F[i]*.95,T[i],np.array([sg*2.45]),i*1.7)[0]; q=ring(X[i],F[i]*.95,T[i],np.array([sg*.62]),i*1.7)[0]; w=np.linspace(0,1,12); c=p+(q-p)*w[:,None]+np.stack([0*w,0*w,-sg*.05*np.sin(w*P)],-1); s=.0095*(1+1.1*np.abs(2*w-1)**3); blade(M,c,np.tile([1.,0,.2],(12,1)),s,s,6,(bones[i%4][0]+300*i,bones[i%4][1],800,330),.1*w)
    x=np.linspace(.94,-.98,96)
    for k in range(3): a=x*(9+2*k)+k*2.1; w=(.012 if k==0 else .0065)*np.ones(96); c=mid(x)+around(a)*(.004+.016*(k>0)); blade(M,c,np.tile([0,1.,.2],(96,1)),w,w,6 if k==0 else 5,co,np.zeros(96))
    snap(M); M.save('eel',rays=RAYS)

def manta():
    """The pressure sail: a lens of dark glass that never closed into a ring. The wind of Neptune goes through its opening and over the sheets that peel from its rim."""
    M=Craft(4096); r=np.random.default_rng(12); A0,A1=-.75,5.35                                     # where the ring begins and where it runs out
    ang=lambda u:A0+(A1-A0)*u
    fat=lambda u:np.clip(np.sin(np.clip(u,0,1)**.86*P),0,1)**.62*(.04+.96*ss(-.04,.34,u))*(.05+.95*ss(1.03,.66,u))
    wide=lambda u:.010+.285*fat(u)*(1+.10*np.sin(u*9)); thick=lambda u:.004+.105*fat(u)**1.6
    def mid(u): a=ang(u); k=1+.42*ss(.80,1.02,u)+.10*ss(.14,0,u); return np.stack([(.40*np.cos(a)-.02)*k-.40*ss(.78,1.05,u)**1.5,.17*(u-.5)*2+.05*np.sin(a*2),.64*np.sin(a)*k],-1)
    def frame(u): t=nrm(mid(u+.004)-mid(u-.004)); a=ang(u); o=np.stack([np.cos(a)*1.2,-.34+0*a,np.sin(a)],-1); o=nrm(o-t*(o*t).sum(-1,keepdims=True)); n=np.cross(t,o); n=n*np.sign(n[...,1:2]+1e-9); return o,n
    def body(sg):
        def f(u,v): m=mid(u); o,n=frame(u); s=2*v-1; q=m+o*(s*wide(u)*(1+.05*np.sin(u*40)*np.clip(s,0,1)))[...,None]+n*(sg*thick(u)*np.maximum(0,1-np.abs(s)**2.2)**.72*(1 if sg>0 else .62))[...,None]; return q[...,0],q[...,1],q[...,2]
        return f
    ink,sea,plum,frost=rgb(.003,.004,.007),rgb(.007,.012,.021),rgb(.014,.009,.020),rgb(.26,.31,.37)
    def skin(under):
        c=Skin(4090,1240 if not under else 1000,1500,5+under); u,v=c.x,c.y; n=c.noise(16,6,5); s=np.abs(2*v-1); lines=np.sin(v*120+7*c.noise(10,5,3)+u*26); pl,ip=c.cells(90,3.4); sm,_=c.cells(9000,1.8); fl=c.noise(20,160,3)
        c.H+=(.0040*ss(0,.10,pl)+.0010*ss(-.3,.9,lines)+.0002*ss(0,.5,sm)+.0110*n+.0010*fl).astype(np.float32); c.C=(ink*(1-n[...,None])+sea*n[...,None])*(.75+.5*ip[...,None]); lay(c,ss(.45,.75,c.noise(12,5,4)),plum,.55); lay(c,ss(.035,0,pl),ink*.4,.8); lay(c,ss(.45,.9,c.noise(6,9,6))*(.05+.95*s**2),frost,.16); lay(c,ss(.93,1.,s),frost*.5,.3)
        for q in range(16):                                                                         # scars of a long life in the wind
            x,y=c.r.random()*c.w,c.r.random()*c.h; an=.25*c.r.normal(); L=150+500*c.r.random(); d=np.abs((c.X-x)*-math.sin(an)+(c.Y-y)*math.cos(an)+9*np.sin(c.X*.013+q)); l=((c.X-x)*math.cos(an)+(c.Y-y)*math.sin(an))/L; m=ss(3.5,1,d)*ss(0,.1,l)*ss(1,.8,l); lay(c,m,frost,.55); c.H-=(.0012*m).astype(np.float32)
        for q in range(26 if not under else 16): bolt(c,(.10+.80*c.r.random())*c.w,(.30+.4*c.r.random())*c.h,c.r.random()*2*P,500+500*c.r.random(),5.5,.8)
        c.E=np.clip(blur(c.E,1.5)*.65+blur(c.E,7)*.9+blur(c.E,34)*1.3,0,1)*ss(1.,.75,s)*ss(0,.08,u)*ss(1,.88,u); c.H*=ss(1.,.97,s); return c
    T=skin(0); t1=M.put(T,0,0,rough=.0006); U=skin(1); u1=M.put(U,0,1250,rough=.0006)
    M.sheet(body(1),200,27,t1,T,rise=.9,mat=SKIN,flip=True); M.sheet(body(-1),170,19,u1,U,rise=.6,mat=SKIN)
    # ---- sheets: glass skin in layers, with veins that follow the wind and an edge in rags
    sheets=[]
    for k in range(3):
        c=Skin(2040 if k<2 else 4090,1000 if k<2 else 780,1400,60+k); u,v=c.x,c.y; n=c.noise(9,5,5); st=c.noise(150,3,4); run=ss(.045,0,np.abs(((u*(13 if k<2 else 24)+.8*np.sin(v*3+u*7)+.5*n)%1)-.5)); net=ss(.05,0,c.cells(420,.5)[0])*.4; vein=np.maximum(run*(1-.5*v),net); edge=.97-.42*c.noise(14,2,3)*c.noise(60,2,3)*2*.8-.10*c.noise(200,2,2); keep=ss(0,.02,edge-v)*(1-ss(.70,.72,c.noise(30,7,3)+.12*v)); rim=np.exp(-((edge-v)/.012)**2)
        c.C=(rgb(.004,.008,.017)*(1-v[...,None])+rgb(.012,.011,.025)*v[...,None])*(.5+.9*st[...,None]); lay(c,vein,rgb(.020,.031,.054),.7); lay(c,ss(.5,.9,c.noise(14,4,6)),frost,.12); lay(c,rim,frost,.35)
        c.H=((.0035+.0255*np.clip(.72*(1-v)**1.1+.26+.35*vein+.30*(st-.5)+.40*rim,0,1))*keep).astype(np.float32); c.E=(.30*vein*(1-v)**3*ss(.5,.7,c.noise(12,3,3))).astype(np.float32); sheets.append(M.put(c,(0,2045,0)[k],(2260,2260,3270)[k],rough=0.))
    def peel(u0,u1,v0,L,lift,sg,tile,h,nu=44,nv=13):
        """A sheet that leaves the lens along part of its rim, rises, and is carried away behind."""
        f=body(sg)
        def g(u,v):
            a=u0+(u1-u0)*u; q=np.stack(f(a,np.full(u.shape,v0)),-1); o,n=frame(a); l=L*np.abs(np.sin(np.clip(u,0,1)*P))**.9*(.80+.25*np.sin(u*5+h)); side=1. if v0>.5 else -.8
            q=q+o*(side*l*v*(1-.30*v))[...,None]+n*(lift*l*np.sin(v*1.7)+.020*np.sin(u*15+v*5+h)*v)[...,None]; q[...,0]-=.55*l*v**2; q[...,2]+=.05*np.sin(v*4+h)*v; return q[...,0],q[...,1],q[...,2]
        M.sheet(g,nu,nv,tile,mat=VEIL,bend=lambda u,v:v*L/.5)
    for q in((.06,.62,.985,.34,.05,1,2,0.),(.28,.90,.97,.50,-.30,-1,2,1.7),(.40,.92,.86,.52,.34,1,0,3.1),(.16,.55,.80,.26,.62,1,1,4.4),(.50,.94,.66,.38,.75,1,1,5.2),(.12,.50,.99,.40,-.75,-1,0,2.4),(.60,.94,.99,.56,.02,1,0,.9)): peel(*q[:6],sheets[q[6]],q[7])
    # ---- strings across the opening, which the wind plays, and lines let down into the clouds
    bone=(300,2300,1500,700)
    for k in range(15):
        a=.16+.30*k/14+.01*r.normal(); b=.90-.36*k/14+.02*r.normal(); w=np.linspace(0,1,14); p=np.stack(body(1)(np.array([a]),np.array([.06])),-1)[0]; q=np.stack(body(1)(np.array([b]),np.array([.06])),-1)[0]; c=p+(q-p)*w[:,None]+np.array([0,-.10-.05*r.random(),0])*np.sin(w*P)[:,None]; blade(M,c,np.tile([.2,1.,.1],(14,1)),.0016+.007*np.abs(2*w-1)**6,.0014+.004*np.abs(2*w-1)**6,4,(100,40,3000,400),np.zeros(14))
    for k in range(18):
        a=.12+.80*(k+.6*r.random())/18; w=np.linspace(0,1,30); p=np.stack(body(-1)(np.array([a]),np.array([.35+.4*r.random()])),-1)[0]; L=.35+.75*r.random()**1.5; h=r.random()*6; c=p+np.stack([-.45*L*w**1.8+.02*np.sin(w*5+h),-L*w*(1-.25*w),.05*np.sin(w*4+h)*w],-1); s=.0040*(1-.75*w)+.0055*np.exp(-((w-.97)/.03)**2)+.006*np.exp(-(w/.05)**2); blade(M,c,np.tile([0,.1,1.],(30,1)),s,s*.8,4,(100,1300,3600,200),w*.75)
    snap(M); M.save('manta',rays=RAYS)
if __name__=='__main__':
    for f in(eel,manta):
        if len(sys.argv)<3 or f.__name__ in sys.argv[2:]: f()
