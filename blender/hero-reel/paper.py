import sys, os, math, bpy
sys.path.insert(0,'/tmp/hr'); from common import *
F=135
s=reset(F); s.render.film_transparent=False
w=s.world.node_tree.nodes['Background']; w.inputs[0].default_value=lin('#141416'); w.inputs[1].default_value=0.25
FD='/tmp/fonts/'
fonts={k:bpy.data.fonts.load(FD+v) for k,v in dict(b='instrument-sans-latin-700-normal.ttf',m='instrument-sans-latin-500-normal.ttf',r='instrument-sans-latin-400-normal.ttf',si='instrument-serif-latin-400-italic.ttf').items()}
fonts['mono']=bpy.data.fonts.load('/usr/share/fonts/truetype/jetbrains-mono/JetBrainsMono-Regular.ttf')

def dif(name,hexc,rough=0.7):
    m=bpy.data.materials.new(name); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value=lin(hexc); b.inputs['Roughness'].default_value=rough; return m
desk=dif('desk','#1B1B1E',0.55); paperm=dif('paper','#F3F1EA',0.8)
ink=dif('ink','#141413',0.5); cob=dif('cob','#1E40AF',0.5); mut=dif('mut','#77756F',0.6)
ech={c:dif('e'+c,h,0.5) for c,h in dict(c='#6B8AE0',m='#1E40AF',y='#C7D2FE').items()}

# desk
bpy.ops.mesh.primitive_plane_add(size=40,location=(0,0,0)); d=bpy.context.active_object; d.data.materials.append(desk)
# paper rig: hinge at top edge so the page can lift toward camera at the end
bpy.ops.object.empty_add(location=(0,1.485,0.002)); hinge=bpy.context.active_object
bpy.ops.object.empty_add(location=(0,-1.485,0)); pg=bpy.context.active_object; pg.parent=hinge
bpy.ops.mesh.primitive_plane_add(size=1,location=(0,0,0)); P=bpy.context.active_object; P.scale=(2.1,2.97,1); P.parent=pg
bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
P.data.materials.append(paperm)
md=P.modifiers.new('sub','SUBSURF'); md.subdivision_type='SIMPLE'; md.levels=5; md.render_levels=5
bend=P.modifiers.new('bend','SIMPLE_DEFORM'); bend.deform_method='BEND'; bend.deform_axis='X'; bend.angle=math.radians(4)
hinge.rotation_euler=(0,0,math.radians(-7))

def T(body,font,size,x,y,mat,align='LEFT',name=None,z=0.0015):
    bpy.ops.object.text_add(location=(x,y,z)); t=bpy.context.active_object
    t.data.body=body; t.data.font=fonts[font]; t.data.size=size; t.data.align_x=align; t.data.align_y='BOTTOM_BASELINE'
    t.data.materials.append(mat); t.parent=pg
    if name: t.name=name
    return t
X0=-0.88
T('MARK CHESTER SANTOS','b',0.085,X0,1.22,cob)
T('Automation, full-stack and UI design','r',0.06,X0,1.11,mut)
T('I build systems that take','b',0.19,X0,0.84,ink)
word=T('busywork','si',0.44,X0,0.38,ink,name='word',z=0.0025)
echoes=[T('busywork','si',0.44,X0,0.38,ech[c],name='echo_'+c,z=0.0018-i*0.0002) for i,c in enumerate('cmy')]
T('off your desk.','b',0.19,X0,0.08,ink)
# checklist
items=['AI automation','Full-stack web apps','UI design','Available for remote work']
box=dif('box','#141413',0.5)
checks=[]
for i,txt in enumerate(items):
    col=i%2; row=i//2; bx=X0+col*0.95; by=-0.22-row*0.17
    # outline box from 4 thin bars
    for (dx,dy,sx,sy) in ((0,0.045,0.09,0.008),(0,-0.045,0.09,0.008),(0.045,0,0.008,0.09),(-0.045,0,0.008,0.09)):
        add('cube',box,pg,size=1,location=(bx+0.045+dx,by+0.03+dy,0.0015),scale=(sx,sy,0.001))
    T(txt,'m',0.07,bx+0.13,by+0.005,ink)
    # check mark: two bars
    bpy.ops.object.empty_add(location=(bx+0.045,by+0.03,0.002)); ce=bpy.context.active_object; ce.parent=pg
    a=add('cube',cob,ce,size=1,location=(-0.02,-0.004,0),scale=(0.05,0.016,0.001),rotation=(0,0,math.radians(-45)))
    b=add('cube',cob,ce,size=1,location=(0.016,0.014,0),scale=(0.1,0.016,0.001),rotation=(0,0,math.radians(55)))
    checks.append(ce)
# body copy
body=['Workflows in n8n with AI agents that triage, book and follow up.','Next.js apps with real databases, alerts and dashboards.','Interfaces a busy person understands at a glance.']
for i,l in enumerate(body): T(l,'r',0.058,X0,-0.66-i*0.1,mut)
T('mcs-portfolio.vercel.app','mono',0.05,X0,-1.3,mut)
T('2026','mono',0.05,0.88,-1.3,mut,align='RIGHT')

# animation: checks pop in sequence
for i,ce in enumerate(checks):
    f0=34+i*12
    key(ce,'scale',1,(0,0,0)); key(ce,'scale',f0,(0,0,0)); key(ce,'scale',f0+4,(1.35,1.35,1)); key(ce,'scale',f0+8,(1,1,1))
# kinetic word: pop + colour echoes trail down then snap back, twice
key(word,'scale',1,(0.85,0.85,1)); key(word,'scale',8,(1.06,1.06,1)); key(word,'scale',14,(1,1,1))
for i,e in enumerate(echoes):
    off=-(i+1)*0.05
    for fr,dy in ((1,0),(10,off),(30,off*0.4),(42,0),(70,0),(78,off*1.3),(96,off*0.5),(108,0)):
        e.location.y=0.38+dy; e.location.x=X0+dy*0.15; e.keyframe_insert('location',frame=fr+i*2)
word.location.y=0.38
# lighting: sun through a moving window frame (gobo) for drifting shadows
bpy.ops.object.light_add(type='SUN',location=(0,0,10)); sun=bpy.context.active_object
sun.data.energy=4.2; sun.data.angle=math.radians(5); sun.rotation_euler=(math.radians(28),math.radians(-18),math.radians(30))
sun.data.color=(1,0.97,0.92)
key(sun.data,'color',1,(1.0,0.98,0.95)); key(sun.data,'color',60,(1.0,0.86,0.66)); key(sun.data,'color',100,(1.0,0.97,0.93))
bpy.ops.object.empty_add(location=(0,0,3.0)); gobo=bpy.context.active_object
gobo.rotation_euler=sun.rotation_euler.copy()
fr_m=dif('frame','#000000')
for x in (-3.2,-1.2,1.6):
    o=add('cube',fr_m,gobo,size=1,location=(x,0,0),scale=(0.18,9,0.05)); o.visible_camera=False
for y in (2.2,):
    o=add('cube',fr_m,gobo,size=1,location=(0,y,0),scale=(9,0.12,0.05)); o.visible_camera=False
# leaves blob shadow (a few spheres) for organic feel
for (x,y,r) in ((3.4,2.4,0.5),(3.9,1.8,0.35),(3.0,3.0,0.4)):
    o=add('uv_sphere',fr_m,gobo,radius=r,location=(x,y,0)); o.visible_camera=False
key(gobo,'location',1,(-0.6,0.2,3.0)); key(gobo,'location',F,(0.7,-0.3,3.0))
bpy.ops.object.light_add(type='AREA',location=(-3,-4,3)); fl=bpy.context.active_object; fl.data.energy=90; fl.data.size=6
fl.rotation_euler=(math.radians(55),0,math.radians(-35))
# camera: low perspective across the page, slow push; end: page lifts toward lens
cam,tgt=camera((0.6,-2.0,1.2),(0.0,0.5,0.0),30)
key(cam,'location',1,(0.75,-2.05,1.25)); key(cam,'location',112,(0.35,-1.7,1.05)); key(cam,'location',F,(0.2,-1.3,0.9))
key(tgt,'location',1,(-0.15,0.45,0)); key(tgt,'location',112,(-0.2,0.35,0)); key(tgt,'location',F,(0,0.8,0.6))
cam.data.dof.use_dof=True; cam.data.dof.focus_object=tgt; cam.data.dof.aperture_fstop=4.5
key(hinge,'rotation_euler',112,(0,0,math.radians(-7))); key(hinge,'rotation_euler',F,(math.radians(-70),0,math.radians(-8)))
key(bend,'angle',112,math.radians(4)); key(bend,'angle',F,math.radians(70))
mode=sys.argv[sys.argv.index('--')+1]; out=sys.argv[sys.argv.index('--')+2]
if mode=='still':
    for f in [int(x) for x in os.environ.get('FR','40').split(',')]:
        s.frame_set(f); s.render.filepath=f'{out}_{f:03d}.png'; bpy.ops.render.render(write_still=True)
else:
    s.frame_start=int(os.environ.get('FS','1')); s.frame_end=int(os.environ.get('FE',str(F)))
    s.render.filepath=out; bpy.ops.render.render(animation=True)
