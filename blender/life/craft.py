# The great ship and its landers: meshes with painted surfaces. Original designs. Every surface is a grid, so its picture is painted straight onto it.
# usage: python craft.py outdir [names]    Nose +x, up +y, sides z. Writes <name>-v2.bin, <name>-v2-look.webp (colour, light in alpha) and <name>-v2-form.webp (slope x, slope y, height)
import numpy as np, sys, os, gzip, math
from build import Mesh, HULL, LIGHT, SKIN, VEIL, FLAME, ss, P
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from PIL import Image
from scipy.ndimage import gaussian_filter as blur, zoom
OUT=sys.argv[1]; HI=.03                                                                         # the height that white stands for, in ship lengths/2

class Paint:
    """Height, tone, dust and light of one surface. s: pixels for one unit."""
    def __init__(c,w,h,s,seed): c.w,c.h,c.s=w,h,s; c.H=np.zeros((h,w),np.float32); c.T=np.zeros((h,w),np.float32); c.E=np.zeros((h,w),np.float32); c.M=np.zeros((h,w),np.float32); c.r=np.random.default_rng(seed); c.x,c.y=np.meshgrid(np.linspace(0,1,w),np.linspace(0,1,h))
    def noise(c,fx,fy,oct=4,ridge=False):
        o=np.zeros((c.h,c.w),np.float32); a=1.; t=0
        for k in range(oct):
            nx,ny=max(2,int(fx*2**k)),max(2,int(fy*2**k)); g=c.r.random((ny+3,nx+3)).astype(np.float32); z=zoom(g,(c.h/ny,c.w/nx),order=3 if k<3 else 1)[:c.h,:c.w]; o+=a*(1-abs(2*z-1) if ridge else z); t+=a; a*=.5
        return o/t
    def rect(c,x0,y0,x1,y1,h=0.,t=0.,e=0.,m=0.):
        q=np.s_[max(0,int(y0)):max(0,int(y1)),max(0,int(x0)):max(0,int(x1))]; c.H[q]+=h; c.T[q]+=t; c.E[q]=np.maximum(c.E[q],e); c.M[q]+=m
    def plates(c,x0,y0,x1,y1,small,amp,busy=.12,lit=.03,long=1.8,seam=1.6,deep=.0016):
        """Splits a field into plates again and again; some become vents, hatches, machinery or a row of windows."""
        r=c.r; todo=[(x0,y0,x1,y1)]
        while todo:
            a,b,e,f=todo.pop(); w,h=e-a,f-b
            if w<4 or h<4: continue
            stop=small*(1+2.5*r.random()**2)
            if w>stop*long or h>stop:
                if w/long>h: k=a+w*(.25+.5*r.random()); todo+=[(a,b,k,f),(k,b,e,f)]
                else: k=b+h*(.25+.5*r.random()); todo+=[(a,b,e,k),(a,k,e,f)]
                continue
            up=amp*(r.random()-.45)*(2.2 if r.random()<.12 else 1); c.rect(a+seam,b+seam,e-seam,f-seam,deep+up,(r.random()-.5)*.15)
            z=r.random()
            if z<busy: c.kit(a+3,b+3,e-3,f-3,amp)
            elif z<busy*1.6 and h>14:
                n=int(h//7)
                for q in range(n): c.rect(a+w*.12,b+4+q*(h-8)/n,e-w*.12,b+4+(q+.5)*(h-8)/n,-amp*1.3,-.25)
            elif z<busy*2.1 and min(w,h)>22:
                R=min(w,h)*.36; yy,xx=np.mgrid[int(b):int(f),int(a):int(e)]; d=np.hypot(xx-(a+e)/2,yy-(b+f)/2)/R; q=np.s_[int(b):int(f),int(a):int(e)]; sh=c.H[q].shape; d=d[:sh[0],:sh[1]]; an=np.arctan2(yy-(b+f)/2,xx-(a+e)/2)[:sh[0],:sh[1]]
                c.H[q]+=np.where(d<1,-amp*.9+amp*1.1*(d<.72)+amp*.5*((np.sin(an*12)>.6)&(d>.35)&(d<.68)),0); c.T[q]+=np.where(d<1,-.1,0)
            elif z<busy*2.1+lit and w>16: c.windows(a+4,b+3,e-4,f-3)
    def kit(c,a,b,e,f,amp):
        r=c.r; area=(e-a)*(f-b); c.rect(a,b,e,f,-amp*1.2,-.14,m=.5)
        for _ in range(int(min(260,area/70))):
            w,h=(3+r.random()**2*26,2+r.random()**2*9) if r.random()<.7 else (2+r.random()*6,4+r.random()**2*24); x,y=a+r.random()*max(1,e-a-w),b+r.random()*max(1,f-b-h); c.rect(x,y,x+w,min(f,y+h),amp*(.3+1.5*r.random()),(r.random()-.4)*.3)
        if r.random()<.5: c.rect(a+(e-a)*r.random()*.8,b+(f-b)*.5,a+(e-a)*r.random()*.8+5,b+(f-b)*.5+3,e=.9)
    def windows(c,a,b,e,f,step=6,p=.5):
        r=c.r; c.rect(a,b,e,f,-.0012,-.25)
        for y in np.arange(b+2,f-2,7):
            run=r.random()<.75
            for x in np.arange(a+2,e-3,step):
                if run and r.random()<p: c.rect(x,y,x+2.6,y+2.6,e=.35+.65*r.random()**2)
    def finish(c,dust=.5,dark=(.020,.021,.025),pale=(.150,.138,.128),sand=(.235,.165,.105),streak=(.6,40)):
        H=c.H; soft=[H-blur(H,k) for k in(2.5,9,34)]; hollow=np.clip(-(soft[0]*260+soft[1]*150+soft[2]*60),0,1); edge=np.clip(soft[0]*420,0,1)
        st=c.noise(*streak,oct=5); cl=c.noise(7,4,5); fine=c.noise(c.w/22,c.h/22,3); tone=np.clip(.36+c.T+(cl-.5)*.75+(st-.5)*.26+(fine-.5)*.16+edge*.32-hollow*.45,0,1)[...,None]
        col=np.array(dark)+(np.array(pale)-dark)*tone; d=np.clip((c.noise(9,7,5)-.52)*3.2+hollow*.35*(cl>.45),0,1)[...,None]*dust; col=col*(1-d*.75)+np.array(sand)*d*.75*(.55+.45*tone); col*=(1-.45*hollow)[...,None]
        gy,gx=np.gradient(H+(fine-.5)*.0011+(cl-.5)*.004); return col,np.clip(c.E*(1-0*hollow),0,1),gx*c.s,gy*c.s,H

class Skin(Paint):
    """Living surface: cells, folds, spots. Same maps as Paint, with free colours."""
    def __init__(c,w,h,s,seed): Paint.__init__(c,w,h,s,seed); c.C=np.zeros((h,w,3),np.float32); c.X,c.Y=np.meshgrid(np.arange(w),np.arange(h))
    def cells(c,n,stretch=1.,where=None):
        """Distance to the nearest two of n scattered points: 0 on the borders, 1 in the middle; and a number for each cell."""
        from scipy.spatial import cKDTree
        k=int(math.sqrt(n*c.w/c.h/stretch)); m=max(2,int(n/k)); gx,gy=np.meshgrid(np.arange(-1,k+1),np.arange(-1,m+1)); q=np.stack([(gx+.5+c.r.random(gx.shape)*.8-.4)*c.w/k,(gy+.5+c.r.random(gx.shape)*.8-.4)*c.h/m],-1).reshape(-1,2); a=np.array([1.,1.])/(c.w/k); d,i=cKDTree(q*[1/(c.w/k),1/(c.h/m)]).query(np.stack([c.X*k/c.w,c.Y*m/c.h],-1).reshape(-1,2),k=2,workers=-1); return np.clip((d[:,1]-d[:,0]).reshape(c.h,c.w)*1.6,0,1).astype(np.float32),c.r.random(len(q))[i[:,0]].reshape(c.h,c.w).astype(np.float32)
    def blob(c,x,y,R,ry=None):
        ry=ry or R; return np.hypot((c.X-x)/R,(c.Y-y)/ry)
    def finish(c,rough=.0008):
        H=c.H+c.noise(c.w/14,c.h/14,3)*rough; soft=[H-blur(H,k) for k in(2,8,26)]; hollow=np.clip(-(soft[0]*230+soft[1]*120+soft[2]*40),0,1); edge=np.clip(soft[0]*300+soft[1]*70,0,1); col=np.clip(c.C*(1-.62*hollow[...,None])*(1+.55*edge[...,None]),0,1); gy,gx=np.gradient(H); return col,np.clip(c.E,0,1),gx*c.s,gy*c.s,H

class Craft(Mesh):
    """A mesh whose grids each own a piece of one picture."""
    def __init__(s,size): Mesh.__init__(s); s.t=[]; s.S=size; s.col=np.zeros((size,size,3),np.float32); s.em=np.zeros((size,size),np.float32); s.sl=np.zeros((size,size,2),np.float32); s.ht=np.zeros((size,size),np.float32)
    def put(s,paint,x,y,**k):
        c,e,gx,gy,h=paint.finish(**k); q=np.s_[y:y+paint.h,x:x+paint.w]; s.col[q]=c; s.em[q]=e; s.sl[q]=np.stack([gx,gy],-1); s.ht[q]=h; return x,y,paint.w,paint.h
    def sheet(s,f,nu,nv,at,paint=None,mat=HULL,glow=0.,flip=False,bend=None,rise=0.):
        """f(u,v): a surface; at: its piece of the picture; paint: lifts the points by the painted height."""
        x,y,w,h=at; u,v=np.meshgrid(np.linspace(0,1,nu),np.linspace(0,1,nv),indexing='ij'); n0=s.c
        g=f
        if paint is not None:
            low=blur(paint.H,(26,12))
            def g(u,v):
                q=np.stack(f(u,v),-1)*1.; du=(np.stack(f(np.clip(u+.002,0,1),v),-1)-np.stack(f(np.clip(u-.002,0,1),v),-1)); dv=(np.stack(f(u,np.clip(v+.002,0,1)),-1)-np.stack(f(u,np.clip(v-.002,0,1)),-1)); n=np.cross(du,dv); n/=np.linalg.norm(n,axis=-1,keepdims=True)+1e-9; n*=-1 if flip else 1; k=low[np.clip((v*(paint.h-1)).astype(int),0,paint.h-1),np.clip((u*(paint.w-1)).astype(int),0,paint.w-1)]; q=q+n*((k-low.mean())*rise)[...,None]; return q[...,0],q[...,1],q[...,2]
        s.grid(g,nu,nv,mat,glow,flip=flip,bend=bend); e=1.5; s.t.append(np.stack([(x+e+u*(w-2*e))/s.S,(y+e+v*(h-2*e))/s.S],-1).reshape(-1,2))
    def tube(M,path,rad,nu,nv,at,bend=None):
        t=np.linspace(0,1,nu); c=np.stack([np.broadcast_to(np.asarray(a,float),t.shape) for a in path(t)],-1); d=np.gradient(c,axis=0); d/=np.linalg.norm(d,axis=1,keepdims=True)+1e-9; a=np.cross(d,[0,1.,0.001]); a/=np.linalg.norm(a,axis=1,keepdims=True)+1e-9; b=np.cross(a,d); rr=np.broadcast_to(rad(t),t.shape)
        def f(u,v): i=np.round(u*(nu-1)).astype(int); w=v*2*P; q=c[i]+(a[i]*np.cos(w)[...,None]+b[i]*np.sin(w)[...,None])*rr[i][...,None]; return q[...,0],q[...,1],q[...,2]
        M.sheet(f,nu,nv+1,at,mat=SKIN,flip=False,bend=bend)
    def save(s,name,out=2048,rays=90,reach=.45):
        r=np.random.default_rng(5); p,n,f,m,g,t=[np.concatenate(q) for q in(s.p,s.n,s.f,s.m,s.g,s.t)]; solid=f[~np.isin(m[f[:,0]],(VEIL,FLAME))]; tree=BVHTree.FromPolygons([Vector(q) for q in p],[tuple(int(i) for i in q) for q in solid]); ao=np.ones(len(p)); dirs=r.normal(size=(rays,3)); dirs/=np.linalg.norm(dirs,axis=1,keepdims=True); size=np.abs(p).max()
        for i in range(len(p)):
            if m[i] in(VEIL,FLAME): continue
            d=dirs*np.sign(dirs@n[i])[:,None]; o=Vector(p[i]+n[i]*.004*size); w=d@n[i]; hit=0.
            for q,k in zip(d,w):
                h=tree.ray_cast(o,Vector(q),reach*size)
                if h[0] is not None: hit+=k*(1-h[3]/(reach*size))
            ao[i]=1-hit/w.sum() if w.sum()>0 else 1.
        f=f[np.argsort(np.isin(m[f[:,0]],(VEIL,FLAME)),kind='stable')]; assert len(p)<65536
        v=np.zeros(len(p),dtype=[('p','<i2',4),('n','i1',4),('x','u1',4),('t','<u2',2)]); v['p'][:,:3]=np.round(p/size*32767); v['p'][:,3]=np.round(np.clip(np.concatenate(s.w),0,1)*32767); v['n'][:,:3]=np.round(n*127); v['x'][:,0]=np.clip(ao,0,1)*255; v['x'][:,1]=m; v['x'][:,2]=np.clip(g,0,1)*255; v['t']=np.round(np.clip(t,0,1)*65535)
        cnt=int((~np.isin(m[f[:,0]],(VEIL,FLAME))).sum())*3; wide=lambda a: (lambda d: (d&255).astype(np.uint8).tobytes()+(d>>8).astype(np.uint8).tobytes())(np.diff(a.astype(np.int64),prepend=0)&65535); slim=lambda a: (np.diff(a.astype(np.int64),prepend=0)&255).astype(np.uint8).tobytes()
        # every column on its own, as steps from one point to the next: this packs to about half
        raw=np.array([len(p),f.size,cnt],'<u4').tobytes()+np.array([size],'<f4').tobytes()+b''.join(wide(v['p'][:,i]) for i in range(4))+b''.join(wide(v['t'][:,i]) for i in range(2))+b''.join(slim(v['n'][:,i]) for i in range(3))+b''.join(slim(v['x'][:,i]) for i in range(3))+b''.join(wide(f[:,i]) for i in range(3)); z=gzip.compress(raw,9,mtime=0); open(os.path.join(OUT,name+'-v2.bin'),'wb').write(z)
        k=s.S//out; box=lambda a: a.reshape(out,k,out,k,-1).mean((1,3)); col=np.clip(box(s.col),0,1)**(1/2.2); look=np.concatenate([col,np.clip(box(s.em)*1.25,0,1)],-1); sl=box(s.sl); sl=sl/np.sqrt(1+(sl**2).sum(-1,keepdims=True)); form=np.concatenate([sl*.5+.5,np.clip(box(s.ht)/HI,0,1)],-1); kb=[len(z)//1024]
        for tag,a in(('look',look),('form',form)):
            im=Image.fromarray(np.round(a*255).astype(np.uint8)); half=Image.merge(im.mode,[q.resize((out//2,out//2),Image.LANCZOS) for q in im.split()]) # channel by channel: colour under no light must stay
            for w in(out,out//2): q=os.path.join(OUT,f'{name}-v2-{tag}-{w}.webp'); (im if w==out else half).save(q,quality=78 if tag=="look" else 82 if w>1024 else 70,method=6,alpha_quality=60,exact=True); kb.append(os.path.getsize(q)//1024)
        print(f'{name}: {len(p)} points, {len(f)} faces, KB mesh/look/look half/form/form half {kb}  ao {ao.mean():.2f}',flush=True)

def leviathan():
    """A ship like an instrument: one long beam, with great columns hung from it and standing on it. They rise and fall in a slow wave, and the light of the city behind them shows in the gaps."""
    M=Craft(4096); r=np.random.default_rng(11); N=21
    env=lambda x:np.clip(1-np.abs((x+.10)/.80)**2.3,0,1)**.75                                          # how far the columns reach, along the beam
    arch=lambda x:.10-.13*(x-.05)**2                                                           # the beam is bent like a bow
    # ---- faces of the columns: four different ones, each 1000 x 2000 (z across, y down)
    faces=[]
    for k in range(3):
        c=Paint(700,2000,3000,20+k); c.plates(4,4,696,1996,(240,170,200)[k],.0013,.07,.04,long=.62,deep=.0014)
        for x0,x1 in(((.10,.17),(.83,.90)),((.44,.56),),((.24,.29),(.71,.76)))[k]: c.rect(x0*700,60,x1*700,1940,-.0075,-.2); c.plates(x0*700+2,70,x1*700-2,1930,20,.0030,.5,.12,long=.5)
        for y in np.linspace(.12,.9,(5,7,4)[k]): c.rect(10,y*2000,690,y*2000+9,-.006,-.25); c.rect(10,y*2000-13,690,y*2000-1,.0022,.10)
        c.windows(40,1500,660,1500+7*(9,5,12)[k],step=6,p=.40); c.rect(30,1950,670,1960,0,0,1.); c.H+=.010; faces.append(M.put(c,k*704,0,streak=(90,5),dust=.45))
    # the narrow sides, which the visitor sees most: tall and ribbed
    E=Paint(420,2000,3000,30); c=E; c.plates(4,4,416,1996,120,.0018,.07,.05,long=.5,deep=.0014); c.rect(190,30,230,1960,-.008,-.25); c.rect(205,40,215,1950,0,0,.65); [c.rect(160,y,260,y+14,.005,.04) for y in np.arange(60,1900,124)]; [c.rect(4,y*2000,416,y*2000+12,-.006,-.25) for y in(.18,.41,.66,.85)]; c.windows(24,1180,170,1330,p=.5); c.windows(250,560,396,680,p=.5); c.H+=.010; edge=M.put(E,2120,0,streak=(50,5),dust=.45)
    # ---- the beam
    A=Paint(4096,900,2048,1); c=A
    for y0,y1,small,amp,busy,lit in((.02,.14,40,.0024,.30,.14),(.14,.40,150,.0013,.10,.03),(.60,.86,150,.0013,.10,.03),(.86,.98,40,.0024,.30,.14)): c.plates(30,y0*900,4066,y1*900,small,amp,busy,lit)
    c.rect(150,.40*900,3950,.60*900,-.0065,-.12); c.plates(150,.41*900,3950,.59*900,34,.0032,.40,.12,long=2.4); c.rect(150,.497*900,3950,.503*900,.001,0,.8); [c.rect(x,.40*900,x+22,.60*900,.0055,.1) for x in np.linspace(260,3860,46)]
    for x in np.linspace(.10,.92,15): c.rect(x*4096,.05*900,x*4096+10,.38*900,-.006,-.25); c.rect(x*4096,.62*900,x*4096+10,.95*900,-.006,-.25)
    c.H+=.012; a1=M.put(A,0,2010,streak=(5,90),dust=.5)
    half=lambda x:.010+.115*np.clip((1.0-x)/.52,0,1)**.8*(1-.72*ss(-.55,-1.0,x)); high=lambda x:.008+.085*np.clip((1.0-x)/.55,0,1)**.8*(1-.60*ss(-.5,-1.0,x))+.022*ss(.16,.12,x)*ss(-.60,-.50,x)
    def top(u,v): x=1-2*u; e=np.abs(2*v-1); return x,arch(x)+high(x)*(.35*(1-e**7)+.65*np.clip(1-e/.90,0,1)**.8),np.sign(v-.5)*half(x)*e**.95
    M.sheet(top,190,44,a1,A,rise=1.)
    def under(u,v): x=1-2*u; e=np.abs(2*v-1); return x,arch(x)-high(x)*.75*(.45*(1-e**7)+.55*np.clip(1-e/.90,0,1)**.8),np.sign(v-.5)*half(x)*e**.95
    M.sheet(under,150,24,a1,A,rise=.8,flip=True)
    # ---- the city behind the columns: lit decks on both sides of a thin wall
    C=Paint(3000,560,1700,3); c=C; c.rect(0,0,3000,560,0,-.25); c.plates(6,6,2994,554,30,.0035,.35,.22,long=2.)
    for y in np.linspace(.06,.94,9): c.rect(0,y*560-3,3000,y*560+3,.004,.1); c.windows(10,y*560+5,2990,y*560+45,step=5,p=.8); c.rect(0,y*560+48,3000,y*560+52,0,0,.8)
    c.H+=.004; c1=M.put(C,0,2920,dust=.1)
    for sg in(-1,1):
        M.sheet(lambda u,v,sg=sg:(.60-1.40*u,arch(.60-1.40*u)-.03-v*.36*env(.60-1.40*u),sg*(.030+.012*(1-v))),60,7,c1,flip=sg>0)
        M.sheet(lambda u,v,sg=sg:(.55-1.25*u,arch(.55-1.25*u)+.04+(1-v)*.17*env(.55-1.25*u),sg*(.022)),50,5,c1,flip=sg>0)
    # ---- the columns
    def column(x,y0,y1,w,d,cut,k,free,up):
        """x: place on the beam; y0,y1: root and tip; w: half width across; d: half thickness; cut: how slanted the tip is"""
        fx=faces[k%3]; L=abs(y1-y0); span=min(1.,L/.62)
        def prof(v): return (1-.30*v**2.2)
        for sg in(-1,1):
            q=(fx[0],fx[1]+int(fx[3]*(1-span)),fx[2],int(fx[3]*span))
            M.sheet(lambda u,v,sg=sg:(x+sg*d*prof(v),y0+(y1-y0)*v*(1-cut*np.abs(2*u-1)**1.3*v),(2*u-1)*w*prof(v)),7,12,q,flip=(sg>0)^up,bend=lambda u,v:np.full(u.shape,free))
            q=(edge[0],edge[1]+int(edge[3]*(1-span)),edge[2],int(edge[3]*span))
            M.sheet(lambda u,v,sg=sg:(x+(2*u-1)*d*prof(v),y0+(y1-y0)*v*(1-cut*v),sg*w*prof(v)*(1+.0*u)),3,14,q,flip=(sg<0)^up,bend=lambda u,v:np.full(u.shape,free))
        M.sheet(lambda u,v:(x+(2*u-1)*d*.70,y0+(y1-y0)*(1-cut*np.abs(2*v-1)**1.3),(2*v-1)*w*.70),2,7,(fx[0]+60,fx[1]+1905,500,84),flip=up,bend=lambda u,v:np.full(u.shape,free))
    for k in range(N):
        x=.60-1.38*k/(N-1); e=float(env(np.array(x))); 
        if e<.05: continue
        j=(1,.80,.94,.70,1.04,.86)[k%6]; column(x,arch(x)-.02,arch(x)-.06-.56*e*j,.035+.075*e*(.75+.25*j),.0225,.20,k,1.,False)
        if e>.2: j=(.62,1.,.75,1.2,.55,.9)[(k*5)%6]; column(x-.012,arch(x)+.03,arch(x)+.06+.26*e**1.6*j*(1.25 if abs(x+.22)<.16 else .8),.022+.045*e*j**.5,.0165,.12,k+1,.6,True)
    # ---- needles, thin as threads next to the rest
    for x,z,a,b in((-.10,0,-.98,.62),(-.31,.03,-.74,.40),(.14,-.02,-.70,.33),(-.52,0,-.50,.24),(.36,0,-.45,.18)):
        for tip in(a,b): M.sheet(lambda u,v:(x+(.0085*(1-v)**.7+.0012)*np.cos(u*2*P),arch(x)+tip*v,z+(.0085*(1-v)**.7+.0012)*np.sin(u*2*P)),7,14,(edge[0]+4,edge[1]+30,412,1900),flip=tip>0,bend=lambda u,v:np.full(u.shape,.5))
    # ---- the stern: three quiet lamps in deep frames
    M.sheet(lambda u,v:(-1.0+.0*u,arch(-1.0)+(u-.5)*.07,(v-.5)*.07),2,2,(faces[1][0]+60,1510,300,60),flip=False)
    M.save('leviathan')
def heron():
    """The small ship of the same people: a short beam with blades that row through nothing."""
    M=Craft(2048); arch=lambda x:.05-.16*(x-.1)**2
    A=Paint(2048,700,1200,1); c=A
    for y0,y1,small,amp,busy,lit in((.02,.16,40,.0028,.30,.10),(.16,.40,130,.0018,.10,.0),(.60,.84,130,.0018,.10,.0),(.84,.98,40,.0028,.30,.10)): c.plates(16,y0*700,2032,y1*700,small,amp,busy,lit)
    c.rect(500,.41*700,1960,.59*700,-.009,-.12); c.plates(500,.42*700,1960,.58*700,30,.0045,.45,.0,long=2.); c.rect(560,.49*700,1900,.51*700,.002,0,.7)
    c.rect(150,.30*700,430,.44*700,-.006,-.5); c.rect(150,.56*700,430,.70*700,-.006,-.5); c.rect(160,.32*700,420,.42*700,.002,-.2,.5); c.rect(160,.58*700,420,.68*700,.002,-.2,.5)
    for x in(.30,.44,.60,.74,.88): c.rect(x*2048,20,x*2048+9,680,-.006,-.25)
    c.H+=.012; a1=M.put(A,0,0,streak=(5,60),dust=.4)
    half=lambda x:.012+.16*np.clip((1-x)/.75,0,1)**.8*(1-.45*ss(-.35,-1.,x)); high=lambda x:.010+.125*np.clip((1-x)/.7,0,1)**.75*(1-.5*ss(-.3,-1.,x))
    def top(u,v): x=1-1.9*u; e=np.abs(2*v-1); return x,arch(x)+high(x)*(.35*(1-e**7)+.65*np.clip(1-e/.9,0,1)**.8),np.sign(v-.5)*half(x)*e**.95
    def under(u,v): x=1-1.9*u; e=np.abs(2*v-1); return x,arch(x)-high(x)*.8*(.5*(1-e**7)+.5*np.clip(1-e/.9,0,1)**.8),np.sign(v-.5)*half(x)*e**.95
    M.sheet(top,60,22,a1,A,rise=1.); M.sheet(under,50,14,a1,A,rise=.8,flip=True)
    B=Paint(1400,420,1700,2); c=B; c.plates(4,4,1396,416,90,.0016,.12,.0,long=3.); c.rect(40,190,1360,215,-.006,-.2); c.rect(50,198,1350,207,0,0,.8); c.H+=.008; b1=M.put(B,0,720,streak=(4,40),dust=.35)
    for k,(x,ln,ch,dr) in enumerate(((.10,.66,.23,-.06),(-.42,.50,.19,.16))):
        for sg in(-1,1):
            for face in(-1,1): M.sheet(lambda u,v,sg=sg,face=face:(x-.42*u*u-.10*u+(v-.5)*ch*1.5*(1-u**2.2)**.7+(v-.5)*.012,arch(x)+.02+(.32-dr)*np.sin(u*1.9)*.9-.62*u*u*(.6+dr)+face*.011*(1-u*.7)*(1-(2*v-1)**4),sg*(half(x)*.8+ln*u*(1-.12*u))),14,5,b1,B,rise=.4,flip=(sg*face)<0,bend=lambda u,v:u)
    G=Paint(300,300,1500,3); c=G; yy,xx=np.mgrid[0:300,0:300]; d=np.hypot(xx-150,yy-150)/150; c.H+=(.012*(np.abs(d-.82)<.12)).astype(np.float32); c.E[:]=np.clip(1.2-d*1.3,0,1)*(d<.72)*(.55+.45*(np.sin(d*40)>0)); c.T-=.3*(d<.7); g1=M.put(G,1420,720,dust=0.)
    for sg in(-1,1): M.sheet(lambda u,v:(-.905+.0*u,arch(-.9)+(v-.5)*.052,sg*.030+(u-.5)*.052),2,2,g1,flip=True)
    M.sheet(lambda u,v:(-.90+0*u,arch(-.9)+(v-.5)*2*high(-.9)*.9,(u-.5)*2*half(-.9)*.98),2,2,(0,100,40,200),flip=True)
    M.save('heron',out=1024)
def manta():
    """Grazes on the light of Neptune: old, scarred, and lit from within."""
    M=Craft(4096); W,H=3000,1600; n=lambda a,b,x:ss(a,b,x)
    lead=lambda a:.30-.56*a**1.7-.10*np.exp(-((a-.30)/.12)**2)*0; trail=lambda a:lead(a)-((.66-.02*a+.10*np.sin(a*P)*-1.)*(1-a**2.6)**.62+.012); thick=lambda a:.012*(1-a)+.002+.085*np.exp(-(a/.20)**2)+.030*np.exp(-(a/.07)**2)
    def body(belly):
        c=Skin(W,H,1500,7+belly); z=np.abs(c.x*2-1); f=c.y                                         # z: from the middle to the tip; f: front to back
        # skin of many sizes of cells, longer towards the tips, over muscles that run outwards
        big,idb=c.cells(1500,.8); small,ids=c.cells(16000,.9); fine,_=c.cells(90000,1.)
        flow=np.sin((f*(1+.9*z)+.10*np.sin(z*9))*64+c.noise(5,6,3)*7); muscle=ss(-.4,.8,flow)*ss(.10,.30,z)*(1-ss(.75,1,z)); near=1-ss(.05,.34,z)
        c.H+=.0050*muscle+.0034*ss(0,.5,big)*(.35+.65*near)+.0014*ss(0,.4,small)+.0005*ss(0,.4,fine)
        folds=np.sin((z*70+f*10+c.noise(6,9,3)*9)); c.H+=(.0035*ss(-.2,.9,folds)*np.exp(-((z-.17)/.06)**2)).astype(np.float32)
        cl=c.noise(9,6,5); deep,teal,violet,pale=[np.array(q,np.float32) for q in((.006,.013,.030),(.014,.075,.105),(.070,.030,.125),(.23,.29,.30))]
        t=np.clip((z-.1)*.9+(cl-.5)*1.5,0,1)[...,None]; col=deep*(1-t)+teal*t; k=np.clip(ss(.62,1,z)+ss(.80,1,f)*.7+(cl-.5),0,1)[...,None]; col=col*(1-k*.7)+violet*k*.7
        rose=ss(.60,.74,c.noise(26,16,4))*ss(.05,.2,z); col=col*(1-.45*rose[...,None])+pale*.26*rose[...,None]; col*=(.72+.55*ids*small+.25*idb)[...,None]
        if belly: b=(1-ss(.25,.95,z))[...,None]; col=col*(1-b)+pale*b*(.55+.4*cl[...,None])
        # lamps under the skin, in rows that follow the muscles
        for q in range(9):
            for sg in(-1,1):
                N=int(46-q*2)
                for j in range(N):
                    a=.09+.88*j/N; y=.10+.085*q+.05*np.sin(a*7+q)*a; x=(.5+sg*a*.5)*W; R=(9.5-5*a)*(.6+.8*c.r.random())*(1.25 if q%3==1 else .8)
                    if c.r.random()<.16 or y*H>H-20: continue
                    x0,x1,y0,y1=int(x-4*R),int(x+4*R),int(y*H-4*R),int(y*H+4*R); s2=np.s_[max(0,y0):max(0,y1),max(0,x0):max(0,x1)]; d=np.hypot(c.X[s2]-x,(c.Y[s2]-y*H)*1.15)/R; e=np.clip(1.25-d,0,1)*.95+.16*np.exp(-d*d*.35); c.E[s2]=np.maximum(c.E[s2],e*(.35 if belly else 1)*(1-.45*a)); c.H[s2]+=.0022*np.exp(-d**4*.4)-.0016*np.exp(-((d-1.5)/.35)**2); col[s2]*=(1-.45*np.exp(-((d-1.6)/.6)**2))[...,None]
        # old scars and a crust of barnacles near the head
        for q in range(16):
            a0=c.r.random()*W; b0=c.r.random()*H; an=c.r.random()*P; L=120+c.r.random()*420; tt=np.linspace(0,1,220)
            for i in range(3 if q%4==0 else 1):
                px_=a0+np.cos(an)*L*tt+14*i*np.sin(an)+20*np.sin(tt*5+q); py_=b0+np.sin(an)*L*tt+14*i
                for X_,Y_,T_ in zip(px_,py_,tt):
                    xi,yi=int(X_),int(Y_); w=int(1+3*np.sin(T_*P))
                    if 8<xi<W-8 and 8<yi<H-8: col[yi-w:yi+w,xi-w:xi+w]=col[yi-w:yi+w,xi-w:xi+w]*.55+pale*.36; c.H[yi-w:yi+w,xi-w:xi+w]-=.00035
        for q in range(240 if not belly else 90):
            x=(.5+(.5-c.r.random())*.34)*W+c.r.normal()*30; y=(.02+abs(c.r.normal())*.22)*H; R=5+11*c.r.random()**2; x0,x1,y0,y1=int(x-2*R),int(x+2*R),int(y-2*R),int(y+2*R)
            if x0<0 or y0<0 or x1>=W or y1>=H: continue
            s2=np.s_[y0:y1,x0:x1]; d=np.hypot(c.X[s2]-x,c.Y[s2]-y)/R; an=np.arctan2(c.Y[s2]-y,c.X[s2]-x); m=ss(1.15,.9,d); c.H[s2]+=(.0062*ss(1.1,.45,d)*(1-.95*ss(.42,.28,d))*(1+.12*np.sin(an*9))).astype(np.float32)*(R/14); col[s2]=col[s2]*(1-m[...,None]*.8)+(pale*(.9-.6*ss(.4,.25,d))[...,None])*m[...,None]*.8
        if belly:
            for sg in(-1,1):
                for q in range(6):                                                                 # gills, rose inside
                    y=.30+.07*q; x=.5+sg*(.055+.010*q*.3); d=c.blob(x*W+0*H,y*H,.030*W,.012*H)+0; d=np.hypot((c.X-(x+sg*.02*((c.y-y)*20)**2)*W)/(.030*W),(c.Y-y*H)/(.011*H)); m=ss(1.15,.7,d); c.H-=(.010*m).astype(np.float32); col=col*(1-m[...,None])+np.array([.42,.06,.08],np.float32)*m[...,None]; c.E=np.maximum(c.E,.38*ss(.8,.2,d))
        edge=np.minimum(ss(1.,.985,z),1); c.H*=edge; c.C=col.astype(np.float32); c.H=np.clip(c.H+.004,0,HI); return c
    T=body(0); t1=M.put(T,0,0); U=body(1); u1=M.put(U,0,1610)
    def side(sg):
        def f(u,v):
            zz=np.sin((u-.5)*P); zz=np.sign(zz)*np.abs(zz)**.95; a=np.abs(zz); l,q=lead(a),trail(a); e=v; x=l+(q-l)*e; pr=np.maximum(0,1-(2*e**.62-1)**2)**.62; y=sg*thick(a)*pr+.07*a**2+(.010*np.exp(-(a/.05)**2)*pr if sg>0 else 0); return x,y,zz
        return f
    # points are spread evenly in the picture too: u is the place in the span
    def even(f): return lambda u,v:f(.5+np.arcsin(np.clip(np.sign(2*u-1)*np.abs(2*u-1)**(1/.95),-1,1))/P,v)
    M.sheet(even(side(1)),121,40,t1,T,rise=.8,mat=SKIN,flip=True); M.sheet(even(side(-1)),121,34,u1,U,rise=.5,mat=SKIN)
    # tail, horns, crest: pieces of the same skin
    strip=(400,300,900,420)
    tube=M.tube
    tube(lambda t:(-.30-1.25*t,.02+.02*np.sin(t*5),0*t),lambda t:.055*(1-t)**1.4+.0025,70,10,(300,760,1100,300))
    for sg in(-1,1):
        tube(lambda t,sg=sg:(.24+.40*t-.10*t*t,.0-.15*t*t+.03*np.sin(t*P),sg*(.105+.05*np.sin(t*2.6)-.05*t)),lambda t:.040*(1-t)**.55*(1+.25*np.sin(t*P))+.003,22,12,(1250,40,360,300))
        for q in range(5): tube(lambda t,sg=sg,q=q:(.20-.05*q-.16*t,-.05-.10*t-.02*np.sin(t*4),sg*(.07+.03*q+.10*t)),lambda t:.0075*(1-t)+.001,10,5,(700,500,300,60))
        M.sheet(lambda u,v,sg=sg:(-.28-.34*u-.03*v,.05+.17*v*np.sin(u*P)**.7,sg*(.05+.12*v*np.sin(np.clip(.12+u*.88,0,1)*P)**.6)),18,5,(1700,900,700,500),mat=SKIN,flip=sg<0); M.sheet(lambda u,v,sg=sg:(-.28-.34*u-.03*v,.05+.17*v*np.sin(u*P)**.7,sg*(.0495+.12*v*np.sin(np.clip(.12+u*.88,0,1)*P)**.6)),18,5,(1700,900,700,500),mat=SKIN,flip=sg>0)
    for k in range(22):
        t=k/21; x=.20-.50*t; h=.075*np.sin((t*.9+.1)*P)**.7; tube(lambda q,x=x,h=h,k=k:(x-.07*q,.115-.07*t+h*q,((k*7%5)/4-.5)*.05*(1+q)),lambda q:.011*(1-q)**.8+.001,6,5,(1300,100+k*8,300,60))
    # eyes: gold, with a slit, under a heavy lid
    E=Skin(500,500,2500,9); d=np.hypot(E.x-.5,E.y-.5)*2; an=np.arctan2(E.y-.5,E.x-.5); iris=ss(.66,.60,d); fib=.6+.4*np.sin(an*60+4*np.sin(an*7)+E.noise(40,40,3)*5); g=np.array([.34,.15,.035],np.float32); E.C=(np.array([.02,.03,.05],np.float32)*(1-iris[...,None])+g*(iris*fib*(.35+.9*ss(.15,.6,d)))[...,None]).astype(np.float32); slit=ss(1.12,.88,np.hypot((E.x-.5)/.17,(E.y-.5)/.25)); E.C*=(1-slit)[...,None]; E.E=(iris*(1-slit)*.16*fib*ss(.1,.5,d)).astype(np.float32); e1=M.put(E,3040,0)
    for sg in(-1,1):
        o=np.array([.215,.045,sg*.168]); ax=np.array([.42,.30,sg*.86]); ax/=np.linalg.norm(ax); sx=np.cross([0,1,0],ax); sx/=np.linalg.norm(sx); sy=np.cross(ax,sx)
        M.sheet(lambda u,v,o=o,ax=ax,sx=sx,sy=sy:tuple(o[i]+.027*(ax[i]*np.sqrt(np.maximum(0,1-np.minimum(1,((2*u-1)**2+(2*v-1)**2)*.62)))+sx[i]*(2*u-1)*.79+sy[i]*(2*v-1)*.79) for i in range(3)),14,14,e1,mat=LIGHT,flip=False)
        for q,rr in((1,.047),(-1,.044)): tube(lambda t,o=o,ax=ax,sx=sx,sy=sy,q=q:tuple(o[i]+ax[i]*.010+.031*(sx[i]*np.cos(t*P)+q*sy[i]*np.sin(t*P)*(.62 if q>0 else .8)) for i in range(3)),lambda t,q=q:.0135*np.sin(np.clip(t,.03,.97)*P)**.5*(1.2 if q>0 else .8),14,7,(1400,200,260,120))
    M.save('manta')
if __name__=='__main__':
    for f in(leviathan,heron,manta):
        if len(sys.argv)<3 or f.__name__ in sys.argv[2:]: f()
