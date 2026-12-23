# Sunrise over the Philippines from low orbit, looking east from above the South China Sea.
# Light is scattered through a real-sized atmosphere (Rayleigh, Mie, ozone), so the band on the horizon colours itself. Units: Earth radii.
import numpy as np, math, os, json
from numba import njit, prange
from PIL import Image
from hole import vn, h3, look
HERE=os.path.dirname(os.path.abspath(__file__)); PUB=os.environ.get('PUB',HERE+'/../../public/opening')
TOP=1+100/6371.; HR,HM=8/6371.,1.2/6371.; BR=np.array([5.8e-6,13.5e-6,33.1e-6])*6.371e6; BM=4.0e-6*6.371e6; BO=np.array([.65e-6,1.88e-6,.085e-6])*6.371e6
@njit(cache=True, fastmath=True)
def dens(h):
    km=h*6371.; return math.exp(-h/HR),math.exp(-h/HM),max(0.,1-abs(km-25)/15.)
@njit(parallel=True, cache=True)
def lut(BR,BM,BO,nr=192,nm=768):                             # how much sunlight reaches a height r at a sun angle mu
    o=np.zeros((nr,nm,3),np.float32)
    for i in prange(nr):
        r=1+(TOP-1)*(i/(nr-1))**2
        for j in range(nm):
            mu=-.35+1.35*(j/(nm-1))**2 if j else -.35; mu=-.35+.5*(j/(nm*.8)) if j<nm*.8 else .15+.85*(j-nm*.8)/(nm*.2-1)
            b=r*mu; c=r*r-1.
            if mu<0 and b*b-c>0: continue
            L=-b+math.sqrt(b*b-(r*r-TOP*TOP)); n=96; a=0.;m=0.;z=0.
            for k in range(n):
                s=(k+.5)/n*L; q=math.sqrt(r*r+s*s+2*r*s*mu); d=dens(q-1); a+=d[0];m+=d[1];z+=d[2]
            for c3 in range(3): o[i,j,c3]=math.exp(-(BR[c3]*a+BM*1.1*m+BO[c3]*z)*L/n)
    return o
@njit(cache=True, fastmath=True)
def sunl(T,r,mu,c):
    nr,nm=T.shape[0],T.shape[1]; u=min(1.,max(0.,math.sqrt(max(0.,(r-1)/(TOP-1)))))*(nr-1); v=(mu+.35)/.5*(nm*.8) if mu<.15 else nm*.8+(mu-.15)/.85*(nm*.2-1); v=min(nm-1.001,max(0.,v)); i=min(nr-2,int(u)); j=int(v); f=u-i; g=v-j
    return (T[i,j,c]*(1-g)+T[i,j+1,c]*g)*(1-f)+(T[i+1,j,c]*(1-g)+T[i+1,j+1,c]*g)*f
@njit(cache=True, fastmath=True)
def tex(t,u,v,c):
    h,w=t.shape[0],t.shape[1]; x=min(w-1.001,max(0.,u*w-.5)); y=min(h-1.001,max(0.,v*h-.5)); i,j=int(x),int(y); f,g=x-i,y-j
    return (t[j,i,c]*(1-f)+t[j,i+1,c]*f)*(1-g)+(t[j+1,i,c]*(1-f)+t[j+1,i+1,c]*f)*g
@njit(cache=True, fastmath=True)
def fb(x,y,z,o):
    s=0.;a=.5
    for i in range(o): s+=a*vn(x,y+20.,z); x=x*2.03+7.1;y=y*2.03+3.3;z=z*2.03+5.7;a*=.5
    return s
@njit(parallel=True, cache=True, fastmath=True)
def render(W,H,ss,eye,R,f,sun,T,E,P,L,box,lb,BR,BM,BO,t,city):
    img=np.zeros((H,W,3),np.float32); I=22.; n=ss*ss; D=180/math.pi
    for j in prange(H):
        for i in range(W):
            acc=np.zeros(3)
            for s in range(n):
                px=(i+(s%ss+.5)/ss-W/2)/H*2; py=-(j+(s//ss+.5)/ss-H/2)/H*2
                d=np.array([R[0,0]*px+R[0,1]*py-R[0,2]*f,R[1,0]*px+R[1,1]*py-R[1,2]*f,R[2,0]*px+R[2,1]*py-R[2,2]*f]); d/=math.sqrt((d*d).sum())
                b=(eye*d).sum(); c=(eye*eye).sum(); q=b*b-c+TOP*TOP; g=b*b-c+1.; cs=(d*sun).sum(); col=np.zeros(3); tr=np.ones(3)
                if q>0 and b<0:
                    t0=-b-math.sqrt(q); t0=max(0.,t0); hit=g>0; t1=-b-math.sqrt(g) if hit else -b+math.sqrt(q); N=40; ds=(t1-t0)/N; pR=3/(16*math.pi)*(1+cs*cs); G=.80; pM=3/(8*math.pi)*((1-G*G)*(1+cs*cs))/((2+G*G)*(1+G*G-2*G*cs)**1.5)
                    jt=h3(i*1.3,j*1.7,s*3.1)
                    for k in range(N):
                        p=eye+d*(t0+(k+jt)*ds); r=math.sqrt((p*p).sum()); de=dens(max(0.,r-1)); mu=(p*sun).sum()/r
                        for z in range(3):
                            sl=sunl(T,r,mu,z); ex=(BR[z]*de[0]+BM*1.1*de[1]+BO[z]*de[2])*ds; ms=.045*math.exp(-max(0.,-mu+.02)*9.)*(.25+.2*z)     # light that has bounced more than once keeps the twilight blue
                            col[z]+=tr[z]*I*(BR[z]*de[0]*(pR*sl+ms*.06)+BM*de[1]*(pM*sl+ms*.03))*ds; tr[z]*=math.exp(-ex)
                    if hit:
                        p=eye+d*t1; p/=math.sqrt((p*p).sum()); lon=math.atan2(p[0],p[2])*D; lat=math.asin(p[1])*D; mu=(p*sun).sum(); mv=-(d*p).sum()
                        gr=tex(E,lon/360+.5,.5-lat/180,0); nx,ny=0.,0.; u=(lon-box[0])/(box[1]-box[0]); v=1-(lat-box[2])/(box[3]-box[2])
                        if .01<u<.99 and .01<v<.99: gr=tex(P,u,v,0); nx=(tex(P,u,v,1)-.5)*3.4; ny=(tex(P,u,v,2)-.5)*3.4
                        sea=1-min(1.,max(0.,(gr-.19)/.08)); sea=sea*sea*(3-2*sea)
                        ea=np.array([p[2],0.,-p[0]]); ea/=math.sqrt((ea*ea).sum()); no=np.array([p[1]*ea[2]-p[2]*ea[1],p[2]*ea[0]-p[0]*ea[2],p[0]*ea[1]-p[1]*ea[0]]); 
                        nn=p-ea*nx*(1-sea)-no*ny*(1-sea); nn/=math.sqrt((nn*nn).sum()); amb=.020*math.exp(-max(0.,.05-mu)*7.); ndl=max(0.,(nn*sun).sum())
                        # the sea: a long rough mirror towards the sun
                        hv=sun-d; hv/=math.sqrt((hv*hv).sum()); wv=fb(p[0]*900,p[1]*900,p[2]*900,3)-.45; nh=max(0.,(hv*p).sum()); gl=math.exp(-(1/max(1e-4,nh*nh)-1)/(.010+.010*wv))*.9; fr=.02+.98*(1-max(0.,mv))**5
                        # clouds, a thin shell; map for where, noise for shape
                        dx,dy,dz=p[0],p[1],p[2]; m=tex(E,((lon+9*0+t*.05)/360+.5)%1.,.5-lat/180,1); wx=fb(dx*22,dy*22,dz*22+t*.02,4); fine=fb(dx*70+wx*3,dy*70,dz*70,6); raw=.35*m+.75*(wx-.22); clr=math.exp(-(((lon-121.5)/5.2)**2+((lat-12.)/7.5)**2)**1.5); cl=min(1.,max(0.,(raw*(1-.62*clr)-.16*clr+(fine-.5)*.95-.20)/.42)); cl=cl*cl*(3-2*cl)
                        e_=.0016; f2=fb((dx+sun[0]*e_)*70+wx*3,(dy+sun[1]*e_)*70,(dz+sun[2]*e_)*70,5); relief=min(1.9,max(.12,1+(fine-f2)*9.)); mc=mu+.045            # high cloud sees the sun before the ground does
                        u2=(lon-lb[0])/(lb[1]-lb[0]); v2=1-(lat-lb[2])/(lb[3]-lb[2])
                        for z in range(3):
                            sl=sunl(T,1.0002,mu,z); sc=sunl(T,1.0018,mc-.02,z); al=(gr*(.95,.97,.80)[z]*.34)*(1-sea)+sea*(.006,.012,.022)[z]
                            g_=al*(I*.32*sl*ndl+amb*(.5,.8,1.35)[z]*2.2)+sea*fr*(I*1.1*sl*gl+amb*(.7,.9,1.2)[z]*1.2)
                            k_=.80*(I*.30*sc*max(0.,min(1.,(mc+.03)*3.2)+.05)*relief+amb*(.55,.8,1.3)[z]*1.6)
                            li=0.
                            if 0<u2<1 and 0<v2<1: li=tex(L,u2,v2,z)*city*min(1.,max(0.,(.10-mu)/.12))
                            col[z]+=tr[z]*((g_+li)*(1-cl*.92)+k_*cl+li*cl*.10)
                if g<=0 or b>0:
                    # the sun itself, dimmed and reddened by the air it shines through, and the stars
                    if cs>.99:
                        an=math.acos(min(1.,cs))*D; di=1/(1+math.exp((an-.30)/.025))
                        for z in range(3): col[z]+=tr[z]*di*160
                    sx,sy,sz=d[0]*230,d[1]*230,d[2]*230; ci,cj,ck=math.floor(sx),math.floor(sy),math.floor(sz); m=h3(ci,cj,ck)
                    if m>.975:
                        o=(sx-ci-.5)**2+(sy-cj-.5)**2+(sz-ck-.5)**2; bb=math.exp(-o*40)*(.10+1.2*h3(ck,ci,cj)**7); col+=tr*bb
                acc+=col
            for z in range(3): img[j,i,z]=acc[z]/n
    return img
def towns(N=4096):
    # One cluster of lamps per real town, as many as its people (GeoNames).
    lb=(114.,130.,4.,22.); H=int(N*18/16); im=np.zeros((H,N,3),np.float32); rg=np.random.default_rng(3); C=[c for c in json.load(open(HERE+'/data/cities.json')) if lb[0]<c[0]<lb[1] and lb[2]<c[1]<lb[3]]
    X=[];Y=[];A=[]
    for lo,la,p in C:
        p=max(p,1500); n=int(6+(p/900)**.80); sg=.012*(p/5e4)**.36; an=rg.random()*6.28; r=rg.gamma(1.3,1.,n)*sg; th=rg.random(n)*6.28; arm=rg.random(n)<.45; th=np.where(arm,an+np.round(th/2.09)*2.09+rg.normal(0,.10,n),th); r=np.where(arm,r*1.9,r); X.append(lo+r*np.cos(th)); Y.append(la+r*np.sin(th)); A.append(rg.random(n)**2*1.6+.25)
    X=np.concatenate(X);Y=np.concatenate(Y);A=np.concatenate(A).astype(np.float32); u=((X-lb[0])/(lb[1]-lb[0])*N).astype(int); v=((1-(Y-lb[2])/(lb[3]-lb[2]))*H).astype(int); k=(u>0)&(u<N)&(v>0)&(v<H); w=rg.random(len(X))[:,None]; col=np.where(w<.75,np.array([[1.,.58,.24]]),np.array([[1.,.86,.66]])).astype(np.float32)*A[:,None]
    for z in range(3): np.add.at(im[...,z],(v[k],u[k]),col[k,z])
    from scipy.ndimage import gaussian_filter as G
    return np.stack([np.minimum(im[...,z],5)+3.*G(im[...,z],1.6)+2.2*G(im[...,z],6) for z in range(3)],2).astype(np.float32),lb
def ll(lo,la,r=1.): lo,la=math.radians(lo),math.radians(la); return np.array([math.cos(la)*math.sin(lo),math.sin(la),math.cos(la)*math.cos(lo)])*r
class Dawn:
    def __init__(s):
        s.T=lut(BR,BM,BO); s.E=np.asarray(Image.open(PUB+'/earth-4k-v1.webp').convert('RGB')).astype(np.float32)/255; s.P=np.asarray(Image.open(PUB+'/philippines-large-v2.webp').convert('RGB')).astype(np.float32)/255; s.L,s.lb=towns()
    def __call__(s,W,H,ss,eye,aim,f,sun,t,city=.9,up=None):
        z=eye-aim; z/=np.linalg.norm(z); u=eye/np.linalg.norm(eye); x=np.cross(u,z); x/=np.linalg.norm(x); R=np.stack([x,np.cross(z,x),z],1); return render(W,H,ss,eye,R,f,sun/np.linalg.norm(sun),s.T,s.E,s.P,s.L,(103.,141.,-6.,32.),s.lb,BR,BM,BO,t,city)
if __name__=='__main__':
    import time; from hole import finish
    d=Dawn(); o=[]; W,H=960,540
    for (e,a,f,sl,w,h) in ((ll(111,8.5,1.20),ll(123.5,13.2),1.9,122+95,960,540),(ll(113,7.5,1.28),ll(123,13.2),1.9,122+93,960,540),(ll(113,7.5,1.28),ll(122.,12.4),2.5,122+92,540,960)):
        T=time.time(); im=d(w,h,2,e,a,f,ll(sl,2.),3.); print(sl,time.time()-T); o.append(Image.fromarray((np.clip(finish(im,1.),0,1)*255).astype(np.uint8)))
    A=Image.new('RGB',(1500,1080)); A.paste(o[0],(0,0)); A.paste(o[1],(0,540)); A.paste(o[2],(960,0)); A.save('d.png')
