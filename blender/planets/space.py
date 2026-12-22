# Saturn and night-side Earth, ray-traced exactly from their real shapes and maps.   usage: python space.py saturn|earth W H outdir frames...
import numpy as np, math, sys, os, time, json
from numba import njit, prange
from PIL import Image
from scipy import ndimage as nd
from galaxy import h3, vn, fbm, ss, look, splat
from scenes_common import path, tone, stars_layer
HERE=os.path.dirname(os.path.abspath(__file__)); N=int(os.environ.get('N','120')); SS=int(os.environ.get('SS','2')); DATA=os.environ.get('DATA',HERE+'/data')
# ---------- Saturn (1 = equatorial radius, 60,268 km) ----------
R0,R1,NR=1.11,2.345,65536
def rings():                                                    # how thick the rings are at each distance, from the published ring edges
    r=np.linspace(R0,R1,NR); km=r*60268; g=np.random.default_rng(6); t=np.zeros(NR)
    def rip(sc,seed): m=int((R1-R0)/sc)+4; q=np.random.default_rng(seed).random(m); return np.interp((r-R0)/sc,np.arange(m),q)-.5
    f=rip(.02,1)*.5+rip(.007,2)*.7+rip(.0025,3)*.7+rip(.0009,4)*.55+rip(.0003,5)*.4
    def zone(a,b,base,amp,edge=60): return np.clip((km-a)/edge,0,1)*np.clip((b-km)/edge,0,1)*np.maximum(base+amp*f,.01)
    t+=zone(66900,74510,.004,.004)+zone(74658,92000,.10+.06*np.clip((km-74658)/17000,0,1),.10)+zone(92000,104500,1.15,1.25)+zone(104500,117580,2.35,1.9)+zone(117580,122170,.085,.10)+zone(122170,136775,.58,.26); 
    for a,w in((77870,150),(87491,270),(117680,300),(119940,240)): t[(km>a)&(km<a+w)]=.002
    for a,w in((133589,325),(136487,42)): t[abs(km-a)<w/2]=.0005
    t+=np.exp(-((km-140180)/55)**2)*.14; c=np.cumsum(np.r_[0,t]); return c.astype(np.float64)
@njit(fastmath=True,cache=True)
def tau(C,r,w):                                                 # mean thickness across one pixel, so fine ringlets never shimmer
    if r<R0 or r>R1: return 0.
    k=(NR-1)/(R1-R0); a=max(0.,(r-w-R0)*k); b=min(NR-1.,(r+w-R0)*k); a,b=(a,b) if b-a>1 else (max(0.,(r-R0)*k-.5),min(NR-1.,(r-R0)*k+.5)); i=int(a);j=int(b); ca=C[i]+(C[i+1]-C[i])*(a-i); cb=C[j]+(C[j+1]-C[j])*(b-j); return (cb-ca)/max(b-a,1e-6)
@njit(parallel=True,fastmath=True,cache=True)
def saturn(W,H,o,r,u,f,foc,C,B,S,SS):
    im=np.zeros((H,W,3),np.float32); al=np.zeros((H,W),np.float32); ob=1/.902; nb=len(B); m0=abs(S[2])
    for j in prange(H):
        for i in range(W):
            for s in range(SS*SS):
                a=(i+(s%SS+.5)/SS-W/2)/foc; b=(H/2-j-(s//SS+.5)/SS)/foc; dx=f[0]+a*r[0]+b*u[0]; dy=f[1]+a*r[1]+b*u[1]; dz=f[2]+a*r[2]+b*u[2]; L=math.sqrt(dx*dx+dy*dy+dz*dz); dx/=L;dy/=L;dz/=L
                c0=0.;c1=0.;c2=0.;T=1.; ez=o[2]*ob; fz=dz*ob; A=dx*dx+dy*dy+fz*fz; BB=o[0]*dx+o[1]*dy+ez*fz; CC=o[0]**2+o[1]**2+ez*ez-1; D=BB*BB-A*CC; tp=1e9
                if D>0 and -BB-math.sqrt(D)>0: tp=(-BB-math.sqrt(D))/A
                tr=-o[2]/dz if abs(dz)>1e-9 else -1.
                if tr>0 and tr<tp:
                    x=o[0]+dx*tr; y=o[1]+dy*tr; R=math.sqrt(x*x+y*y)
                    if R0<R<R1:
                        mu=max(.012,abs(dz)); rd=abs(x*dx+y*dy)/R; w=tr/foc*(rd/mu+math.sqrt(max(0,1-rd*rd)))*.5/SS; t=tau(C,R,w)
                        if w<.0011: t*=1+.55*(vn(R*5200,1.,1.)-.5)*min(1.,.0004/max(w,1e-6)*.7)+.35*(vn(R*1500,2.,1.)-.5)
                        # shadow of the globe on the rings
                        q=x*S[0]+y*S[1]; e=S[0]**2+S[1]**2+(S[2]*ob)**2; dd=q*q-e*(x*x+y*y-1); lit=1.
                        if q<0 or R<1: lit=1-min(1.,max(0.,dd/.012+.5)) if dd>-.006 and -q>0 else 1.
                        ca=dx*S[0]+dy*S[1]+dz*S[2]; same=(o[2]>0)==(S[2]>0); fw=1+2.6*max(0.,ca)**10+.5*max(0.,ca)**2; bk=1+.35*max(0.,-ca)**4
                        if same: I=m0/(mu+m0)*(1-math.exp(-min(60.,t*(1/mu+1/m0))))*.88*bk+.10*t*math.exp(-t)*fw*.3
                        else:
                            I=(m0/(m0-mu)*(math.exp(-t/m0)-math.exp(-t/mu)) if abs(m0-mu)>1e-3 else t/mu*math.exp(-t/mu))*fw*.72+.022*math.exp(-t*.45)*min(1.,t*4)
                        k=(R-R0)/(R1-R0); I*=lit*(.62+.72*vn(R*140,3.,3.)); warm=.92 if t>.5 else 1.0
                        c0+=I*1.00; c1+=I*(.885*warm+.03*vn(R*40,7.,7.)); c2+=I*(.735*warm*warm+.05*vn(R*40,9.,7.)); T=math.exp(-t/mu)
                if tp<1e9:
                    x=o[0]+dx*tp; y=o[1]+dy*tp; z=o[2]+dz*tp; nx,ny,nz=x,y,z*ob*ob; l=math.sqrt(nx*nx+ny*ny+nz*nz); nx/=l;ny/=l;nz/=l; ml=nx*S[0]+ny*S[1]+nz*S[2]; mv=max(0.,-(nx*dx+ny*dy+nz*dz)); lat=math.asin(max(-1.,min(1.,z*ob))); lo=math.atan2(y,x)
                    v=(.5-lat/math.pi+.0035*(fbm(lo*9+lat*30,lat*46,1.,5)-.5)*2)*nb; iv=int(max(0,min(nb-2,v))); fv=v-iv; det=1+.16*(fbm(lo*7+math.sin(lat*50)*2,lat*150,4.,5)-.5)
                    sh=1.
                    if abs(S[2])>1e-3:
                        k=-z/S[2]
                        if k>0: X=x+S[0]*k; Y=y+S[1]*k; sh=math.exp(-tau(C,math.sqrt(X*X+Y*Y),.002)/m0)
                    day=max(0.,ml)**.80*sh*1.35*(.55+.45*mv)+.030*math.exp(-((ml+.02)/.05)**2)*sh; ringshine=.0016*max(0.,1-abs(ml+.35))*max(0.,1-abs(nz)*1.2)*(1 if ml<.1 else 0)
                    e=(day+ringshine)*det*T; c0+=e*(B[iv,0]*(1-fv)+B[iv+1,0]*fv); c1+=e*(B[iv,1]*(1-fv)+B[iv+1,1]*fv); c2+=e*(B[iv,2]*(1-fv)+B[iv+1,2]*fv); T=0.
                else:                                           # sunlight bent round the edge by the high air
                    tt=-BB/A
                    if tt>0:
                        x=o[0]+dx*tt; y=o[1]+dy*tt; z=(o[2]+dz*tt)*ob; h=math.sqrt(x*x+y*y+z*z)-1; ca=dx*S[0]+dy*S[1]+dz*S[2]
                        if h<.05: g=T*(math.exp(-h/.0022)*1.5+math.exp(-h/.009)*.16)*(max(0.,ca)**3+.05); c0+=g; c1+=g*.86; c2+=g*.66
                q=SS*SS; im[j,i,0]+=c0/q; im[j,i,1]+=c1/q; im[j,i,2]+=c2/q; al[j,i]+=(1-T)/q
    return im,al
def saturn_shot(W,H):
    C=rings(); B=(np.asarray(Image.open(DATA+'/saturn-2k.jpg')).astype(np.float32)/255)[:, :,:3].mean(1)**2.2; B=np.array(nd.zoom(B,(4,1),order=1),dtype=np.float32); B=B/B.max()*np.array([.95,.90,.82],np.float32); el=math.radians(17); S=np.array([math.cos(el),0,math.sin(el)]); tall=H>W; fr=1.35 if tall else 1.
    def at(t):
        p=path([(0,(2.35,-2.15*fr,.34)),(.28,(.65,-3.05*fr,.17)),(.52,(-1.70*fr,-2.62*fr,-.26)),(.74,(-2.95*fr,-.95,-.50)),(.90,(-1.75,-.16,-.24)),(1,(-1.02,-.02,-.03))],t); g=path([(0,(-.55,.05,-.10)),(.28,(-.25,0,-.02)),(.52,(0,0,.06)),(.74,(0,0,.05)),(.90,(0,0,0)),(1,(0,0,0))],t); return p,g,.30-.62*ss(.05,.7,t)+.32*ss(.6,.95,t)
    def fn(o,r,u,f,foc): return saturn(W,H,o,r,u,f,foc,C,B,S,SS)
    return at,fn,(1.12 if not tall else 1.12),dict(sky=.9,glow=.05)
# ---------- Earth at night (1 = Earth radius, 6,371 km) ----------
LO0,LO1,LA0,LA1=95.,150.,-14.,42.
def lights_near(n):                                             # one point of light per town, sized by how many people live there (GeoNames)
    a=np.array(json.load(open(DATA+'/cities.json'))); m=(a[:,0]>LO0)&(a[:,0]<LO1)&(a[:,1]>LA0)&(a[:,1]<LA1); a=a[m]; g=np.random.default_rng(4); im=np.zeros((n,n,3),np.float32); X=[];Y=[];E=[];s=[];cc=[]
    for lo,la,p in a:
        k=1+int(min(140,(p/7000)**.72)); sp=.012+.0105*(p/60000)**.42; q=g.normal(size=(k,2))*sp*np.array([1.,1.])*g.random((k,1))**.4
        for d in q: X.append(lo+d[0]);Y.append(la+d[1]);E.append(g.pareto(2.2)*.5+.35);s.append(g.uniform(.55,.95));cc.append(g.random())
    X=(np.array(X)-LO0)/(LO1-LO0)*n; Y=(LA1-np.array(Y))/(LA1-LA0)*n; cc=np.array(cc)[:,None]; col=np.array([1.,.62,.26])*(1-cc*.5)+np.array([1.,.86,.66])*cc*.5
    splat(im,X.astype(np.float32),Y.astype(np.float32),(np.array(E)*.55).astype(np.float32),col.astype(np.float32),np.array(s,np.float32)); print('lights',len(X),flush=True); return im
@njit(fastmath=True,cache=True)
def tex(M,u,v,c):
    H,W=M.shape[:2]; u=u%1.0*W-.5; v=min(max(v*H-.5,0.),H-1.001); i=math.floor(u); j=int(v); a=u-i; b=v-j; i0=int(i)%W; i1=(i0+1)%W; return (M[j,i0,c]*(1-a)+M[j,i1,c]*a)*(1-b)+(M[j+1,i0,c]*(1-a)+M[j+1,i1,c]*a)*b
@njit(parallel=True,fastmath=True,cache=True)
def earth(W,H,o,r,u,f,foc,E,P,S,Mn,SS,tm):
    im=np.zeros((H,W,3),np.float32); al=np.zeros((H,W),np.float32); cc=o[0]**2+o[1]**2+o[2]**2; n=P.shape[0]
    for j in prange(H):
        for i in range(W):
            for s in range(SS*SS):
                a=(i+(s%SS+.5)/SS-W/2)/foc; b=(H/2-j-(s//SS+.5)/SS)/foc; dx=f[0]+a*r[0]+b*u[0]; dy=f[1]+a*r[1]+b*u[1]; dz=f[2]+a*r[2]+b*u[2]; L=math.sqrt(dx*dx+dy*dy+dz*dz); dx/=L;dy/=L;dz/=L
                B=o[0]*dx+o[1]*dy+o[2]*dz; D=B*B-(cc-1); c0=0.;c1=0.;c2=0.; T=1.; ca=max(0.,dx*S[0]+dy*S[1]+dz*S[2])
                if D>0 and B<0:
                    t=-B-math.sqrt(D); x,y,z=o[0]+dx*t,o[1]+dy*t,o[2]+dz*t; T=0.; mv=max(.02,-(x*dx+y*dy+z*dz)); lo=math.atan2(y,x); la=math.asin(max(-1.,min(1.,z))); U=lo/(2*math.pi)+.5; V=.5-la/math.pi; px=t/foc/mv
                    wx=(fbm(x*42,y*42,z*42,5)-.5); wy=(fbm(x*42+9,y*42,z*42,5)-.5); cl=tex(E,U+wx*.0016,V+wy*.0032,1); cl=max(0.,cl-.16)*1.19; d=fbm(x*150+wx*6,y*150+wy*6,z*150,6 if px<.004 else 3); cl=min(1.,max(0.,cl*(.35+1.30*d)*1.25-.02)); cl*=1-.94*math.exp(-(((math.degrees(lo)-122.3)*.97)**2+((math.degrees(la)-12.2)*.8)**2)**2/2600.); rg=1-abs(2*fbm(x*330+wx*12,y*330,z*330+wy*12,5)-1); cl=min(1.,cl*(.72+.5*rg))
                    ld=tex(E,U,V,0)*(.75+.5*fbm(x*260,y*260,z*260,5)); mo=max(0.,x*Mn[0]+y*Mn[1]+z*Mn[2]); g=mo*(.020*ld+.0035); m2=mo*(.105*cl**1.25)
                    li=max(0.,tex(E,U,V,2)-.10)*1.11; li=li**1.5*1.5; X=(math.degrees(lo)-LO0)/(LO1-LO0); Y=(LA1-math.degrees(la))/(LA1-LA0); w=0.; p0=0.;p1=0.;p2=0.
                    if 0<X<1 and 0<Y<1:
                        w=min(1.,min(min(X,1-X),min(Y,1-Y))*14); p0=tex(P,X,Y,0);p1=tex(P,X,Y,1);p2=tex(P,X,Y,2)
                    k=(1-.93*min(1.,cl*1.5))*(.35+.65*mv); base=li*(1.05-.55*w); c0=g*.55+m2*.62+(base*1.0+p0*w*1.9)*k; c1=g*.78+m2*.80+(base*.62+p1*w*1.9)*k; c2=g*1.25+m2*1.10+(base*.28+p2*w*1.9)*k
                    gl=li*cl*.30*(1+w); c0+=gl; c1+=gl*.62; c2+=gl*.3
                    sl=x*S[0]+y*S[1]+z*S[2]; dn=max(0.,min(1.,(sl+.10)/.22)); dn=dn*dn*(3-2*dn); dw=math.exp(-((sl+.02)/.07)**2)
                    alb=.05+.16*ld; dl=max(0.,sl); c0=c0*(1-dn)+dn*dl*(alb*.8+cl*1.3)+dw*cl*.20; c1=c1*(1-dn)+dn*dl*(alb*.95+cl*1.32)+dw*cl*.085; c2=c2*(1-dn)+dn*dl*(alb*1.25+cl*1.4)+dw*cl*.045
                    lim=(1-mv)**5; c0+=lim*(.010+.35*dn); c1+=lim*(.030+.55*dn); c2+=lim*(.050+1.1*dn)
                    for q in range(5):                         # storms far apart, each lighting its cloud from inside
                        lx=math.radians(118+q*5.7+3*math.sin(q*2.1)); ly=math.radians(4+((q*37)%19)); hx=math.cos(ly)*math.cos(lx); hy=math.cos(ly)*math.sin(lx); hz=math.sin(ly); d2=(x-hx)**2+(y-hy)**2+(z-hz)**2; ph=tm*7+q*.37; ph-=math.floor(ph); fl=math.exp(-ph*9)*(1 if ph<.5 else 0)
                        if d2<.004: e=fl*math.exp(-d2/.00055)*cl*1.9; c0+=e*.72; c1+=e*.80; c2+=e*1.15
                else:
                    tt=-B; h=0.
                    if tt>0:
                        x,y,z=o[0]+dx*tt,o[1]+dy*tt,o[2]+dz*tt; R=math.sqrt(x*x+y*y+z*z); h=R-1; sl=(x*S[0]+y*S[1]+z*S[2])/R; dn=max(0.,min(1.,(sl+.17)/.30)); 
                        ag=math.exp(-((h-.0145)/.0028)**2)*.050+math.exp(-h/.0045)*.030; c0+=ag*.42; c1+=ag*.95; c2+=ag*.50
                        e=dn*dn*(math.exp(-h/.0062)*1.5); lw=dn*(1-dn)*4*math.exp(-h/.0030); c0+=e*.30+lw*1.25; c1+=e*.62+lw*.46; c2+=e*1.35+lw*.12
                q=SS*SS; im[j,i,0]+=c0/q; im[j,i,1]+=c1/q; im[j,i,2]+=c2/q; al[j,i]+=(1-T)/q
    return im,al
def ll(lo,la,d=1.): lo,la=math.radians(lo),math.radians(la); return np.array([math.cos(la)*math.cos(lo),math.cos(la)*math.sin(lo),math.sin(la)])*d
def earth_shot(W,H):
    E=(np.asarray(Image.open(HERE+'/../../public/opening/earth-4k-v1.webp').convert('RGB')).astype(np.float32)/255); P=lights_near(int(os.environ.get('Q','8192'))); S=ll(240,12); Mn=ll(96,30); tall=H>W; d=1.28 if tall else 1.
    def at(t):
        q=path([(0,(66,-16,1.62*d)),(.30,(88,-13,1.44*d)),(.62,(110,.5,1.30*d)),(.84,(119.4,5.2,1.20*d)),(1,(120.4,10.6,1.105))],t); p=ll(*q); g=path([(0,(158,16)),(.30,(146,17)),(.62,(125.5,13.5)),(.84,(122.6,13.4)),(1,(121.2,14.2))],t); g=ll(g[0],g[1],1.0); f=g-p; f/=np.linalg.norm(f); up=p/np.linalg.norm(p); north=np.array([0,0,1.]); k=ss(.55,1.,t); v=up*(1-k)+north*k; r=np.cross(f,v); r/=np.linalg.norm(r); return p,(r,np.cross(r,f),f),None
    def fn(o,r,u,f,foc,t=0): return earth(W,H,o,r,u,f,foc,E,P,S,Mn,SS,t)
    return at,fn,(1.02 if not tall else .86),dict(sky=.9,glow=.05)
if __name__=='__main__':
    kind,W,H,OUT=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),sys.argv[4]; os.makedirs(OUT,exist_ok=True); at,fn,fk,kw=globals()[kind+'_shot'](W,H); foc=fk*max(W,H)
    for n in map(int,sys.argv[5:]):
        t=n/(N-1); t0=time.time(); p,g,roll=at(t); r,u,f=g if roll is None else look(p,g,roll); im,al=fn(p,r,u,f,foc,t) if kind=='earth' else fn(p,r,u,f,foc)
        stars_layer(im,al,r,u,f,foc,f'{OUT}/{n:04d}.png',fade=ss(-.01,.07,t)*(1-ss(.955,1,t)),seed=n,**kw); print('FRAME',n,round(time.time()-t0,1),flush=True)
