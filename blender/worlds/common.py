# Shared parts for the three small worlds: BGround, Point of sale and Citadel.
import bpy, bmesh, sys, os, math, random, time
from mathutils import Vector, Matrix
W,H,SPP,OUT=int(sys.argv[1]),int(sys.argv[2]),int(sys.argv[3]),sys.argv[4]; FR=sys.argv[5:]; tall=W<H
N=int(os.environ.get('N','150')); HERE=os.path.dirname(os.path.abspath(__file__))
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene; C=S.collection
clamp=lambda x:min(1,max(0,x))
def ss(a,b,x): x=clamp((x-a)/(b-a)); return x*x*(3-2*x)
def lerp(a,b,k): return a+(b-a)*k
def bsdf(m): return next(x for x in m.node_tree.nodes if x.type=='BSDF_PRINCIPLED')
def mat(name,col,rough=.5,metal=0,emit=0,coat=0,bump=0,depth=.004,vary=0,obj=False):
    """bump: grain size, vary: how much the colour changes with the grain."""
    m=bpy.data.materials.new(name); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links; p=bsdf(m).inputs
    p['Base Color'].default_value=(*col,1); p['Roughness'].default_value=rough; p['Metallic'].default_value=metal; p['Coat Weight'].default_value=coat; p['Coat Roughness'].default_value=.08
    if emit: p['Emission Color'].default_value=(*col,1); p['Emission Strength'].default_value=emit
    if bump:
        t=n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=bump; t.inputs['Detail'].default_value=10; t.inputs['Roughness'].default_value=.62
        if obj: g=n.new('ShaderNodeTexCoord'); l.new(g.outputs['Object'],t.inputs['Vector'])
        else: g=n.new('ShaderNodeNewGeometry'); l.new(g.outputs['Position'],t.inputs['Vector'])
        r=n.new('ShaderNodeMapRange'); r.inputs['From Min'].default_value=.3; r.inputs['From Max'].default_value=.7; r.inputs['To Min'].default_value=rough*.7; r.inputs['To Max'].default_value=min(1,rough*1.4); l.new(t.outputs[0],r.inputs['Value']); l.new(r.outputs[0],p['Roughness'])
        b=n.new('ShaderNodeBump'); b.inputs['Strength'].default_value=.6; b.inputs['Distance'].default_value=depth; l.new(t.outputs[0],b.inputs['Height']); l.new(b.outputs[0],p['Normal'])
        if vary:
            q=n.new('ShaderNodeValToRGB'); e=q.color_ramp.elements; e[0].position=.32; e[1].position=.70; e[0].color=(*[c*(1-vary) for c in col],1); e[1].color=(*[min(1,c*(1+vary)) for c in col],1); l.new(t.outputs[0],q.inputs[0]); l.new(q.outputs[0],p['Base Color'])
    return m
def wood(name,a,b,sc,rough=.36):
    m=mat(name,a,rough,coat=.3); n=m.node_tree.nodes; l=m.node_tree.links; p=bsdf(m).inputs; g=n.new('ShaderNodeNewGeometry'); mp=n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=sc; t=n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=1; t.inputs['Detail'].default_value=10; t.inputs['Distortion'].default_value=.7
    r=n.new('ShaderNodeValToRGB'); e=r.color_ramp.elements; e[0].position=.3; e[1].position=.7; e[0].color=(*a,1); e[1].color=(*b,1); l.new(g.outputs['Position'],mp.inputs[0]); l.new(mp.outputs[0],t.inputs[0]); l.new(t.outputs[0],r.inputs[0]); l.new(r.outputs[0],p['Base Color'])
    k=n.new('ShaderNodeBump'); k.inputs['Strength'].default_value=.12; k.inputs['Distance'].default_value=.003; l.new(t.outputs[0],k.inputs['Height']); l.new(k.outputs[0],p['Normal']); return m
def put(me,loc=(0,0,0),rot=(0,0,0),parent=None,smooth=False):
    o=bpy.data.objects.new(me.name,me); o.location=loc; o.rotation_euler=rot; C.objects.link(o); o.parent=parent
    if smooth: [setattr(f,'use_smooth',True) for f in me.polygons]
    return o
def empty(loc=(0,0,0),rot=(0,0,0),parent=None): o=bpy.data.objects.new('e',None); o.location=loc; o.rotation_euler=rot; o.parent=parent; C.objects.link(o); return o
def finish(bm,m,name='m'):
    me=bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); [me.materials.append(x) for x in (m if isinstance(m,(list,tuple)) else [m])]; return me
def cube(d,m,bev=0,seg=3):
    bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1); bmesh.ops.scale(bm,vec=d,verts=bm.verts)
    if bev: bmesh.ops.bevel(bm,geom=bm.edges[:],offset=bev,segments=seg,affect='EDGES',profile=.6)
    return finish(bm,m)
def cyl(r,d,m,r2=None,v=64,bev=0,caps=True):
    bm=bmesh.new(); bmesh.ops.create_cone(bm,cap_ends=caps,segments=v,radius1=r,radius2=r if r2 is None else r2,depth=d)
    if bev: bmesh.ops.bevel(bm,geom=[e for e in bm.edges if abs(e.verts[0].co.z-e.verts[1].co.z)<1e-6],offset=bev,segments=3,affect='EDGES')
    return finish(bm,m)
def lathe(pts,m,v=96):
    """Turns a line of (radius, height) points into a round body."""
    vs=[(r*math.cos(i*math.tau/v),r*math.sin(i*math.tau/v),z) for r,z in pts for i in range(v)]; n=len(pts)
    fs=[(j*v+i,j*v+(i+1)%v,(j+1)*v+(i+1)%v,(j+1)*v+i) for j in range(n-1) for i in range(v)]; me=bpy.data.meshes.new('l'); me.from_pydata(vs,[],fs); me.materials.append(m); me.polygons.foreach_set('use_smooth',[True]*len(fs)); return me
def text(s,size,m,loc,rot=(math.pi/2,0,0),parent=None,ext=.001,align='CENTER',font='sign'):
    f=os.path.join(HERE,font+'.ttf'); t=bpy.data.curves.new('t','FONT'); t.body=s; t.size=size; t.extrude=ext; t.align_x=align; t.align_y='CENTER'; t.font=bpy.data.fonts.load(f,check_existing=True); t.materials.append(m); o=bpy.data.objects.new('t',t); o.location=loc; o.rotation_euler=rot; o.parent=parent; C.objects.link(o); return o
def light(kind,loc,to,e,col=(1,1,1),size=.1,size_y=None,spot=None):
    q=bpy.data.lights.new(kind,kind); q.energy=e; q.color=col
    if kind=='AREA': q.shape='RECTANGLE'; q.size=size; q.size_y=size_y or size
    elif kind=='SUN': q.angle=size
    else: q.shadow_soft_size=size
    if spot: q.spot_size=math.radians(spot); q.spot_blend=.7
    o=bpy.data.objects.new(kind,q); o.location=loc; o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); o.visible_camera=False; o.visible_glossy=kind not in('AREA','POINT') and kind!='SUN'; C.objects.link(o); return o
def world(col,k):
    w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; b=next(x for x in w.node_tree.nodes if x.type=='BACKGROUND'); b.inputs[0].default_value=(*col,1); b.inputs[1].default_value=k; return w
cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); C.objects.link(co); S.camera=co; cam.clip_start=.01; cam.dof.use_dof=True; cam.sensor_fit='HORIZONTAL'
def look(p,q,lens,focus=None,f=8,shift=(0,0)):
    co.location=p; co.rotation_euler=(Vector(q)-Vector(p)).to_track_quat('-Z','Y').to_euler(); cam.lens=lens; cam.shift_x,cam.shift_y=shift; cam.dof.focus_distance=focus or (Vector(q)-Vector(p)).length; cam.dof.aperture_fstop=f
def run(setf,exposure=0,bounces=5,volume=0):
    S.render.engine='CYCLES'; c=S.cycles; c.samples=SPP; c.use_adaptive_sampling=True; c.adaptive_threshold=.02; c.use_denoising=True; c.denoising_input_passes='RGB_ALBEDO_NORMAL'; c.denoising_prefilter='ACCURATE'; c.denoiser='OPENIMAGEDENOISE'; c.max_bounces=bounces; c.diffuse_bounces=3; c.glossy_bounces=3; c.transmission_bounces=bounces; c.volume_bounces=volume; c.sample_clamp_indirect=3; c.caustics_reflective=c.caustics_refractive=False; c.use_light_tree=True
    S.render.use_persistent_data=True; S.render.resolution_x=W; S.render.resolution_y=H; S.view_settings.view_transform='AgX'; S.view_settings.look='AgX - Medium High Contrast'; S.view_settings.exposure=exposure; S.render.image_settings.file_format='PNG'; print('objects',len(bpy.data.objects),flush=True)
    for i in (range(N) if FR==['all'] else map(int,FR)): setf(i,i/(N-1)); S.render.filepath=f'{OUT}/{i:04d}.png'; t0=time.time(); bpy.ops.render.render(write_still=True); print('FRAME',i,round(time.time()-t0,1),flush=True)
