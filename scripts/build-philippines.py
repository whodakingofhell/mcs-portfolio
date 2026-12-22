# Builds the sharp map of the Philippines used by the opening (blender/morning/data/philippines-*.webp).
# 1. Heights: AWS open terrain tiles (SRTM, GMTED2010, ETOPO1). 2. Packed as tone, slope east, slope north. Needs numpy, scipy, pillow. Run from the repo root.
import math,os;os.makedirs(".terrain",exist_ok=True)
import concurrent.futures as c,urllib.request,numpy as np
from PIL import Image
Z=8;N=2**Z;LON0,LON1,LAT0,LAT1=103,141,-6,32
tx=lambda lon:(lon+180)/360*N
ty=lambda lat:(1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2*N
X0,X1,Y0,Y1=int(tx(LON0)),int(tx(LON1)),int(ty(LAT1)),int(ty(LAT0))
def g(a):
    x,y=a;f=f'.terrain/{Z}_{x}_{y}.png'
    if not os.path.exists(f):
        for _ in range(4):
            try: urllib.request.urlretrieve(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{Z}/{x}/{y}.png',f);break
            except Exception as e: err=e
        else: raise err
    return x,y,np.asarray(Image.open(f).convert('RGB')).astype(np.float32)
W=np.zeros(((Y1-Y0+1)*256,(X1-X0+1)*256),np.float32)
with c.ThreadPoolExecutor(12) as p:
    for x,y,a in p.map(g,[(x,y) for x in range(X0,X1+1) for y in range(Y0,Y1+1)]): W[(y-Y0)*256:(y-Y0+1)*256,(x-X0)*256:(x-X0+1)*256]=a[...,0]*256+a[...,1]+a[...,2]/256-32768
S=4096; lon=np.linspace(LON0,LON1,S*2,endpoint=False)+(LON1-LON0)/S/4; lat=np.linspace(LAT1,LAT0,S*2,endpoint=False)-(LAT1-LAT0)/S/4
cx=((lon+180)/360*N-X0)*256; cy=((1-np.arcsinh(np.tan(np.radians(lat)))/np.pi)/2*N-Y0)*256
from scipy.ndimage import map_coordinates
H=map_coordinates(W,np.meshgrid(cy,cx,indexing='ij'),order=1); H=H.reshape(S,2,S,2).mean((1,3)); np.save('.terrain/h.npy',H); print(H.min(),H.max(),(H>0).mean(),W.shape)
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter,zoom
H=np.load('.terrain/h.npy'); S=4096; LON0,LON1,LAT0,LAT1=103,141,-6,32
E=np.asarray(Image.open('blender/morning/data/earth-4k-v1.webp').convert('RGB')).astype(np.float32)/255; h,w,_=E.shape
x0,x1=(LON0+180)/360*w,(LON1+180)/360*w; y0,y1=(90-LAT1)/180*h,(90-LAT0)/180*h
R=np.asarray(Image.fromarray((E[...,0]*255).astype(np.uint8)).transform((S,S),Image.EXTENT,(x0,y0,x1,y1),Image.BICUBIC)).astype(np.float32)/255
print('R land/sea',np.percentile(R[H>50],[5,50,95]),np.percentile(R[H<-500],[5,50,95]))
land=np.clip((gaussian_filter(H,.5)-.2)/2.5,0,1)
km=(LON1-LON0)/S*111.32*np.cos(np.radians(np.linspace(LAT1,LAT0,S)))[:,None]
sm=gaussian_filter(H,.9)/1000; gx=np.gradient(sm,axis=1)/km; gy=-np.gradient(sm,axis=0)/((LAT1-LAT0)/S*111.32)
deep=gaussian_filter(H,6)/1000; dx=np.gradient(deep,axis=1)/km; dy=-np.gradient(deep,axis=0)/((LAT1-LAT0)/S*111.32)
sx=gx*land+dx*.22*(1-land); sy=gy*land+dy*.22*(1-land)
# land keeps the photographed tone, lifted a little with height; shallow reefs show through the water
alb=np.maximum(R,.37)*(.92+.10*np.clip(H/900,0,1)); sea=np.clip(R,.08,.16)+.055*np.exp(np.minimum(H,0)/70)
A=alb*land+sea*(1-land)
P=np.dstack([A,.5+np.clip(sx*3,-.5,.5),.5+np.clip(sy*3,-.5,.5)])
im=Image.fromarray((np.clip(P,0,1)*255+.5).astype(np.uint8))
import os
for s,n,q in((4096,"large",78),(2048,"small",78)):
    f=f'blender/morning/data/philippines-{n}-v2.webp'; im.resize((s,s),Image.LANCZOS).save(f,quality=q,method=6); print(f,os.path.getsize(f))
# quick shaded preview
Lx,Ly,Lz=-.62,.42,.66; nz=1/np.sqrt(1+(sx*9)**2+(sy*9)**2); sh=(-sx*9*Lx-sy*9*Ly+Lz)*nz
Image.fromarray((np.clip(A*sh*2.1,0,1)*255).astype(np.uint8)).resize((1000,1000)).save('.terrain/p.png')
