import sys, os, math, random, bpy, bmesh, json
sys.path.insert(0,'/tmp/hr'); from common import *
from mathutils import Vector
random.seed(7)
F=315
s=reset(F); s.render.film_transparent=True
# sky gradient world
w=s.world; nt=w.node_tree; bg=nt.nodes['Background']
tc=nt.nodes.new('ShaderNodeTexCoord'); sep=nt.nodes.new('ShaderNodeSeparateXYZ'); ramp=nt.nodes.new('ShaderNodeValToRGB')
nt.links.new(tc.outputs['Generated'],sep.inputs[0]); nt.links.new(sep.outputs['Z'],ramp.inputs['Fac'])
ramp.color_ramp.elements[0].position=0.0; ramp.color_ramp.elements[0].color=lin('#DDE4F5')
ramp.color_ramp.elements[1].position=0.32; ramp.color_ramp.elements[1].color=lin('#1E40AF')
nt.links.new(ramp.outputs[0],bg.inputs[0]); bg.inputs[1].default_value=1.0
# free-3d-pipeline: studio HDRI lighting (Poly Haven, CC0) when available
if os.path.exists('/tmp/hdri/studio.hdr'):
    _env=nt.nodes.new('ShaderNodeTexEnvironment'); _env.image=bpy.data.images.load('/tmp/hdri/studio.hdr')
    nt.links.new(_env.outputs[0], bg.inputs[0]); bg.inputs[1].default_value=1.1

def dif(name,hexc,rough=0.7,coat=0.0):
    m=bpy.data.materials.new(name); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value=lin(hexc); b.inputs['Roughness'].default_value=rough
    try: b.inputs['Coat Weight'].default_value=coat; b.inputs['Coat Roughness'].default_value=0.04
    except KeyError: pass
    return m
cloudm=dif('cloud','#FFFFFF',0.85)
try:
    b=cloudm.node_tree.nodes['Principled BSDF']; b.inputs['Subsurface Weight'].default_value=0.15; b.inputs['Subsurface Radius'].default_value=(0.6,0.6,0.7)
except KeyError: pass

def cloud(cx,cy,cz,size=1.0,n=9,flat=True,parent=None):
    bpy.ops.object.empty_add(location=(cx,cy,cz)); e=bpy.context.active_object
    if parent: e.parent=parent
    for i in range(n):
        r=size*random.uniform(0.45,0.9); x=random.uniform(-1.6,1.6)*size; y=random.uniform(-0.7,0.7)*size
        z=r*0.35*random.uniform(0.6,1.2)
        o=add('uv_sphere',cloudm,e,radius=r,location=(x,y,z),segments=48,ring_count=24); bpy.ops.object.shade_smooth()
        o.scale=(1,1,0.8)
    return e

lights(1500,2.2)
bpy.ops.object.light_add(type='SUN'); sun=bpy.context.active_object; sun.data.energy=2.6; sun.data.angle=math.radians(3)
sun.rotation_euler=(math.radians(40),math.radians(10),math.radians(35))

# ---------- paper plane ----------
def plane_mesh():
    me=bpy.data.meshes.new('plane'); bm=bmesh.new()
    V=[(0.9,0,0.0),(-0.6,0,-0.18),(-0.6,0.62,0.06),(-0.6,-0.62,0.06),(-0.6,0.05,0.0),(-0.6,-0.05,0.0)]
    v=[bm.verts.new(p) for p in V]
    bm.faces.new((v[0],v[2],v[4])); bm.faces.new((v[0],v[4],v[1])); bm.faces.new((v[0],v[1],v[5])); bm.faces.new((v[0],v[5],v[3]))
    bm.to_mesh(me); bm.free()
    o=bpy.data.objects.new('plane',me); bpy.context.collection.objects.link(o)
    sd=o.modifiers.new('solid','SOLIDIFY'); sd.thickness=0.008
    o.data.materials.append(dif('paperp','#F7F5EF',0.75)); return o
pl=plane_mesh()

# ---------- A: house island at origin ----------
wall=clay('wall','#EEF1F8',0.25,0.6); trim=clay('trim','#9CB3E6',0.2,0.8); deep=clay('deep','#1E40AF',0.18,0.9)
lawn=clay('lawn','#BFD7A8',0.5,0.2); pathm=clay('path','#F4F1EA',0.35,0.3)
glass=dif('glass','#1A2A55',0.03,1.0); holo=emit('holo','#1E40AF',5)
bpy.ops.object.empty_add(location=(0,0,0)); H=bpy.context.active_object
def prism(w,d,h,loc,mt,parent):
    me=bpy.data.meshes.new('pr'); bm=bmesh.new()
    x=w/2; y=d/2
    P=[(-x,-y,0),(x,-y,0),(x,y,0),(-x,y,0),(-x,0,h),(x,0,h)]
    v=[bm.verts.new(p) for p in P]
    for f in ((0,1,2,3),(0,1,5,4),(3,2,5,4),(0,4,3),(1,2,5)): bm.faces.new([v[i] for i in f])
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(me); bm.free()
    o=bpy.data.objects.new('roof',me); bpy.context.collection.objects.link(o); o.location=loc; o.parent=parent
    o.data.materials.append(mt); bevel(o,0.03,3); return o
lot=add('cube',lawn,H,size=1,location=(0,0,0.09),scale=(7.0,5.6,0.18)); bevel(lot,0.1,5)
add('cube',pathm,H,size=1,location=(1.9,-1.9,0.19),scale=(1.5,1.8,0.04))
add('cube',pathm,H,size=1,location=(-1.15,-2.1,0.19),scale=(0.6,1.4,0.04))
gf=add('cube',wall,H,size=1,location=(-0.3,0.4,0.95),scale=(3.4,2.6,1.5)); bevel(gf,0.05)
uf=add('cube',wall,H,size=1,location=(-0.75,0.4,2.35),scale=(2.5,2.6,1.3)); bevel(uf,0.05)
prism(2.8,3.0,1.0,(-0.75,0.4,3.0),deep,H)
gar=add('cube',wall,H,size=1,location=(1.9,0.15,0.85),scale=(1.6,2.1,1.3)); bevel(gar,0.05)
add('cube',trim,H,size=1,location=(1.9,0.15,1.54),scale=(1.75,2.25,0.1))
add('cube',trim,H,size=1,location=(0.15,0.4,1.75),scale=(2.6,2.75,0.1))
def window(x,z,w_,h_,y=-0.92):
    add('cube',trim,H,size=1,location=(x,y-0.02,z),scale=(w_+0.12,0.08,h_+0.12))
    add('cube',glass,H,size=1,location=(x,y-0.06,z),scale=(w_,0.04,h_))
    add('cube',trim,H,size=1,location=(x,y-0.09,z),scale=(0.04,0.03,h_))
window(-1.35,2.35,0.75,0.8); window(-0.2,2.35,0.75,0.8); window(0.55,0.95,1.1,0.95)
add('cube',deep,H,size=1,location=(-1.15,-0.95,0.82),scale=(0.62,0.08,1.24))
add('uv_sphere',pathm,H,radius=0.04,location=(-0.92,-1.01,0.82))
add('cube',trim,H,size=1,location=(-1.15,-1.15,1.56),scale=(0.95,0.5,0.06))
add('cube',pathm,H,size=1,location=(1.9,-0.96,0.75),scale=(1.3,0.06,1.05))
for i in range(4): add('cube',trim,H,size=1,location=(1.9,-1.0,0.35+i*0.26),scale=(1.3,0.02,0.02))
leaf=clay('leaf','#8FBF7A',0.4,0.4)
for (x,y,r) in ((-3.0,-1.6,0.45),(-2.9,1.8,0.6),(3.0,1.9,0.5)):
    add('cylinder',trim,H,radius=0.06,depth=0.6,location=(x,y,0.48))
    add('ico_sphere',leaf,H,radius=r,subdivisions=3,location=(x,y,0.8+r*0.8)); bpy.ops.object.shade_smooth()
# cloud under the lot
for (x,y,sz) in ((0,0,1.9),(-2.4,0.6,1.3),(2.6,-0.4,1.4)):
    c=cloud(x,y,-1.55,sz,10,parent=H)
H.scale=(0.8,0.8,0.8)
ring=add('torus',holo,H,major_radius=4.4,minor_radius=0.015,location=(0,0,0.2),major_segments=160,minor_segments=8)
ring.visible_shadow=False
key(ring,'location',18,(0,0,0.2)); key(ring,'location',60,(0,0,4.2)); key(ring,'scale',17,(0,0,0)); key(ring,'scale',18,(1,1,1)); key(ring,'scale',60,(0.55,0.55,1)); key(ring,'scale',61,(0,0,0))
key(H,'rotation_euler',1,(0,0,math.radians(-40))); key(H,'rotation_euler',105,(0,0,math.radians(8)))
# background clouds
for i in range(14):
    cloud(random.uniform(-30,60),random.uniform(14,40),random.uniform(-4,3),random.uniform(1.2,2.6),8)
for i in range(8):
    cloud(random.uniform(-20,50),random.uniform(-30,-14),random.uniform(-7,-4),random.uniform(1.2,2.2),7)

# ---------- B: icon tiles on a cloud deck at x=30 ----------
BX=30
deck=add('cylinder',dif('deck','#F7F8FB',0.6),None,radius=6,depth=0.4,location=(BX,0,-0.2),vertices=128); bevel(deck,0.15,6)
for (x,y,sz) in ((BX-5.5,2,1.6),(BX+5.5,1.5,1.6),(BX,4.5,1.8),(BX-3,-4.5,1.2),(BX+3.5,-4.2,1.2)):
    cloud(x,y,-1.9,sz,10)
import addon_utils; addon_utils.enable('io_curve_svg')
ICON='/tmp/si/package/icons/'
# Tools Mark has used on his projects (confirmed by him 2026-12-10). Logo if simple-icons has it, else a text tile.
# Two tiles are site visuals (lens switch, workflow nodes), not brands.
tools=[('Claude','claude','#D97757'),('Gemini','googlegemini','#8E75B2'),('ChatGPT',None,'#10A37F'),('OpenCode','opencode','#1B1B1B'),
       ('Z.ai',None,'#2D5BFF'),('n8n','n8n','#EA4B71'),('GitHub','github','#24292F'),('Vercel','vercel','#111111'),
       ('Figma','figma','#F24E1E'),('Blender','blender','#E87D0D'),('Supabase','supabase','#3ECF8E'),('Hugging Face','huggingface','#FFB000'),
       ('Neon','neon','#00C79A'),('Postgres','postgresql','#336791'),('Prisma','prisma','#2D3748'),('Python','python','#3776AB'),
       ('Next.js','nextdotjs','#000000'),('TypeScript','typescript','#3178C6'),('Make','make','#6D00CC'),('Zapier','zapier','#FF4F00'),
       ('Hermes',None,'#4B5563'),('Flow',None,'#4285F4'),('Grok',None,'#141413'),('@lens',None,'#1E40AF'),('@nodes',None,'#FAF9F6')]
white=dif('glyph','#FFFFFF',0.3,0.6)
FB=bpy.data.fonts.load('/tmp/fonts/instrument-sans-latin-700-normal.ttf') if os.path.exists('/tmp/fonts/instrument-sans-latin-700-normal.ttf') else None
tiles=[]
def glyph(slug,parent):
    m=bpy.data.materials.new('g'+slug); m.use_nodes=True; nt=m.node_tree
    bsdf=nt.nodes['Principled BSDF']; bsdf.inputs['Base Color'].default_value=(1,1,1,1); bsdf.inputs['Roughness'].default_value=0.3
    tex=nt.nodes.new('ShaderNodeTexImage'); tex.image=bpy.data.images.load('/tmp/hr/glyph/'+slug+'.png')
    nt.links.new(tex.outputs['Alpha'],bsdf.inputs['Alpha'])
    try: m.surface_render_method='DITHERED'
    except Exception: pass
    bpy.ops.mesh.primitive_plane_add(size=0.62,location=(0,0,0.153)); g=bpy.context.active_object
    g.data.materials.append(m); g.parent=parent; return g
for i,(name,slug,hexc) in enumerate(tools):
    bpy.ops.object.empty_add(location=(0,0,0)); e=bpy.context.active_object; e.name='tile_'+name
    t=add('cube',clay('t'+name,hexc,0.15,1.0),e,size=1,location=(0,0,0),scale=(1,1,0.3)); bevel(t,0.18,8)
    if slug and not os.path.exists('/tmp/hr/glyph/'+slug+'.png'): slug=None
    if name=='@lens':
        pill=add('cube',white,e,size=1,location=(0,0,0.16),scale=(0.58,0.26,0.04)); bevel(pill,0.12,6)
        add('uv_sphere',clay('knob','#1E40AF',0.15,1.0),e,radius=0.1,location=(0.15,0,0.21))
    elif name=='@nodes':
        nm=clay('node','#1E40AF',0.15,1.0)
        for k in (-1,0,1): add('uv_sphere',nm,e,radius=0.09,location=(k*0.24,k*-0.1,0.2))
        for k in (-0.5,0.5):
            r=add('cylinder',nm,e,radius=0.025,depth=0.26,location=(k*0.24,k*-0.1,0.2)); r.rotation_euler=(0,math.radians(90),math.atan2(-0.1,0.24))
    elif slug: glyph(slug,e)
    else:
        bpy.ops.object.text_add(location=(0,0,0.155)); tx=bpy.context.active_object; tx.data.body=name; tx.data.font=FB or tx.data.font
        tx.data.size=0.2 if len(name)>6 else (0.27 if len(name)>4 else 0.36); tx.data.align_x='CENTER'; tx.data.align_y='CENTER'; tx.data.extrude=0.01
        tx.data.materials.append(white); tx.parent=e
    tiles.append(e)
# landing layout: 5 rows of 5, tiles a bit smaller so they all fit the deck
for i,e in enumerate(tiles):
    col=i%5; row=i//5
    e.scale=(0.82,0.82,0.82)
    tx=BX-2.7+col*1.35+(0.25 if row%2 else -0.25); ty=2.6-row*1.25; rz=math.radians(random.uniform(-14,14))
    t0=112+i*3+random.randint(0,2)
    h0=9+random.uniform(0,3)
    spin=(math.radians(random.uniform(-120,120)),math.radians(random.uniform(-90,90)),rz+math.radians(random.uniform(-90,90)))
    seq=[(t0-26,h0,spin,0.0),(t0,0.15,(0,0,rz),1),(t0+7,1.0,(math.radians(random.uniform(-12,12)),math.radians(random.uniform(-12,12)),rz),2),
         (t0+14,0.15,(0,0,rz),1),(t0+19,0.35,(0,0,rz),2),(t0+24,0.15,(0,0,rz),1)]
    for fr,z,rot,kind in seq:
        e.location=(tx,ty,z); e.keyframe_insert('location',frame=fr)
        e.rotation_euler=rot; e.keyframe_insert('rotation_euler',frame=fr)
    # squash on impacts
    for fr,sc in ((t0-1,(0.82,0.82,0.82)),(t0,(0.92,0.92,0.57)),(t0+3,(0.79,0.79,0.89)),(t0+6,(0.82,0.82,0.82))):
        e.scale=sc; e.keyframe_insert('scale',frame=fr)
    # hide before the drop (keep out of view): start high
    e.location=(tx,ty,h0+20); e.keyframe_insert('location',frame=1); e.location=(tx,ty,h0); e.keyframe_insert('location',frame=t0-26)

# ---------- C: 3D logo at x=60 ----------
CX=60
bpy.ops.object.empty_add(location=(CX,0,2.2)); L=bpy.context.active_object
inkm=clay('inkm','#141413',0.12,1.0); off=dif('offw','#FAF9F6',0.25,0.8); cobm=clay('cobm','#1E40AF',0.1,1.0)
tile=add('cube',inkm,L,size=1,location=(0,0,0),scale=(3.2,0.7,3.2)); bevel(tile,0.55,10)
pts=[(15,46),(15,18),(28,35),(41,18),(41,46)]
P3=[Vector(((x-32)/20.0,-0.42,(32-y)/20.0)) for x,y in pts]
R=0.15
for a,b in zip(P3,P3[1:]):
    mid=(a+b)/2; d=b-a
    c=add('cylinder',off,L,radius=R,depth=d.length,location=mid,vertices=48)
    c.rotation_mode='QUATERNION'; c.rotation_quaternion=Vector((0,0,1)).rotation_difference(d.normalized())
    bpy.ops.object.shade_smooth()
for p in P3:
    add('uv_sphere',off,L,radius=R,location=p,segments=48,ring_count=24); bpy.ops.object.shade_smooth()
dot=add('uv_sphere',cobm,L,radius=0.24,location=((51-32)/20.0,-0.5,(32-44)/20.0),segments=64,ring_count=32)
for (x,y,sz) in ((CX,1.5,2.2),(CX-3.5,0.5,1.6),(CX+3.5,0.8,1.6)): cloud(x,y,-1.2,sz,10)
# whip-spin entrance (reference move)
key(L,'rotation_euler',206,(0,0,math.radians(-300))); key(L,'rotation_euler',236,(0,0,math.radians(10))); key(L,'rotation_euler',250,(0,0,0))
key(L,'rotation_euler',F,(0,0,math.radians(-8)))
key(L,'scale',206,(0.3,0.3,0.3)); key(L,'scale',232,(1.06,1.06,1.06)); key(L,'scale',244,(1,1,1))
key(L,'location',206,(CX,0,4.5)); key(L,'location',236,(CX,0,2.2)); key(L,'location',F,(CX,0,2.35))

# ---------- plane flight (all segments) ----------
fl=[(1,(-9,-6,3.5),0),(40,(-1,-5.5,4.2),10),(100,(10,-4,4.8),0),
    (140,(BX-8,9,9),-8),(200,(BX+8,9,9),8),
    (226,(CX-7,-4.0,3.0),0),(262,(CX,-1.6,2.3),0),(300,(CX+9,1.5,3.5),12)]
for fr,loc,roll in fl:
    pl.location=loc; pl.keyframe_insert('location',frame=fr)
pathc=pl.constraints.new('DAMPED_TRACK')
# orient along velocity approximately: keyframe rotation from neighbours
for i,(fr,loc,roll) in enumerate(fl):
    a=Vector(fl[max(i-1,0)][1]); b=Vector(fl[min(i+1,len(fl)-1)][1]); d=(b-a).normalized()
    yaw=math.atan2(d.y,d.x); pitch=-math.asin(max(-1,min(1,d.z)))
    pl.rotation_euler=(math.radians(roll),pitch,yaw); pl.keyframe_insert('rotation_euler',frame=fr)
pl.constraints.remove(pathc)
pl.scale=(0.9,0.9,0.9)

# ---------- cameras with cuts ----------
def mkcam(name,lens=40):
    bpy.ops.object.empty_add(); t=bpy.context.active_object; t.name=name+'_t'
    bpy.ops.object.camera_add(); c=bpy.context.active_object; c.name=name; c.data.lens=lens
    k=c.constraints.new('TRACK_TO'); k.target=t; k.track_axis='TRACK_NEGATIVE_Z'; k.up_axis='UP_Y'; return c,t
cA,tA=mkcam('camA',38)
key(cA,'location',1,(-7,-12,5.5)); key(tA,'location',1,(-3,-2,2.5))
key(cA,'location',40,(-2,-12.5,6.0)); key(tA,'location',40,(0,0,1.4))
key(cA,'location',105,(4.5,-11.5,6.4)); key(tA,'location',105,(0.5,0,1.2))
cB,tB=mkcam('camB',30)
key(cB,'location',106,(BX-0.8,-9.4,6.6)); key(tB,'location',106,(BX+0.2,0.1,0.2))
key(cB,'location',205,(BX+0.8,-8.6,6.0)); key(tB,'location',205,(BX+0.2,0.1,0.1))
cC,tC=mkcam('camC',45)
key(cC,'location',206,(CX-1.5,-11,3.4)); key(tC,'location',206,(CX,0,2.3))
key(cC,'location',F,(CX+0.6,-9.6,3.0)); key(tC,'location',F,(CX,0,2.2))
for c in (cA,cB,cC): c.data.dof.use_dof=False
for fr,c in ((1,cA),(106,cB),(206,cC)):
    m=s.timeline_markers.new('cut%d'%fr,frame=fr); m.camera=c
s.camera=cA

pts={'roof':(-0.75,0.0,3.6),'windows':(-0.2,-0.95,2.35),'door':(-1.15,-1.0,1.1),'garage':(1.9,-1.0,1.0),'lot':(-2.9,-2.6,0.2)}
mode=sys.argv[sys.argv.index('--')+1]; out=sys.argv[sys.argv.index('--')+2]
if mode=='proj':
    # house anchors move with H's transform: evaluate in world space each frame
    from bpy_extras.object_utils import world_to_camera_view
    W=s.render.resolution_x; Hh=s.render.resolution_y; res={}
    for f in range(1,106):
        s.frame_set(f); M=H.matrix_world; d={}
        for n,p in pts.items():
            v=world_to_camera_view(s,cA,M@Vector(p)); d[n]=[v.x*W,(1-v.y)*Hh,v.z]
        res[f]=d
    json.dump(res,open(out,'w'))
elif mode=='still':
    for f in [int(x) for x in os.environ.get('FR','40').split(',')]:
        s.frame_set(f); s.render.filepath=f'{out}_{f:03d}.png'; bpy.ops.render.render(write_still=True)
else:
    s.frame_start=int(os.environ.get('FS','1')); s.frame_end=int(os.environ.get('FE',str(F)))
    s.render.filepath=out; bpy.ops.render.render(animation=True)
