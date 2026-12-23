# Mesh tools shared by the ships (craft.py) and the species (kin.py): grids of points with materials and normals.
# Nose points to +x, up is +y, left and right are z. Needs numpy, scipy, Pillow and Blender's mathutils (pip install bpy).
import numpy as np
import bpy
P=np.pi
HULL,LIGHT,SKIN,VEIL,FLAME=0,1,2,3,4                                                          # what a part is made of
def ss(a,b,x): x=np.clip((x-a)/(b-a),0,1); return x*x*(3-2*x)
class Mesh:
    def __init__(s): s.p=[];s.n=[];s.f=[];s.m=[];s.g=[];s.w=[];s.c=0
    def grid(s,f,nu,nv,mat,glow=0.,wrap=False,flip=False,bend=None):
        u,v=np.meshgrid(np.linspace(0,1,nu),np.linspace(0,1,nv+1)[:-1] if wrap else np.linspace(0,1,nv),indexing='ij'); q=np.stack(np.broadcast_arrays(*f(u,v)),-1)*1.; nv2=q.shape[1]; i=np.arange(nu*nv2).reshape(nu,nv2); j=np.roll(i,-1,1) if wrap else i[:,1:]; a=i if wrap else i[:,:-1]
        F=np.concatenate([np.stack([a[:-1],a[1:],j[1:]],-1).reshape(-1,3),np.stack([a[:-1],j[1:],j[:-1]],-1).reshape(-1,3)]); q=q.reshape(-1,3)
        if wrap: c=q.mean(0); flip=np.einsum('ij,ij->i',q[F[:,0]]-c,np.cross(q[F[:,1]]-c,q[F[:,2]]-c)).sum()<0
        if flip: F=F[:,::-1]
        k=np.cross(q[F[:,1]]-q[F[:,0]],q[F[:,2]]-q[F[:,0]]); ok=np.linalg.norm(k,axis=1)>1e-12; F=F[ok]; k=k[ok]; n=np.zeros_like(q); [np.add.at(n,F[:,c],k) for c in range(3)]
        # points that share a place share a normal, so seams and tips stay smooth
        key=np.unique(np.round(q,6),axis=0,return_inverse=True)[1].ravel(); t=np.zeros((key.max()+1,3)); np.add.at(t,key,n); n=t[key]; n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-12
        g=glow(u,v) if callable(glow) else np.full(u.shape,glow); s.p.append(q); s.n.append(n); s.f.append(F+s.c); s.m.append(np.full(len(q),mat)); s.g.append(np.asarray(g,float).ravel()); s.w.append(np.zeros(len(q)) if bend is None else np.asarray(bend(u,v),float).ravel()); s.c+=len(q)
