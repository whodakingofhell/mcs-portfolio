# A navigation satellite over the Philippines: a short turn, on a clear background. The page moves it, so only its own turn is rendered.
# usage: scene.py W H samples outdir frames...|all          N frames in the turn (env N, default 30)
import bpy, bmesh, sys, math, os, numpy as np
from mathutils import Vector, Matrix
W,H,SPP,OUT=int(sys.argv[1]),int(sys.argv[2]),int(sys.argv[3]),sys.argv[4]; FR=sys.argv[5:]; N=int(os.environ.get('N','40')); rng=np.random.default_rng(11); tau=math.tau
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene; C=S.collection
class Mat:
    def __init__(s,name,col,rough=.4,metal=0,coat=0,emit=0):
        s.m=bpy.data.materials.new(name); s.m.use_nodes=True; s.t=s.m.node_tree; s.p=next(x for x in s.t.nodes if x.type=='BSDF_PRINCIPLED'); i=s.p.inputs
        i['Base Color'].default_value=(*col,1); i['Roughness'].default_value=rough; i['Metallic'].default_value=metal; i['Coat Weight'].default_value=coat; i['Coat Roughness'].default_value=.04; s.r=rough; s.c=col
        if emit: i['Emission Color'].default_value=(*col,1); i['Emission Strength'].default_value=emit
    def add(s,k): return s.t.nodes.new('ShaderNode'+k)
    def wear(s,scale,amount=.5,bump=.1,stretch=(1,1,1)):
        c=s.add('TexCoord'); m=s.add('Mapping'); m.inputs['Scale'].default_value=stretch; t=s.add('TexNoise'); t.inputs['Scale'].default_value=scale; t.inputs['Detail'].default_value=8; r=s.add('MapRange'); r.inputs['To Min'].default_value=s.r*(1-amount); r.inputs['To Max'].default_value=min(1,s.r*(1+amount)); b=s.add('Bump'); b.inputs['Strength'].default_value=bump; b.inputs['Distance'].default_value=.01; L=s.t.links.new
        L(c.outputs['Object'],m.inputs['Vector']); L(m.outputs[0],t.inputs['Vector']); L(t.outputs[0],r.inputs['Value']); L(r.outputs[0],s.p.inputs['Roughness']); L(t.outputs[0],b.inputs['Height']); L(b.outputs[0],s.p.inputs['Normal']); return s
black=Mat('blackfoil',(.30,.29,.28),.27,1); gold=Mat('kapton',(.72,.40,.10),.22,1); silver=Mat('silverfoil',(.70,.71,.73),.20,1); alu=Mat('alu',(.55,.56,.58),.32,1).wear(26,.5,.05,(1,12,1)); dark=Mat('dark',(.030,.032,.036),.5,.2).wear(18,.4,.08); carbon=Mat('carbon',(.022,.023,.026),.38,.1,.3).wear(60,.3,.15)
white=Mat('white',(.70,.70,.68),.42).wear(14,.4,.04); mirror=Mat('mirror',(.62,.66,.72),.16,1); brass=Mat('brass',(.62,.42,.17),.26,1).wear(20,.5,.05); glass=Mat('glass',(.004,.005,.008),.04,0,1); red=Mat('beacon',(1,.16,.06),emit=9); tape=Mat('tape',(.34,.30,.22),.35,.8)
def link(me,mat,p=None,loc=(0,0,0),rot=None,smooth=False):
    me.materials.append(mat.m); 
    if smooth: me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
    o=bpy.data.objects.new(me.name,me); o.location=loc; C.objects.link(o); o.parent=p
    if rot is not None: o.rotation_mode='QUATERNION'; o.rotation_quaternion=rot
    return o
def empty(p=None,loc=(0,0,0),rot=(0,0,0)): o=bpy.data.objects.new('e',None); o.location=loc; o.rotation_euler=rot; o.parent=p; C.objects.link(o); return o
root=empty(); bus=empty(root)
def box(c,d,mat,p=None,bev=.008,rot=(0,0,0)):
    bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1); bmesh.ops.scale(bm,vec=d,verts=bm.verts)
    if bev: bmesh.ops.bevel(bm,geom=bm.edges[:],offset=min(bev,min(d)*.3),segments=2,affect='EDGES')
    me=bpy.data.meshes.new('box'); bm.to_mesh(me); bm.free(); o=link(me,mat,p or bus,c); o.rotation_euler=rot; return o
def rod(a,b,r,mat,r2=None,p=None,seg=28,cap=True):
    a,b=Vector(a),Vector(b); bm=bmesh.new(); bmesh.ops.create_cone(bm,cap_ends=cap,segments=seg,radius1=r,radius2=r if r2 is None else r2,depth=(b-a).length); me=bpy.data.meshes.new('rod'); bm.to_mesh(me); bm.free(); o=link(me,mat,p or bus,(a+b)/2,(b-a).to_track_quat('Z','Y')); [setattr(f,'use_smooth',len(f.vertices)==4) for f in me.polygons]; return o
def curve(pts,r,mat,p=None,cyc=False):
    cu=bpy.data.curves.new('c','CURVE'); cu.dimensions='3D'; cu.bevel_depth=r; cu.bevel_resolution=3; s=cu.splines.new('POLY'); s.points.add(len(pts)-1); s.use_cyclic_u=cyc
    for q,v in zip(s.points,pts): q.co=(*v,1)
    cu.materials.append(mat.m); o=bpy.data.objects.new('c',cu); o.parent=p or bus; C.objects.link(o); return o
def foil(o,u,v,n,mat,amp=.030,res=190,seed=0,cell=5.):
    """A blanket of crumpled foil on a rectangle: flat facets that meet in sharp creases."""
    o,u,v,n=map(np.array,(o,u,v,n)); g=np.random.default_rng(seed); a,b=np.meshgrid(np.linspace(0,1,res),np.linspace(0,1,res)); lu,lv=np.linalg.norm(u),np.linalg.norm(v); X,Y=a*lu,b*lv; h=np.zeros_like(X)
    for i in range(26):
        t=g.random()*tau; f=cell*(.35+1.9*g.random()**2); w=(X*math.cos(t)+Y*math.sin(t))*f+g.random()*9+.35*np.sin(X*2.1+Y*1.7+i); h+=np.abs((w%2)-1)/f
    h=(h-h.mean())/h.std(); edge=np.minimum.reduce([a*lu,(1-a)*lu,b*lv,(1-b)*lv]); k=np.clip(edge/.05,0,1)
    quilt=.6*np.clip(np.minimum(np.abs((X/.42)%1-.5),np.abs((Y/.42)%1-.5))/.12,0,1)            # stitched down in squares
    P=o+a[...,None]*u+b[...,None]*v+(k*(amp*(.45*h+quilt)))[...,None]*n; i=np.arange(res*res).reshape(res,res); F=np.stack([i[:-1,:-1],i[:-1,1:],i[1:,1:],i[1:,:-1]],-1).reshape(-1,4)
    if np.dot(np.cross(u,v),n)<0: F=F[:,::-1]
    me=bpy.data.meshes.new('foil'); me.from_pydata(P.reshape(-1,3).tolist(),[],F.tolist()); link(me,mat,bus,smooth=True)
# ---------- the body: 1.5 x 1.3 x 1.9, the ground side is -Z
A,B,Z=.75,.65,.95
box((0,0,0),(A*2-.16,B*2-.16,Z*2-.16),dark,bev=.01)
foil((-A,-B,-Z),(2*A,0,0),(0,0,2*Z),(0,-1,0),black,seed=1); foil((A,-B,-Z),(0,2*B,0),(0,0,2*Z),(1,0,0),black,seed=2); foil((-A,-B,-Z),(0,2*B,0),(0,0,2*Z),(-1,0,0),black,seed=3); foil((-A,B,-Z),(2*A,0,0),(0,0,2*Z),(0,1,0),black,seed=4)
foil((-A,-B,Z),(2*A,0,0),(0,2*B,0),(0,0,1),silver,seed=5,amp=.018); foil((-A,-B,-Z),(2*A,0,0),(0,2*B,0),(0,0,-1),gold,seed=6,amp=.016)
for x in(-A,A):
    for y in(-B,B): rod((x,y,-Z),(x,y,Z),.022,alu)
for z in(-Z,Z): 
    for y in(-B,B): rod((-A,y,z),(A,y,z),.018,alu)
    for x in(-A,A): rod((x,-B,z),(x,B,z),.018,alu)
# radiators: mirror tiles in a frame, on the two long sides
for y in(-1,1):
    box((-.02,y*(B+.035),.30),(1.02,.030,.86),alu,bev=.006)
    for i in range(8):
        for j in range(7): box((-.47+i*.1286,y*(B+.053),-.055+j*.1185),(.122,.008,.112),mirror,bev=.002,rot=(rng.normal(0,.006),0,rng.normal(0,.006)))
    for x in(-.62,.60): rod((x,y*(B+.06),-.55),(x,y*(B+.06),.1),.010,alu); [rod((x,y*B,z),(x,y*(B+.06),z),.009,alu) for z in(-.55,.1)]     # hand rails
    box((-.30,y*(B+.06),-.42),(.34,.09,.22),carbon); box((.18,y*(B+.05),-.44),(.26,.07,.30),dark); box((.18,y*(B+.092),-.44),(.20,.016,.23),gold,bev=.004)
    for k in range(6): curve([(-.13+.0*k,y*(B+.07),-.40+.012*k),(-.02,y*(B+.085),-.36+.016*k),(.05,y*(B+.07),-.40+.012*k)],.0045,tape if k%2 else dark)
# star trackers and reaction thrusters
for x,y in((.48,-.36),(.48,.05)): rod((x,y,Z+.02),(x+.10,y-.05,Z+.30),.075,carbon,.095); rod((x+.098,y-.049,Z+.294),(x+.102,y-.051,Z+.303),.080,glass)
box((-.36,.18,Z+.07),(.42,.34,.13),carbon); box((-.36,.18,Z+.142),(.34,.26,.012),mirror); rod((0,0,Z),(0,0,Z+.12),.24,alu,.20); rod((0,0,Z+.12),(0,0,Z+.42),.055,dark,.17,cap=False); curve([(.17*math.cos(a),.17*math.sin(a),Z+.42) for a in np.linspace(0,tau,60)[:-1]],.008,alu,cyc=True)
for x in(-A,A):
    for y in(-B,B):
        for d in((1,0),(0,1)): q=Vector((math.copysign(d[0],x),math.copysign(d[1],y),.25)).normalized(); b=Vector((x,y,Z-.13)); rod(b,b+q*.10,.016,alu,.034,cap=False)
rod((-.55,-.40,Z),(-.62,-.46,Z+.86),.009,alu); rod((-.62,-.46,Z+.86),(-.622,-.462,Z+.93),.016,brass); rod((.2,.5,Z),(.2,.52,Z+.16),.012,alu); rod((.2,.52,Z+.16),(.2,.52,Z+.20),.020,red)
# ---------- the ground side: twelve helix antennas, four inside, eight round them, and an earth sensor
box((0,0,-Z-.045),(1.34,1.16,.05),carbon,bev=.01)
def helix(x,y,s):
    z0=-Z-.07; rod((x,y,z0),(x,y,z0-.030*s),.118*s,alu,.112*s); rod((x,y,z0),(x,y,z0-.62*s),.020*s,white,.012*s)
    curve([((.075-.022*t)*s*math.cos(t*tau*7)+x,(.075-.022*t)*s*math.sin(t*tau*7)+y,z0-(.04+.56*t)*s) for t in np.linspace(0,1,200)],.0085*s,brass)
    rod((x,y,z0-.62*s),(x,y,z0-.655*s),.030*s,white,.006*s)
for i in range(4): a=i*tau/4+tau/8; helix(.17*math.cos(a),.17*math.sin(a),1)
for i in range(8): a=i*tau/8+tau/16; helix(.46*math.cos(a),.42*math.sin(a),.92)
rod((.60,-.50,-Z-.05),(.60,-.50,-Z-.22),.055,carbon); rod((.60,-.50,-Z-.22),(.60,-.50,-Z-.224),.043,glass)
# ---------- the wings. The cells are one drawing: dark, each a little different, with their silver fingers
def cells(nx,ny,px=112):
    h,w=ny*px,nx*px; col=np.zeros((h,w,3),np.float32)+(.012,.013,.016); met=np.zeros((h,w),np.float32)
    yy,xx=np.mgrid[0:px,0:px]; g=3; inside=(xx>=g)&(xx<px-g)&(yy>=g)&(yy<px-g); cx=np.minimum(xx-g,px-g-1-xx); cy=np.minimum(yy-g,px-g-1-yy); inside&=(cx+cy>13); fine=(yy%7==0); bar=(np.abs(xx-px*.30)<1.6)|(np.abs(xx-px*.70)<1.6)
    for i in range(nx):
        for j in range(ny):
            b=np.array((.0075,.0125,.034))*(.72+.6*rng.random())*np.array((1+.5*rng.random(),1,1+.25*rng.normal())); q=np.where(inside[...,None],b,col[j*px:j*px+px,i*px:i*px+px]); q=np.where((inside&fine)[...,None],q*1.55+.006,q); q=np.where((inside&bar)[...,None],(.36,.37,.40),q); col[j*px:j*px+px,i*px:i*px+px]=q; met[j*px:j*px+px,i*px:i*px+px]=(inside&bar)
    im=bpy.data.images.new('cells',w,h,float_buffer=True); im.colorspace_settings.name='Non-Color'; im.pixels.foreach_set(np.concatenate([col,met[...,None]],2).astype(np.float32).ravel()); im.pack(); return im
cm=Mat('cells',(1,1,1),.17,0,.85); im=cm.add('TexImage'); im.image=cells(10,14); im.interpolation='Cubic'; cm.t.links.new(im.outputs[0],cm.p.inputs['Base Color']); cm.t.links.new(im.outputs[1],cm.p.inputs['Metallic'])
nz=cm.add('TexNoise'); nz.inputs['Scale'].default_value=2.2; bp=cm.add('Bump'); bp.inputs['Strength'].default_value=.05; bp.inputs['Distance'].default_value=.02; cm.t.links.new(nz.outputs[0],bp.inputs['Height']); cm.t.links.new(bp.outputs[0],cm.p.inputs['Normal'])
def quad(w,h,mat,p,y):
    me=bpy.data.meshes.new('q'); me.from_pydata([(-w/2,y,-h/2),(w/2,y,-h/2),(w/2,y,h/2),(-w/2,y,h/2)],[],[(0,1,2,3)]); uv=me.uv_layers.new(); [setattr(uv.data[i],'uv',c) for i,c in enumerate(((0,0),(1,0),(1,1),(0,1)))]; return link(me,mat,p)
for sd in(-1,1):
    w=empty(root,(sd*(A+.02),0,.10),(math.radians(-24),0,0)); rod((0,0,0),(sd*.16,0,0),.075,alu,p=w); rod((sd*.16,0,0),(sd*.20,0,0),.10,dark,p=w)
    for z in(-1,1): rod((sd*.18,0,z*.03),(sd*.62,0,z*.60),.018,carbon,p=w)
    rod((sd*.62,0,-.66),(sd*.62,0,.66),.020,carbon,p=w); rod((sd*.40,0,-.30),(sd*.40,0,.30),.012,carbon,p=w)
    for k in range(3):
        q=empty(w,(sd*(1.19+k*1.12),0,0),(0,0,sd*math.radians((.9,-.8,.6,-.5)[k]))); box((0,0,0),(1.07,.026,1.50),carbon,q,.004); quad(1.045,1.475,cm,q,-.0145)
        for z in(-.74,.74): rod((-.535,-.008,z),(.535,-.008,z),.009,alu,p=q)
        for z in(-.48,0,.48): box((-sd*.56,0,z),(.055,.050,.075),alu,q,.004)
        for z in(-.36,.36): rod((-.5,.028,z),(.5,.028,z),.012,carbon,p=q)
        curve([(-.52,.030,.1),(-.2,.034,.13),(.2,.034,.08),(.52,.030,.1)],.008,tape,q)
    rod((sd*3.99,0,-.70),(sd*3.99,0,.70),.012,alu,p=w)
# ---------- light: one hard sun from the upper left, the blue of the sea from below, almost nothing else
sun=bpy.data.lights.new('s','SUN'); sun.energy=6.2; sun.angle=math.radians(.55); sun.color=(1,.975,.94); so=bpy.data.objects.new('s',sun); so.rotation_euler=(-Vector((-.66,-.68,.42))).to_track_quat('-Z','Y').to_euler(); C.objects.link(so)
def area(loc,a,b,e,col):
    q=bpy.data.lights.new('a','AREA'); q.shape='RECTANGLE'; q.size=a; q.size_y=b; q.energy=e; q.color=col; o=bpy.data.objects.new('a',q); o.location=loc; o.rotation_euler=(-Vector(loc)).to_track_quat('-Z','Y').to_euler(); C.objects.link(o)
area((-7,-3,-9),12,12,520,(.36,.56,1)); area((3,-13,7),7,3,300,(.93,.96,1)); area((9,6,5),2,9,420,(.75,.86,1)); area((-3,-10,9),7,1.4,420,(1,.98,.95)); area((-9,-9,1),1.2,9,520,(1,.97,.92)); area((6,-12,-3),6,.8,170,(.62,.78,1))
w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; nt=w.node_tree; bg=next(x for x in nt.nodes if x.type=='BACKGROUND'); tc=nt.nodes.new('ShaderNodeTexCoord'); sx=nt.nodes.new('ShaderNodeSeparateXYZ'); rp=nt.nodes.new('ShaderNodeValToRGB'); mp=nt.nodes.new('ShaderNodeMapRange'); mp.inputs[1].default_value=-1  # the Earth fills the lower half of everything it reflects
nt.links.new(tc.outputs['Generated'],sx.inputs[0]); nt.links.new(sx.outputs[2],mp.inputs[0]); nt.links.new(mp.outputs[0],rp.inputs[0]); e=rp.color_ramp.elements; e[0].color=(.10,.17,.30,1); e[1].color=(.004,.005,.008,1); e[1].position=.62; q=e.new(.40); q.color=(.16,.24,.38,1); q=e.new(.50); q.color=(.05,.08,.14,1); nt.links.new(rp.outputs[0],bg.inputs[0])
cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); C.objects.link(co); S.camera=co; co.location=(0,-15,0); co.rotation_euler=(math.pi/2,0,0); cam.lens=45
def setf(i):
    t=i/max(1,N-1); k=t*t*(3-2*t)*.5+t*.5
    root.rotation_mode='QUATERNION'; q=Matrix.Rotation(math.radians(20-9*k),4,'Y')@Matrix.Rotation(math.radians(-22+7*k),4,'X')@Matrix.Rotation(math.radians(36-27*k),4,'Z'); root.rotation_quaternion=q.to_quaternion(); root.location=(0,0,.1)
S.render.engine='CYCLES'; c=S.cycles; c.samples=SPP; c.use_adaptive_sampling=True; c.adaptive_threshold=.015; c.use_denoising=True; c.denoiser='OPENIMAGEDENOISE'; c.denoising_prefilter='ACCURATE'; c.max_bounces=6; c.sample_clamp_indirect=4; S.render.use_persistent_data=True; S.render.film_transparent=True; S.render.resolution_x=W; S.render.resolution_y=H; S.view_settings.view_transform='AgX'; S.view_settings.look='AgX - High Contrast'; S.view_settings.exposure=.1; S.render.image_settings.file_format='PNG'; S.render.image_settings.color_mode='RGBA'
for i in (range(N) if FR==['all'] else map(int,FR)): setf(i); S.render.filepath=f'{OUT}/{i:04d}.png'; bpy.ops.render.render(write_still=True); print('FRAME',i,flush=True)
