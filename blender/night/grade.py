# Pulls the slate night down to the galaxy's black and keeps the lamps. usage: grade.py indir outdir first
import sys, os, glob, numpy as np
from scipy.ndimage import gaussian_filter
def grade(a):
    k=np.clip(a.max(2,keepdims=True)/.70,0,1); o=a*(.16+.84*k**.95); g=o.mean(2,keepdims=True); o=g+(o-g)*(.70+.30*k)
    wide=gaussian_filter(a.max(2),a.shape[0]*.035); w=np.clip((wide-.42)/.5,0,1); return o*(1-.40*w*w*(3-2*w))[...,None]    # the moon's glare on the water steps back, small lamps stay
if __name__=='__main__':
    from PIL import Image
    from concurrent.futures import ProcessPoolExecutor
    I,O,F=sys.argv[1],sys.argv[2],int(sys.argv[3]); os.makedirs(O,exist_ok=True)
    def one(p):
        a=np.asarray(Image.open(p).convert('RGB')).astype(np.float32)/255; o=grade(a); o=o+(np.random.default_rng(int(os.path.basename(p)[:4])).random((*a.shape[:2],1))-.5)/255; Image.fromarray((np.clip(o,0,1)*255+.5).astype(np.uint8)).save(O+'/'+os.path.basename(p))
    with ProcessPoolExecutor() as e: list(e.map(one,[p for p in sorted(glob.glob(I+'/*.png')) if int(os.path.basename(p)[:4])>=F]))
