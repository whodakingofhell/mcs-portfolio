# Finishes rendered frames: glow around lights, the black grade shared with the galaxy, and the night cloud that opens onto the islands.
# usage: post.py indir outdir          grade.py applies the same grade to frames finished before it existed
import sys, os, glob, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
I,O=sys.argv[1:3]; os.makedirs(O,exist_ok=True); OPEN=30
ss=lambda a,b,x:(lambda k:k*k*(3-2*k))(np.clip((x-a)/(b-a),0,1))
L=np.random.default_rng(3).random((256,256))
def vn(x,y):
    i,j=np.floor(x).astype(int),np.floor(y).astype(int); f,g=x-i,y-j; f=f*f*(3-2*f); g=g*g*(3-2*g); q=lambda a,b:L[a%256,b%256]
    return (q(i,j)*(1-f)+q(i+1,j)*f)*(1-g)+(q(i,j+1)*(1-f)+q(i+1,j+1)*f)*g
def fbm(x,y):
    a,s=.5,0
    for _ in range(6): s=s+a*vn(x,y); x,y,a=x*2.03+7.1,y*2.03+3.7,a*.5
    return s
from grade import grade
for p in sorted(glob.glob(I+'/*.png')):
    n=int(os.path.basename(p)[:4]); m=np.asarray(Image.open(p).convert('RGB')).astype(np.float32)/255; h,w,_=m.shape
    lin=m**2.2; hot=lin*ss(.45,.95,lin.max(2))[...,None]
    glow=sum(k*np.stack([gaussian_filter(hot[...,c],h*r) for c in range(3)],2) for r,k in((.004,.55),(.014,.5),(.05,.45)))
    o=1-(1-np.clip(lin,0,1))*np.exp(-glow); o=o**(1/2.2)
    W=1-ss(0,OPEN,n)
    if W>0:
        y,x=np.mgrid[0:h,0:w]; u,v=(x-w/2)/h,(y-h/2)/h; z=5.2-3.4*W; X,Y=u*z+20,v*z*1.25+20+n*.012; qx,qy=fbm(X+3.1,Y+8.4),fbm(X+9.7,Y+1.3); f=fbm(X+1.9*qx,Y+1.9*qy)*1.08-.03   # warped twice, so it billows instead of blobbing
        a=ss(0,.42,W*1.55-f*1.15-np.hypot(u,v)*.25*(1-W))[...,None]
        c=np.array([.17,.23,.31])*(.25+1.3*f)[...,None]*(1-ss(.45,.97,W))      # the same cloud the opening ends in
        o=grade(o)*(1-a)+c*a
    else: o=grade(o)
    o=o+(np.random.default_rng(n).random((h,w,1))-.5)/255*1.5*np.clip(o.max(2,keepdims=True)*40,0,1)   # hides banding in the dark sky
    Image.fromarray((np.clip(o,0,1)*255+.5).astype(np.uint8)).save(f'{O}/{n:04d}.png')
