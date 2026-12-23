# AI Appointment Assistant: a three-bell clock comes apart, one booking (the point of light) passes through it, and it closes and rings.
# Each layer is one real step of the project: glass = intake, iris = check, 24-hour ring = timezones, date wheel = save, three bells = the three alerts.
# usage: python scene.py W H samples outdir frames...|all      env: N frames in the clip, FONT path to a mono .woff/.ttf
import bpy, bmesh, sys, math, os, time
from mathutils import Vector
W,H,SPP,OUT=int(sys.argv[1]),int(sys.argv[2]),int(sys.argv[3]),sys.argv[4]; FR=sys.argv[5:]
N=int(os.environ.get('N','240')); STORY=150; LOOP=N-STORY; tall=W<H
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene; C=S.collection
FONT=bpy.data.fonts.load(os.path.join(os.path.dirname(os.path.abspath(__file__)),'mono.ttf'))
def beat(i,k=1,ph=0): return math.sin(math.tau*k*(i-STORY)/LOOP+ph)      # everything that keeps moving goes round a whole number of times
def ss(a,b,x): x=min(1,max(0,(x-a)/(b-a))); return x*x*(3-2*x)
# ---------- materials
def mat(name,col,rough=.5,metal=0,emit=0,coat=0,brush=None):
    m=bpy.data.materials.new(name); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links; p=next(x for x in n if x.type=='BSDF_PRINCIPLED')
    for k,v in(('Base Color',(*col,1)),('Roughness',rough),('Metallic',metal),('Coat Weight',coat),('Coat Roughness',.06)): p.inputs[k].default_value=v
    if emit: p.inputs['Emission Color'].default_value=(*col,1); p.inputs['Emission Strength'].default_value=emit
    if brush:                                                   # turned metal: grain runs round the axis
        p.inputs['Anisotropic'].default_value=.7; tg=n.new('ShaderNodeTangent'); tg.direction_type='RADIAL'; tg.axis='Z'; l.new(tg.outputs[0],p.inputs['Tangent'])
        tc=n.new('ShaderNodeTexCoord'); ln=n.new('ShaderNodeVectorMath'); ln.operation='LENGTH'; l.new(tc.outputs['Object'],ln.inputs[0]); t=n.new('ShaderNodeTexNoise'); t.noise_dimensions='1D'; t.inputs['Scale'].default_value=brush; t.inputs['Detail'].default_value=6; l.new(ln.outputs['Value'],t.inputs['W'])
        bp=n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.10; bp.inputs['Distance'].default_value=.0015; l.new(t.outputs[0],bp.inputs['Height']); l.new(bp.outputs[0],p.inputs['Normal'])
        r=n.new('ShaderNodeMapRange'); r.inputs['To Min'].default_value=rough*.6; r.inputs['To Max'].default_value=rough*1.5; l.new(t.outputs[0],r.inputs['Value']); l.new(r.outputs[0],p.inputs['Roughness'])
    return m
WARM=(1,.62,.27)
M=dict(steel=mat('steel',(.62,.60,.57),.26,1,brush=60),dark=mat('dark',(.24,.235,.23),.32,1,brush=50),black=mat('black',(.008,.0085,.010),.22,coat=.8),blade=mat('blade',(.34,.345,.36),.28,1),
 polish=mat('polish',(.62,.63,.65),.09,1),ink=mat('ink',(.86,.87,.88),.45,emit=.35),hand=mat('hand',(.90,.90,.89),.25,coat=.5),brass=mat('brass',(.62,.42,.20),.24,1,brush=70),floor=mat('floor',(.016,.018,.022),.55))
ink_e=next(x for x in M['ink'].node_tree.nodes if x.type=='BSDF_PRINCIPLED').inputs['Emission Strength']
def grain(m,scale,k):                                           # fine sandblasted surface
    n=m.node_tree.nodes; l=m.node_tree.links; p=next(x for x in n if x.type=='BSDF_PRINCIPLED'); tc=n.new('ShaderNodeTexCoord'); t=n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=scale; t.inputs['Detail'].default_value=3; l.new(tc.outputs['Object'],t.inputs['Vector']); b=n.new('ShaderNodeBump'); b.inputs['Strength'].default_value=k; b.inputs['Distance'].default_value=.002; l.new(t.outputs[0],b.inputs['Height']); l.new(b.outputs[0],p.inputs['Normal'])
M['bridge']=mat('bridge',(.20,.205,.215),.30,1); grain(M['blade'],90,.10)
n=M['bridge'].node_tree.nodes; l=M['bridge'].node_tree.links; tc=n.new('ShaderNodeTexCoord'); wv=n.new('ShaderNodeTexWave'); wv.wave_profile='SAW'; wv.inputs['Scale'].default_value=3.2; l.new(tc.outputs['Object'],wv.inputs['Vector']); mr_=n.new('ShaderNodeMapRange'); mr_.inputs['To Min'].default_value=.16; mr_.inputs['To Max'].default_value=.44; l.new(wv.outputs['Fac'],mr_.inputs['Value']); l.new(mr_.outputs[0],next(x for x in n if x.type=='BSDF_PRINCIPLED').inputs['Roughness'])   # Geneva stripes
def glow(name):                                                 # a part that can light up
    m=mat(name,WARM,.4); p=next(x for x in m.node_tree.nodes if x.type=='BSDF_PRINCIPLED'); p.inputs['Emission Color'].default_value=(*WARM,1); return m,p.inputs['Emission Strength']
glass=bpy.data.materials.new('glass'); glass.use_nodes=True; n=glass.node_tree.nodes; n.clear(); l=glass.node_tree.links; tr=n.new('ShaderNodeBsdfTransparent'); gl=n.new('ShaderNodeBsdfGlossy'); gl.inputs['Roughness'].default_value=.02; fr=n.new('ShaderNodeFresnel'); fr.inputs[0].default_value=1.45; mx=n.new('ShaderNodeMixShader'); o=n.new('ShaderNodeOutputMaterial'); l.new(fr.outputs[0],mx.inputs[0]); l.new(tr.outputs[0],mx.inputs[1]); l.new(gl.outputs[0],mx.inputs[2]); l.new(mx.outputs[0],o.inputs[0])
# ---------- building blocks. Everything is made round the Z axis with the front at +Z; the root turns it to face the camera.
root=bpy.data.objects.new('root',None); C.objects.link(root); root.rotation_euler=(math.pi/2,0,0)
def group(parent=root,loc=(0,0,0)):
    e=bpy.data.objects.new('g',None); e.location=loc; e.parent=parent; C.objects.link(e); return e
def add(data,m,g,loc=(0,0,0),rot=(0,0,0)):
    if m: data.materials.append(M[m] if isinstance(m,str) else m)
    o=bpy.data.objects.new('o',data); o.location=loc; o.rotation_euler=rot; o.parent=g; C.objects.link(o); return o
def circ(r,k=160): return [(r*math.cos(i*math.tau/k),r*math.sin(i*math.tau/k)) for i in range(k)]
def plate(loops,th,bev,m,g,loc=(0,0,0),rot=(0,0,0)):            # flat part with holes and a real chamfer
    cu=bpy.data.curves.new('p','CURVE'); cu.dimensions='2D'; cu.fill_mode='BOTH'; cu.extrude=th/2; cu.bevel_depth=bev; cu.bevel_resolution=3; cu.offset=-bev
    for pts in loops:
        s=cu.splines.new('POLY'); s.points.add(len(pts)-1); s.use_cyclic_u=True
        for p,(x,y) in zip(s.points,pts): p.co=(x,y,0,1)
    return add(cu,m,g,loc,rot)
def lathe(prof,m,g,loc=(0,0,0),rot=(0,0,0),k=160,closed=True):  # turned part from an (r,z) outline
    me=bpy.data.meshes.new('l'); q=len(prof); v=[(r*math.cos(a),r*math.sin(a),z) for i in range(k) for a in [i*math.tau/k] for r,z in prof]
    f=[(i*q+j,((i+1)%k)*q+j,((i+1)%k)*q+(j+1)%q,i*q+(j+1)%q) for i in range(k) for j in range(q if closed else q-1)]
    me.from_pydata(v,[],f); me.update(); bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-5); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth=True
    me.set_sharp_from_angle(angle=math.radians(28)); return add(me,m,g,loc,rot)
def text(s,size,m,g,r,a,z,th=.003,turn=True):                   # numerals stand upright to the rim
    cu=bpy.data.curves.new('t','FONT'); cu.body=s; cu.font=FONT; cu.size=size; cu.align_x='CENTER'; cu.align_y='CENTER'; cu.extrude=th; return add(cu,m,g,(r*math.cos(a),r*math.sin(a),z),(0,0,a-math.pi/2 if turn else 0))
def bar(x,y,z,m,g,loc,rot=(0,0,0),bev=.004):
    me=bpy.data.meshes.new('b'); bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1); bmesh.ops.scale(bm,vec=(x,y,z),verts=bm.verts); bmesh.ops.bevel(bm,geom=bm.edges[:],offset=bev,segments=2,affect='EDGES',profile=.7); bm.to_mesh(me); bm.free(); return add(me,m,g,loc,rot)
def gear(r,teeth,th,m,g,loc=(0,0,0),spokes=5,hole=.05):
    d=math.pi*r/teeth*.62; out=[]
    for i in range(teeth):
        for f,rr in((-.5,r-d),(-.27,r-d),(-.13,r+d),(.13,r+d),(.27,r-d)): a=(i+f)*math.tau/teeth; out.append((rr*math.cos(a),rr*math.sin(a)))
    loops=[out,circ(hole,48)]; r0,r1=max(hole*2.2,r*.24),r-d*2.9
    if spokes and r1>r0*1.4:
        for i in range(spokes):
            a0=i*math.tau/spokes; w=lambda q:.055*r/q+.03; A=[(r1*math.cos(a0+w(r1)+(math.tau/spokes-2*w(r1))*j/14),r1*math.sin(a0+w(r1)+(math.tau/spokes-2*w(r1))*j/14)) for j in range(15)]; B=[(r0*math.cos(a0+w(r0)+(math.tau/spokes-2*w(r0))*j/8),r0*math.sin(a0+w(r0)+(math.tau/spokes-2*w(r0))*j/8)) for j in range(9)]; loops.append(A+B[::-1])
    return plate(loops,th,.006,m,g,loc)
clock=lambda f:math.pi/2-f*math.tau                             # clock position (0..1) to angle
# ---------- case, feet
case=group(); lathe([(1.07,.20),(1.10,.24),(1.17,.24),(1.20,.20),(1.20,-.40),(1.14,-.47),(0,-.47),(0,-.42),(1.05,-.42),(1.07,-.38)],'dark',case)
lathe([(1.203,.13),(1.215,.12),(1.215,.08),(1.203,.07)],'polish',case); lathe([(1.203,-.30),(1.215,-.31),(1.215,-.35),(1.203,-.36)],'polish',case)
for r in(.36,.72,.92): lathe([(r-.01,-.42),(r,-.41),(r+.01,-.42)],'steel',case)
for s in(-1,1):
    a=-math.pi/2+s*.52; f=group(case,(1.20*math.cos(a),1.20*math.sin(a),-.10)); f.rotation_euler=(0,math.pi/2,0); f.rotation_mode='QUATERNION'; f.rotation_quaternion=Vector((math.cos(a),math.sin(a),0)).to_track_quat('Z','Y')
    lathe([(0,-.05),(.055,-.05),(.045,.10),(.085,.19),(.085,.215),(.07,.23),(0,.23)],'polish',f,k=48)
# ---------- 1 intake: glass in its bezel
bez=group(); lathe([(.985,0),(1.00,.05),(1.05,.095),(1.12,.10),(1.19,.06),(1.20,.0),(1.17,-.02),(1.00,-.02)],'steel',bez)
lathe([(0,.075),(.35,.071),(.7,.058),(.99,.034)],glass,bez,closed=False)
kn=[((1.212 if j%2 else 1.196)*math.cos((j+f)*math.pi/210),(1.212 if j%2 else 1.196)*math.sin((j+f)*math.pi/210)) for j in range(420) for f in(-.28,.28)]
plate([kn,circ(1.12)],.040,.0015,'steel',bez,(0,0,-.022))        # coin edge
# ---------- hands, on a hollow arbor the light goes through
hands=group(); tube=lathe([(.045,.09),(.062,.09),(.062,-.16),(.045,-.16)],'polish',hands,k=64)
def hand(length,w,z):
    g=group(hands,(0,0,z)); p=[(-w*.55,-.20),(w*.55,-.20),(w*.5,.0),(w,length*.72),(0,length),(-w,length*.72),(-w*.5,.0)]
    hole=[(-w*.42,length*.40),(w*.42,length*.40),(w*.62,length*.70),(0,length*.86),(-w*.62,length*.70)]
    plate([p,hole],.014,.004,'hand',g); plate([circ(.095,64),circ(.05,48)],.022,.004,'hand',g); return g
hh=hand(.58,.040,.025); mh=hand(.86,.030,.055)
# ---------- 3 timezones: a fixed ring of places outside a turning 24-hour ring
dial=group(); plate([circ(1.045),circ(.915)],.03,.004,'black',dial)
for h in range(96): a=clock(h/96); bar(.030 if h%4==0 else .014,.005 if h%4==0 else .003,.004,'ink',dial,(.935*math.cos(a),.935*math.sin(a),.017),(0,0,a),.001)
place_m,place_e=glow('place'); 
for s,off in(('UTC',0),('MNL',8),('NYC',-5)):
    a=clock(off/24); text(s,.062,'ink',dial,.992,a,.017)
ring24=group(dial,(0,0,.004)); plate([circ(.905),circ(.655)],.034,.005,'black',ring24); lathe([(.66,.018),(.665,.026),(.678,.026),(.683,.018)],'polish',ring24); lathe([(.888,.018),(.892,.024),(.900,.024),(.904,.018)],'polish',ring24)
for h in range(24):
    a=clock(h/24)
    if h%2==0: text('%02d'%h,.108 if h%6==0 else .084,'ink',ring24,.785,a,.019)
    else: bar(.07,.011,.012,'polish',ring24,(.785*math.cos(a),.785*math.sin(a),.02),(0,0,a),.003)
slot_m,slot_e=glow('slot'); a3=clock(15/24); bar(.10,.026,.016,slot_m,ring24,(.785*math.cos(a3),.785*math.sin(a3),.022),(0,0,a3),.004)   # three in the afternoon
# ---------- 2 check: an iris that only opens for a valid request
iris=group(); plate([circ(.65),circ(.425)],.03,.007,'steel',iris,(0,0,.010))
for i in range(18): a=i*math.tau/18; lathe([(0,.0),(.013,.0),(.013,.010),(.009,.014),(0,.014)],'polish',iris,(.61*math.cos(a),.61*math.sin(a),.025),k=20)
lathe([(.425,.024),(.430,.034),(.442,.034),(.447,.024)],'polish',iris)
NB=11; blades=[]                                                # blade shape and angles solved so it closes fully and folds fully away
for i in range(NB):
    a=i*math.tau/NB; pv=group(iris,(.55*math.cos(a),.55*math.sin(a),-.022)); pv.rotation_mode='XYZ'
    R0,wd,sw=.48,.22,1.3; pts=[]; K=28
    for j in range(K+1): u=j/K; q=sw*u; ww=wd*math.sin(math.pi*min(1,.14+u*.80))**.5; pts.append((q,R0+ww*.5,R0-ww*.5))
    P=[(R*math.cos(q)-R0,R*math.sin(q)) for q,R,_ in pts]+[(R*math.cos(q)-R0,R*math.sin(q)) for q,_,R in pts[::-1]]
    b=plate([P],.004,.0012,'blade',pv); b.rotation_euler=(.03,.02,0); blades.append((pv,a))
# ---------- 4 save: the date wheel, one day drops in
date=group(); g_=gear(1.0,124,.045,'dark',date,spokes=0,hole=.50); lathe([(.50,.022),(.51,.034),(.53,.034),(.54,.022)],'polish',date)
day_m,day_e=glow('day'); pegs=[]
for d in range(31):
    a=clock(d/31); text(str(d+1),.082,'ink',date,.70,a,.024); sel=d==21
    pegs.append(lathe([(0,.0),(.026,.0),(.026,.045),(.020,.055),(0,.055)],day_m if sel else 'polish',date,(.86*math.cos(a),.86*math.sin(a),.02),k=28))
peg=pegs[21]
# ---------- the train that turns it all
train=group(); plate([circ(.98),circ(.30)]+[[(.17*math.cos(t)+.66*math.cos(b),.17*math.sin(t)+.66*math.sin(b)) for t in [k*math.tau/48 for k in range(48)]] for b in(.6,2.7,4.8)],.03,.006,'bridge',train,(0,0,-.05))
def screw(g,x,y,z,r,a): lathe([(0,.0),(r,.0),(r,.010),(r*.86,.016),(0,.016)],'polish',g,(x,y,z),k=40); bar(r*1.75,r*.26,.006,'black',g,(x,y,z+.0145),(0,0,a),.001)
for k in range(9): a=k*math.tau/9+.2; screw(train,.89*math.cos(a),.89*math.sin(a),-.036,.036,k*1.3)
G=[]
def wheel(x,y,r,t,m,z,sp): g=group(train,(x,y,z)); gear(r,t,.030,m,g,spokes=sp,hole=.05 if x or y else .075); lathe([(0,.02),(.035,.02),(.035,.05),(.02,.06),(0,.06)],'polish',g,k=32) if (x or y) else None; G.append((g,1/t)); return g
wheel(0,0,.40,48,'brass',0,5)
for k,b in enumerate((.6,2.7,4.8)): D=.40+.25; wheel(D*math.cos(b),D*math.sin(b),.25,30,'steel' if k else 'brass',0,5)
# ---------- 5 alert: three bells, three hammers
bells=[]
for i,off in enumerate((-.62,0,.62)):
    a=math.pi/2-off; g=group(); g.rotation_mode='QUATERNION'; ax=Vector((math.cos(a),math.sin(a),0)); g.rotation_quaternion=ax.to_track_quat('Z','Y')
    dome=[(.33*math.cos(q),.27*math.sin(q)) for q in [j*math.pi/2/22 for j in range(23)]]; inn=[(.312*math.cos(q),.250*math.sin(q)) for q in [j*math.pi/2/22 for j in range(22,-1,-1)]]
    lathe([(.345,-.012),(.345,.004)]+dome+inn+[(.32,-.012)],'polish',g,(0,0,.22),k=120)
    lathe([(0,-.10),(.034,-.10),(.034,.20),(.022,.24),(.022,.50),(.05,.50),(.05,.53),(.03,.555),(0,.555)],'steel',g,k=40)
    m_,e_=glow('bell%d'%i); lathe([(.322,-.004),(.334,-.018),(.346,-.004),(.334,.004)],m_,g,(0,0,.21),k=120)
    ld=bpy.data.lights.new('bl','POINT'); ld.color=WARM; ld.shadow_soft_size=.08; lo=add(ld,None,g,(0,0,.14))
    bells.append((g,ax,e_,ld,dome))
# ---------- the booking: one warm point of light
req_m,req_e=glow('req'); req=group(); lathe([(0,.026)]+[(.026*math.sin(q),.026*math.cos(q)) for q in [j*math.pi/12 for j in range(1,12)]]+[(0,-.026)],req_m,req,k=24,closed=False)
rl=bpy.data.lights.new('rl','POINT'); rl.color=WARM; rl.shadow_soft_size=.03; add(rl,None,req)
# ---------- the bench: a clockmaker's desk at night. A hutch full of small drawers and other clocks, a window on the galaxy, a lamp, the appointment book.
import random; random.seed(11); HERE=os.path.dirname(os.path.abspath(__file__)); FZ=-1.252
def wood(name,a,b,sc,rough=.36,coat=.25):
    m=mat(name,a,rough,coat=coat); n=m.node_tree.nodes; l=m.node_tree.links; p=next(x for x in n if x.type=='BSDF_PRINCIPLED').inputs; g=n.new('ShaderNodeNewGeometry'); mp=n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=sc; t=n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=1; t.inputs['Detail'].default_value=12; t.inputs['Roughness'].default_value=.66; t.inputs['Distortion'].default_value=1.1
    r=n.new('ShaderNodeValToRGB'); e=r.color_ramp.elements; e[0].position=.30; e[1].position=.68; e[0].color=(*a,1); e[1].color=(*b,1); l.new(g.outputs['Position'],mp.inputs[0]); l.new(mp.outputs[0],t.inputs[0]); l.new(t.outputs[0],r.inputs[0]); l.new(r.outputs[0],p['Base Color'])
    k=n.new('ShaderNodeBump'); k.inputs['Strength'].default_value=.25; k.inputs['Distance'].default_value=.006; l.new(t.outputs[0],k.inputs['Height']); l.new(k.outputs[0],p['Normal']); q=n.new('ShaderNodeMapRange'); q.inputs['To Min'].default_value=rough*1.35; q.inputs['To Max'].default_value=rough*.7; l.new(t.outputs[0],q.inputs['Value']); l.new(q.outputs[0],p['Roughness']); return m
M['desk']=wood('desk',(.070,.030,.013),(.235,.112,.046),(.32,7.5,7.5),.30,.4); M['hut']=wood('hut',(.055,.024,.011),(.165,.078,.034),(.45,6,6)); M['hutv']=wood('hutv',(.050,.022,.010),(.150,.070,.030),(6,6,.45)); M['drw']=wood('drw',(.085,.036,.015),(.260,.125,.052),(.55,9,9),.32)
M['leather']=mat('leather',(.020,.050,.040),.52,coat=.15); grain(M['leather'],34,.5); M['tan']=mat('tan',(.24,.095,.035),.5,coat=.2); grain(M['tan'],40,.5)
M['paper']=mat('paper',(.74,.68,.56),.85); grain(M['paper'],60,.12); M['card']=mat('card',(.66,.60,.48),.8); M['inkd']=mat('inkd',(.025,.03,.07),.6); M['rule']=mat('rule',(.42,.44,.50),.8); M['red']=mat('red',(.62,.05,.02),.5)
M['cer']=mat('cer',(.030,.075,.12),.16,coat=.8); M['coffee']=mat('coffee',(.018,.007,.003),.08,coat=.5); M['face']=mat('face',(.78,.74,.64),.42,coat=.5); M['shade']=mat('shade',(.005,.14,.065),.10,coat=1); M['gold']=mat('gold',(.80,.52,.21),.20,1); M['wall']=mat('wall',(.030,.036,.050),.9)
lamp_m,lamp_e=glow('lampin'); cand=[]; BK=[mat('bk%d'%i,c,.55,coat=.12) for i,c in enumerate(((.16,.028,.020),(.020,.060,.085),(.030,.075,.045),(.21,.10,.03),(.055,.030,.075),(.045,.042,.040),(.30,.22,.13)))]
sc_=lambda *a,**k: lathe(*a,**k)
def B(x0,x1,y0,y1,z0,z1,m,g=None,bev=.012): return bar(x1-x0,y1-y0,z1-z0,m,g,((x0+x1)/2,(y0+y1)/2,(z0+z1)/2),(0,0,0),min(bev,min(x1-x0,y1-y0,z1-z0)*.3))
def word(s,size,m,loc,rot,g=None,al='CENTER',th=.002):
    cu=bpy.data.curves.new('t','FONT'); cu.body=s; cu.font=FONT; cu.size=size; cu.align_x=al; cu.align_y='CENTER'; cu.extrude=th; return add(cu,m,g,loc,rot)
for i in range(7): y=-9+i*2.05; B(-14,14,y,y+2.035,FZ-.3,FZ,'desk',bev=.02)
B(-3.5,3.3,-2.95,2.15,FZ,FZ+.028,'leather',bev=.012)
for y in(-2.80,2.0):
    for i in range(108): x=-3.36+i*.061; B(x,x+.036,y-.005,y+.005,FZ+.026,FZ+.031,'gold',bev=0.001)
for x in(-3.35,3.15):
    for i in range(78): y=-2.78+i*.061; B(x-.005,x+.005,y,y+.036,FZ+.026,FZ+.031,'gold',bev=.001)
for x,y in((-3.5,-2.95),(3.3,-2.95),(-3.5,2.15),(3.3,2.15)): B(x-.02,x+.02,y-.02,y+.02,FZ,FZ+.05,'gold'); 
# hutch: two rows of drawers, two rows of open shelves
HY=4.4; CW=2.05; X0=-8.2; NC=10; Z=[FZ,FZ+.95,FZ+1.90,FZ+4.35,FZ+6.9]
B(X0,X0+NC*CW,HY+1.5,HY+1.62,FZ,8,'hutv',bev=.01)
for z in Z: B(X0-.1,X0+NC*CW+.1,HY-.06,HY+1.55,z-.05,z+.05,'hut')
for i in range(NC+1): x=X0+i*CW; B(x-.05,x+.05,HY-.02,HY+1.55,FZ,Z[-1],'hutv')
LAB=['wheels','screws','springs','hands','glass','keys','dials','oil','pins','pivots','cases','straps','jewels','files','brushes','cloth','plates','bells','hooks','corks']
for i in range(NC):
    for j in(0,1):
        x0,x1=X0+i*CW+.075,X0+(i+1)*CW-.075; z0,z1=Z[j]+.075,Z[j+1]-.075; out=random.choice([0,0,0,0,.16]); y=HY-.05-out
        B(x0,x1,y,y+.6,z0,z1,'drw',bev=.03); B(x0+.10,x1-.10,y-.012,y+.01,z0+.10,z1-.10,'drw',bev=.012); xc,zc=(x0+x1)/2,(z0+z1)/2
        g=group(None,(xc,y-.01,zc-.16)); g.rotation_euler=(math.pi/2,0,0); lathe([(0,0),(.055,0),(.042,.03),(.030,.07),(.075,.12),(.082,.15),(.06,.18),(0,.185)],'gold',g,k=40)
        B(xc-.36,xc+.36,y-.024,y-.006,zc+.04,zc+.27,'gold',bev=.01); B(xc-.32,xc+.32,y-.030,y-.02,zc+.075,zc+.235,'card',bev=.002); word(LAB[i+NC*j],.125,'inkd',(xc,y-.031,zc+.155),(math.pi/2,0,0),th=.0008)
def books(x0,x1,z,hmax):
    x=x0
    while x<x1-.16:
        w=random.uniform(.13,.34); h=random.uniform(.68,1)*hmax; d=random.uniform(.8,1.1); y=HY+.18+random.uniform(0,.08)
        if x+w>x1: break
        m=random.choice(BK); B(x,x+w,y,y+d,z,z+h,m,bev=.025)
        for q in(.12,.20,.80,.88): B(x-.002,x+w+.002,y-.004,y+.02,z+h*q-.008,z+h*q+.008,'gold',bev=.002)
        x+=w+.008
PEND=[]
def wallclock(x,z,r,h12,mn,name=None,pend=0):
    g=group(None,(x,HY+.30,z)); g.rotation_euler=(math.pi/2,0,0)
    lathe([(0,-.3),(r*1.10,-.3),(r*1.16,-.1),(r*1.16,.06),(r*1.08,.12),(r*1.0,.10),(r*.98,.02),(0,.02)],random.choice(['gold','hutv','brass']),g,k=96); lathe([(0,.022),(r*.97,.022),(r*.97,.028),(0,.028)],'face',g,k=96)
    for h in range(60): a=math.pi/2-h*math.tau/60; big=h%5==0; bar(r*(.13 if big else .05),r*(.030 if big else .012),.006,'inkd',g,(r*(.84 if big else .88)*math.cos(a),r*(.84 if big else .88)*math.sin(a),.030),(0,0,a),.001)
    for fr,ln,w in((h12/12+mn/720,.52,.045),(mn/60,.76,.030)): a=math.pi/2-fr*math.tau; bar(r*ln,r*w,.008,'inkd',g,(r*ln*.42*math.cos(a),r*ln*.42*math.sin(a),.040+w*.2),(0,0,a),.002)
    lathe([(0,.03),(r*.05,.03),(r*.05,.06),(0,.065)],'gold',g,k=24); lathe([(0,.115),(r*.5,.11),(r*1.0,.085)],glass,g,k=64,closed=False)
    if name: B(x-.42,x+.42,HY-.075,HY-.055,z-r*1.16-.44,z-r*1.16-.22,'gold',bev=.01); word(name,.15,'inkd',(x,HY-.0765,z-r*1.16-.33),(math.pi/2,0,0),th=.0008)
    if pend:
        e=group(None,(x,HY+.30,z-r*.9)); L=pend; bar(.022,.012,L,'gold',e,(0,0,-L/2)); q=group(e,(0,0,-L)); q.rotation_euler=(math.pi/2,0,0); lathe([(0,-.03),(.15,-.02),(.185,0),(.15,.02),(0,.03)],'gold',q,k=48); PEND.append((e,len(PEND)))
row3=Z[2]+.05; row4=Z[3]+.05; cx=lambda i:X0+(i+.5)*CW
for i,(nm,h) in enumerate((('New York',2),('London',7),('Manila',3),('Tokyo',4))): wallclock(cx([1,3,6,8][i]),row3+1.42,.70,h,0,nm)      # one moment, four places
for i,(h,m_) in ((2,(10,9)),(5,(1,52)),(7,(8,21)),(0,(5,36))): wallclock(cx(i),row4+1.62,.62,h,m_,None,.95)
for i in(0,2,5,9): books(X0+i*CW+.12,X0+(i+1)*CW-(.12 if i%2 else .7),row3,1.75)
for i in(1,3,4,6,8,9): books(X0+i*CW+.12,X0+(i+1)*CW-(.12 if i%3 else .6),row4,1.9)
def jar(x,y,z,r,h):
    g=group(None,(x,y,z)); lathe([(0,0),(r,0),(r,h),(r*.82,h*1.12),(r*.82,h*1.2)],glass,g,k=48,closed=False); lathe([(0,h*1.2),(r*.9,h*1.2),(r*.9,h*1.36),(0,h*1.36)],'gold',g,k=48)
    for _ in range(26): rr=random.uniform(.05,.11); q=gear(rr,random.choice([12,16,20]),.018,random.choice(['brass','steel','gold']),g,(random.uniform(-1,1)*r*.5,random.uniform(-1,1)*r*.5,random.uniform(.05,h*.72)),spokes=0,hole=rr*.3); q.rotation_euler=(random.uniform(-1,1),random.uniform(-1,1),0)
for x in(cx(4)-.5,cx(4)+.15,cx(4)+.68,cx(7)-.45,cx(7)+.35): jar(x,HY+.55,row3,.25,.75)
# hourglass
g=group(None,(cx(2)+.68,HY+.45,row3)); lathe([(.02,.62),(.22,.95),(.23,1.18)],glass,g,k=48,closed=False); lathe([(.23,.06),(.22,.30),(.02,.62)],glass,g,k=48,closed=False); lathe([(0,.07),(.20,.07),(.12,.22),(0,.34)],'gold',g,k=48); [lathe([(0,z),(.29,z),(.29,z+.06),(0,z+.06)],'hut',g,k=48) for z in(0,1.18)]; [lathe([(0,.06),(.018,.06),(.018,1.18),(0,1.18)],'gold',g,(.25*math.cos(a),.25*math.sin(a),0),k=12) for a in(.5,2.6,4.7)]
# side wall with the window on the galaxy
SX=-8.25; WY0,WY1,WZ0,WZ1=-3.6,3.4,-.2,6.6
for y0,y1,z0,z1 in((-16,WY0,FZ-1,9),(WY1,6.2,FZ-1,9),(WY0,WY1,FZ-1,WZ0),(WY0,WY1,WZ1,9)): B(SX-.5,SX,y0,y1,z0,z1,'wall',bev=.01)
for i in range(5): y=WY0+(WY1-WY0)*i/4; w_=.13 if i in(0,2,4) else .06; B(SX-.22,SX+.03,y-w_/2,y+w_/2,WZ0,WZ1,'hutv')
for i in range(4): z=WZ0+(WZ1-WZ0)*i/3; w_=.14 if i in(0,3) else .06; B(SX-.22,SX+.03,WY0,WY1,z-w_/2,z+w_/2,'hut')
B(SX-.1,SX+.55,WY0-.2,WY1+.2,WZ0-.16,WZ0-.04,'hut')
gx=bpy.data.materials.new('gx'); gx.use_nodes=True; n=gx.node_tree.nodes; l=gx.node_tree.links; n.clear(); t=n.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(HERE+'/galaxy.webp'); gxe=n.new('ShaderNodeEmission'); o=n.new('ShaderNodeOutputMaterial'); l.new(t.outputs[0],gxe.inputs[0]); l.new(gxe.outputs[0],o.inputs[0]); GX=gxe.inputs[1]
me=bpy.data.meshes.new('gx'); me.from_pydata([(SX-3.4,-9,-5),(SX-3.4,13,-5),(SX-3.4,13,12),(SX-3.4,-9,12)],[],[(0,1,2,3)]); q=me.uv_layers.new(); q.data.foreach_set('uv',[0,0,1,0,1,1,0,1]); add(me,gx,None)
# banker's lamp
LX,LY=3.9,2.15; g=group(None,(LX,LY,FZ)); g.rotation_euler=(0,0,-.25); lathe([(0,0),(.62,0),(.62,.05),(.52,.10),(.20,.16),(.09,.26),(0,.26)],'gold',g,k=96); lathe([(0,.2),(.045,.2),(.045,1.0),(.08,1.04),(.08,1.12),(.045,1.16),(.045,2.35),(0,2.35)],'gold',g,k=40)
def trough(r,L_,m,g,z,th=.03):
    K=28; v=[];f=[]
    for s_,rr in((0,r),(1,r-th)):
        for i in range(K+1): a=math.pi*(.04+.92*i/K); v+=[(-L_/2,rr*math.cos(a)*1.05,z+rr*math.sin(a)*.8),(L_/2,rr*math.cos(a)*1.05,z+rr*math.sin(a)*.8)]
    q=2*(K+1); f=[(i*2,i*2+1,i*2+3,i*2+2) for i in range(K)]+[(q+i*2+2,q+i*2+3,q+i*2+1,q+i*2) for i in range(K)]+[(0,q,q+1,1),(2*K,2*K+1,q+2*K+1,q+2*K)]+[(i*2+b,(i+1)*2+b,q+(i+1)*2+b,q+i*2+b) for i in range(K) for b in(0,1)]
    me=bpy.data.meshes.new('tr'); me.from_pydata(v,[],f); [setattr(p_,'use_smooth',True) for p_ in me.polygons]; me.set_sharp_from_angle(angle=.6); return add(me,m,g)
trough(.50,1.9,'shade',g,2.22); [bar(.05,1.02,.05,'gold',g,(s*.96,0,2.25)) for s in(-1,1)]; tb=lathe([(0,-.62),(.07,-.62),(.07,.62),(0,.62)],lamp_m,g,(0,0,2.36),(0,math.pi/2,0),k=24)
lampL=bpy.data.lights.new('ll','AREA'); lampL.shape='RECTANGLE'; lampL.size=1.5; lampL.size_y=.5; lampL.color=(1,.70,.40); add(lampL,None,g,(0,0,2.14)).visible_camera=False
chain=[(.55,-.28,2.2-.045*i) for i in range(12)]; [lathe([(0,-.016),(.016,0),(0,.016)],'gold',g,p,k=10) for p in chain]
# the appointment book, open on the day, with a pen across it
g=group(None,(3.05,-1.75,FZ+.03)); g.rotation_euler=(0,0,.42); bar(2.75,1.85,.05,'tan',g,(0,0,.02),bev=.02)
for s in(-1,1):
    K=14; v=[(s*(1.29*i/K),y,.05+.10*math.sin(math.pi*min(1,(i/K)*.94+.06))**.6*(1-.45*i/K)) for i in range(K+1) for y in(-.85,.85)]; v+=[(x,y,.045) for x,y,_ in v]; q=2*(K+1); f=[(i*2,i*2+2,i*2+3,i*2+1) for i in range(K)]+[(i*2,q+i*2,q+i*2+2,i*2+2) for i in range(K)]+[(i*2+1,i*2+3,q+i*2+3,q+i*2+1) for i in range(K)]+[(2*K,q+2*K,q+2*K+1,2*K+1)]
    me=bpy.data.meshes.new('pg'); me.from_pydata(v,[],f); bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(me); bm.free(); [setattr(p_,'use_smooth',True) for p_ in me.polygons]; me.set_sharp_from_angle(angle=.7); add(me,'paper',g)
zf=lambda x:.05+.10*math.sin(math.pi*min(1,(abs(x)/1.29)*.94+.06))**.6*(1-.45*abs(x)/1.29)
def line(x0,x1,y,m,w=.006):
    K=10; v=[(x0+(x1-x0)*i/K,y+s*w/2,zf(x0+(x1-x0)*i/K)+.0025) for i in range(K+1) for s in(-1,1)]; me=bpy.data.meshes.new('ln'); me.from_pydata(v,[],[(i*2,i*2+2,i*2+3,i*2+1) for i in range(K)]); add(me,m,g)
for s in(-1,1):
    for i in range(9): line(s*.12,s*1.2,.60-i*.165,'rule')
for i,h in enumerate(('09:00','10:00','11:00','12:00','13:00','14:00','15:00','16:00')):
    for s in(-1,1):
        x=-1.16 if s<0 else .16; a=math.atan2(zf(x+.3)-zf(x),.3); word(h,.085,'inkd',(x+.12,.52-i*.165,zf(x+.12)+.005),(0,-a*.9,0),g,th=.0004)
        if (s,i) in((-1,1),(-1,4),(1,0),(1,3),(1,6)):
            q=random.uniform(.45,.68); xs=[x+.36+q*k/40 for k in range(41)]; cu=bpy.data.curves.new('sc','CURVE'); cu.dimensions='3D'; cu.bevel_depth=.0045; sp=cu.splines.new('POLY'); sp.points.add(40); [setattr(w_,'co',(a_,.515-i*.165+(.020*math.sin(k*2.3+i)+.012*math.sin(k*3.9+s*2)+.008*math.sin(k*.9+i*2))*(.25 if (k+i*3)%13<2 else 1),zf(a_)+.004,1)) for k,(w_,a_) in enumerate(zip(sp.points,xs))]; add(cu,'red' if (s,i)==(1,6) else 'inkd',g)
pn=group(g,(.62,-.30,.17)); pn.rotation_euler=(0,math.pi/2,.55); lathe([(0,-.78),(.006,-.76),(.030,-.62),(.045,-.55),(.052,-.2),(.055,.1),(.058,.12),(.060,.7),(.045,.76),(0,.78)],'black',pn,k=40); [lathe([(.055,z),(.063,z),(.063,z+.03),(.055,z+.03)],'gold',pn,k=40) for z in(-.52,.10,.68)]
# tools on a leather roll, loose parts, a cup
g=group(None,(-3.0,-1.55,FZ+.03)); g.rotation_euler=(0,0,.30); bar(1.5,1.9,.03,'tan',g,(0,0,.012),bev=.01)
for i in range(6):
    x=-.58+i*.225; L_=random.uniform(1.15,1.5); h=group(g,(x,-.1,.075)); h.rotation_euler=(math.pi/2,0,random.uniform(-.03,.03)); lathe([(0,-L_/2),(.016,-L_/2),(.016,0),(.048,.02),(.055,.10),(.050,L_*.34),(.062,L_*.36),(.062,L_*.42),(0,L_*.43)],'gold' if i%2 else 'steel',h,k=32); lathe([(.051,.12),(.060,.13),(.060,.20),(.051,.21)],random.choice(['red','cer','shade']),h,k=32)
bar(1.52,.16,.05,'tan',g,(0,.12,.10),bev=.02)
for i in range(46):
    a=random.uniform(0,6.28); r=random.uniform(1.5,3.0); x,y=r*math.cos(a),r*math.sin(a)*.95
    if y<-1.0 and abs(x)<1.35 or x>1.5 and y<-.6 or x<-2 and y<-.5: continue
    rr=random.uniform(.05,.17); q=gear(rr,random.choice([16,20,24,30]),.02,random.choice(['brass','steel','gold','brass']),None,(x,y,FZ+.04),spokes=4 if rr>.1 else 0,hole=rr*.22); q.rotation_euler=(0,0,a)
for i in range(30):
    a=random.uniform(0,6.28); r=random.uniform(1.4,2.7); g_=group(None,(r*math.cos(a),r*math.sin(a)*.95,FZ+.045))
    if g_.location.x>1.5 and g_.location.y<-.6: continue
    g_.rotation_euler=(math.pi/2,0,a*3); lathe([(0,0),(.022,0),(.022,.012),(.010,.014),(.010,.075),(0,.08)],'polish',g_,k=16)
g=group(None,(-2.35,.95,FZ+.03)); lathe([(0,0),(.52,.0),(.60,.05),(.58,.07),(.30,.035),(0,.035)],'cer',g,k=96); lathe([(0,.04),(.22,.04),(.30,.10),(.37,.32),(.385,.56),(.365,.56),(.345,.32),(.28,.12),(0,.09)],'cer',g,k=96); lathe([(0,.47),(.362,.47),(.362,.475),(0,.478)],'coffee',g,k=64)
h=bpy.data.curves.new('h','CURVE'); h.dimensions='3D'; h.bevel_depth=.035; sp=h.splines.new('NURBS'); P_=[(-.35,0,.46),(-.56,0,.50),(-.62,0,.32),(-.50,0,.17),(-.32,0,.18)]; sp.points.add(4); sp.use_endpoint_u=True; [setattr(w_,'co',(*p,1)) for w_,p in zip(sp.points,P_)]; add(h,'cer',g)
# a movement kept under a glass dome
g=group(None,(-4.6,1.75,FZ)); lathe([(0,0),(.85,0),(.85,.10),(.78,.16),(0,.16)],'hut',g,k=96); lathe([(.74,.16),(.74,1.15)]+[(.74*math.cos(a),1.15+.74*math.sin(a)) for a in [k*math.pi/2/16 for k in range(17)]],glass,g,k=96,closed=False); lathe([(0,1.89),(.05,1.89),(.09,1.98),(.05,2.06),(0,2.07)],'gold',g,k=32)
DG=[]
for z,r,t_,x in((.34,.46,40,0),(.62,.32,30,.12),(.86,.40,36,-.06),(1.10,.22,20,.05)): q=gear(r,t_,.05,'gold' if t_%4 else 'brass',g,(x,0,z),spokes=5); DG.append(q)
for a in(.4,2.5,4.6): lathe([(0,.16),(.03,.16),(.03,1.3),(0,1.3)],'gold',g,(.52*math.cos(a),.52*math.sin(a),0),k=16)
# ---------- room and lights
def area(loc,tgt,sx,sy,e,col=(1,1,1)):
    q=bpy.data.lights.new('a','AREA'); q.shape='RECTANGLE'; q.size=sx; q.size_y=sy; q.energy=e; q.color=col; o=bpy.data.objects.new('a',q); o.location=loc; o.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); o.visible_camera=False; C.objects.link(o); return q
LT=[(area((-4.5,-3.5,4.5),(0,0,0),3.6,1.6,1,(1,.86,.70)),190),(area((5.5,-2.5,2.6),(0,0,0),1.0,3.5,1,(1,.76,.50)),150),(area((0,1.5,5),(0,0,0),6,1.2,1,(1,.84,.64)),170),(area((-7.6,.2,3.2),(0,1,.2),5.5,5.5,1,(.50,.56,1)),420),(area((-1.5,-7.5,3.4),(0,3,0),4.4,.8,1,(1,.82,.60)),190)]
for q in(0,4): next(o for o in C.objects if o.data is LT[q][0]).visible_glossy=False
SH=[area((x,HY-.05,Z[-1]-.12),(x,HY+.7,Z[2]),3.6,.12,1,(1,.66,.34)) for x in(-6,-2,2,6,10)]+[area((x,HY-.05,Z[3]-.10),(x,HY+.7,Z[2]),3.6,.10,1,(1,.66,.34)) for x in(-6,-2,2,6,10)]
w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; nt=w.node_tree; bg=next(x for x in nt.nodes if x.type=='BACKGROUND'); bg.inputs[0].default_value=(1,1,1,1); lp=nt.nodes.new('ShaderNodeLightPath'); mr=nt.nodes.new('ShaderNodeMapRange'); nt.links.new(lp.outputs['Is Camera Ray'],mr.inputs['Value']); nt.links.new(mr.outputs[0],bg.inputs[1])
# Metal needs something to mirror: a studio with bright and dark bands, which the camera itself sees as black.
gm=nt.nodes.new('ShaderNodeNewGeometry'); sp=nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(gm.outputs['Incoming'],sp.inputs[0]); mp=nt.nodes.new('ShaderNodeMapRange'); mp.inputs['From Min'].default_value=1; mp.inputs['From Max'].default_value=-1; nt.links.new(sp.outputs[2],mp.inputs['Value'])
rp=nt.nodes.new('ShaderNodeValToRGB'); el=rp.color_ramp.elements; el[0].color=(.35,.35,.35,1); el[1].color=(1,1,1,1)
for q_,v in((.40,.55),(.47,.04),(.56,.06),(.60,1.5),(.72,1.5),(.76,.10),(.86,.15)): e_=el.new(q_); e_.color=(v,v,v,1)
nt.links.new(mp.outputs[0],rp.inputs[0]); mc=nt.nodes.new('ShaderNodeMixRGB'); nt.links.new(lp.outputs['Is Camera Ray'],mc.inputs[0]); nt.links.new(rp.outputs[0],mc.inputs[1]); mc.inputs[2].default_value=(1,1,1,1); nt.links.new(mc.outputs[0],bg.inputs[0])
# ---------- camera: angle round the clock, height, distance, and where it looks (along the axis, up)
cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); C.objects.link(co); S.camera=co; cam.clip_start=.01; cam.dof.use_dof=True; cam.sensor_fit='HORIZONTAL'
def path(keys,t):
    i=min(max(j for j in range(len(keys)) if keys[j][0]<=t+1e-9),len(keys)-2); t0,p1=keys[i]; t1,p2=keys[i+1]; k=(t-t0)/(t1-t0); p0=keys[i-1] if i else (t0-(t1-t0),p1); p3=keys[i+2] if i+2<len(keys) else (t1+(t1-t0),p2); o=[]
    for a in range(len(p1)):
        m1=(p2[a]-p0[1][a])/(t1-p0[0])*(t1-t0); m2=(p3[1][a]-p1[a])/(p3[0]-t0)*(t1-t0); k2=k*k;k3=k2*k; o.append((2*k3-3*k2+1)*p1[a]+(k3-2*k2+k)*m1+(-2*k3+3*k2)*p2[a]+(k3-k2)*m2)
    return o
#            t    az  el   dist  look x,  y,   z
CAM=[(0,(24,10,9.6,0,0,.12)),(.10,(12,5,5.0,0,0,.06)),(.19,(0,0,1.05,0,0,0)),(.26,(14,5,2.6,0,-.1,0)),(.42,(46,13,7.6,.05,-.12,-.04)),(.62,(57,14,7.5,0,-.02,-.04)),(.80,(34,8,7.2,0,0,0)),(1,(-20,5,7.4,0,0,-.02))]
if tall: CAM=[(0,(24,10,9.8,0,0,.12)),(.10,(12,5,5.6,0,0,.06)),(.19,(0,0,1.0,0,0,0)),(.26,(6,10,3.0,0,-.1,0)),(.42,(17,44,7.7,.05,-.15,-.50)),(.62,(26,42,7.5,.05,-.1,-.50)),(.80,(20,15,7.0,0,0,-.35)),(1,(-18,7,6.7,0,0,-.42))]
Z0=dict(bez=.245,hands=.165,dial=.12,iris=.045,date=-.06,train=-.17,case=0)                 # closed
Z1=dict(bez=2.15,hands=1.62,dial=1.08,iris=.46,date=-.18,train=-.80,case=-1.42)              # open
P=dict(bez=bez,hands=hands,dial=dial,iris=iris,date=date,train=train,case=case)
def z_of(k,t):
    order=list(Z0); i=order.index(k); up=ss(.20+.010*i,.40+.010*i,t); dn=ss(.60+.022*(6-i),.735+.022*(6-i)-.02*0,t); return Z0[k]+(Z1[k]-Z0[k])*up*(1-dn)
def setf(i):
    u=min(i,STORY-1)/(STORY-1); kk=2/1.75; t=min(1,u*kk if u<.75 else kk*.75+kk*(u-.75)-kk*(u-.75)**2/.5); c_=math.tau*(i-STORY)/LOOP; az,el,d,lx,ly,lz=path(CAM,t); az,el=math.radians(az+(1.1*(1-math.cos(c_)) if i>=STORY else 0)),math.radians(el+(.35*(1-math.cos(c_)) if i>=STORY else 0)); q=Vector((lx,ly,lz)); p=q+Vector((math.sin(az)*math.cos(el),-math.cos(az)*math.cos(el),math.sin(el)))*d
    co.location=p; co.rotation_euler=(q-p).to_track_quat('-Z','Y').to_euler(); cam.lens=52 if tall else 40; cam.dof.focus_distance=max(.4,d-.35 if t<.3 or t>.75 else d-.5); cam.dof.aperture_fstop=2.2
    for k,g in P.items(): g.location.z=z_of(k,t)
    up=[ss(.06,.14,t),ss(.045,.11,t),ss(.032,.09,t),ss(.10,.195,t),ss(.06,.14,t)]; room=ss(.032,.12,t); ink_e.default_value=1.1*ss(.04,.11,t)   # out of black: the edges catch light first, then the dial
    mr.inputs['To Min'].default_value=.17*room; mr.inputs['To Max'].default_value=.003*room
    for (ld,e),k in zip(LT,up): ld.energy=e*k
    for ld in SH: ld.energy=42*room*(1+.02*beat(i,2,ld.size_y*99))
    lampL.energy=170*room; lamp_e.default_value=14*room; GX.default_value=.5*room
    for e,q_ in PEND: e.rotation_euler=(0,.17*beat(i,2+q_%2,q_*1.3),0)
    for q_,g_ in enumerate(DG): g_.rotation_euler=(0,0,(-1)**q_*c_)
    # the booking travels front to back, then waits in the middle until the clock is whole
    s=ss(.34,.66,t); zf=3.6; z=zf+(-.9-zf)*s; z=z*(1-ss(.62,.80,t))+(-.05)*ss(.62,.80,t) if t>.62 else z; req.location=(0,0,z); on=ss(.26,.34,t); req.hide_render=on<=0
    req.scale=(max(on,.01),)*3; req_e.default_value=60*on; rl.energy=16*on*(1-.55*ss(.72,.84,t))
    zi=iris.location.z; op=ss(zi+.75,zi+.12,z) if t>.3 else 0; th=math.radians(52-52*op)
    for pv,a in blades: pv.rotation_euler=(0,0,a+math.pi*.0+th)
    turn=ss(.36,.56,t)-1; ring24.rotation_euler=(0,0,turn*math.tau*8/24); slot_e.default_value=7*ss(.46,.54,t)
    hh.rotation_euler=(0,0,-math.tau*(15/24-(1-ss(.10,.86,t))*9/24)); mh.rotation_euler=(0,0,(1-ss(.10,.86,t))*math.tau*4)
    pr=ss(.545,.585,t); peg.location.z=.02-.035*pr; day_e.default_value=9*pr; date.rotation_euler=(0,0,(1-ss(.30,.54,t))*math.tau*9/31)
    r=t*7+max(0,i-STORY+1)*math.tau/LOOP; G[0][0].rotation_euler=(0,0,r)
    for g,b in zip(G[1:],(.6,2.7,4.8)): g[0].rotation_euler=(0,0,-r*48/30+b*(1+48/30)+math.pi/30)
    lift=ss(.20,.38,t)*(1-ss(.70,.82,t))
    for k,(g,ax,e,ld,_) in enumerate(bells):
        q_=case.location.z; hit=.855+.045*k; v=max(0,(t-hit)*40); ring=math.sin(v*3)*math.exp(-v*.9)*.012 if v>0 else 0; g.location=ax*(1.20+.12*lift)+Vector((ring,0,-.10+q_)); lit=ss(hit,hit+.012,t)*(.45+.55*math.exp(-v*.5)); e.default_value=6*lit*(1+.12*beat(i,3,k)); ld.energy=5*lit
c=S.cycles; S.render.engine='CYCLES'; c.samples=SPP; c.use_adaptive_sampling=True; c.adaptive_threshold=.02; c.use_denoising=True; c.denoiser='OPENIMAGEDENOISE'; c.denoising_prefilter='ACCURATE'; c.denoising_quality='HIGH'; c.max_bounces=6; c.diffuse_bounces=2; c.glossy_bounces=4; c.transparent_max_bounces=8; c.sample_clamp_indirect=3; c.caustics_reflective=False; c.caustics_refractive=False; c.use_light_tree=True
S.render.use_persistent_data=True; S.render.resolution_x=W; S.render.resolution_y=H; S.view_settings.view_transform='AgX'; S.view_settings.look='AgX - Punchy'; S.render.image_settings.file_format='PNG'
S.view_settings.exposure=.55; print('objects',len(bpy.data.objects),flush=True)
if os.environ.get('CROP'): x0,x1,y0,y1=map(float,os.environ['CROP'].split(',')); S.render.use_border=S.render.use_crop_to_border=True; S.render.border_min_x,S.render.border_max_x,S.render.border_min_y,S.render.border_max_y=x0,x1,y0,y1
for i in (range(N) if FR==['all'] else map(int,FR)):
    setf(i); S.render.filepath=f'{OUT}/{i:04d}.png'; t0=time.time(); bpy.ops.render.render(write_still=True); print('FRAME',i,round(time.time()-t0,1),flush=True)
