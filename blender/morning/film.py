# Shared noise and the film curve.
import numpy as np, math
from numba import njit

@njit(cache=True, fastmath=True)
def h3(x,y,z):
    n=math.sin(x*127.1+y*311.7+z*74.7)*43758.5453; return n-math.floor(n)
@njit(cache=True, fastmath=True)
def vn(x,y,z):                                   # value noise; y wraps every 64
    i,j,k=math.floor(x),math.floor(y),math.floor(z); f,g,h=x-i,y-j,z-k; f=f*f*(3-2*f); g=g*g*(3-2*g); h=h*h*(3-2*h); j0=j%64; j1=(j+1)%64
    a=h3(i,j0,k)*(1-f)+h3(i+1,j0,k)*f; b=h3(i,j1,k)*(1-f)+h3(i+1,j1,k)*f; c=h3(i,j0,k+1)*(1-f)+h3(i+1,j0,k+1)*f; d=h3(i,j1,k+1)*(1-f)+h3(i+1,j1,k+1)*f
    return (a*(1-g)+b*g)*(1-h)+(c*(1-g)+d*g)*h
RI,RO=2.6,13.
def finish(l,ex=1.):
    from scipy.ndimage import gaussian_filter as G
    h=l.shape[0]; hot=np.minimum(l,6); gl=sum(k*np.stack([G(hot[...,c],h*r) for c in range(3)],2) for r,k in((.0025,.10),(.010,.07),(.035,.05),(.12,.035))); l=(l+gl)*ex
    l=1-np.exp(-l); return l**(1/2.2)
