import sys,os,numpy as np; sys.path.insert(0,'/home/user/next/blender/planets'); os.chdir('/home/user/next/blender/planets')
from space import rings,R0,R1,NR
from PIL import Image
C=rings(); n=2048; i=np.linspace(0,NR-1,n+1).astype(int); t=np.diff(C[i])/np.diff(i); print(R0,R1,t.max())
a=(255*(1-np.exp(-t*1.1))).clip(0,255).astype('uint8'); Image.fromarray(np.stack([a,a,a],1)[None]).save('/home/user/next/public/orrery/rings-v1.webp',lossless=True)
