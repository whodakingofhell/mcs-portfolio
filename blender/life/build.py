# The ships and species of the opening, as small meshes. Everything here is original and made from curves.
# usage: python build.py outdir      Nose points to +x, up is +y, left and right are z. Needs numpy and Blender's mathutils (pip install bpy).
import numpy as np, sys, gzip, math, os, random
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
P=np.pi; OUT=sys.argv[1] if len(sys.argv)>1 else '.'; R=np.random.default_rng(5)
HULL,LIGHT,SKIN,VEIL,FLAME=0,1,2,3,4                                                          # what a part is made of
def ss(a,b,x): x=np.clip((x-a)/(b-a),0,1); return x*x*(3-2*x)
class Mesh:
    def __init__(s): s.p=[];s.n=[];s.f=[];s.m=[];s.g=[];s.w=[];s.c=0
    def grid(s,f,nu,nv,mat,glow=0.,wrap=False,flip=False,bend=None):
        u,v=np.meshgrid(np.linspace(0,1,nu),np.linspace(0,1,nv+1)[:-1] if wrap else np.linspace(0,1,nv),indexing='ij'); q=np.stack(np.broadcast_arrays(*f(u,v)),-1)*1.; nv2=q.shape[1]; i=np.arange(nu*nv2).reshape(nu,nv2); j=np.roll(i,-1,1) if wrap else i[:,1:]; a=i if wrap else i[:,:-1]
        F=np.concatenate([np.stack([a[:-1],a[1:],j[1:]],-1).reshape(-1,3),np.stack([a[:-1],j[1:],j[:-1]],-1).reshape(-1,3)]); q=q.reshape(-1,3)
        if wrap: c=q.mean(0); flip=np.einsum('ij,ij->i',q[F[:,0]]-c,np.cross(q[F[:,1]]-c,q[F[:,2]]-c)).sum()<0
        if flip: F=F[:,::-1]
        k=np.cross(q[F[:,1]]-q[F[:,0]],q[F[:,2]]-q[F[:,0]]); ok=np.linalg.norm(k,axis=1)>1e-12; F=F[ok]; k=k[ok]; n=np.zeros_like(q); [np.add.at(n,F[:,c],k) for c in range(3)]
        # points that share a place share a normal, so seams and tips stay smooth
        key=np.unique(np.round(q,6),axis=0,return_inverse=True)[1].ravel(); t=np.zeros((key.max()+1,3)); np.add.at(t,key,n); n=t[key]; n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-12
        g=glow(u,v) if callable(glow) else np.full(u.shape,glow); s.p.append(q); s.n.append(n); s.f.append(F+s.c); s.m.append(np.full(len(q),mat)); s.g.append(np.asarray(g,float).ravel()); s.w.append(np.zeros(len(q)) if bend is None else np.asarray(bend(u,v),float).ravel()); s.c+=len(q)
    def tube(s,path,rad,nu,nv,mat,glow=0.,sq=1.,flat=1.,bend=None):
        """A tube along path(t), with radius rad(t)."""
        t=np.linspace(0,1,nu); c=np.stack([np.broadcast_to(np.asarray(a,float),t.shape) for a in path(t)],-1); d=np.gradient(c,axis=0); d/=np.linalg.norm(d,axis=1,keepdims=True)+1e-9; up=np.array([0,1.,0]); a=np.cross(d,up); bad=np.linalg.norm(a,axis=1)<.05; a[bad]=np.cross(d[bad],[0,0,1.]); a/=np.linalg.norm(a,axis=1,keepdims=True); b=np.cross(a,d); r=np.broadcast_to(rad(t),t.shape)
        def f(u,v):
            i=np.round(u*(nu-1)).astype(int); w=v*2*P; ca,sa=np.cos(w),np.sin(w); ca=np.sign(ca)*np.abs(ca)**sq; sa=np.sign(sa)*np.abs(sa)**sq; q=c[i]+(a[i]*ca[...,None]+b[i]*(sa*flat)[...,None])*r[i][...,None]; return q[...,0],q[...,1],q[...,2]
        s.grid(f,nu,nv,mat,glow,wrap=True,bend=bend)
    def flame(s,c,L,w):
        for a in(0,P/3,2*P/3): s.grid(lambda u,v:(c[0]-L*u,c[1]+np.cos(a)*w*(2*v-1)*(1-.55*u),c[2]+np.sin(a)*w*(2*v-1)*(1-.55*u)),12,7,FLAME,lambda u,v:(1-u)**1.6*(1-np.abs(2*v-1))**1.3)
    def box(s,c,h,mat=HULL,glow=0.,yaw=0.,tilt=0.,taper=1.):
        for ax in range(3):
            for sg in(-1,1):
                def f(u,v,ax=ax,sg=sg):
                    q=[None]*3; q[ax]=np.full(u.shape,float(sg)); q[(ax+1)%3]=u*2-1; q[(ax+2)%3]=(v*2-1)*sg; k=np.where(q[1]>0,taper,1); x,y,z=q[0]*h[0]*k,q[1]*h[1],q[2]*h[2]*k; x,y=x*np.cos(tilt)-y*np.sin(tilt),x*np.sin(tilt)+y*np.cos(tilt); x,z=x*np.cos(yaw)+z*np.sin(yaw),-x*np.sin(yaw)+z*np.cos(yaw); return x+c[0],y+c[1],z+c[2]
                s.grid(f,2,2,mat,glow)
    def save(s,name,rays=72,reach=.5,soft=()):
        p,n,f,m,g=np.concatenate(s.p),np.concatenate(s.n),np.concatenate(s.f),np.concatenate(s.m),np.concatenate(s.g)
        solid=f[~np.isin(m[f[:,0]],(VEIL,FLAME))]; tree=BVHTree.FromPolygons([Vector(q) for q in p],[tuple(int(i) for i in q) for q in solid]); ao=np.ones(len(p)); dirs=R.normal(size=(rays,3)); dirs/=np.linalg.norm(dirs,axis=1,keepdims=True); size=np.abs(p).max()
        for i in range(len(p)):
            if m[i] in(VEIL,FLAME,LIGHT): continue
            d=dirs*np.sign(dirs@n[i])[:,None]; o=Vector(p[i]+n[i]*.004*size); w=d@n[i]; hit=0.
            for q,k in zip(d,w):
                h=tree.ray_cast(o,Vector(q),reach*size)
                if h[0] is not None: hit+=k*(1-h[3]/(reach*size))
            ao[i]=1-hit/w.sum()
        order=np.argsort(np.where(m[f[:,0]]==FLAME,2,np.where(m[f[:,0]]==VEIL,1,0)),kind='stable'); f=f[order]; assert len(p)<65536
        v=np.zeros(len(p),dtype=[('p','<i2',4),('n','i1',4),('x','u1',4)]); v['p'][:,:3]=np.round(p/size*32767); v['p'][:,3]=np.round(np.clip(np.concatenate(s.w),0,1)*32767); v['n'][:,:3]=np.round(n*127); v['x'][:,0]=np.clip(ao,0,1)*255; v['x'][:,1]=m; v['x'][:,2]=np.clip(g,0,1)*255
        solid=int((~np.isin(m[f[:,0]],(VEIL,FLAME))).sum())*3; raw=np.array([len(p),f.size,solid],'<u4').tobytes()+np.array([size],'<f4').tobytes()+v.tobytes()+f.astype('<u2').tobytes(); z=gzip.compress(raw,9,mtime=0); open(os.path.join(OUT,name+'-v1.bin'),'wb').write(z); print(f'{name:9} {len(p):6} points {len(f):6} faces {len(z)//1024} KB  ao {ao.mean():.2f}',flush=True)

def ark():
    """A gate the size of a city: an eye of dark stone, stepped like an amphitheatre. Small ships pass through the middle."""
    M=Mesh(); r=np.random.default_rng(3); STEP=8
    out=lambda t:(1.02*np.sign(np.cos(t))*np.abs(np.cos(t))**1.12-.02*np.cos(2*t),.40*np.sin(t)*(1+.16*np.sin(t)**2)); inn=lambda t:(.335*np.cos(t)+.10,.185*np.sin(t))
    # the profile from the rim of the eye to the outer edge: every step is a wall and a floor
    prof=[]; H=lambda q:.022+.135*np.sin(np.clip(q,0,1)*P)**.8*(1-.35*q)
    for k in range(STEP): a,b=k/STEP,(k+1)/STEP; prof+=[(a,H(a+.5/STEP)),(b-.012,H(a+.5/STEP)-.002)]
    prof.append((1.,.004)); prof=np.array(prof); L=len(prof); side=np.concatenate([prof*[1,1],prof[::-1]*[1,-1]]); m=len(side)
    def disc(u,v):
        t=u*2*P; k=np.clip(np.round(v*m).astype(int),0,m-1); q,z=side[k,0],side[k,1]; ox,oy=out(t); ix,iy=inn(t); cut=((np.floor(u*22+.35*np.floor(np.minimum(q,.999)*STEP))*7+np.floor(np.minimum(q,.999)*STEP)*3)%5); z=z*(1+.022*(cut-2)*(q>.05)*(q<.97)); return ix+(ox-ix)*q,iy+(oy-iy)*q,z
    M.grid(disc,221,m,HULL,wrap=True)
    for sg in(-1,1):
        for q in(2,5):
            z=H((q+.5)/STEP); M.grid(lambda u,v:(inn(u*2*P)[0]+(out(u*2*P)[0]-inn(u*2*P)[0])*(q/STEP-.004),inn(u*2*P)[1]+(out(u*2*P)[1]-inn(u*2*P)[1])*(q/STEP-.004),sg*(z*1.02+.007*(v-.5))),200,2,LIGHT,lambda u,v:.55+.45*(np.sin(u*400)>-.4))
        M.grid(lambda u,v:(inn(u*2*P)[0]*1.0,inn(u*2*P)[1],sg*(.010+.004*v)),220,2,LIGHT,1.)
    # towers on the steps, more towards the crown
    for k in range(110):
        t=(P/2+r.normal()*.75)*(1 if r.random()<.62 else -1); q=r.random()*.72+.12; sg=1 if r.random()<.5 else -1; ox,oy=out(t); ix,iy=inn(t); h=.010+.050*r.random()**3; w=.004+.009*r.random(); M.box((ix+(ox-ix)*q,iy+(oy-iy)*q,sg*(H(q)+h*.8)),(w,w*(1+2*r.random()),h),taper=.8)
    for x,h,w in((.02,.34,.017),(.07,.20,.012),(-.05,.24,.014),(-.12,.13,.011),(.13,.12,.009)): y=out(math.acos(x/1.05))[1]; M.box((x,y+h*.42,0),(w,h/2,w*1.5),taper=.30); M.box((x*.8,-y-h*.20,0),(w*.8,h*.24,w*1.2),taper=2.4)
    for y in(-.055,0,.055): M.tube(lambda t:(-.97-.07*t,y+0*t,0*t),lambda t:.020*(1+.3*t),4,10,HULL); M.flame((-1.04,y,0),.48,.020)
    M.save('ark')
def skiff():
    M=Mesh()
    def hull(u,v): w=v*2*P; r=np.sin(np.clip(u*1.06,0,1)*P)**.62*.145; r=np.where(u>.93,.06,r); x=.95-1.55*u; return x,r*np.sin(w)*.62+.02*np.sin(u*P),np.sign(np.cos(w))*np.abs(np.cos(w))**1.3*r
    M.grid(hull,20,10,HULL,wrap=True)
    for s in(-1,1):
        def wing(u,v,s=s,k=0): c=v*2*P; ch=.40*(1-u)**.8+.035; x=.02+.55*u*u-.36*u*(1-u)*2+np.cos(c)*ch*.5; return x,.02+.20*u**1.7+np.sin(c)*.028*(1-u*.8),s*(.08+.78*u)
        M.grid(wing,12,10,HULL,wrap=True,flip=s<0)
        def fin(u,v,s=s): c=v*2*P; return -.42-.30*u+np.cos(c)*(.13-.09*u),-.02-.26*u+np.sin(c)*.004,s*(.07+.16*u+np.sin(c)*.012)
        M.grid(fin,6,8,HULL,wrap=True,flip=s>0)
        M.tube(lambda t,s=s:(-.32-.34*t,.03+0*t,s*.115+0*t),lambda t:.05-.012*t,5,8,HULL); M.flame((-.655,.03,s*.115),1.5,.040)
    M.grid(lambda u,v:(.62-.22*u,.066+.028*np.sin(u*P),(v-.5)*.09*np.sin(np.clip(u+.12,0,1)*P)**.5),5,4,LIGHT,.8)
    M.save('skiff')
def eel():
    """Lives between Saturn's rings. A long ribbed body, a crest like a sail and a crown of feelers."""
    M=Mesh()
    rad=lambda t:(.050*ss(0,.07,t)**.6*(1-.86*ss(.12,1,t))+.010*np.exp(-((t-.09)/.05)**2))*(1+.075*np.abs(np.sin(t*95))*ss(.07,.16,t))+.0016
    M.tube(lambda t:(1-2*t,0*t,0*t),rad,230,14,SKIN,lambda u,v:np.exp(-((np.abs(v-.5)-.27)/.03)**2)*(np.sin(u*190)>.2)*ss(.08,.14,u)*(1-u),flat=1.12)
    M.grid(lambda u,v:(.86-1.72*u-.05*v,rad(np.clip(.07+.86*u,0,1))*.98+v*(.105*np.sin(np.clip(u*1.02,0,1)*P)**.55*(1+.16*np.sin(u*64)))+.0,.0*u),150,5,VEIL,lambda u,v:v**3)
    M.grid(lambda u,v:(.70-1.62*u-.03*v,-rad(np.clip(.15+.81*u,0,1))*.98-v*.055*np.sin(u*P)**.6,.0*u),90,3,VEIL,lambda u,v:v**3)
    for k in range(9):
        a=k/9*2*P; q=.6+.4*np.sin(a)
        M.tube(lambda t,a=a,q=q:(.975+.20*np.sin(t*2.2)-.62*t*t*q,(.026+.115*np.sin(t*1.7))*np.sin(a),(.026+.115*np.sin(t*1.7))*np.cos(a)),lambda t:.0085*(1-t)**.7+.0008,18,5,SKIN,lambda u,v:ss(.82,1,u))
    for s in(-1,1):
        for k in range(5): M.tube(lambda t,s=s,k=k:(.84-.045*k-.12*t,-.012-.05*t,s*(.044+.10*t*(1-.5*t)*(1-.12*k))),lambda t:.012*np.sin(np.clip(t*.93+.07,0,1)*P)**.6,8,6,SKIN,lambda u,v:u**4)
    M.save('eel')
def manta():
    """Grazes on the light of Neptune. Wings like weather, a back like a reef."""
    M=Mesh()
    half=lambda z:(.60*(1-np.abs(z)**1.55)**.9+.018,-.50*np.abs(z)**1.6,)
    def wing(u,v):
        z=np.sin((u-.5)*P)*1.; z=np.sign(z)*np.abs(z)**.92; c=v*2*P; ch,sw=half(z); a=np.abs(z); t=.050*(1-a)**1.1+.004+.105*np.exp(-(z/.17)**2)*(1+.3*np.cos(c))+.03*np.exp(-(z/.06)**2)*np.maximum(0,np.sin(c)); x=np.cos(c)*ch*.5; y=np.sin(c); fr=1+.035*np.sin(z*46)*ss(-.15,-.45,np.cos(c))*(a>.1)
        ridge=.006*np.sin(x*40+a*9)*np.maximum(0,y)*(1-a); return x*fr+sw+.05,np.sign(y)*np.abs(y)**.9*t+ridge+.07*a**2,z
    M.grid(wing,132,34,SKIN,lambda u,v:np.maximum(np.exp(-((v-.5)/.022)**2)*(np.sin(u*210)>.0),np.exp(-((v-.80)/.012)**2)*(np.sin(u*150)>.35)),wrap=True)
    M.tube(lambda t:(-.22-1.15*t,.03+.02*np.sin(t*5),0*t),lambda t:.050*(1-t)**1.5+.0022,60,8,SKIN,lambda u,v:(np.sin(u*80)>.75)*u)
    for s in(-1,1):
        M.grid(lambda u,v,s=s:(.33+.30*u-.10*u*u+.035*np.cos(v*2*P)*(1-u*.6),-.01-.10*u*u+.012*np.sin(v*2*P),s*(.115-.035*u+.05*np.sin(u*P))+s*.05*np.cos(v*2*P)*(1-u)**.5),14,10,SKIN,lambda u,v:u**6,wrap=True,flip=s<0)
        M.grid(lambda u,v,s=s:(-.26-.30*u-.05*v,.045+.16*v*np.sin(u*P)**.7,s*(.05+.10*v)),18,4,VEIL,lambda u,v:v**2)
        for k in range(6): M.tube(lambda t,s=s,k=k:(.17-.055*k-.02*t,-.075-.012*np.sin(t*P),s*(.05+.075*t)),lambda t:.0065*np.sin(np.clip(t,.04,.96)*P),8,5,SKIN,.55)
        M.tube(lambda t,s=s:(-.50*t-.30,.02+.10*t,s*(.10+.26*t)),lambda t:.008*(1-t)+.0008,24,5,SKIN,lambda u,v:ss(.7,1,u))
    for k in range(26):
        t=k/25; x=.24-.52*t; M.tube(lambda q,x=x,k=k,t=t:(x-.05*q,.135-.08*t+.055*q*(1-.5*t)+.0*q,(.5-(k*7%5)/4)*.05*(1+q)),lambda q:.010*(1-q)+.0008,5,5,SKIN,lambda u,v:u**3)
    M.save('manta')
def moth():
    """Feeds on moonlight. Four wings of thin gold skin."""
    M=Mesh()
    M.tube(lambda t:(.34-.92*t,-.02*np.sin(t*P)-.05*t*t,0*t),lambda t:(.030+.050*np.exp(-((t-.27)/.12)**2)+.042*np.exp(-((t-.56)/.24)**2)+.012*np.exp(-((t-.06)/.05)**2))*np.sin(np.clip(t*1.02+.02,0,1)*P)**.45*(1+.07*np.sin(t*70)*ss(.36,.44,t)),84,14,SKIN,lambda u,v:np.exp(-((np.abs(v-.75)-0)/.03)**2)*(np.sin(u*70)>.3)*ss(.4,.5,u))
    for s in(-1,1):
        def fore(u,v,s=s):
            z=.05+u*.98; lead=.18+.34*u-.62*u**3.2; trail=.02-.20*u-.02*np.sin(u*9)-.10*u**2+.42*ss(.75,1,u)*0; x=lead+(trail-lead)*v; tip=ss(.86,1,u); x=x*(1-tip)+(-.22)*tip; return x,.035+.13*u*u+.018*np.sin(v*P)*(1-u)+.010*np.sin(v*22+u*4)*u,s*z
        def hind(u,v,s=s):
            a=.42+1.18*v; r=.06+(.62+.10*np.sin(v*P)+.22*np.exp(-((v-.86)/.10)**2)+.018*np.cos(v*40))*u; return -.03-r*np.sin(a)*.98,.02+.03*u*u+.008*np.sin(v*26)*u,s*(.035+r*np.cos(a)*.86)
        M.grid(fore,40,20,VEIL,lambda u,v:np.maximum(np.maximum(ss(.93,1,u),ss(.95,1,v)*u),np.exp(-(((u-.60)/.07)**2+((v-.42)/.13)**2)**1.5)),flip=s>0); M.grid(hind,28,34,VEIL,lambda u,v:np.maximum(ss(.94,1,u),np.exp(-(((u-.62)/.10)**2+((v-.5)/.09)**2)**1.5)),flip=s<0)
        M.tube(lambda t,s=s:(.18+.34*t-.62*t**3.2,.035+.13*t*t,s*(.05+.98*t)),lambda t:.011*(1-t)+.0025,40,6,SKIN)
        M.tube(lambda t,s=s:(.32+.34*t,.02+.16*np.sin(t*1.8),s*(.02+.24*t*t)),lambda t:.0045*(1-.7*t),18,5,SKIN)
        for k in range(16):
            t=(k+2)/18
            for q in(-1,1): M.tube(lambda w,t=t,q=q,s=s:(.32+.34*t+.045*w,.02+.16*np.sin(t*1.8)+q*.045*w*np.sin(t*P)**.5,s*(.02+.24*t*t+.02*w)),lambda w:.0018*(1-.6*w),3,3,SKIN,.25)
        for k in range(3): M.tube(lambda t,k=k,s=s:(.14-.10*k-.10*t*(k-.6),-.05-.20*np.sin(t*2.1),s*(.03+.13*np.sin(t*2.6))),lambda t:.0075*(1-.75*t),14,5,SKIN)
        M.grid(lambda u,v,s=s:(.325+.020*np.cos(u*P),.012+.020*np.sin(u*P)*np.cos(v*2*P),s*(.024+.016*np.abs(np.sin(u*P)*np.sin(v*2*P)))),8,10,LIGHT,.35,wrap=True)
    M.save('moth')
def shell():
    """A nautilus that crosses the glare of Mercury. Its shell is the only shade there."""
    M=Mesh(); turns=2.55; T=lambda u:u*turns*2*P; b=.158; A=.62/np.exp(b*turns*2*P)
    def f(u,v):
        t=T(u); w=v*2*P; rr=A*np.exp(b*t); tube=rr*.52; rib=1+.028*np.sin(t*15)*ss(.25,.6,u)+.012*np.sin(t*60)*ss(.5,.8,u); c=np.cos(w)*tube*rib; z=np.sin(w)*tube*1.12*rib; q=rr*.62+c; an=t-turns*2*P-.55; return q*np.cos(an),-q*np.sin(an),z
    M.grid(f,210,22,HULL+0,lambda u,v:(np.sin(T(u)*15)>.93)*(np.abs(np.sin(v*2*P))<.8)*ss(.55,.9,u)*.55,wrap=True)
    M.m[-1][:]=SKIN; an=-.55; rr=A*np.exp(b*turns*2*P); cx,cy=rr*.62*np.cos(an),-rr*.62*np.sin(an); d=np.array([np.sin(-an),np.cos(an),0]); d=-np.array([np.sin(an)*1.,np.cos(an),0]); d=np.array([math.sin(.55),-math.cos(.55),0])*1.
    d=np.array([np.gradient(f(np.array([.98,.99,1.]),np.zeros(3))[0])[1],np.gradient(f(np.array([.98,.99,1.]),np.zeros(3))[1])[1],0]); d/=np.linalg.norm(d); e=np.array([-d[1],d[0],0]); o=np.array([cx,cy,0]); tb=rr*.52
    def pt(a,b_,c): q=o+0; return o[0]+d[0]*a+e[0]*b_,o[1]+d[1]*a+e[1]*b_,c
    M.grid(lambda u,v:pt(-.05+.17*np.sin(u*P/2),np.cos(v*2*P)*tb*.93*np.cos(u*P/2),np.sin(v*2*P)*tb*1.04*np.cos(u*P/2)),12,22,SKIN,0,wrap=True)
    for s in(-1,1): M.grid(lambda u,v,s=s:pt(.0+.050*np.sin(u*P)*np.cos(v*2*P),.02+.050*np.sin(u*P)*np.sin(v*2*P),s*(tb*.86+.045*np.cos(u*P/2))),8,14,LIGHT,lambda u,v:np.exp(-((u-.42)/.16)**2)*.8,wrap=True,flip=s>0)
    r=np.random.default_rng(2)
    for k in range(34):
        a=k*2.399; q=.24*math.sqrt((k+.5)/34); L=.42+.40*r.random(); h=r.random()*6; cu=r.random()*.8+.2
        M.tube(lambda t,a=a,q=q,L=L,h=h,cu=cu:pt(.05+L*t*(1-.25*t*cu),q*math.cos(a)*(1+1.2*t)+.05*np.sin(t*5+h)*t-.10*t*t*cu,q*math.sin(a)*(1+1.3*t)+.05*np.cos(t*4.4+h)*t),lambda t:.0165*(1-t)**.8+.0015,20,5,SKIN,lambda u,v:ss(.88,1,u),bend=lambda u,v:u)
    M.save('shell')
def medusa():
    """Rises from the storms of Jupiter in herds. The bell is thin enough to see the lamp inside."""
    M=Mesh()
    pro=lambda u:(np.sin(u*P*.5)**.85*.46*(1+.10*ss(.72,1,u)),.42*np.cos(u*P*.5)**.8-.06*ss(.8,1,u))
    def bell(u,v): r,y=pro(u); w=v*2*P; lob=1+.030*np.cos(w*16)*ss(.55,1,u); return r*lob*np.cos(w),y-.030*np.abs(np.sin(w*8))*ss(.85,1,u)*-1+.25,r*lob*np.sin(w)
    M.grid(bell,34,96,VEIL,lambda u,v:np.maximum(ss(.95,1,u),(np.abs(np.sin(v*16*P))<.10)*ss(.12,.4,u)*.65),wrap=True)
    M.grid(lambda u,v:(np.sin(u*P*.5)*.25*np.cos(v*2*P)*(1+.14*np.cos(v*8*P)*u),.30+.25*np.cos(u*P*.5)*.8,np.sin(u*P*.5)*.25*np.sin(v*2*P)*(1+.14*np.cos(v*8*P)*u)),12,40,SKIN,lambda u,v:.55-.3*u,wrap=True)
    r=np.random.default_rng(8)
    for k in range(6):
        a=k/6*2*P; h=r.random()*6
        M.grid(lambda u,v,a=a,h=h:((.10+.05*np.sin(u*7+h))*np.cos(a)+(v-.5)*.13*(1-u)**.6*np.cos(a+1.2+u*4)+.018*np.sin(u*60+v*9),.30-1.05*u,(.10+.05*np.sin(u*7+h))*np.sin(a)+(v-.5)*.13*(1-u)**.6*np.sin(a+1.2+u*4)+.018*np.cos(u*60+v*9)),46,5,VEIL,lambda u,v:.12+np.abs(v-.5)**3*4*(1-u))
    for k in range(36):
        a=k/36*2*P; L=.9+.7*r.random(); h=r.random()*6; pr=.49
        M.tube(lambda t,a=a,L=L,h=h:(np.cos(a)*(pr+.05*np.sin(t*4+h)*t-.10*t),.19-L*t,np.sin(a)*(pr+.05*np.cos(t*3.4+h)*t-.10*t)),lambda t:.0036*(1-t)+.0008,22,3,SKIN,lambda u,v:.10+.9*(np.sin(u*40+h)>.92))
    M.save('medusa')
if __name__=='__main__':
    for f in(ark,skiff,eel,manta,moth,shell,medusa):
        if len(sys.argv)<3 or f.__name__ in sys.argv[2:]: f()
