import sys,os,numpy as np; CWD=os.getcwd(); sys.path.insert(0,'/home/user/next/blender/planets'); os.chdir('/home/user/next/blender/planets')
from galaxy import *
W=int(sys.argv[1]); R=11.8; o=np.array([0,-1e-3,60.]); r=np.array([1.,0,0]);u=np.array([0,1.,0]);f=np.array([0,0,-1.]); foc=W/2/R*60
im=march(W,W,o,r,u,f,foc,8,1.05); P,L,Cc=stars(6000000); z=60-P[:,2]; X=W/2+P[:,0]/z*foc; Y=W/2-P[:,1]/z*foc
b=L*.020*.42; S=np.maximum(np.full(len(X),.55),np.minimum(.42*np.sqrt(b),2.)).astype(np.float32); splat(im,X.astype(np.float32),Y.astype(np.float32),b.astype(np.float32),Cc,S)
g=np.linspace(-1,1,W); d=np.hypot(*np.meshgrid(g,g)); im*=np.clip((1-d)/.22,0,1)[...,None]**1.4; l=im.mean(2,keepdims=True); im=np.maximum(l+(im-l)*1.75,0)*np.clip(.55+d*.75,0,1.35)[...,None]
o8=tone(im)+(np.random.default_rng(1).random((W,W,1))-.5)/255; os.chdir(CWD); Image.fromarray((np.clip(o8,0,1)*255+.5).astype('uint8')).save(sys.argv[2])
