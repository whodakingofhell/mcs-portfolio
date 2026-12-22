# Finishes rendered frames: glow round the lights and fine grain against banding. usage: post.py indir outdir
import sys, os, glob, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
I,O=sys.argv[1:3]; os.makedirs(O,exist_ok=True)
ss=lambda a,b,x:(lambda k:k*k*(3-2*k))(np.clip((x-a)/(b-a),0,1))
for p in sorted(glob.glob(I+'/*.png')):
    n=int(os.path.basename(p)[:4]); m=np.asarray(Image.open(p).convert('RGB')).astype(np.float32)/255; h,w,_=m.shape
    inside=ss(36,50,n); lin=m**2.2; hot=lin*ss(.5,.95,lin.max(2))[...,None]*inside
    glow=sum(k*np.stack([gaussian_filter(hot[...,c],h*r) for c in range(3)],2) for r,k in((.004,.35),(.016,.30),(.05,.25)))
    o=(1-(1-np.clip(lin,0,1))*np.exp(-glow))**(1/2.2)
    white=ss(.93,.985,m.min(2))[...,None]*(1-inside); o=o*(1-white)+white    # the page around the sphere is pure white
    o=o+(np.random.default_rng(n).random((h,w,1))-.5)/255*1.5*inside
    Image.fromarray((np.clip(o,0,1)*255+.5).astype(np.uint8)).save(f'{O}/{n:04d}.png')
