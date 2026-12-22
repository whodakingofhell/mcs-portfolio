# PlayVault: through the keyhole of its own logo, into a vault of game cases. One camera move, rendered with Cycles.
# usage: python scene.py W H samples outdir frames...|all     The cases are plain on purpose: no real game covers.
import bpy, sys, math, random, os, time
from mathutils import Vector
W,H,SPP,OUT=int(sys.argv[1]),int(sys.argv[2]),int(sys.argv[3]),sys.argv[4]; FR=sys.argv[5:]
N=int(os.environ.get('N','120')); R=random.Random(7)
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene; C=S.collection
def ss(a,b,x): x=min(1,max(0,(x-a)/(b-a))); return x*x*(3-2*x)
def mat(name,col,rough=.5,metal=0,emit=0,coat=0,spec=.5,bump=0):
    m=bpy.data.materials.new(name); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links; p=next(x for x in n if x.type=='BSDF_PRINCIPLED')
    p.inputs['Base Color'].default_value=(*col,1); p.inputs['Roughness'].default_value=rough; p.inputs['Metallic'].default_value=metal; p.inputs['Coat Weight'].default_value=coat; p.inputs['Coat Roughness'].default_value=.08; p.inputs['Specular IOR Level'].default_value=spec
    if emit: p.inputs['Emission Color'].default_value=(*col,1); p.inputs['Emission Strength'].default_value=emit
    if bump:
        t=n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=bump; t.inputs['Detail'].default_value=8; g=n.new('ShaderNodeNewGeometry'); l.new(g.outputs['Position'],t.inputs['Vector'])
        r=n.new('ShaderNodeMapRange'); r.inputs['To Min'].default_value=rough*.7; r.inputs['To Max'].default_value=min(1,rough*1.5); l.new(t.outputs[0],r.inputs['Value']); l.new(r.outputs[0],p.inputs['Roughness'])
        b=n.new('ShaderNodeBump'); b.inputs['Strength'].default_value=.12; b.inputs['Distance'].default_value=.004; l.new(t.outputs[0],b.inputs['Height']); l.new(b.outputs[0],p.inputs['Normal'])
    return m
ORANGE=(.79,.105,.026)
M=dict(tile=mat('tile',(.006,.006,.006),.16,coat=1),rim=mat('rim',(1,.20,.04),.4,emit=5),wall=mat('wall',(.022,.025,.029),.55,bump=6),floor=mat('floor',(.012,.014,.017),.16,bump=3,coat=.4),
 shelf=mat('shelf',(.030,.033,.037),.35,metal=.7),strip=mat('strip',(.74,.86,1),emit=7),metal=mat('metal',(.30,.31,.33),.26,metal=1,bump=40),steel=mat('steel',(.10,.105,.115),.32,metal=1,bump=20),ped=mat('ped',(.016,.017,.019),.22,coat=.6),
 inner=mat('inner',(.050,.056,.064),.35,coat=.5),tick=mat('tick',(.62,.65,.68),.5),star=mat('star',(.86,.93,1),emit=7),ember=mat('ember',(1,.42,.14),emit=7),logo=mat('logo',ORANGE,.35,emit=.25))
SP=[mat('case%d'%i,c,.28,coat=.7) for i,c in enumerate([(.010,.011,.012),(.010,.011,.012),(.045,.055,.066),(.12,.14,.16),(.55,.53,.49),ORANGE,(.018,.075,.085),(.21,.035,.030),(.30,.20,.075)])]
def obj(me,loc=(0,0,0),rot=(0,0,0)):
    o=bpy.data.objects.new(me.name,me); o.location=loc; o.rotation_euler=rot; C.objects.link(o); return o
BV=[(-.5,-.5,-.5),(.5,-.5,-.5),(.5,.5,-.5),(-.5,.5,-.5),(-.5,-.5,.5),(.5,-.5,.5),(.5,.5,.5),(-.5,.5,.5)]; BF=[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
def bmesh_(name,d,m,bev=0):
    me=bpy.data.meshes.new(name); me.from_pydata([(a*d[0],b*d[1],c*d[2]) for a,b,c in BV],[],BF); me.materials.append(m)
    if bev:
        import bmesh; bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.bevel(bm,geom=bm.edges[:],offset=bev,segments=2,affect='EDGES',profile=.7); bm.to_mesh(me); bm.free()
    return me
def box(x0,x1,y0,y1,z0,z1,m,bev=0): return obj(bmesh_('b',(x1-x0,y1-y0,z1-z0),M[m],bev),((x0+x1)/2,(y0+y1)/2,(z0+z1)/2))
# ---------- the logo tile, with a real keyhole cut through it
def rounded(s,r,n=16): return [(sx*(s-r)+r*math.cos((q+j/(n-1))*math.pi/2),sy*(s-r)+r*math.sin((q+j/(n-1))*math.pi/2)) for q,(sx,sy) in enumerate([(1,1),(-1,1),(-1,-1),(1,-1)]) for j in range(n)]
KC,KR=.34,.648
def keyhole(k=1):
    a0=math.atan2(-.26,.28)*1.0; a=math.asin(-.28/ KR*1.0*1.86) if False else -math.radians(64)
    arc=[(k*KR*math.cos(t),k*KR*math.sin(t)+KC) for t in [a+(math.pi-2*a)*i/48 for i in range(49)]]
    return arc+[(-.56*k,-1.14*k+KC*(1-k)),(.56*k,-1.14*k+KC*(1-k))]
def plate(name,loops,ext,bev,m,loc):
    cu=bpy.data.curves.new(name,'CURVE'); cu.dimensions='2D'; cu.fill_mode='BOTH'; cu.extrude=ext; cu.bevel_depth=bev; cu.bevel_resolution=4; cu.offset=-bev
    for pts in loops:
        s=cu.splines.new('POLY'); s.points.add(len(pts)-1); s.use_cyclic_u=True
        for p,(x,y) in zip(s.points,pts): p.co=(x,y,0,1)
    cu.materials.append(m); o=bpy.data.objects.new(name,cu); o.location=loc; o.rotation_euler=(math.pi/2,0,0); C.objects.link(o); return o
plate('tile',[rounded(2,.5),keyhole()],.17,.055,M['tile'],(0,.2,0))
plate('rim',[keyhole(1.06),keyhole(1.012)],.05,.004,M['rim'],(0,.30,0))
# The keyhole reads as the solid orange mark from far away, then clears as the camera reaches it.
veil=bpy.data.materials.new('veil'); veil.use_nodes=True; n=veil.node_tree.nodes; n.clear(); e=n.new('ShaderNodeEmission'); e.inputs[0].default_value=(.80,.085,.012,1); e.inputs[1].default_value=1.0; tr=n.new('ShaderNodeBsdfTransparent'); mx=n.new('ShaderNodeMixShader'); o_=n.new('ShaderNodeOutputMaterial'); L=veil.node_tree.links; L.new(tr.outputs[0],mx.inputs[1]); L.new(e.outputs[0],mx.inputs[2]); L.new(mx.outputs[0],o_.inputs[0])
vo=plate('veil',[keyhole(1.03)],.001,0,veil,(0,.40,0))
# ---------- the vault
X,Z0,Z1,Y0,Y1=1.72,-1.5,1.78,.42,9.2
for a in((-X-.1,-X,Y0,Y1,Z0,Z1),(X,X+.1,Y0,Y1,Z0,Z1),(-X,X,Y1,Y1+.1,Z0,Z1),(-X,X,Y0,Y1,Z1,Z1+.1)): box(*a,'wall')
box(-X,X,Y0,Y1,Z0-.1,Z0,'floor')
for x0,x1 in((-X,-.72),(.72,X)): box(x0,x1,Y0-.02,Y0,Z0,Z1,'wall')
LB=[mat('label%d'%i,c,.45,coat=.5) for i,c in enumerate([(.60,.58,.53),ORANGE,(.10,.11,.12),(.05,.25,.27),(.55,.40,.12)])]
def case_(i,m,v):
    me=bmesh_('case',(.27,.036,.37),m,.004); q=random.Random(i*7+v); vs=[tuple(x.co) for x in me.vertices]; fs=[tuple(f.vertices) for f in me.polygons]; mi=[0]*len(fs); me=bpy.data.meshes.new('case')
    def plate_(x,y0,y1,z0,z1,k):
        for sg in(-1,1):
            b=len(vs); vs.extend([(sg*x,y0,z0),(sg*x,y1,z0),(sg*x,y1,z1),(sg*x,y0,z1)]); fs.append((b,b+1,b+2,b+3) if sg>0 else (b+3,b+2,b+1,b)); mi.append(k)
    light=i in(4,8); a=q.choice([2,3,4,5]) if light else q.choice([1,1,2,4,5]); b_=3 if light else 1
    plate_(.1353,-.0145,.0145,.142,.172,a)                                                   # header band
    z=.118; top=z
    for _ in range(q.randint(2,3)):                                                           # title, set as blocks of letters
        n=q.randint(3,7)
        for _ in range(n): h=q.uniform(.006,.010); plate_(.1353,-.0065,.0065,z-h,z,b_); z-=h+.0032
        z-=.010
    plate_(.1353,-.010,.010,-.170,-.156,a); plate_(.1353,-.004,.004,-.150,-.146,b_)
    me.from_pydata(vs,[],fs); me.materials.append(m); [me.materials.append(l) for l in LB]; me.polygons.foreach_set('material_index',mi); return me
case=[bmesh_('case',(.27,.036,.37),SP[0],.004)]; CV=[[case_(i,m,v) for v in range(4)] for i,m in enumerate(SP)]; DEP=.34; rows=[Z0+.16+i*.455 for i in range(7)]
logo=bpy.data.curves.new('lg','CURVE'); logo.dimensions='2D'; logo.fill_mode='BOTH'; logo.extrude=.001; s=logo.splines.new('POLY'); kp=[(x*.075,(y-.0)*.075+.01) for x,y in keyhole()]; s.points.add(len(kp)-1); s.use_cyclic_u=True
for p,(x,y) in zip(s.points,kp): p.co=(x,y,0,1)
logo.materials.append(M['logo'])
for sd in(-1,1):
    for k,z in enumerate(rows):
        xb=sd*(X-DEP/2); box(xb-DEP/2,xb+DEP/2,Y0+.1,Y1-.05,z-.028,z-.004,'shelf',.004)
        box(sd*(X-DEP+.012)-.006,sd*(X-DEP+.012)+.006,Y0+.15,Y1-.1,z-.034,z-.028,'strip')
        y=Y0+.2; run=0; ci=0
        while y<Y1-.3:
            if run<=0: run=R.randint(5,16); ci=R.choices(range(9),[8,8,6,3,.7,.9,1.6,.5,.4])[0]; y+=R.choice([0,0,0,.05,.16])
            if R.random()<.035:                                 # now and then one faces out, with the shop's own mark
                y+=.16; c=obj(case[0],(sd*(X-DEP+.07),y,z+.187),(0,sd*.12,math.pi/2)); 
                g=obj(logo,(sd*(X-DEP+.07-.0205),y,z+.187),(math.pi/2,0,-sd*math.pi/2)); g.rotation_euler=(math.pi/2,sd*0,-sd*math.pi/2); y+=.17; run=0; continue
            c=obj(CV[ci if R.random()<.8 else R.randrange(9)][R.randrange(4)],(sd*(X-.03-.135-R.uniform(0,.03)),y,z+.185),(R.choice([0,0,0,0,.05*R.random()]),0,R.uniform(-.02,.02))); y+=.0385; run-=1
# end wall: a round vault door with a dial
def cyl(r,d,m,loc,rot=(math.pi/2,0,0),v=96,bev=.01):
    import bmesh; bm=bmesh.new(); bmesh.ops.create_cone(bm,cap_ends=True,segments=v,radius1=r,radius2=r,depth=d); 
    if bev: bmesh.ops.bevel(bm,geom=[e for e in bm.edges if e.calc_length()<r*.5 and abs(e.verts[0].co.z-e.verts[1].co.z)<1e-6],offset=bev,segments=3,affect='EDGES')
    me=bpy.data.meshes.new('cyl'); bm.to_mesh(me); bm.free(); me.materials.append(M[m] if isinstance(m,str) else m); return obj(me,loc,rot)
def ring(r,t,m,loc,rot=(math.pi/2,0,0)):
    cu=bpy.data.curves.new('ring','CURVE'); cu.dimensions='3D'; cu.bevel_depth=t; cu.bevel_resolution=4; cu.resolution_u=48; s=cu.splines.new('BEZIER'); s.bezier_points.add(3); s.use_cyclic_u=True
    for p,(x,y) in zip(s.bezier_points,((1,0),(0,1),(-1,0),(0,-1))): p.co=(x*r,y*r,0); p.handle_left_type=p.handle_right_type='AUTO'
    cu.materials.append(M[m]); o=bpy.data.objects.new('ring',cu); o.location=loc; o.rotation_euler=rot; C.objects.link(o); return o
DZ=.30; cyl(1.16,.10,'steel',(0,Y1-.05,DZ)); ring(1.24,.018,'rim',(0,Y1-.03,DZ)); cyl(.98,.12,'metal',(0,Y1-.12,DZ)); cyl(.80,.06,'steel',(0,Y1-.20,DZ)); 
for i in range(24): a=i*math.pi/12; cyl(.028,.05,'metal',(1.07*math.cos(a),Y1-.12,DZ+1.07*math.sin(a)),v=20,bev=.004)
for i in range(60): a=i*math.pi/30; L_=.10 if i%5==0 else .05; o=box(-.004,.004,-.004,.004,-L_/2,L_/2,'tick'); o.location=((.73-L_/2)*math.cos(a),Y1-.235,DZ+(.73-L_/2)*math.sin(a)); o.rotation_euler=(0,math.pi/2-a,0)
cyl(.20,.16,'metal',(0,Y1-.30,DZ))
wheel=bpy.data.objects.new('wheel',None); C.objects.link(wheel); wheel.location=(0,Y1-.42,DZ); w_=ring(.42,.026,'metal',(0,0,0)); w_.parent=wheel
for i in range(3):
    b=obj(bmesh_('spoke',(.86,.035,.035),M['metal'],.008),(0,0,0),(0,i*math.pi/3,0)); b.parent=wheel
# ---------- the disc over its open case
disc=bpy.data.materials.new('disc'); disc.use_nodes=True; n=disc.node_tree.nodes; l=disc.node_tree.links; p=next(x for x in n if x.type=='BSDF_PRINCIPLED'); tc=n.new('ShaderNodeTexCoord'); sx=n.new('ShaderNodeSeparateXYZ'); l.new(tc.outputs['Object'],sx.inputs[0]); at=n.new('ShaderNodeMath'); at.operation='ARCTAN2'; l.new(sx.outputs[1],at.inputs[0]); l.new(sx.outputs[0],at.inputs[1])
lw=n.new('ShaderNodeLayerWeight'); lw.inputs[0].default_value=.5; ml=n.new('ShaderNodeMath'); ml.operation='MULTIPLY_ADD'; ml.inputs[1].default_value=2/math.pi/2; l.new(at.outputs[0],ml.inputs[0]); l.new(lw.outputs[1],ml.inputs[2]); fr=n.new('ShaderNodeMath'); fr.operation='PINGPONG'; fr.inputs[1].default_value=.5; l.new(ml.outputs[0],fr.inputs[0])
rp=n.new('ShaderNodeValToRGB'); el=rp.color_ramp.elements; el[0].color=(.42,.46,.52,1); el[1].position=.5; el[1].color=(.75,.36,.16,1)
for q,c in((.12,(.20,.42,.75)),(.24,(.22,.66,.58)),(.36,(.72,.68,.30))): z=el.new(q); z.color=(*c,1)
l.new(fr.outputs[0],rp.inputs[0]); l.new(rp.outputs[0],p.inputs['Base Color']); p.inputs['Metallic'].default_value=1; p.inputs['Roughness'].default_value=.17; p.inputs['Anisotropic'].default_value=.8
ln=n.new('ShaderNodeVectorMath'); ln.operation='LENGTH'; l.new(tc.outputs['Object'],ln.inputs[0])
def rings(f,amp):
    a=n.new('ShaderNodeMath'); a.operation='MULTIPLY'; a.inputs[1].default_value=f; l.new(ln.outputs['Value'],a.inputs[0]); t=n.new('ShaderNodeTexNoise'); t.noise_dimensions='1D'; t.inputs['Scale'].default_value=1; t.inputs['Detail'].default_value=3; l.new(a.outputs[0],t.inputs['W']); r=n.new('ShaderNodeMapRange'); r.inputs['From Min'].default_value=.3; r.inputs['From Max'].default_value=.7; r.inputs['To Min'].default_value=1-amp; r.inputs['To Max'].default_value=1+amp; l.new(t.outputs[0],r.inputs['Value']); return r.outputs[0]
mm=n.new('ShaderNodeMath'); mm.operation='MULTIPLY'; l.new(rings(420,.07),mm.inputs[0]); l.new(rings(46,.035),mm.inputs[1])
vm=n.new('ShaderNodeVectorMath'); vm.operation='SCALE'; l.new(rp.outputs[0],vm.inputs[0]); l.new(mm.outputs[0],vm.inputs['Scale']); l.new(vm.outputs[0],p.inputs['Base Color'])
rr=n.new('ShaderNodeMath'); rr.operation='MULTIPLY'; rr.inputs[1].default_value=.17; l.new(mm.outputs[0],rr.inputs[0]); l.new(rr.outputs[0],p.inputs['Roughness']); tg=n.new('ShaderNodeTangent'); tg.direction_type='RADIAL'; tg.axis='Z'; l.new(tg.outputs[0],p.inputs['Tangent'])
def circ(r,n=128): return [(r*math.cos(i*math.tau/n),r*math.sin(i*math.tau/n)) for i in range(n)]
PY=6.0; top=-.62; box(-.62,.62,PY-.42,PY+.42,Z0,top,'ped',.02); box(-.60,.60,PY-.425,PY-.42,top-.05,top-.042,'strip')
spin=bpy.data.objects.new('spin',None); C.objects.link(spin); dc=plate('disc',[circ(.50),circ(.062)],.004,.002,disc,(0,0,0)); dc.rotation_euler=(0,0,0); dc.parent=spin
hub=plate('hub',[circ(.17),circ(.063)],.0055,.001,M['inner'],(0,0,0)); hub.rotation_euler=(0,0,0); hub.parent=spin
for r0,r1,m_ in((.492,.496,M['steel']),(.176,.182,M['steel']),(.148,.160,M['logo'])): q_=plate('band',[circ(r1),circ(r0)],.0062 if r1<.17 else .0048,.0004,m_,(0,0,0)); q_.rotation_euler=(0,0,0); q_.parent=spin
for i in range(40):
    if i%10<7: a=i*math.tau/40; o=obj(bmesh_('tick',(.004 if i%3 else .009,.012,.0136),SP[0],0),(.125*math.cos(a),.125*math.sin(a),0),(0,0,a+math.pi/2)); o.parent=spin
for x,a in((-.29,.10),(.29,-.10)): o=obj(bmesh_('half',(.52,.66,.03),SP[0],.008),(x,PY-.02,top+.045),(0,a,0)); o=obj(bmesh_('in',(.47,.61,.01),M['inner'],.002),(x,PY-.02,top+.062),(0,a,0))
def area(loc,rot,sx_,sy_,e,col):
    q=bpy.data.lights.new('a','AREA'); q.shape='RECTANGLE'; q.size=sx_; q.size_y=sy_; q.energy=e; q.color=col; o=bpy.data.objects.new('a',q); o.location=loc; o.rotation_euler=rot; C.objects.link(o); o.visible_camera=False; return q
area((0,PY-1.0,Z1-.05),(.35,0,0),.9,.3,30,(1,.93,.84)); area((0,PY+.8,Z1-.1),(-.5,0,0),1.6,.2,26,(.72,.86,1)); area((0,Y1-1.3,Z1-.1),(.9,0,0),2.2,.2,30,(1,.86,.68)); area((0,2.6,Z1-.05),(0,0,0),.5,3.5,14,(.80,.89,1))
# ---------- space outside: the logo hangs in the same stars as the galaxy, and they stream in through the keyhole
import numpy as np
w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; nt=w.node_tree; bg=next(x for x in nt.nodes if x.type=='BACKGROUND'); bg.inputs[0].default_value=(.55,.70,1,1); lp=nt.nodes.new('ShaderNodeLightPath'); mr=nt.nodes.new('ShaderNodeMapRange'); mr.inputs['To Min'].default_value=.05; mr.inputs['To Max'].default_value=0; nt.links.new(lp.outputs['Is Camera Ray'],mr.inputs['Value']); nt.links.new(mr.outputs[0],bg.inputs[1])
rng=np.random.default_rng(5); OV=np.array([(1,0,0),(-1,0,0),(0,1,0),(0,-1,0),(0,0,1),(0,0,-1)],float); OF=np.array([(0,2,4),(2,1,4),(1,3,4),(3,0,4),(2,0,5),(1,2,5),(3,1,5),(0,3,5)])
def dots(name,P,r,m):
    n=len(P); me=bpy.data.meshes.new(name); me.vertices.add(n*6); me.vertices.foreach_set('co',(P[:,None]+OV[None]*r[:,None,None]).ravel()); me.loops.add(n*24); me.loops.foreach_set('vertex_index',(OF[None]+np.arange(n)[:,None,None]*6).ravel()); me.polygons.add(n*8); me.polygons.foreach_set('loop_start',np.arange(n*8)*3); me.update(); me.materials.append(M[m]); o=obj(me); o.visible_diffuse=o.visible_shadow=False; return o
n_=2600; v=rng.normal(size=(n_,3)); v/=np.linalg.norm(v,axis=1)[:,None]; v[:,1]=np.abs(v[:,1]); far=dots('far',v*60,.018+.06*rng.random(n_)**9,'star')
# two arms round the tile, thinning outwards, each star at its own depth
n_=42000; r=2.5+5.2*rng.random(n_)**1.7; a=np.floor(rng.random(n_)*2)*math.pi-np.log(r)*2.3+rng.normal(0,.40,n_); P=np.stack([r*np.cos(a),rng.normal(0,.10,n_)*r**.7,r*np.sin(a)],1); sz=.0017+.0095*rng.random(n_)**9
hot=rng.random(n_)<.16*np.exp(-(r-2.5)*.8)+.03; arms=[dots('arm',P[~hot],sz[~hot],'star'),dots('arm2',P[hot],sz[hot],'ember')]
for o in arms: o.location=(0,.25,0)
def rim_(loc,a,b,e,col):
    q=bpy.data.lights.new('rim','AREA'); q.shape='RECTANGLE'; q.size=a; q.size_y=b; q.energy=e; q.color=col; o=bpy.data.objects.new('rim',q); o.location=loc; o.rotation_euler=(-Vector(loc)).to_track_quat('-Z','Y').to_euler(); o.visible_camera=False; C.objects.link(o)
rim_((-6,-1.2,4.5),.8,6,1100,(.72,.86,1)); rim_((6,-.6,1.5),.6,6,700,(.72,.86,1)); rim_((-2.5,-7,6),5,.7,160,(.86,.93,1))
cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); C.objects.link(co); S.camera=co; cam.clip_start=.01; cam.dof.use_dof=True; cam.sensor_fit='HORIZONTAL'
def path(keys,t):
    i=min(max(j for j in range(len(keys)) if keys[j][0]<=t+1e-9),len(keys)-2); t0,p1=keys[i]; t1,p2=keys[i+1]; k=(t-t0)/(t1-t0); p0=keys[i-1] if i else (t0-(t1-t0),tuple(2*a-b for a,b in zip(p1,p2))); p3=keys[i+2] if i+2<len(keys) else (t1+(t1-t0),p2); o=[]
    for a in range(len(p1)):
        m1=(p2[a]-p0[1][a])/(t1-p0[0])*(t1-t0); m2=(p3[1][a]-p1[a])/(p3[0]-t0)*(t1-t0); k2=k*k;k3=k2*k; o.append((2*k3-3*k2+1)*p1[a]+(k3-2*k2+k)*m1+(-2*k3+3*k2)*p2[a]+(k3-k2)*m2)
    return Vector(o)
tall=W<H; D0=-9.2 if not tall else -8.6
CAM=[(0,(1.7,D0,.9)),(.22,(.7,-4.0,.55)),(.40,(.03,-.55,.35)),(.50,(0,.75,.34)),(.72,(-.28,2.7,.26)),(1,(.12,3.55 if not tall else 3.3,.12))]
TGT=[(0,(0,0,0)),(.22,(0,.2,.2)),(.40,(0,2,.34)),(.50,(0,4,.32)),(.72,(.05,PY,.14)),(1,(0,PY,-.02 if not tall else -.12))]
def setf(i):
    t=i/(N-1); p=path(CAM,t); q=path(TGT,t); co.location=p; co.rotation_euler=(q-p).to_track_quat('-Z','Y').to_euler(); cam.lens=(30-6*ss(.2,.5,t)+7*ss(.55,1,t))*(1.3 if tall else 1)
    cam.dof.focus_distance=max(.3,((Vector((0,.2,0)) if t<.38 else Vector((0,PY,.15)))-p).length); cam.dof.aperture_fstop=11
    for o in arms: o.rotation_euler=(math.radians(-9),0,0); o.rotation_euler.rotate_axis('Y',1.5*t); o.scale=(k_:=1-.45*ss(.0,.36,t),1,k_); o.hide_render=t>.46
    far.hide_render=t>.46; a=1-ss(.18,.37,t); mx.inputs[0].default_value=a; vo.hide_render=a<=0; S.view_settings.exposure=.25*ss(.35,.6,t)
    spin.location=(0,PY-.05,.18+.03*math.sin(t*9)); spin.rotation_euler=(math.radians(72),math.radians(10-24*t),0); spin.rotation_euler.rotate_axis('Z',t*5); wheel.rotation_euler=(0,2.6*ss(.55,1,t),0)
S.render.engine='CYCLES'; c=S.cycles; c.samples=SPP; c.use_adaptive_sampling=True; c.adaptive_threshold=.02; c.use_denoising=True; c.denoising_input_passes='RGB_ALBEDO_NORMAL'; c.denoising_prefilter='ACCURATE'; c.denoiser='OPENIMAGEDENOISE'; c.max_bounces=5; c.diffuse_bounces=3; c.glossy_bounces=3; c.sample_clamp_indirect=3; c.caustics_reflective=False; c.caustics_refractive=False; c.use_light_tree=True
S.render.use_persistent_data=True
if os.environ.get('CROP'): x0,x1,y0,y1=map(float,os.environ['CROP'].split(',')); S.render.use_border=S.render.use_crop_to_border=True; S.render.border_min_x,S.render.border_max_x,S.render.border_min_y,S.render.border_max_y=x0,x1,y0,y1
S.render.resolution_x=W; S.render.resolution_y=H; S.view_settings.view_transform='AgX'; S.view_settings.look='AgX - Medium High Contrast'; S.render.image_settings.file_format='PNG'
print('objects',len(bpy.data.objects),flush=True)
for i in (range(N) if FR==['all'] else map(int,FR)):
    setf(i); S.render.filepath=f'{OUT}/{i:04d}.png'; t0=time.time(); bpy.ops.render.render(write_still=True); print('FRAME',i,round(time.time()-t0,1),flush=True)
