# Stonework by the piece: every block, slate and corbel is its own shape. One mesh per material keeps it quick to draw.
from common import *
import numpy as np
RNG=np.random.default_rng(11); tau=math.tau; TEX=os.path.join(HERE,'tex')
A=np.array
# ---------- smooth random fields, for rock and ground
def _h(i,j,k,s): n=(i*374761393+j*668265263+k*2147483647+s*1274126177)&0xffffffff; n=((n^(n>>13))*1274126177)&0xffffffff; return ((n^(n>>16))&0xffff)/65535.
def field(p,s=0):
    p=np.asarray(p,float); f=np.floor(p).astype(np.int64); t=p-f; t=t*t*t*(t*(t*6-15)+10); i,j,k=f[...,0],f[...,1],f[...,2]; x,y,z=t[...,0],t[...,1],t[...,2]; o=0
    for a in(0,1):
        for b in(0,1):
            for c in(0,1): o=o+_h(i+a,j+b,k+c,s)*(x if a else 1-x)*(y if b else 1-y)*(z if c else 1-z)
    return o*2-1
def fbm(p,o=5,s=0,g=.5): p=np.asarray(p,float); return sum(field(p*2**i+i*17.3,s+i)*g**i for i in range(o))
def ridge(p,o=5,s=0,g=.5): p=np.asarray(p,float); return sum((1-2*np.abs(field(p*2**i+i*9.1,s+i)))*g**i for i in range(o))
# ---------- the pile of parts
class Pile:
    def __init__(s): s.v=[];s.f=[];s.t=[];s.n=0
    def add(s,v,f,t):
        v=np.asarray(v,float).reshape(-1,3); f=np.asarray(f,np.int64); s.v.append(v); s.f.append(f+s.n); s.t.append(np.broadcast_to(np.asarray(t,float),(len(v),))); s.n+=len(v)
P={}
def pile(m): return P.setdefault(m,Pile())
def frame(o=(0,0,0),yaw=0,pitch=0,roll=0):
    m=Matrix.Translation(o)@Matrix.Rotation(yaw,4,'Z')@Matrix.Rotation(pitch,4,'Y')@Matrix.Rotation(roll,4,'X'); return A(m)
def tf(M,v): return np.asarray(v,float).reshape(-1,3)@M[:3,:3].T+M[:3,3]
CV=A([(-1,-1,-1),(1,-1,-1),(1,1,-1),(-1,1,-1),(-1,-1,1),(1,-1,1),(1,1,1),(-1,1,1)])/2; CF=A([(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)])
def tone(n=1,k=.22): return 1+k*(RNG.random(n)*2-1)
def bx(m,M,c,d,t=None,taper=1.): v=CV*A(d); v[4:,:2]*=taper; pile(m).add(tf(M,v+A(c)),CF,tone()[0] if t is None else t)
def blocks(m,fn,U,V,bw=.95,bh=.46,gap=.018,out=(.03,.13),keep=None,k=.26,v0=0.):
    """Lays courses of dressed stone over a surface fn(u,v,d): u along, v up, d outwards."""
    rows=max(1,int(round((V-v0)/bh))); bh=(V-v0)/rows; q=[]
    for r in range(rows):
        n=max(1,int(round(U/bw))); w=RNG.uniform(.62,1.38,n); w*=U/w.sum(); e=np.concatenate([[0],np.cumsum(w)]); q.append(np.stack([e[:-1],e[1:],np.full(n,v0+r*bh),np.full(n,v0+(r+1)*bh)],1))
    q=np.concatenate(q)
    if keep is not None: q=q[keep((q[:,0]+q[:,1])/2,(q[:,2]+q[:,3])/2)]
    n=len(q)
    if not n: return
    j=lambda s: RNG.normal(0,s,n); u0,u1,a,b=q[:,0]+gap+j(.006),q[:,1]-gap+j(.006),q[:,2]+gap+j(.004),q[:,3]-gap+j(.004); d=RNG.uniform(*out,n); i=np.minimum(.05,(u1-u0)*.2); tl=[j(.012) for _ in range(4)]
    U_=np.stack([u0,u1,u1,u0,u0+i,u1-i,u1-i,u0+i],1); V_=np.stack([a,a,b,b,a+i,a+i,b-i,b-i],1); D_=np.stack([0*d-.02]*4+[d+t for t in tl],1); v=fn(U_.ravel(),V_.ravel(),D_.ravel())
    f=(A([(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)])[None]+np.arange(n)[:,None,None]*8).reshape(-1,4); T=np.repeat(tone(n,k),8); pile(m).add(v,f,T)
def sheet(m,fn,U,V,nu,nv,d=0,v0=0.,t=.55):
    u,v=np.meshgrid(np.linspace(0,U,nu+1),np.linspace(v0,V,nv+1)); p=fn(u.ravel(),v.ravel(),np.full(u.size,d)); i=np.arange(nu)[None]+np.arange(nv)[:,None]*(nu+1); i=i.ravel(); pile(m).add(p,np.stack([i,i+1,i+nu+2,i+nu+1],1),t)
def flat(M): return lambda u,v,d: tf(M,np.stack([u,-d,v],1))
def drum(M,r,batter=0.,H=1.): return lambda u,v,d: tf(M,np.stack([((r+batter*np.clip(1-v/H,0,1)**2)+d)*np.cos(u/r),((r+batter*np.clip(1-v/H,0,1)**2)+d)*np.sin(u/r),v],1))
def turned(m,M,pts,n=64,t=1.):
    p=A(pts,float); a=np.arange(n)*tau/n; v=np.stack([p[:,0,None]*np.cos(a),p[:,0,None]*np.sin(a),np.repeat(p[:,1,None],n,1)],2).reshape(-1,3); f=[(j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i) for j in range(len(p)-1) for i in range(n)]; pile(m).add(tf(M,v),f,t)
def lancet(w,h,n=9,pointed=1.):
    """Outline of a pointed window, from the bottom left round to the bottom right."""
    s=h-w*.86*pointed; o=[(-w/2,0),(-w/2,s)]; R_=w*pointed if pointed>=1 else w/2
    for i in range(1,n): a=math.pi-(math.pi/3)*i/n; o.append((w/2+w*math.cos(a),s+w*math.sin(a)*pointed))
    o.append((0,h)); return o+[(-x,z) for x,z in o[-2::-1]]
def window(M,w,h,pane,stone='trim',bars=1,rows=5,fr=.22,out=.20,cross=True):
    """A lancet with a moulded stone frame, a mullion and leaded lights. M: middle of the sill, facing -Y."""
    o=A(lancet(w,h)); c=o.mean(0); n=len(o); nn=np.roll(o,-1,0)-np.roll(o,1,0); nn=np.stack([-nn[:,1],nn[:,0]],1); nn[0]=(-1,0); nn[-1]=(1,0); nn/=np.linalg.norm(nn,axis=1)[:,None]; nn*=np.sign((nn*(o-c)).sum(1))[:,None]
    L=lambda k,y: tf(M,np.stack([(o+nn*k)[:,0],np.full(n,y),(o+nn*k)[:,1]],1)); rings=[L(0,-.02),L(.02,-out*.5),L(fr*.45,-out*.55),L(fr*.5,-out),L(fr,-out*.92),L(fr*1.12,.05)]; v=np.concatenate(rings); f=[(a*n+i,a*n+i+1,(a+1)*n+i+1,(a+1)*n+i) for a in range(5) for i in range(n-1)]; pile(stone).add(v,f,1.12)
    m=len(o); p=np.concatenate([L(0,-.015),tf(M,[(0,-.015,h*.45)])]); pile(pane).add(p,[(i,i+1,m,m) for i in range(m-1)]+[(m-1,0,m,m)],1.)
    for b in range(bars): x=w*((b+1)/(bars+1)-.5); bx(stone,M,(x,-out*.32,(h-w*.42)/2),(.10,out*.5,h-w*.42),1.05)
    if cross:
        z=h/(rows+1)
        for r in range(1,rows+1): ww=w if z*r<h-w*.9 else w*(1-((z*r-(h-w*.86))/(w*.86))**2*.9); bx('lead',M,(0,-.05,z*r),(ww*.97,.03,.035),1.)
        for q in range(1,(bars+1)*3): x=w*(q/((bars+1)*3)-.5); bx('lead',M,(x,-.045,(h-w*.55)/2),(.022,.025,h-w*.55),1.)
    bx(stone,M,(0,-out*.7,-.10),(w+fr*3,out*1.6,.20),1.1)
def slit(M,h=1.5): bx('dark',M,(0,-.13,h/2),(.13,.05,h),1.); bx('dark',M,(0,-.13,h*.62),(.44,.05,.12),1.); [bx('trim',M,(s*.21,-.10,h/2),(.24,.14,h+.3),1.05) for s in(-1,1) if False]
def cone(m,M,r,h,row=.36,wide=.42,flare=.5,z0=0.,n0=None):
    """A steep round roof of single slates that sweeps out at the eaves."""
    rows=int(h/row); prof=lambda t: r*(1-t)*(1-.10*np.sin(np.pi*t))+flare*np.exp(-t*9)
    turned(m,M,[(prof(t)-.06,z0+t*h) for t in np.linspace(0,1,24)],48,.45)
    for j in range(rows):
        t0,t1=j/rows,min(1,(j+1.55)/rows); r0,r1=prof(t0),max(prof(t1),.02); n=max(6,int(tau*r0/wide)); a=(np.arange(n)+.5*(j%2)+RNG.normal(0,.04,n))*tau/n; w=tau/n*.485; lift=RNG.uniform(.03,.09,n); z=RNG.normal(0,.025,n)+z0+t0*h; zt=np.full(n,z0+t1*h)
        def pt(rr,aa,zz): return np.stack([rr*np.cos(aa),rr*np.sin(aa),zz],1)
        v=np.stack([pt(r0+lift,a-w,z),pt(r0+lift,a+w,z),pt(np.full(n,r1),a+w,zt),pt(np.full(n,r1),a-w,zt),pt(r0+lift-.05,a-w,z),pt(r0+lift-.05,a+w,z)],1).reshape(-1,3); f=(A([(0,1,2,3),(4,5,1,0)])[None]+np.arange(n)[:,None,None]*6).reshape(-1,4); pile(m).add(tf(M,v),f,np.repeat(tone(n,.38),6))
def slope(m,M,w,h,row=.34,wide=.40,inset=0.,skip=None):
    """Slates on a flat pitch in the plane of M: x along, z up the slope, -y outwards. `inset` narrows it at the top for hips."""
    rows=int(h/row); pile(m).add(tf(M,[(-w/2,.03,0),(w/2,.03,0),(w/2-inset,.03,h),(-w/2+inset,.03,h)]),[(0,1,2,3)],.45)
    for j in range(rows):
        t=j/rows; ww=w-2*inset*t; n=max(1,int(ww/wide)); s=ww/n; x=-ww/2+(np.arange(n)+.5)*s+(j%2-.5)*s*.5*.0; x=x+RNG.normal(0,.012,n)+(s*.5 if j%2 else 0)*(np.arange(n)<n-1); k=s*.47; z=j*row+RNG.normal(0,.02,n); y=-RNG.uniform(.03,.09,n)
        v=np.stack([np.stack(q,1) for q in((x-k,y,z),(x+k,y,z),(x+k,0*y,z+row*1.5),(x-k,0*y,z+row*1.5),(x-k,y+.05,z),(x+k,y+.05,z))],1).reshape(-1,3); f=(A([(0,1,2,3),(4,5,1,0)])[None]+np.arange(n)[:,None,None]*6).reshape(-1,4); pile(m).add(tf(M,v),f,np.repeat(tone(n,.38),6))
def flush(mats,smooth=()):
    for k,p in P.items():
        me=bpy.data.meshes.new(k); v=np.concatenate(p.v); f=np.concatenate([x.reshape(-1,4) for x in p.f]); tri=f[:,2]==f[:,3]; lt=np.where(tri,3,4); keepm=np.ones(f.shape,bool); keepm[tri,3]=False; me.vertices.add(len(v)); me.vertices.foreach_set('co',v.astype(np.float32).ravel()); me.loops.add(int(lt.sum())); me.loops.foreach_set('vertex_index',f[keepm].astype(np.int32)); me.polygons.add(len(f)); me.polygons.foreach_set('loop_start',np.concatenate([[0],np.cumsum(lt)[:-1]]).astype(np.int32)); me.update(calc_edges=True)
        a=me.attributes.new('tone','FLOAT','POINT'); a.data.foreach_set('value',np.concatenate(p.t).astype(np.float32)); me.materials.append(mats[k]); me.polygons.foreach_set('use_smooth',[k in smooth]*len(f)); put(me); print('mesh',k,len(f),flush=True)
    P.clear()
# ---------- photographed surfaces (Poly Haven, public domain), wrapped from three sides; without the pictures, grown from noise
def scan(name,tex,size,tint=(1,1,1),rough=1.,bump=.05,sat=1.,vary=.35,wet=0.,moss=0.,metal=0.,gain=1.):
    m=bpy.data.materials.new(name); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links; p=bsdf(m).inputs; N_=n.new; g=N_('ShaderNodeNewGeometry')
    at=N_('ShaderNodeAttribute'); at.attribute_name='tone'; mp=N_('ShaderNodeVectorMath'); mp.operation='SCALE'; mp.inputs['Scale'].default_value=1/size; l.new(g.outputs['Position'],mp.inputs[0])
    big=N_('ShaderNodeTexNoise'); big.inputs['Scale'].default_value=.07; big.inputs['Detail'].default_value=8; big.inputs['Roughness'].default_value=.65; l.new(g.outputs['Position'],big.inputs['Vector'])
    def img(kind,data=True):
        x=N_('ShaderNodeTexImage'); x.image=bpy.data.images.load(f'{TEX}/{tex}_{kind}_2k.jpg',check_existing=True); x.projection='BOX'; x.projection_blend=.25; x.interpolation='Cubic'
        if data: x.image.colorspace_settings.name='Non-Color'
        l.new(mp.outputs[0],x.inputs[0]); return x.outputs[0]
    if os.path.exists(f'{TEX}/{tex}_diff_2k.jpg'): col,ro,hi=img('diff',False),img('rough'),img('disp')
    else:
        t=N_('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=6; t.inputs['Detail'].default_value=12; t.inputs['Roughness'].default_value=.68; l.new(mp.outputs[0],t.inputs['Vector']); v=N_('ShaderNodeTexVoronoi'); v.inputs['Scale'].default_value=14; l.new(mp.outputs[0],v.inputs['Vector']); r=N_('ShaderNodeValToRGB'); e=r.color_ramp.elements; e[0].position=.3; e[1].position=.72; e[0].color=(.10,.09,.08,1); e[1].color=(.42,.39,.34,1); l.new(t.outputs[0],r.inputs[0]); col=r.outputs[0]; ro=t.outputs[0]; hi=t.outputs[0]
    def mul(a,b,k=1.,op='MULTIPLY'):
        x=N_('ShaderNodeMix'); x.data_type='RGBA'; x.blend_type=op; x.inputs[0].default_value=k
        for i,v in((6,a),(7,b)): (l.new(v,x.inputs[i]) if hasattr(v,'node') else setattr(x.inputs[i],'default_value',(*v,1)))
        return x.outputs[2]
    h=N_('ShaderNodeHueSaturation'); h.inputs['Saturation'].default_value=sat; h.inputs['Value'].default_value=gain; l.new(col,h.inputs['Color']); col=mul(h.outputs[0],tint); tn=N_('ShaderNodeCombineColor'); [l.new(at.outputs['Fac'],tn.inputs[i]) for i in range(3)]; col=mul(col,tn.outputs[0]); br=N_('ShaderNodeMapRange'); br.inputs['From Min'].default_value=.3; br.inputs['From Max'].default_value=.7; br.inputs['To Min'].default_value=1-vary; br.inputs['To Max'].default_value=1+vary; l.new(big.outputs[0],br.inputs['Value']); bc=N_('ShaderNodeCombineColor'); [l.new(br.outputs[0],bc.inputs[i]) for i in range(3)]; col=mul(col,bc.outputs[0])
    sp=N_('ShaderNodeSeparateXYZ'); l.new(g.outputs['Normal'],sp.inputs[0])
    if moss:
        q=N_('ShaderNodeTexNoise'); q.inputs['Scale'].default_value=.55; q.inputs['Detail'].default_value=9; q.inputs['Roughness'].default_value=.7; l.new(g.outputs['Position'],q.inputs['Vector']); a=N_('ShaderNodeMath'); a.operation='MULTIPLY_ADD'; a.inputs[1].default_value=.42; l.new(sp.outputs[2],a.inputs[0]); l.new(q.outputs[0],a.inputs[2]); r=N_('ShaderNodeMapRange'); r.inputs['From Min'].default_value=1.02-moss*.45; r.inputs['From Max'].default_value=1.18-moss*.45; l.new(a.outputs[0],r.inputs['Value']); x=N_('ShaderNodeMix'); x.data_type='RGBA'; l.new(r.outputs[0],x.inputs[0]); l.new(col,x.inputs[6]); x.inputs[7].default_value=(.030,.042,.014,1); col=x.outputs[2]
    l.new(col,p['Base Color']); p['Metallic'].default_value=metal; r=N_('ShaderNodeMath'); r.operation='MULTIPLY'; r.use_clamp=True; r.inputs[1].default_value=rough; l.new(ro,r.inputs[0]); rr=r.outputs[0]
    if wet:
        zz=N_('ShaderNodeSeparateXYZ'); l.new(g.outputs['Position'],zz.inputs[0]); w=N_('ShaderNodeMapRange'); w.inputs['From Min'].default_value=wet*.35; w.inputs['From Max'].default_value=wet; w.inputs['To Min'].default_value=.28; l.new(zz.outputs[2],w.inputs['Value']); y=N_('ShaderNodeMath'); y.operation='MULTIPLY'; l.new(rr,y.inputs[0]); l.new(w.outputs[0],y.inputs[1]); rr=y.outputs[0]; wc=N_('ShaderNodeMapRange'); wc.inputs['From Min'].default_value=wet*.35; wc.inputs['From Max'].default_value=wet; wc.inputs['To Min'].default_value=.4; l.new(zz.outputs[2],wc.inputs['Value']); c3=N_('ShaderNodeCombineColor'); [l.new(wc.outputs[0],c3.inputs[i]) for i in range(3)]; l.new(mul(col,c3.outputs[0]),p['Base Color'])
    l.new(rr,p['Roughness']); b=N_('ShaderNodeBump'); b.inputs['Strength'].default_value=1; b.inputs['Distance'].default_value=bump; l.new(hi,b.inputs['Height']); l.new(b.outputs[0],p['Normal']); return m
def air(col,dens,top=40.,floor=1.,skip=(),warmth=None):
    """Mist by distance and height, mixed into every surface. Costs nothing to draw, never adds noise."""
    for m in bpy.data.materials:
        if not m.use_nodes or m.name.split('.')[0] in skip: continue
        t=m.node_tree; o=next((x for x in t.nodes if x.type=='OUTPUT_MATERIAL'),None)
        if not o or not o.inputs[0].links: continue
        s=o.inputs[0].links[0].from_socket; N_=t.nodes.new; L=t.links.new; c=N_('ShaderNodeCameraData'); g=N_('ShaderNodeNewGeometry'); z=N_('ShaderNodeSeparateXYZ'); L(g.outputs['Position'],z.inputs[0]); lp=N_('ShaderNodeLightPath')
        def ma(op,a,b=None):
            x=N_('ShaderNodeMath'); x.operation=op
            for i,v in enumerate((a,b)):
                if v is not None: (L(v,x.inputs[i]) if hasattr(v,'node') else setattr(x.inputs[i],'default_value',v))
            return x.outputs[0]
        hf=ma('ADD',ma('POWER',2.718,ma('DIVIDE',ma('MAXIMUM',z.outputs[2],0.),-top)),.12*floor); f=ma('MULTIPLY',ma('SUBTRACT',1,ma('POWER',2.718,ma('MULTIPLY',ma('MULTIPLY',c.outputs['View Distance'],hf),-dens))),lp.outputs['Is Camera Ray']); e=N_('ShaderNodeEmission'); e.inputs[0].default_value=(*col,1); x=N_('ShaderNodeMixShader'); L(f,x.inputs[0]); L(s,x.inputs[1]); L(e.outputs[0],x.inputs[2]); L(x.outputs[0],o.inputs[0])
