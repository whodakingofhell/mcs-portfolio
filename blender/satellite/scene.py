# The satellite over the Philippines. One still with a clear background. usage: scene.py W H samples out.png
import bpy, sys, math, random
from mathutils import Vector
W,H,SPP,OUT=int(sys.argv[1]),int(sys.argv[2]),int(sys.argv[3]),sys.argv[4]; R=random.Random(4)
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene; C=S.collection
def mat(name,col,rough=.4,metal=0,crinkle=0,emit=0):
    m=bpy.data.materials.new(name); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links; p=next(x for x in n if x.type=='BSDF_PRINCIPLED')
    p.inputs['Base Color'].default_value=(*col,1); p.inputs['Roughness'].default_value=rough; p.inputs['Metallic'].default_value=metal
    if emit: p.inputs['Emission Color'].default_value=(*col,1); p.inputs['Emission Strength'].default_value=emit
    if crinkle:
        g=n.new('ShaderNodeNewGeometry'); v=n.new('ShaderNodeTexVoronoi'); v.inputs['Scale'].default_value=crinkle; t=n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=crinkle*.7; t.inputs['Detail'].default_value=6; l.new(g.outputs['Position'],t.inputs['Vector']); l.new(t.outputs['Color'],v.inputs['Vector'])
        b=n.new('ShaderNodeBump'); b.inputs['Strength'].default_value=.7; b.inputs['Distance'].default_value=.03; l.new(v.outputs['Distance'],b.inputs['Height']); l.new(b.outputs[0],p.inputs['Normal'])
    return m
gold=mat('foil',(.80,.50,.16),.24,1,9); silver=mat('silver',(.62,.64,.67),.28,1,14); cell=mat('cell',(.022,.050,.150),.20,.4); grid=mat('grid',(.55,.57,.60),.35,1); white=mat('white',(.78,.78,.76),.45); black=mat('black',(.02,.02,.022),.4); lamp=mat('lamp',(1,.86,.62),emit=12)
root=bpy.data.objects.new('root',None); C.objects.link(root)
def add(o): o.parent=root; return o
def box(c,d,m,bev=.012):
    import bmesh; bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1); bmesh.ops.scale(bm,vec=d,verts=bm.verts)
    if bev: bmesh.ops.bevel(bm,geom=bm.edges[:],offset=bev,segments=3,affect='EDGES')
    me=bpy.data.meshes.new('b'); bm.to_mesh(me); bm.free(); me.materials.append(m); o=bpy.data.objects.new('b',me); o.location=c; C.objects.link(o); return add(o)
def rod(a,b,r,m,r2=None):
    import bmesh; a,b=Vector(a),Vector(b); bm=bmesh.new(); bmesh.ops.create_cone(bm,cap_ends=True,segments=40,radius1=r,radius2=r if r2 is None else r2,depth=(b-a).length); me=bpy.data.meshes.new('r'); bm.to_mesh(me); bm.free(); me.materials.append(m); [setattr(f,'use_smooth',len(f.vertices)==4) for f in me.polygons]
    o=bpy.data.objects.new('r',me); o.location=(a+b)/2; o.rotation_mode='QUATERNION'; o.rotation_quaternion=(b-a).to_track_quat('Z','Y'); C.objects.link(o); return add(o)
box((0,0,0),(.92,.92,1.25),gold,.03); box((0,0,.66),(.98,.98,.07),silver,.01); box((0,0,-.66),(.98,.98,.07),silver,.01)
for a in(-1,1):
    for b in(-1,1): rod((a*.47,b*.47,-.66),(a*.47,b*.47,.66),.018,grid)
box((0,-.475,.18),(.42,.03,.34),black,.006); box((.22,-.48,-.34),(.24,.04,.20),white,.006); box((-.22,-.48,-.34),(.22,.04,.24),silver,.006)
for sd in(-1,1):                                                           # solar wings: 3 panels of 6 x 10 cells
    rod((sd*.46,0,0),(sd*.86,0,0),.035,grid); rod((sd*.86,0,-.5),(sd*.86,0,.5),.022,grid)
    for k in range(3):
        x=sd*(1.42+k*1.12); box((x,0,0),(1.08,.030,1.36),grid,.006); [rod((x-sd*.56,0,z),(x-sd*.52,0,z),.03,silver) for z in(-.4,.4)]
        for i in range(6):
            for j in range(8): o=box((x-.44+i*.176,-.019,-.578+j*.165),(.168,.008,.157),cell,0); o.rotation_euler=(R.uniform(-.012,.012),0,R.uniform(-.012,.012))
# dish, pointing down at the ground
import bmesh; bm=bmesh.new(); n=96; prof=[(r*.62/14,.32*(r/14)**2) for r in range(15)]; rings=[]
for r,z in prof[1:]: rings.append([bm.verts.new((r*math.cos(i*math.tau/n),r*math.sin(i*math.tau/n),z)) for i in range(n)])
c0=bm.verts.new((0,0,0)); [bm.faces.new((c0,rings[0][i],rings[0][(i+1)%n])) for i in range(n)]
for q in range(len(rings)-1): [bm.faces.new((rings[q][i],rings[q+1][i],rings[q+1][(i+1)%n],rings[q][(i+1)%n])) for i in range(n)]
me=bpy.data.meshes.new('dish'); bm.to_mesh(me); bm.free(); me.materials.append(white); [setattr(f,'use_smooth',True) for f in me.polygons]; d=bpy.data.objects.new('dish',me); C.objects.link(d); add(d); s=d.modifiers.new('s','SOLIDIFY'); s.thickness=.018; ax=Vector((-.38,-.42,-.82)).normalized(); d.location=Vector((0,-.05,-.86)); d.rotation_mode='QUATERNION'; d.rotation_quaternion=ax.to_track_quat('Z','Y')
f=d.location+ax*.52; rod(f-ax*.09,f,.075,silver,.045)
u=ax.orthogonal().normalized(); v=ax.cross(u)
for i in range(3): a=i*math.tau/3; e=d.location+ax*.30+(u*math.cos(a)+v*math.sin(a))*.58; rod(e,f,.010,grid)
rod((0,0,-.7),tuple(d.location),.06,silver); rod((.3,.3,.7),(.34,.34,1.45),.012,grid); rod((-.32,.2,.7),(-.32,.2,1.0),.05,white,.02); box((.33,-.33,.73),(.07,.07,.07),lamp,.01)
root.rotation_euler=(math.radians(14),math.radians(-20),math.radians(27))
def area(loc,a,b,e,col):
    q=bpy.data.lights.new('a','AREA'); q.shape='RECTANGLE'; q.size=a; q.size_y=b; q.energy=e; q.color=col; o=bpy.data.objects.new('a',q); o.location=loc; o.rotation_euler=(-Vector(loc)).to_track_quat('-Z','Y').to_euler(); C.objects.link(o)
sun=bpy.data.lights.new('s','SUN'); sun.energy=4.6; sun.angle=.01; so=bpy.data.objects.new('s',sun); so.rotation_euler=(-Vector((-5,-5,4.5))).to_track_quat('-Z','Y').to_euler(); C.objects.link(so)
area((-2,-3,-7),9,9,260,(.42,.62,1)); area((-7,-4,3),3,6,420,(1,.97,.92)); area((5,-7,5),7,1.2,260,(.85,.92,1))
w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; next(x for x in w.node_tree.nodes if x.type=='BACKGROUND').inputs[0].default_value=(.004,.006,.010,1)
cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); C.objects.link(co); S.camera=co; co.location=(0,-16,0); co.rotation_euler=(math.pi/2,0,0); cam.lens=63
S.render.engine='CYCLES'; c=S.cycles; c.samples=SPP; c.use_denoising=True; c.denoiser='OPENIMAGEDENOISE'; S.render.film_transparent=True; S.render.resolution_x=W; S.render.resolution_y=H; S.view_settings.view_transform='AgX'; S.view_settings.look='AgX - Medium High Contrast'; S.render.image_settings.file_format='PNG'; S.render.image_settings.color_mode='RGBA'; S.render.filepath=OUT; bpy.ops.render.render(write_still=True)
