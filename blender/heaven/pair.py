# Two spiral galaxies passing each other. The tails and the bridge are not drawn: the stars are let go and gravity pulls them out.
# usage: python pair.py out.png [stars]
import numpy as np, sys
from PIL import Image
from scipy.ndimage import gaussian_filter as blur
N=int(sys.argv[2]) if len(sys.argv)>2 else 500000; r=np.random.default_rng(4); f=np.float32
def rot(ax,ay): a,b=np.radians(ax),np.radians(ay); return np.array([[1,0,0],[0,np.cos(a),-np.sin(a)],[0,np.sin(a),np.cos(a)]])@np.array([[np.cos(b),0,np.sin(b)],[0,1,0],[-np.sin(b),0,np.cos(b)]])
def pull(d,m,s): q=(d*d).sum(1)+s*s; return -m*d/(q*np.sqrt(q))[:,None]
def disc(n,m,s,size,R,spin):
    q=np.minimum(size*1.25,-np.log(1-r.random(n)*.985)*size*.36); a=r.random(n)*2*np.pi; v=np.sqrt(m*q*q/(q*q+s*s)**1.5); p=np.stack([q*np.cos(a),q*np.sin(a),r.normal(0,.018*size,n)],1); w=np.stack([-v*np.sin(a),v*np.cos(a),0*a],1)*spin; w+=r.normal(0,.035,(n,3))*v[:,None]; return (p@R.T).astype(f),(w@R.T).astype(f),q/size
M1,M2,S1,S2=1.,.62,.24,.18; c=np.array([[0,0,0],[2.6,1.35,.5]],float); mu=M1+M2; d=c[1]-c[0]; v0=np.sqrt(2*mu/np.linalg.norm(d)); e=np.array([-.93,-.12,-.18]); e/=np.linalg.norm(e); vc=np.array([[0,0,0],e*v0]); vc-=(vc[1]*M2/mu)
n2=int(N*.42); p1,w1,q1=disc(N-n2,M1,S1,1.08,rot(24,16),1); p2,w2,q2=disc(n2,M2,S2,.72,rot(-38,22),1); p=np.concatenate([p1+c[0],p2+c[1]]).astype(f); w=np.concatenate([w1+vc[0],w2+vc[1]]).astype(f); who=np.r_[np.zeros(len(p1)),np.ones(len(p2))]; q=np.r_[q1,q2]
dt=.022; STEP=int(sys.argv[3]) if len(sys.argv)>3 else 330
for k in range(STEP):
    a=pull(p-c[0],M1,S1)+pull(p-c[1],M2,S2); w+=(a*dt).astype(f); p+=w*f(dt); g=c[1]-c[0]; ss=(g@g+.16)**1.5; vc[0]+=M2*g/ss*dt; vc[1]-=M1*g/ss*dt; vc[1]-=(vc[1]-vc[0])*.10*dt*np.exp(-np.linalg.norm(g)); c+=vc*dt
W,H=1536,768; o=(c[0]*M1+c[1]*M2)/mu; g=c[1]-c[0]; an=np.arctan2(g[1],g[0])*-1+np.pi-.06; ca,sa=np.cos(an),np.sin(an); x,y=p[:,0]-o[0],p[:,1]-o[1]; X,Y=ca*x-sa*y,sa*x+ca*y; sc=W/float(sys.argv[4] if len(sys.argv)>4 else 5.4)
def grid(m,k): h,_,_=np.histogram2d(H/2-Y[m]*sc,W/2+X[m]*sc,bins=(H,W),range=((0,H),(0,W)),weights=k); return h.astype(f)
old=np.exp(-q*2.4); I=grid(slice(None),old); G=grid(slice(None),(q>.25)*1.); u=5e5/N
gas=sum(blur(G,s)*z for s,z in((1.0,.45),(2.6,.35),(6,.2)))*u; thick=np.clip(blur(gas,5)/1.2,0,1); clump=np.clip(gas-blur(gas,14)*.80,0,None)*(.15+.85*thick)
z=np.zeros((H,W),f)
for k in range(6): b=blur(r.normal(size=(H,W)).astype(f),28/2**k); z+=b/b.std()*.62**k
z/=z.std(); knots=np.clip(z*.55+.35,0,None)**1.6; stars=blur(I,1.1)*.4+blur(I,4)*.35+blur(I,16)*.25; stars*=u
warm=np.array([1.,.58,.26],f); pale=np.array([1.,.84,.66],f); red=np.array([.92,.16,.13],f); blue=np.array([.42,.58,1.],f); near=np.clip(stars/2.2,0,1)[...,None]
top=np.percentile(stars,99.97); lane=np.exp(-(z/.16)**2)*np.clip(stars/1.2,0,1); grain=1+.35*np.clip(blur(np.random.default_rng(5).normal(size=stars.shape).astype(f),.8)*2.6,-1.4,3)
lum=(stars/top)**.72*np.clip(stars/(blur(stars,14)+1e-3),.3,2.2)**1.7*grain*np.exp(-1.15*lane); near=np.clip((stars/top)*1.6,0,1)[...,None]**.6
im=lum[...,None]*(warm*(1-near)+pale*near)*1.15+(clump*knots)[...,None]*red*.75+blur(clump*np.clip(z-.55,0,None)**1.5,.8)[...,None]*blue*1.35+gas[...,None]*np.array([.62,.17,.15],f)*.20
dust=np.clip(clump*np.clip(-z*.7+.5,0,None),0,3); im*=np.exp(-dust[...,None]*np.array([.25,.42,.6],f)*.8)
yy,xx=np.mgrid[:H,:W]; edge=np.clip(np.minimum.reduce([xx,W-1-xx,yy,H-1-yy])/70,0,1); im*=(edge*edge*(3-2*edge))[...,None]
im=im*np.array([1.12,1.,.92],f); im=np.clip(im-.012,0,None); im=1-np.exp(-im*2.1); Image.fromarray((np.sqrt(im)*255).astype('uint8')).save(sys.argv[1]); print('ok',np.linalg.norm(g))
