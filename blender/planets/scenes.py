# Blender scenes for the planets preview: the carved star ceiling and Mars.   usage: python scenes.py ceiling|mars W H outdir frames...
# env: N frames in the shot, S samples, Q map size. Render is transparent; sharp stars, glow and grain are added afterwards in finish().
import bpy, numpy as np, math, sys, os, time
from PIL import Image
from scipy import ndimage as nd
from galaxy import ss, look
from scenes_common import path, stars_layer as finish
HERE=os.path.dirname(os.path.abspath(__file__)); N=int(os.environ.get('N','120')); S=int(os.environ.get('S','48')); DATA=os.environ.get('DATA',HERE+'/data')
def image(name,a,col=False,ext='EXTEND'):
    h,w=a.shape[:2]; im=bpy.data.images.new(name,w,h,float_buffer=True,is_data=True); px=np.ones((h,w,4),np.float32); px[...,:3]=a if a.ndim==3 else a[...,None]; im.pixels.foreach_set(px[::-1].ravel()); im.pack() if False else None; return im
def grid(name,X,Y,Z,uv=True):
    n,m=Z.shape; me=bpy.data.meshes.new(name); co=np.stack([X,Y,Z],-1).reshape(-1,3).astype(np.float32); i=np.arange(n*m).reshape(n,m); f=np.stack([i[1:,:-1],i[1:,1:],i[:-1,1:],i[:-1,:-1]],-1).reshape(-1,4)
    me.vertices.add(len(co)); me.vertices.foreach_set('co',co.ravel()); me.loops.add(f.size); me.loops.foreach_set('vertex_index',f.ravel().astype(np.int32)); me.polygons.add(len(f)); me.polygons.foreach_set('loop_start',np.arange(0,f.size,4,dtype=np.int32)); me.polygons.foreach_set('use_smooth',np.ones(len(f),bool))
    v=np.stack(np.meshgrid((np.arange(m))/(m-1),1-(np.arange(n))/(n-1)),-1).reshape(-1,2).astype(np.float32); u=me.uv_layers.new(name='uv'); u.data.foreach_set('uv',v[f.ravel()].ravel()); me.update(); me.validate(); o=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(o); return o
class Mat:
    def __init__(s,name): s.m=bpy.data.materials.new(name); s.m.use_nodes=True; s.t=s.m.node_tree; s.b=s.t.nodes['Principled BSDF']; s.o=s.t.nodes['Material Output']
    def n(s,k,**kw):
        n=s.t.nodes.new('ShaderNode'+k)
        for a,v in kw.items(): setattr(n,a,v)
        return n
    def l(s,a,b): s.t.links.new(a,b)
def lamp(kind,name,e,col,size=.1):
    d=bpy.data.lights.new(name,kind); d.energy=e; d.color=col
    if kind=='SUN': d.angle=size
    elif kind=='AREA': d.size=size
    else: d.shadow_soft_size=size
    o=bpy.data.objects.new(name,d); bpy.context.collection.objects.link(o); return o
def aim(o,p,q):
    from mathutils import Vector
    o.location=p; o.rotation_euler=(Vector(q)-Vector(p)).to_track_quat('-Z','Y').to_euler()
def start(W,H):
    bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; sc.render.engine='CYCLES'; c=sc.cycles; c.device='CPU'; c.samples=S; c.use_adaptive_sampling=True; c.adaptive_threshold=.02; c.use_denoising=True; c.denoiser='OPENIMAGEDENOISE'; c.max_bounces=4; c.diffuse_bounces=2; c.glossy_bounces=2; c.sample_clamp_indirect=4
    sc.render.resolution_x=W; sc.render.resolution_y=H; sc.render.film_transparent=True; sc.render.use_persistent_data=True; sc.render.image_settings.file_format='OPEN_EXR'; sc.render.image_settings.color_mode='RGBA'; sc.render.image_settings.color_depth='16'; w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[1].default_value=0
    if os.environ.get('CROP'): v=[float(x) for x in os.environ['CROP'].split(',')]; rr=sc.render; rr.use_border=True; rr.border_min_x,rr.border_min_y,rr.border_max_x,rr.border_max_y=v
    cam=bpy.data.objects.new('cam',bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera=cam; cam.data.clip_start=.001; cam.data.clip_end=1000; return sc,cam
def set_cam(cam,o,r,u,f,lens):
    from mathutils import Matrix
    cam.data.lens=lens; cam.matrix_world=Matrix(((r[0],u[0],-f[0],o[0]),(r[1],u[1],-f[1],o[1]),(r[2],u[2],-f[2],o[2]),(0,0,0,1)))
def shoot(sc,W,H,tmp):
    sc.render.filepath=tmp; bpy.ops.render.render(write_still=True); im=bpy.data.images.load(tmp,check_existing=False); px=np.empty(W*H*4,np.float32); im.pixels.foreach_get(px); bpy.data.images.remove(im); px=px.reshape(H,W,4)[::-1]; return px[...,:3].copy(),np.clip(px[...,3],0,1)
def ceiling(W,H):
    import ceiling_map as cm; q=int(os.environ.get('Q','6144')); h,c,o=cm.build(q); sc,cam=start(W,H); m=min(2400,q//2); E=cm.EXT; X,Y=np.meshgrid(np.linspace(-E,E,m),np.linspace(E,-E,m)); hs=nd.gaussian_filter(h,.0032*q/(2*cm.EXT)); Z=nd.map_coordinates(hs,np.meshgrid(np.linspace(0,q-1,m),np.linspace(0,q-1,m),indexing='ij'),order=1); ob=grid('slab',X,Y,Z)
    import bmesh; R0=.1135; me=ob.data; co=np.empty(len(me.vertices)*3,np.float32); me.vertices.foreach_get('co',co); rr=np.hypot(co[0::3],co[1::3]); near=np.abs(rr-R0)<.75*2*E/(m-1); k=np.where(near,R0/np.maximum(rr,1e-6),1); co[0::3]*=k; co[1::3]*=k; me.vertices.foreach_set('co',co); bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.delete(bm,geom=[v for v in bm.verts if math.hypot(v.co.x,v.co.y)<R0*.985],context='VERTS'); bm.to_mesh(me); bm.free()
    A,Zc=np.meshgrid(np.linspace(0,math.tau,721),np.linspace(.0,1,40)); pr=R0+.006*np.cos(np.clip(Zc*8,0,1)*math.pi/2)-.006; tube=grid('shaft',pr*np.cos(-A),pr*np.sin(-A),.014-Zc*.62)
    T=Mat('shaft'); T.b.inputs['Base Color'].default_value=(.20,.15,.10,1); T.b.inputs['Roughness'].default_value=.9; tn=T.n('TexNoise'); tn.inputs['Scale'].default_value=60; tn.inputs['Detail'].default_value=8; tb=T.n('Bump'); tb.inputs['Distance'].default_value=.006; T.l(tn.outputs[0],tb.inputs['Height']); T.l(tb.outputs[0],T.b.inputs['Normal']); tube.data.materials.append(T.m)
    M=Mat('stone'); ob.data.materials.append(M.m); uv=M.n('UVMap'); t=M.n('TexImage',image=image('paint',c)); hh=np.maximum(h,-.05); t2=M.n('TexImage',image=image('height',(hh-hh.min())/(hh.max()-hh.min()))); t2.interpolation='Cubic'; M.l(uv.outputs[0],t.inputs[0]); M.l(uv.outputs[0],t2.inputs[0])
    b=M.n('Bump'); b.inputs['Strength'].default_value=.7; b.inputs['Distance'].default_value=float(hh.max()-hh.min()); M.l(t2.outputs[0],b.inputs['Height']); no=M.n('TexNoise'); no.inputs['Scale'].default_value=2600; no.inputs['Detail'].default_value=3; ge=M.n('NewGeometry'); M.l(ge.outputs['Position'],no.inputs['Vector']); b2=M.n('Bump'); b2.inputs['Strength'].default_value=.5; b2.inputs['Distance'].default_value=.0011; M.l(no.outputs[0],b2.inputs['Height']); M.l(b.outputs[0],b2.inputs['Normal']); M.l(b2.outputs[0],M.b.inputs['Normal'])
    gn=M.n('TexNoise'); gn.inputs['Scale'].default_value=420; gn.inputs['Detail'].default_value=7; gn.inputs['Roughness'].default_value=.68; M.l(ge.outputs['Position'],gn.inputs['Vector']); mr=M.n('MapRange'); mr.inputs['From Min'].default_value=.3; mr.inputs['From Max'].default_value=.7; mr.inputs['To Min'].default_value=.62; mr.inputs['To Max'].default_value=1.38; M.l(gn.outputs[0],mr.inputs['Value']); vm=M.n('VectorMath',operation='SCALE'); M.l(t.outputs[0],vm.inputs[0]); M.l(mr.outputs[0],vm.inputs['Scale']); M.l(vm.outputs[0],M.b.inputs['Base Color']); M.b.inputs['Roughness'].default_value=.72; M.b.inputs['Specular IOR Level'].default_value=.28
    key=lamp('AREA','lamp',60,(1.,.80,.56),.10); fill=lamp('AREA','fill',2.2,(.55,.70,1.),2.5); aim(fill,(1.5,2.2,3.2),(0,0,0)); tall=H>W; top=3.55 if tall else 2.42
    def at(t):
        p=path([(0,(-1.18,-1.02,.23)),(.26,(-.72,-.78,.34)),(.56,(-.02,-.16,top*.97)),(.74,(0,-.02,top*.82)),(1,(0,0,-.36))],t); g=path([(0,(-.35,-.10,.0)),(.26,(-.02,.02,0)),(.56,(0,0,0)),(.74,(0,0,-.4)),(1,(0,0,-3))],t); up=ss(.10,.56,t)
        r,u,f=look(p,g,0); y=np.array([0,1.,0]); r2=np.cross(f,y); r2/=np.linalg.norm(r2)+1e-9; r=r*(1-up)+r2*up; r-=f*(r@f); r/=np.linalg.norm(r); u=np.cross(r,f)
        a=math.radians(205-250*ss(0,.8,t)); key.data.energy=(54+44*ss(.2,.6,t))*ss(0,.12,t); aim(key,(2.0*math.cos(a),2.0*math.sin(a),.50+.42*ss(.2,.6,t)),(0,0,0)); fill.data.energy=5*ss(.1,.5,t); return p,r,u,f,(26 if not tall else 34)
    return sc,cam,at,dict(sky=0,glow=.03)
def mars(W,H):                                                  # Valles Marineris from real elevation data, heights drawn 2.2 times taller; 1 unit is 100 km
    import ceiling_map as cm; from ceiling_map import noise
    D=np.load(DATA+'/mars-patch.npy').astype(np.float32); D[D<-9000]=np.nan; D=np.where(np.isnan(D),np.nanmedian(D),D); q=int(os.environ.get('Q','6144')); n=q; h=nd.zoom(D,(n/D.shape[0],n/D.shape[1]),order=1)/1e5; R=33.895; CX,CY=.640,.668; span=math.radians(12); L0,B0=math.radians(-69),math.radians(-8); EX=2.2
    g=noise(n,34,21,5); h+=(g-.5)*.0014; px=span*R/n                 # finest real detail is about 100 m; a little grain below that
    cx,cy=int(CX*n),int(CY*n); F,l=cm.sign(0x133E0,1400); wpx=int(1.22/px); k=wpx/F.shape[1]; F=np.asarray(Image.fromarray((F*255).astype('uint8')).resize((wpx,int(F.shape[0]*k)),Image.LANCZOS)).astype(np.float32)/255; mk=np.zeros((n,n),np.float32); i0,j0=cy-F.shape[0]//2,cx-wpx//2; mk[i0:i0+F.shape[0],j0:j0+wpx]=F
    ero=(noise(n,40,31,5)-.5)*9+(noise(n,160,32,4)-.5)*7; dist=nd.distance_transform_edt(mk>.5)-nd.distance_transform_edt(mk<=.5)+ero; wall=np.clip(dist/(.030/px)+.15,0,1); wall=wall*wall*(3-2*wall); base=nd.gaussian_filter(h,.10/px); w2=nd.gaussian_filter(np.clip(mk,0,1),.05/px); h=h*(1-wall*.85)+(base-.030)*wall*.85+(-.030*.15)*wall; h+=np.exp(-((dist+.02/px)/(.022/px))**2)*.0035
    sc,cam=start(W,H); m=min(2600,n//2); f=np.linspace(0,1,m); lon=(f-.5)*span; lat=-(f-.5)*span; hh=nd.map_coordinates(nd.gaussian_filter(h,.6*n/m),np.meshgrid(f*(n-1),f*(n-1),indexing='ij'),order=1); lo,la=np.meshgrid(lon,lat); la0=B0; A=la+B0
    rr=R+hh*EX; x=rr*np.cos(A)*np.sin(lo); yy=rr*np.cos(A)*np.cos(lo); zz=rr*np.sin(A); Y=zz*math.cos(B0)-yy*math.sin(B0); Z=yy*math.cos(B0)+zz*math.sin(B0)-R; ob=grid('mars',x,Y,Z)
    C=np.asarray(Image.open(DATA+'/mars-2k.jpg')).astype(np.float32)/255; ch,cw=C.shape[:2]; u0=(math.degrees(L0)-6+180)/360*cw; v0=(90-(math.degrees(B0)+6))/180*ch; gx,gy=np.meshgrid(u0+f*12/360*cw,v0+f*12/180*ch); big=np.stack([nd.map_coordinates(C[...,k],[gy,gx],order=3) for k in range(3)],-1)
    big=np.asarray([nd.zoom(big[...,k],2,order=1) for k in range(3)]).transpose(1,2,0); M2=big.shape[0]; big=np.clip(big,0,1)**2.2; lum=big.mean(2,keepdims=True); hz=nd.zoom(h,M2/n,order=1)[:M2,:M2]; e=np.clip((hz-hz.min())/(hz.max()-hz.min()),0,1)[...,None]; sl=np.hypot(*np.gradient(hz))*M2/(span*R); sl=np.clip(sl*3.2,0,1)[...,None]; ds=noise(M2,M2/14,41,7)[...,None]
    col=np.array([.335,.160,.082])*(.55+.55*(lum/lum.mean()))*(.72+.5*e)*(.30+1.35*ds); col=col*(1-.55*sl)+np.array([.20,.085,.045])*(.6+.8*ds)*.55*sl; col=np.clip(col,0,1).astype(np.float32)
    M=Mat('mars'); ob.data.materials.append(M.m); uv=M.n('UVMap'); t=M.n('TexImage',image=image('col',col)); lo_,hi_=float(h.min()),float(h.max()); t2=M.n('TexImage',image=image('height',(h-lo_)/(hi_-lo_))); t2.interpolation='Cubic'; M.l(uv.outputs[0],t.inputs[0]); M.l(uv.outputs[0],t2.inputs[0]); b=M.n('Bump'); b.inputs['Distance'].default_value=(hi_-lo_)*EX; b.inputs['Strength'].default_value=.8; M.l(t2.outputs[0],b.inputs['Height'])
    ge=M.n('NewGeometry'); no=M.n('TexNoise'); no.inputs['Scale'].default_value=95; no.inputs['Detail'].default_value=9; no.inputs['Roughness'].default_value=.62; M.l(ge.outputs['Position'],no.inputs['Vector']); b2=M.n('Bump'); b2.inputs['Strength'].default_value=.35; b2.inputs['Distance'].default_value=.006; M.l(no.outputs[0],b2.inputs['Height']); M.l(b.outputs[0],b2.inputs['Normal']); M.l(b2.outputs[0],M.b.inputs['Normal']); M.l(t.outputs[0],M.b.inputs['Base Color']); M.b.inputs['Roughness'].default_value=.95; M.b.inputs['Specular IOR Level'].default_value=.05
    cd=M.n('CameraData'); ma=M.n('Math',operation='MULTIPLY'); ma.inputs[1].default_value=-.085; M.l(cd.outputs['View Distance'],ma.inputs[0]); ex=M.n('Math',operation='EXPONENT'); M.l(ma.outputs[0],ex.inputs[0]); em=M.n('Emission'); em.inputs[0].default_value=(.36,.17,.085,1); em.inputs[1].default_value=.11; mx=M.n('MixShader'); M.l(ex.outputs[0],mx.inputs[0]); M.l(em.outputs[0],mx.inputs[1]); M.l(M.b.outputs[0],mx.inputs[2]); M.l(mx.outputs[0],M.o.inputs[0])
    sun=lamp('SUN','sun',6.4,(1.,.86,.70),.009); az,el=math.radians(222),math.radians(17); aim(sun,(math.cos(az)*math.cos(el),math.sin(az)*math.cos(el),math.sin(el)),(0,0,0)); sc.world.node_tree.nodes['Background'].inputs[0].default_value=(.55,.32,.22,1); sc.world.node_tree.nodes['Background'].inputs[1].default_value=.028
    c0=(R*math.cos(B0)*math.sin((CX-.5)*span),-(CY-.5)*span*R); c0=np.array([c0[0],c0[1],-.03]); tall=H>W; far=1.55 if tall else 1.
    def at(t):
        p=path([(0,(3.3,-2.9,.52)),(.30,(2.1,-2.75,.85)),(.62,(c0[0]+.10,c0[1]-1.15*far,1.45*far)),(.80,(c0[0],c0[1]-.36,.86*far)),(1,(c0[0]-.06,c0[1]+.035,.03))],t); g=path([(0,(-1.2,.2,.0)),(.30,(-.4,-.45,0)),(.62,c0),(.80,c0+[-.02,-.01,0]),(1,c0+[-.06,.045,-.5])],t); r,u,f=look(p,g,0); return p,r,u,f,(27 if not tall else 34)
    return sc,cam,at,dict(sky=.8,glow=.02)
def run(kind,W,H,OUT,fr):
    os.makedirs(OUT,exist_ok=True); t0=time.time(); sc,cam,at,kw=globals()[kind](W,H); print('built',round(time.time()-t0,1),flush=True)
    for n in fr:
        t0=time.time(); t=n/(N-1); p,r,u,f,lens=at(t); set_cam(cam,p,r,u,f,lens); im,a=shoot(sc,W,H,f'/tmp/_{kind}_{os.getpid()}.exr'); finish(im,a,r,u,f,max(W,H)*lens/36,f'{OUT}/{n:04d}.png',seed=n,fade=(1-ss(.965,1,t)),**kw); print('FRAME',n,round(time.time()-t0,1),flush=True)
if __name__=='__main__': run(sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),sys.argv[4],[int(x) for x in sys.argv[5:]])
