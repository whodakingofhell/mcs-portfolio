import bpy, math, os, json
from mathutils import Vector

def lin(h):
    h=h.lstrip('#'); c=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    return tuple(((x/12.92) if x<=0.04045 else ((x+0.055)/1.055)**2.4) for x in c)+(1,)

def reset(frames, fps=30):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s=bpy.context.scene
    s.render.engine='CYCLES'; s.cycles.device='CPU'
    s.cycles.samples=int(os.environ.get('SAMPLES','24')); s.cycles.use_denoising=True
    s.cycles.use_adaptive_sampling=True; s.cycles.max_bounces=6
    s.render.film_transparent=True
    s.render.resolution_x=int(os.environ.get('RX','1920')); s.render.resolution_y=int(os.environ.get('RY','1080'))
    s.render.resolution_percentage=int(os.environ.get('PCT','100'))
    s.render.image_settings.file_format='PNG'; s.render.image_settings.color_mode='RGBA'
    s.view_settings.view_transform='AgX'; s.view_settings.look='AgX - Medium High Contrast'
    s.frame_start=1; s.frame_end=frames; s.render.fps=fps
    s.render.use_motion_blur=True; s.render.motion_blur_shutter=0.5
    w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True
    w.node_tree.nodes['Background'].inputs[0].default_value=(1,1,1,1); w.node_tree.nodes['Background'].inputs[1].default_value=0.5
    return s

def clay(name, hexc, rough=0.18, coat=0.8, hue_shift=None):
    """Glossy clay like the reference. hue_shift: list of (frame, hue) keyframes on a Hue/Sat node."""
    m=bpy.data.materials.new(name); m.use_nodes=True
    nt=m.node_tree; b=nt.nodes['Principled BSDF']
    b.inputs['Roughness'].default_value=rough
    try:
        b.inputs['Coat Weight'].default_value=coat; b.inputs['Coat Roughness'].default_value=0.05
    except KeyError: pass
    rgb=nt.nodes.new('ShaderNodeRGB'); rgb.outputs[0].default_value=lin(hexc)
    hs=nt.nodes.new('ShaderNodeHueSaturation'); hs.inputs['Hue'].default_value=0.5
    nt.links.new(rgb.outputs[0], hs.inputs['Color']); nt.links.new(hs.outputs[0], b.inputs['Base Color'])
    if hue_shift:
        for fr,h in hue_shift:
            hs.inputs['Hue'].default_value=h; hs.inputs['Hue'].keyframe_insert('default_value',frame=fr)
    return m

def emit(name, hexc, strength=4):
    m=bpy.data.materials.new(name); m.use_nodes=True; nt=m.node_tree
    for n in list(nt.nodes):
        if n.type!='OUTPUT_MATERIAL': nt.nodes.remove(n)
    e=nt.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value=lin(hexc); e.inputs[1].default_value=strength
    nt.links.new(e.outputs[0], nt.nodes['Material Output'].inputs[0]); return m

def bevel(o,w=0.04,seg=4):
    md=o.modifiers.new('bv','BEVEL'); md.width=w; md.segments=seg; md.limit_method='ANGLE'
    for p in o.data.polygons: p.use_smooth=True
    try:
        o.data.set_sharp_from_angle(angle=math.radians(35))
    except Exception: pass

def add(prim, mt, parent=None, **kw):
    getattr(bpy.ops.mesh, 'primitive_'+prim+'_add')(**kw)
    o=bpy.context.active_object
    if mt: o.data.materials.append(mt)
    if parent: o.parent=parent
    return o

def lights(key=900, scale=1.0):
    def L(loc,e,size,rot):
        bpy.ops.object.light_add(type='AREA',location=tuple(v*scale for v in loc)); l=bpy.context.active_object
        l.data.energy=e*scale*scale; l.data.size=size*scale; l.rotation_euler=tuple(math.radians(r) for r in rot); return l
    L((3.5,-3,5),key,4,(45,0,50)); L((-4,-2,3),key*0.3,5,(60,0,-60)); L((0,4,4),key*0.45,3,(-50,0,180))

def floor(z=0.0):
    bpy.ops.mesh.primitive_plane_add(size=80,location=(0,0,z)); f=bpy.context.active_object; f.is_shadow_catcher=True; return f

def camera(loc, target, lens=50):
    bpy.ops.object.empty_add(location=target); t=bpy.context.active_object; t.name='camtarget'
    bpy.ops.object.camera_add(location=loc); c=bpy.context.active_object; c.data.lens=lens
    k=c.constraints.new('TRACK_TO'); k.target=t; k.track_axis='TRACK_NEGATIVE_Z'; k.up_axis='UP_Y'
    bpy.context.scene.camera=c; return c,t

def key(obj, path, frame, value, interp='BEZIER'):
    setattr(obj, path, value); obj.keyframe_insert(path, frame=frame)

def set_interp(obj, kind='BEZIER', easing='AUTO'):
    ad=obj.animation_data
    if not ad or not ad.action: return
    act=ad.action
    curves=[]
    if hasattr(act,'fcurves'): curves=list(act.fcurves)
    else:
        for layer in act.layers:
            for strip in layer.strips:
                for cb in strip.channelbags: curves+=list(cb.fcurves)
    for fc in curves:
        for kp in fc.keyframe_points: kp.interpolation=kind; kp.easing=easing

def project(points, out_json):
    """Write per-frame 2D pixel positions of named 3D points (for 2D callouts)."""
    from bpy_extras.object_utils import world_to_camera_view
    s=bpy.context.scene; W=s.render.resolution_x; H=s.render.resolution_y; res={}
    for f in range(s.frame_start, s.frame_end+1):
        s.frame_set(f); d={}
        for name,p in points.items():
            v=world_to_camera_view(s, s.camera, Vector(p)); d[name]=[v.x*W,(1-v.y)*H,v.z]
        res[f]=d
    json.dump(res, open(out_json,'w'))
