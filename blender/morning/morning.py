# The last scene: night over the Philippines, the camera lifts to the horizon, the sun comes up. usage: morning.py W H ss outdir frames... (or "track W H")
import sys, os, math, json, time, numpy as np
from PIL import Image
from dawn import Dawn, ll
from hole import finish
N=96
ss=lambda a,b,x:(lambda k:k*k*(3-2*k))(min(1,max(0,(x-a)/(b-a))))
def cam(i,tall):
    u=i/(N-1); g=ss(0,1,u); k=ss(0,.62,u); mix=lambda a,b,t:np.array(a)*(1-t)+np.array(b)*t
    e=mix((118.2,4.2,1.125),(116.3,-.8,1.225),k) if not tall else mix((117.2,5.2,1.13),(113.6,1.9,1.25),k)
    a=mix((122.6,12.2,1.0),(127.,15.2,1.062),k) if not tall else mix((122.4,12.0,1.0),(126.6,15.0,1.055),k)
    f=(1.75-.2*g) if not tall else 1.22-.08*g
    # the sun moves up through the picture, not out of it
    s=ss(.22,1.12,u); sun=ll(246-28*s,20 if not tall else 15+13*s)
    return ll(*e),ll(*a),f,sun,u
def basis(eye,aim):
    z=eye-aim; z/=np.linalg.norm(z); x=np.cross(eye/np.linalg.norm(eye),z); x/=np.linalg.norm(x); return x,np.cross(z,x),z
def flare(im,eye,aim,f,sun):
    x,y,z=basis(eye,aim); s=sun/np.linalg.norm(sun); d=-s@z; H,W=im.shape[:2]; cx=W/2+s@x/d*f*H/2; cy=H/2-s@y/d*f*H/2; q=int(H*.012)+1; x0,y0=int(cx),int(cy)
    if d<=0 or not(q<x0<W-q and q<y0<H-q): return im
    e=np.minimum(im[y0-q:y0+q,x0-q:x0+q].reshape(-1,3),30).mean(0)/16; Y,X=np.mgrid[0:H,0:W].astype(np.float32); X=(X-cx)/H; Y=(Y-cy)/H; r=np.hypot(X,Y)+1e-4; a=np.arctan2(Y,X)
    sp=sum(np.abs(np.cos(a-t))**n*k for t,n,k in((.26,2600,1.),(1.31,2600,.7),(2.36,2600,.8)))
    g=.60*np.exp(-r*34)+.075*np.exp(-r*11)+.004*np.exp(-r*3.2)+sp*.30*np.exp(-r*26); return im+g[...,None]*e*np.array([1.,.86,.66])
def track(W,H):
    # where the edge of the Earth is (a circle, in picture heights from the middle) and where the sun is, for the words on the page
    o=[]
    for i in range(0,N,5):
        eye,aim,f,sun,u=cam(i,W<H); x,y,z=basis(eye,aim); D=np.linalg.norm(eye); n=eye/D; t1=np.cross(n,[0,1,0]); t1/=np.linalg.norm(t1); t2=np.cross(n,t1); P=[]
        for a in np.linspace(0,2*math.pi,1440):
            p=n/D+math.sqrt(1-1/D**2)*(t1*math.cos(a)+t2*math.sin(a)); d=p-eye; w=-d@z
            if w>0:
                q=(d@x/w*f/2,-(d@y)/w*f/2)
                if abs(q[0])<W/H/2 and q[1]<.55: P.append(q)
        s=sun; w=-s@z; r=[None]*3
        if len(P)>5:
            P=np.array(P); A=np.c_[2*P,np.ones(len(P))]; c=np.linalg.lstsq(A,(P**2).sum(1),rcond=None)[0]; r=[c[0],c[1],math.sqrt(c[2]+c[0]**2+c[1]**2)]
        o.append([round(i/(N-1),3)]+[None if v is None else round(float(v),4) for v in r]+[round(float(s@x/w*f/2),4),round(float(-(s@y)/w*f/2),4)])
    return o
if __name__=='__main__':
    A=sys.argv[1:]
    if A[0]=='track': print(json.dumps(track(int(A[1]),int(A[2])))); sys.exit()
    W,H,S,O=int(A[0]),int(A[1]),int(A[2]),A[3]; os.makedirs(O,exist_ok=True); D=Dawn()
    for i in map(int,A[4:]):
        t=time.time(); eye,aim,f,sun,u=cam(i,W<H); im=D(W,H,S,eye,aim,f,sun,3+u*2)*ss(-.05,.1,u); o=finish(flare(im,eye,aim,f,sun),1.1)
        o=o+(np.random.default_rng(i).random((H,W,1))-.5)/255*1.4*(o.max(2,keepdims=True)>.004); Image.fromarray((np.clip(o,0,1)*255+.5).astype(np.uint8)).save(f'{O}/{i:04d}.png'); print(i,round(time.time()-t,1),flush=True)
