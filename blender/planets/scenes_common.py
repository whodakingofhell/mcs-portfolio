# Shared by every shot: camera curves, film tone, sharp stars, glow and grain.
import numpy as np, math
from PIL import Image
from scipy import ndimage as nd
from galaxy import splat
def lerp(a,b,t): return np.array(a,float)*(1-t)+np.array(b,float)*t
def path(keys,t):                                               # smooth curve through (time, value) keys, no stops between them
    T=[k[0] for k in keys]; V=np.array([np.atleast_1d(k[1]) for k in keys],float); i=max(0,min(len(T)-2,np.searchsorted(T,t)-1)); h=T[i+1]-T[i]; u=min(1,max(0,(t-T[i])/h))
    def m(j):
        if j==0 or j==len(T)-1: return np.zeros(V.shape[1]) if j==0 else (V[j]-V[j-1])/(T[j]-T[j-1])
        return (V[j+1]-V[j-1])/(T[j+1]-T[j-1])
    a,b=m(i)*h,m(i+1)*h; return (2*u**3-3*u*u+1)*V[i]+(u**3-2*u*u+u)*a+(-2*u**3+3*u*u)*V[i+1]+(u**3-u*u)*b
def tone(c):
    l=c.max(2,keepdims=True)+1e-6; m=1-np.exp(-l*1.25); c=c/l*m; w=np.clip((m-.78)/.22,0,1)**2*.5; return np.clip(c*(1-w)+m*w,0,1)**(1/2.2)
_g=np.random.default_rng(8); SD=_g.normal(size=(7000,3)); SD/=np.linalg.norm(SD,axis=1)[:,None]; SL=np.minimum(_g.pareto(1.5,7000)+.18,22)
def stars_layer(im,a,r,u,f,foc,out,sky=1.,glow=.05,fade=1.,seed=0):
    H,W=im.shape[:2]; st=np.zeros((H,W,3),np.float32); z=SD@f; ok=z>.05; X=W/2+(SD[ok]@r)/z[ok]*foc; Y=H/2-(SD[ok]@u)/z[ok]*foc; k=max(W,H)/1920
    if sky>0: splat(st,X.astype(np.float32),Y.astype(np.float32),(SL[ok]*.085*sky*k*k).astype(np.float32),np.full((ok.sum(),3),.92,np.float32),np.full(ok.sum(),.60*k,np.float32))
    hi=np.maximum(im-.75,0)
    if glow and hi.max()>0: im=im+glow*(nd.gaussian_filter(hi,(5*k,5*k,0))*1.6+nd.gaussian_filter(hi,(26*k,26*k,0))*2.2)
    im=im+st*(1-a[...,None]); o=tone(im*fade)+(np.random.default_rng(seed).random((H,W,1))-.5)/255; Image.fromarray((np.clip(o,0,1)*255+.5).astype('uint8')).save(out)
