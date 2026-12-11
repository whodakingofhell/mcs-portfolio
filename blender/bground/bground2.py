# v2 (60 fps, softer light, more motion): python bground2.py <dark|light> <outdir>   env FS/FE = frame range chunk
# Renders HALF a loop (frames 1..N, eased); the encoder plays it forward then reversed for a seamless loop.
import bpy, math, os, sys
sys.path.insert(0, '/mnt/project-files/3d/hero-reel')
from common import lin, bevel, add
from mathutils import Vector

theme, outdir = sys.argv[-2], sys.argv[-1]
N = int(os.environ.get('FRAMES', '300'))
bpy.ops.wm.read_factory_settings(use_empty=True)
s = bpy.context.scene
s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'
s.cycles.samples = int(os.environ.get('SAMPLES', '24')); s.cycles.use_denoising = True
s.cycles.use_adaptive_sampling = True; s.cycles.max_bounces = 6
s.render.resolution_x = int(os.environ.get('RX', '1920')); s.render.resolution_y = int(os.environ.get('RY', '1080'))
s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'
s.render.image_settings.file_format = 'JPEG'; s.render.image_settings.quality = 92
s.frame_start = 1; s.frame_end = N; s.render.fps = 60
w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True
dark = theme == 'dark'

def principled(name, hexc, rough=0.3, metal=0.0, coat=0.0, trans=0.0, ior=1.45):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = lin(hexc); b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = 0.04
    b.inputs['Transmission Weight'].default_value = trans; b.inputs['IOR'].default_value = ior
    return m

def area(loc, rot, size, power, hexc='#FFFFFF'):
    bpy.ops.object.light_add(type='AREA', location=loc, rotation=rot)
    l = bpy.context.active_object; l.data.size = size; l.data.energy = power; l.data.color = lin(hexc)[:3]; l.visible_camera = False
    return l

def ease_keys(obj, path, a, b):
    setattr(obj, path, a); obj.keyframe_insert(path, frame=1)
    setattr(obj, path, b); obj.keyframe_insert(path, frame=N)
    ad = obj.animation_data
    if ad and ad.action:
        try:
            curves = ad.action.fcurves
        except AttributeError:
            curves = [fc for layer in ad.action.layers for strip in layer.strips for cb in strip.channelbags for fc in cb.fcurves]
        for fc in curves:
            for k in fc.keyframe_points:
                k.interpolation = 'SINE'; k.easing = 'EASE_IN_OUT'

wall_c, floor_c = ('#121214', '#0E0E10') if dark else ('#D9D5CB', '#CFCABE')
w.node_tree.nodes['Background'].inputs[0].default_value = lin('#101012' if dark else '#F6F4EF')
w.node_tree.nodes['Background'].inputs[1].default_value = 0.25 if dark else 0.45
if not dark:
    s.view_settings.exposure = -0.45; s.view_settings.look = 'AgX - Medium High Contrast'
ink = principled('wall', wall_c, 0.55)
flo = principled('floor', floor_c, 0.35, 0.0, 0.3)
cobalt = principled('cobalt', '#1E40AF', 0.12, 0.0, 1.0)
chrome = principled('chrome', '#7B9CFF' if dark else '#AFC2FF', 0.08, 1.0)
ivory = principled('ivory', '#EDE8DD' if dark else '#FAF8F3', 0.35, 0.0, 0.6)
stone = principled('stone', '#26262A' if dark else '#B9B2A3', 0.6)
glass = principled('glass', '#9DB4FF', 0.03, 0.0, 0.0, 1.0, 1.5)

add('plane', flo, size=60, location=(0, 0, 0))
wall = add('plane', ink, size=60, location=(0, 7, 12)); wall.rotation_euler = (math.radians(90), 0, 0)
# a tall arch niche in the wall behind the mark
nm = principled('niche', '#18181C' if dark else '#CEC8BB', 0.6)
bpy.ops.mesh.primitive_cylinder_add(radius=2.6, depth=0.2, location=(0, 6.56, 5.2), vertices=96, rotation=(math.radians(90), 0, 0))
niche = bpy.context.active_object; niche.data.materials.append(nm)
nb = add('cube', nm, size=1, location=(0, 6.5, 2.6)); nb.scale = (5.2, 0.2, 5.2)

p = add('cylinder', stone, radius=2.0, depth=1.0, location=(0, 0, 0.5), vertices=96); bevel(p, 0.05)
p2 = add('cylinder', ivory, radius=2.12, depth=0.08, location=(0, 0, 1.04), vertices=96); bevel(p2, 0.02)
bpy.ops.object.text_add(location=(0, 0, 1.08)); t = bpy.context.active_object
t.data.body = 'M.'; t.data.align_x = 'CENTER'; t.data.extrude = 0.42; t.data.bevel_depth = 0.04; t.data.bevel_resolution = 6
t.data.size = 2.4; t.rotation_euler = (math.radians(90), 0, 0); t.data.materials.append(cobalt)
ease_keys(t, 'rotation_euler', (math.radians(90), 0, math.radians(-20)), (math.radians(90), 0, math.radians(20)))

# stepped ivory blocks (a nod to the staircase wipe) on the right
for i in range(4):
    b = add('cube', ivory if i % 2 == 0 else stone, size=1, location=(4.4 + i * 0.95, 1.2 + i * 0.6, 0.35 + i * 0.35))
    b.scale = (0.9, 1.6, 0.7 + i * 0.7); bevel(b, 0.04)
add('uv_sphere', ivory, radius=0.85, location=(-3.6, -1.4, 0.85), segments=96, ring_count=48)
sm = add('uv_sphere', cobalt, radius=0.4, location=(-2.5, -2.2, 0.4), segments=64, ring_count=32)
ease_keys(sm, 'location', (-2.8, -2.3, 0.4), (-2.2, -2.1, 0.4))
bpy.ops.mesh.primitive_torus_add(location=(2.9, -1.4, 0), major_radius=0.6, minor_radius=0.12, rotation=(math.radians(90), 0, math.radians(25)))
a = bpy.context.active_object; a.data.materials.append(chrome)
ease_keys(a, 'rotation_euler', (math.radians(90), 0, math.radians(5)), (math.radians(90), 0, math.radians(55)))
for poly in a.data.polygons: poly.use_smooth = True
col = add('cylinder', chrome, radius=0.28, depth=5.0, location=(-5.4, 2.4, 2.5), vertices=64)
for poly in col.data.polygons: poly.use_smooth = True
# floating pieces that drift
g = add('ico_sphere', glass, radius=0.65, location=(2.6, -0.4, 3.4), subdivisions=5); g.scale = (1.2, 0.9, 1.0)
ease_keys(g, 'location', (2.6, -0.4, 3.2), (2.4, -0.5, 3.75))
ease_keys(g, 'rotation_euler', (0.4, 0.2, 0.3), (0.7, 0.1, 1.4))
f2 = add('uv_sphere', ivory, radius=0.32, location=(-2.2, 0.8, 3.6), segments=48, ring_count=24)
ease_keys(f2, 'location', (-2.2, 0.8, 3.9), (-2.0, 0.9, 3.4))
pill = add('uv_sphere', cobalt, radius=0.42, location=(3.6, 2.6, 4.6), segments=64, ring_count=32); pill.scale = (1, 1, 1.8)
ease_keys(pill, 'rotation_euler', (0.3, 0.5, 0), (-0.2, 0.9, 0.4))

area((-5, -6, 7), (math.radians(55), 0, math.radians(-40)), 9, 1400 if dark else 1350, '#FFF3E6')
area((6, -3, 4), (math.radians(70), 0, math.radians(60)), 6, 700, '#7B9CFF')
area((0, 4, 9), (math.radians(-30), 0, 0), 10, 650 if dark else 600, '#FFFFFF')
sweep = area((-6, -4, 3.5), (math.radians(80), 0, math.radians(-60)), 1.2, 450, '#DCE4FB')
ease_keys(sweep, 'location', (-6, -4, 3.5), (6, -4, 3.5))
ease_keys(sweep, 'rotation_euler', (math.radians(80), 0, math.radians(-60)), (math.radians(80), 0, math.radians(60)))

bpy.ops.object.empty_add(location=(0, 0, 2.0)); tgt = bpy.context.active_object
bpy.ops.object.camera_add(location=(0, -13, 3.4)); c = bpy.context.active_object; c.data.lens = 32
k = c.constraints.new('TRACK_TO'); k.target = tgt; k.track_axis = 'TRACK_NEGATIVE_Z'; k.up_axis = 'UP_Y'
c.data.dof.use_dof = True; c.data.dof.focus_object = t; c.data.dof.aperture_fstop = 5.6
s.camera = c
# slow arc dolly: left to right, a touch closer
ease_keys(c, 'location', (-4.2, -13.6, 2.8), (4.2, -12.0, 4.0))

s.render.filepath = os.path.join(outdir, 'f####')
s.render.use_motion_blur = True; s.render.motion_blur_shutter = 0.35
if os.environ.get('STILL'):
    s.frame_set(int(os.environ['STILL'])); s.render.filepath = os.path.join(outdir, f"still-{theme}-{os.environ['STILL']}.jpg")
    bpy.ops.render.render(write_still=True)
else:
    s.frame_start = int(os.environ.get('FS', os.environ.get('RESUME', '1')))
    s.frame_end = int(os.environ.get('FE', N))
    bpy.ops.render.render(animation=True)
