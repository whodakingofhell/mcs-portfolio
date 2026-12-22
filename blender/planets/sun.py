# The Sun in hydrogen light with Mercury crossing it, ray-traced from a procedural model. No outside picture is used.
# usage: python sun.py W H outdir frames...
import numpy as np, math, sys, os, time
from numba import njit, prange
from PIL import Image
from galaxy import h3, vn, fbm, ss, look
@njit(fastmath=True,cache=True)
def cell(x,y,z):                                                # distance to the nearest and second nearest cell centre
    i,j,k=int(math.floor(x)),int(math.floor(y)),int(math.floor(z)); a=9.;b=9.
    for u in range(-1,2):
        for v in range(-1,2):
            for w in range(-1,2):
                p,q,r=i+u,j+v,k+w; d=(p+h3(p,q,r)-x)**2+(q+h3(p+91,q,r)-y)**2+(r+h3(p,q+57,r)-z)**2
                if d<a: b=a;a=d
                elif d<b: b=d
    return math.sqrt(a),math.sqrt(b)
@njit(fastmath=True,cache=True)
def surf(x,y,z,px):                                             # brightness of the Sun's face; px is the size of one pixel there
    s=1.; wx=fbm(x*7,y*7,z*7,4)-.5; wy=fbm(x*7+30,y*7,z*7,4)-.5; wz=fbm(x*7,y*7+30,z*7,4)-.5
    big=fbm(x*3.2+wx*.8,y*3.2+wy*.8,z*3.2+wz*.8,5); act=max(0.,big-.52)*2.6
    f=26.; X=x+wx*.055; Y=y+wy*.055; Z=z+wz*.055; r1=1-abs(2*fbm(X*f,Y*f,Z*f,5)-1); str_=1-abs(2*fbm(X*95+wx*9,Y*95+wy*9,Z*95+wz*9,4)-1)
    v=.36+.40*(r1-.62)*1.6+.36*(str_-.62)*1.4*min(1,.004/max(px,1e-5)*.9)+act*.95*r1*r1
    c,d=cell(x*170+wx*14,y*170+wy*14,z*170+wz*14); v+=(.13*min(1.,(d-c)*2.4)-.075)*min(1.,.0025/max(px,1e-6))
    c,d=cell(x*620+wx*30,y*620+wy*30,z*620+wz*30); v+=(.17*min(1.,(d-c)*2.6)-.095)*min(1.,.0007/max(px,1e-6))
    fil=1-abs(2*fbm(x*4.1+wx*1.9+50,y*4.1+wy*1.9,z*4.1+wz*1.9,6)-1); fl=max(0.,fil-.955)*22*max(0.,min(1.,(big-.44)*9)); v-=.40*min(1.,fl)*(.55+.45*str_)
    return v
@njit(parallel=True,fastmath=True,cache=True)
def draw(W,H,o,r,u,f,foc,M,mr,SS,tm):
    im=np.zeros((H,W,3),np.float32); cd=math.sqrt(o[0]**2+o[1]**2+o[2]**2)
    for j in prange(H):
        for i in range(W):
            for s in range(SS*SS):
                a=(i+(s%SS+.5)/SS-W/2)/foc; b=(H/2-j-(s//SS+.5)/SS)/foc; dx=f[0]+a*r[0]+b*u[0]; dy=f[1]+a*r[1]+b*u[1]; dz=f[2]+a*r[2]+b*u[2]; L=math.sqrt(dx*dx+dy*dy+dz*dz); dx/=L;dy/=L;dz/=L
                mx,my,mz=o[0]-M[0],o[1]-M[1],o[2]-M[2]; mb=mx*dx+my*dy+mz*dz; mc=mx*mx+my*my+mz*mz-mr*mr
                if mb*mb-mc>0 and mb<0: continue
                B=o[0]*dx+o[1]*dy+o[2]*dz; C=cd*cd-1; D=B*B-C
                if D>0:
                    t=-B-math.sqrt(D); x,y,z=o[0]+dx*t,o[1]+dy*t,o[2]+dz*t; mu=max(.02,-(x*dx+y*dy+z*dz)); v=surf(x,y,z,t/foc/max(.25,mu)); v=max(.02,v)*(.16+.84*mu**.75)+.13*(1-mu)**5
                    c0=1.75*v**1.15; c1=.78*v**2.05; c2=.34*v**3.6
                else:
                    t=-B; x,y,z=o[0]+dx*t,o[1]+dy*t,o[2]+dz*t; R=math.sqrt(x*x+y*y+z*z); h=R-1; x/=R;y/=R;z/=R
                    sp=math.exp(-h/(.0035+.0075*fbm(x*230,y*230,z*230,3)**2))*.55
                    p=0.
                    if h<.24:
                        g=max(0.,fbm(x*6.5+4,y*6.5,z*6.5,3)-.56)*5.5; g=min(1.,g); ht=.035+.13*g*vn(x*11,y*11,z*11+3); q=1-abs(2*fbm(x*19+h*6,y*19-h*9,z*19+h*4+tm*.12,6)-1); q2=1-abs(2*fbm(x*64+h*30,y*64,z*64-h*34,5)-1); q3=1-abs(2*fbm(x*30-h*8,y*30+h*14,z*30+h*9+11,5)-1); p=g*(max(0.,q-.70)**1.1*7.5+max(0.,q3-.80)**1.1*6)*(.25+q2*q2)*math.exp(-(h/ht)**2.2)*max(0.,1-h/.17)**1.4
                    e=sp+p+.028*math.exp(-h/.035); c0=1.30*e; c1=.40*e**1.35; c2=.13*e**1.8
                im[j,i,0]+=c0/(SS*SS); im[j,i,1]+=c1/(SS*SS); im[j,i,2]+=c2/(SS*SS)
    return im
def tone(c):
    l=c.max(2,keepdims=True)+1e-6; m=1-np.exp(-l*1.35); c=c/l*m; w=np.clip((m-.80)/.2,0,1)**2*.35; return np.clip(c*(1-w)+m*w,0,1)**(1/2.2)
N=int(os.environ.get('N','120'))
def cam(t,tall):                                                # along the limb first, then straight into the black dot
    k=ss(.0,1.05,t)/ss(0,1.05,1); a=math.radians(-34+34*k); M=np.array([0,-1.62,.30]); dirn=np.array([math.sin(a)*.96,-math.cos(a),.12+.10*(1-k)]); dirn/=np.linalg.norm(dirn); D=math.exp(math.log(3.0)*(1-k**1.7)+math.log(.019)*k**1.7)
    o=M+dirn*D; m=ss(.0,.62,t); q=(np.array([.55,0,.66]) if not tall else np.array([.30,0,.55]))*(1-m)+M*m; return o,q,.32*(1-ss(0,.8,t)),M
if __name__=='__main__':
    W,H,OUT=int(sys.argv[1]),int(sys.argv[2]),sys.argv[3]; os.makedirs(OUT,exist_ok=True); g=np.random.default_rng(3); SS=int(os.environ.get('SS','2'))
    for n in map(int,sys.argv[4:]):
        t=n/(N-1); t0=time.time(); o,q,roll,M=cam(t,H>W); r,u,f=look(o,q,roll); foc=(W*1.15 if W>H else H*.80); im=draw(W,H,o,r,u,f,foc,M,.0118,SS,t)
        im*=ss(-.01,.07,t); o8=tone(im)+(g.random((H,W,1))-.5)/255; Image.fromarray((np.clip(o8,0,1)*255+.5).astype('uint8')).save(f'{OUT}/{n:04d}.png'); print('FRAME',n,round(time.time()-t0,1),flush=True)
