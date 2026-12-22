# The Milky Way as a barred four-armed spiral, ray-marched from a density model (units: kiloparsecs). No outside picture is used.
# usage: python galaxy.py W H outdir frames...      python galaxy.py sky out.npy     (the same model seen from the Sun's place, for the sky behind the planets)
import numpy as np, math, sys, os, time
from numba import njit, prange
from PIL import Image
@njit(fastmath=True,cache=True)
def h3(x,y,z):
    n=(x*374761393+y*668265263+z*2147483647)&0xffffffff; n=((n^(n>>13))*1274126177)&0xffffffff; return ((n^(n>>16))&0xffffff)/16777215.0
@njit(fastmath=True,cache=True)
def vn(x,y,z):
    i,j,k=math.floor(x),math.floor(y),math.floor(z); a,b,c=x-i,y-j,z-k; a=a*a*(3-2*a); b=b*b*(3-2*b); c=c*c*(3-2*c); i=int(i);j=int(j);k=int(k); r=0.
    for u in(0,1):
        for v in(0,1):
            for w in(0,1): r+=h3(i+u,j+v,k+w)*(a if u else 1-a)*(b if v else 1-b)*(c if w else 1-c)
    return r
@njit(fastmath=True,cache=True)
def fbm(x,y,z,o):
    s=0.;a=.5;t=0.
    for _ in range(o): s+=a*vn(x,y,z); t+=a; a*=.55; x=x*2.03+17.1; y=y*2.03+3.7; z=z*2.03+9.2
    return s/t
@njit(fastmath=True,cache=True)
def arm(R,th,shift):                                            # 0..1, how close to one of four spiral arms
    ph=th-math.log(max(R,.3)/3.2)/math.tan(.225)+shift; q=(ph*4/(2*math.pi))%1.0; q=min(q,1-q)*2; m=(math.floor(ph*4/(2*math.pi)+.5))%4
    return q,(1.0 if m%2==0 else .62)
@njit(fastmath=True,cache=True)
def dens(x,y,z,lod):
    R=math.sqrt(x*x+y*y); th=math.atan2(y,x); az=abs(z)
    wx=x+1.1*(fbm(x*.55,y*.55,2.,3)-.5); wy=y+1.1*(fbm(x*.55,y*.55,8.,3)-.5); Rw=math.sqrt(wx*wx+wy*wy); tw=math.atan2(wy,wx)
    q,s=arm(Rw,tw,0.); lr=math.log(max(R,.3)); wd=.34+.26*fbm(x*.7+5,y*.7,1.,2); core=math.exp(-(q/wd)**2)*s; sp=fbm((th*1.0-lr*2.2)*3.6+40,(lr*2.4+th*.55)*3.0+20+1.5*vn(x*.9,y*.9,5.),1.,4); arms=min(1.,core+.95*max(0.,sp-.50)**1.1*2.4*math.exp(-(q/.95)**2)); edge=1/(1+math.exp((R-13.5)/.9)); inner=1/(1+math.exp(-(R-3.3)/.28))
    b=.48; bx=x*math.cos(b)+y*math.sin(b); by=-x*math.sin(b)+y*math.cos(b)+.55*(fbm(x*1.3+9,y*1.3,3.,3)-.5); bar=math.exp(-((abs(bx)/3.1)**3+(by/.75)**2)**.75-az/.42); bul=math.exp(-math.sqrt(x*x+y*y+(z*1.35)**2)/.52)
    n=fbm(x*1.9,y*1.9,z*3.+4,lod); f=fbm(x*5.2,y*5.2,z*7.,max(2,lod-1))
    old=(math.exp(-R/2.7)*1.5*math.exp(-az/.30)*(.22+.78*arms)*edge+bar*2.9+bul*11)
    yng=arms*inner*edge*math.exp(-R/7.5)*math.exp(-az/.10)*(.16+5.4*max(0.,n-.36)**1.5)*(.45+1.3*f*f)*4.4
    cl=max(0.,f-.655)*max(0.,n-.45)*arms*inner*edge*math.exp(-az/.07)*430
    q2,s2=arm(Rw,tw,.20); lane=math.exp(-(q2/.17)**2); rid=1-abs(2*fbm(x*2.6+3,y*2.6,z*4.,lod+1)-1); d=(lane*1.5*inner+.20*inner+.9*math.exp(-((by-.42*(1. if bx>0 else -1.)*(.6+.4*abs(bx)/3.))/.13)**2)*math.exp(-(bx/3.0)**4))*edge*math.exp(-az/.085)*max(0.,rid-.55)**1.5*30*math.exp(-R/14)
    return old,yng,cl,d
@njit(parallel=True,fastmath=True,cache=True)
def march(W,H,o,r,u,f,foc,lod,gain):
    im=np.zeros((H,W,3),np.float32)
    for j in prange(H):
        for i in range(W):
            a=(i+.5-W/2)/foc; b=(H/2-j-.5)/foc; dx=f[0]+a*r[0]+b*u[0]; dy=f[1]+a*r[1]+b*u[1]; dz=f[2]+a*r[2]+b*u[2]; L=math.sqrt(dx*dx+dy*dy+dz*dz); dx/=L;dy/=L;dz/=L
            zt=1.3; t0=0.; t1=60.
            if abs(dz)>1e-6:
                ta=(zt-o[2])/dz; tb=(-zt-o[2])/dz
                if ta>tb: ta,tb=tb,ta
                t0=max(t0,ta); t1=min(t1,tb)
            elif abs(o[2])>zt: continue
            # stay inside a 17 kpc cylinder
            A=dx*dx+dy*dy; B=o[0]*dx+o[1]*dy; C=o[0]**2+o[1]**2-289.; D=B*B-A*C
            if D<=0: continue
            D=math.sqrt(D); t0=max(t0,(-B-D)/A); t1=min(t1,(-B+D)/A)
            if t1<=t0: continue
            T0=1.;T1=1.;T2=1.;c0=0.;c1=0.;c2=0.; t=t0+h3(i,j,7)*.05
            while t<t1:
                z=o[2]+dz*t; st=max(.028,min(.55*abs(z)+.02*(1/max(.12,abs(dz)))*.6+.02,.5))
                if T1<.01: break
                x=o[0]+dx*t; y=o[1]+dy*t; ol,yg,cl,d=dens(x,y,z,lod); R=math.sqrt(x*x+y*y); w=math.exp(-R/4.2)
                # light by place: gold in the old centre, rose where the arms begin, blue along them, violet at the rim, patches of teal and violet between
                ro=math.exp(-((R-4.3)/1.5)**2)*.75; vi=1/(1+math.exp(-(R-9.6)/1.1)); g=vn(x*.42+31,y*.42+7,2.) if yg>1e-4 else .5; vi=min(1.,vi+.9*max(0.,g-.60)*2.5); te=max(0.,.36-g)*2.3*(1-vi); bl=max(0.,1-ro-vi*.8-te)
                yg*=1.5; y0=1.05*ro+.72*vi+.10*te+.20*bl; y1=.40*ro+.36*vi+.88*te+.56*bl; y2=.74*ro+1.42*vi+1.05*te+1.50*bl
                c0+=T0*st*(ol*(.44+.66*w)+yg*y0+cl*2.1); c1+=T1*st*(ol*(.34+.36*w)+yg*y1+cl*.34); c2+=T2*st*(ol*(.52-.30*w)+yg*y2+cl*.98)
                T0*=math.exp(-d*st*2.6); T1*=math.exp(-d*st*3.7); T2*=math.exp(-d*st*5.1); t+=st
            im[j,i,0]=c0*gain; im[j,i,1]=c1*gain; im[j,i,2]=c2*gain
    return im
@njit(parallel=True,fastmath=True,cache=True)
def keep(P,seed):
    k=np.zeros(len(P),np.float32)
    for i in prange(len(P)):
        ol,yg,cl,d=dens(P[i,0],P[i,1],P[i,2],3); k[i]=ol*.5+yg*2.2+cl*1.5-d*.6
    return k
def stars(n,seed=5):                                            # single stars, denser where the model is brighter
    g=np.random.default_rng(seed); R=g.random(n)**.62*14.5; t=g.random(n)*math.tau; P=np.stack([R*np.cos(t),R*np.sin(t),g.laplace(0,.11,n)],1).astype(np.float32); k=keep(P,0); s=g.random(n)*1.1<np.clip(k,.012,1); P=P[s]; m=len(P)
    L=np.minimum(g.pareto(1.35,m)+.25,60).astype(np.float32); c=g.random(m)[:,None]; w=np.exp(-np.hypot(P[:,0],P[:,1])/3.5)[:,None]; blue=np.array([.50,.74,1.30]); gold=np.array([1.25,.80,.42]); m_=np.clip(w*1.2+c**2*.55,0,1); return P,L,(blue*(1-m_)+gold*m_).astype(np.float32)
@njit(fastmath=True,cache=True)
def splat(im,X,Y,B,Cc,S):
    H,W=im.shape[:2]
    for i in range(len(X)):
        s=S[i]; q=int(s*3+1.5); x,y=X[i],Y[i]; x0=int(x);y0=int(y)
        if x0<-q or y0<-q or x0>=W+q or y0>=H+q: continue
        for v in range(max(0,y0-q),min(H,y0+q+1)):
            for u in range(max(0,x0-q),min(W,x0+q+1)):
                e=B[i]*math.exp(-((u+.5-x)**2+(v+.5-y)**2)/(2*s*s))/(s*s)
                im[v,u,0]+=e*Cc[i,0]; im[v,u,1]+=e*Cc[i,1]; im[v,u,2]+=e*Cc[i,2]
def ss(a,b,x): x=min(1,max(0,(x-a)/(b-a))); return x*x*(3-2*x)
def look(o,t,roll):
    f=np.array(t,float)-o; f/=np.linalg.norm(f); up=np.array([math.sin(roll),0,math.cos(roll)]) if abs(f[2])<.98 else np.array([math.sin(roll),math.cos(roll),0]); r=np.cross(f,up); r/=np.linalg.norm(r); return r,np.cross(r,f),f
def tone(c):                                                    # filmic shoulder that keeps the colour of bright parts
    g=c.mean(2,keepdims=True); c=np.maximum(g+(c-g)*1.32-.012,0)*1.12
    l=c.max(2,keepdims=True)+1e-6; m=1-np.exp(-l*1.15); c=c/l*m; w=np.clip((m-.80)/.2,0,1)**2*.55; c=c*(1-w)+m*w; return np.clip(c,0,1)**(1/2.2)
N=int(os.environ.get('N','120')); SUN=np.array([-8.2,0.0,.02])
def cam(t):                                                     # from above the whole disc, sweeping round it and down into the arm that holds the Sun
    k=ss(.02,1.12,t)/ss(.02,1.12,1); a=math.radians(-100-74*k); d=math.exp(math.log(34)*(1-k)+math.log(3.6)*k); el=math.radians(66-32*ss(.15,.95,t)); m=ss(.12,.80,t); q=np.array([.4,-.2,0])*(1-m)+np.array([-8.2,0,0])*m
    return q+d*np.array([math.cos(a)*math.cos(el),math.sin(a)*math.cos(el),math.sin(el)]),q,-.34*(1-ss(0,.8,t))
if __name__=='__main__' and sys.argv[1]=='sky':
    W,H=4096,2048; lon=(np.arange(W)+.5)/W*math.tau-math.pi; lat=math.pi/2-(np.arange(H)+.5)/H*math.pi
    # six-face shortcut: march strips by drawing each column block with its own small camera
    out=np.zeros((H,W,3),np.float32); bs=64
    for c in range(0,W,bs):
        for rj in range(0,H,bs):
            la=lat[rj:rj+bs].mean(); lo=lon[c:c+bs].mean()
            if abs(la)>.62: continue
            f=np.array([math.cos(la)*math.cos(lo),math.cos(la)*math.sin(lo),math.sin(la)]); r=np.array([math.sin(lo),-math.cos(lo),0.]); u=np.cross(r,f); foc=bs/2/math.tan(math.pi/W*bs)
            p=march(bs,bs,SUN,r,u,f,foc*1.0,5,.030); out[rj:rj+bs,c:c+bs]=p
    np.save(sys.argv[2],out.astype(np.float16)); Image.fromarray((tone(out)*255).astype('uint8')).resize((2048,1024)).save(sys.argv[2]+'.jpg')
elif __name__=='__main__':
    W,H,OUT=int(sys.argv[1]),int(sys.argv[2]),sys.argv[3]; os.makedirs(OUT,exist_ok=True); P,L,Cc=stars(int(os.environ.get('NS','5000000'))); print('stars',len(P),flush=True)
    g=np.random.default_rng(2); far=g.normal(size=(9000,3)); far/=np.linalg.norm(far,axis=1)[:,None]; fl=np.minimum(g.pareto(1.5,9000)+.2,25)
    for n in map(int,sys.argv[4:]):
        t=n/(N-1); t0=time.time(); o,q,roll=cam(t); r,u,f=look(o,q,roll); foc=(W*.95 if W>H else H*.62); im=march(W,H,o,r,u,f,foc,7,.36)
        V=P-o; z=V@f; ok=z>.01; Vz=z[ok]; X=W/2+(V[ok]@r)/Vz*foc; Y=H/2-(V[ok]@u)/Vz*foc; b=L[ok]*(.020*(max(W,H)/1920)**2)*np.minimum((9./Vz)**1.15,14); S=np.full(len(X),.58*max(W,H)/1920+.12,np.float32); S=np.maximum(S,np.minimum(.42*np.sqrt(b),2.2)).astype(np.float32); splat(im,X.astype(np.float32),Y.astype(np.float32),b.astype(np.float32),Cc[ok],S)
        z=far@f; ok=z>.05; X=W/2+(far[ok]@r)/z[ok]*foc; Y=H/2-(far[ok]@u)/z[ok]*foc; splat(im,X.astype(np.float32),Y.astype(np.float32),(fl[ok]*.07).astype(np.float32),np.full((ok.sum(),3),.9,np.float32),np.full(ok.sum(),.62,np.float32))
        im*=ss(-.01,.07,t)*(1-ss(.93,1,t)) ; o8=tone(im)+(g.random((H,W,1))-.5)/255; Image.fromarray((np.clip(o8,0,1)*255+.5).astype('uint8')).save(f'{OUT}/{n:04d}.png'); print('FRAME',n,round(time.time()-t0,1),flush=True)
