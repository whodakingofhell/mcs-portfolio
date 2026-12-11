# Site hero backgrounds (half loop, eased, ping-ponged by encode.sh):
#   blender -b --python sites.py -- <skyland|playvault> <dark|light> <outdir>   env FS/FE, FRAMES(300), RX/RY, SAMPLES, STILL
import bpy, math, os, sys
sys.path.insert(0, '/mnt/project-files/3d/hero-reel')
from common import lin, bevel, add

site, theme, outdir = sys.argv[-3], sys.argv[-2], sys.argv[-1]
dark = theme == 'dark'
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
s.render.use_motion_blur = True; s.render.motion_blur_shutter = 0.35
w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True

def mat(name, hexc, rough=0.3, metal=0.0, coat=0.0, trans=0.0, ior=1.45):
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

def ease(obj, path, a, b):
    setattr(obj, path, a); obj.keyframe_insert(path, frame=1)
    setattr(obj, path, b); obj.keyframe_insert(path, frame=N)
    ad = obj.animation_data
    try: curves = ad.action.fcurves
    except AttributeError: curves = [fc for l in ad.action.layers for st in l.strips for cb in st.channelbags for fc in cb.fcurves]
    for fc in curves:
        for k in fc.keyframe_points: k.interpolation = 'SINE'; k.easing = 'EASE_IN_OUT'

def smooth(o):
    for p in o.data.polygons: p.use_smooth = True
    return o

def camera(a, b, target, lens=34, focus=None, f=5.6):
    bpy.ops.object.empty_add(location=target); t = bpy.context.active_object
    bpy.ops.object.camera_add(location=a); c = bpy.context.active_object; c.data.lens = lens
    k = c.constraints.new('TRACK_TO'); k.target = t; k.track_axis = 'TRACK_NEGATIVE_Z'; k.up_axis = 'UP_Y'
    if focus: c.data.dof.use_dof = True; c.data.dof.focus_object = focus; c.data.dof.aperture_fstop = f
    s.camera = c; ease(c, 'location', a, b)

if site == 'skyland':
    # Evergreen arched gallery, a brass key on an ivory plinth, floating plan panels and brass rings (12-11 colorway).
    wall_c = '#131C18' if dark else '#F0EEE7'
    w.node_tree.nodes['Background'].inputs[0].default_value = lin('#0C0A06' if dark else '#F9F7EF')
    w.node_tree.nodes['Background'].inputs[1].default_value = 0.3 if dark else 0.7
    wall = mat('wall', wall_c, 0.6); floor = mat('floor', '#0C0A06' if dark else '#DFDCD5', 0.25, 0, 0.4)
    gold = mat('gold', '#B28536', 0.2, 1.0); marble = mat('marble', '#F9F7EF', 0.22, 0, 0.5)
    navy = mat('navy', '#304A40', 0.35, 0, 0.6); glass = mat('glass', '#E6F1EB', 0.04, 0, 0, 1.0, 1.45)
    add('plane', floor, size=80, location=(0, 0, 0))
    back = add('plane', wall, size=80, location=(0, 9, 20)); back.rotation_euler = (math.radians(90), 0, 0)
    # colonnade of arches along the back wall
    for i, x in enumerate([-9, -4.5, 0, 4.5, 9]):
        bpy.ops.mesh.primitive_cylinder_add(radius=1.7, depth=0.25, location=(x, 8.7, 5.2), vertices=96, rotation=(math.radians(90), 0, 0))
        a = bpy.context.active_object; a.data.materials.append(mat(f'niche{i}', '#22322B' if dark else '#4D7F6A', 0.6))
        b = add('cube', a.data.materials[0], size=1, location=(x, 8.62, 2.6)); b.scale = (3.4, 0.25, 5.2)
        col = smooth(add('cylinder', gold, radius=0.12, depth=6.9, location=(x + 2.25, 8.4, 3.45), vertices=48))
    # stepped marble plinth
    p1 = add('cylinder', marble, radius=2.4, depth=0.5, location=(0, 0, 0.25), vertices=128); bevel(p1, 0.04)
    p2 = add('cylinder', navy, radius=1.8, depth=0.5, location=(0, 0, 0.75), vertices=128); bevel(p2, 0.04)
    p3 = add('cylinder', gold, radius=1.86, depth=0.05, location=(0, 0, 1.02), vertices=128)
    # the key: bow ring + shaft + bit
    key = bpy.data.objects.new('key', None); s.collection.objects.link(key); key.location = (0, 0, 2.6)
    bpy.ops.mesh.primitive_torus_add(location=(0, 0, 0.95), major_radius=0.62, minor_radius=0.13, rotation=(math.radians(90), 0, 0))
    bow = smooth(bpy.context.active_object); bow.data.materials.append(gold); bow.parent = key
    sh = smooth(add('cylinder', gold, radius=0.1, depth=2.2, location=(0, 0, -0.75), vertices=48)); sh.parent = key
    for z, wd in [(-1.6, 0.45), (-1.25, 0.32)]:
        bt = add('cube', gold, size=1, location=(0.22, 0, z)); bt.scale = (wd, 0.16, 0.22); bevel(bt, 0.02); bt.parent = key
    ease(key, 'rotation_euler', (0, 0, math.radians(-30)), (0, 0, math.radians(30)))
    ease(key, 'location', (0, 0, 2.5), (0, 0, 2.8))
    # floating plan panels (frosted glass with gold edge) and rings
    for i, (x, y, z, r) in enumerate([(-3.6, 1.2, 3.4, 18), (3.8, 0.8, 3.0, -14), (2.6, 2.6, 5.0, 8)]):
        pnl = add('cube', glass, size=1, location=(x, y, z)); pnl.scale = (1.5, 0.04, 1.0); pnl.rotation_euler = (0, 0, math.radians(r)); bevel(pnl, 0.02)
        ease(pnl, 'location', (x, y, z - 0.18), (x, y, z + 0.18))
    for i, (x, y, z, R) in enumerate([(-2.6, -1.6, 0.0, 0.7), (3.1, -1.2, 0.0, 0.5)]):
        bpy.ops.mesh.primitive_torus_add(location=(x, y, R), major_radius=R, minor_radius=0.07, rotation=(math.radians(90), 0, math.radians(30 * (i + 1))))
        smooth(bpy.context.active_object).data.materials.append(gold)
    sp = smooth(add('uv_sphere', marble, radius=0.55, location=(-3.9, -0.6, 0.55), segments=96, ring_count=48))
    sp2 = smooth(add('uv_sphere', navy, radius=0.32, location=(-3.1, -1.9, 0.32), segments=64, ring_count=32))
    area((-5, -7, 8), (math.radians(55), 0, math.radians(-38)), 9, 1500 if dark else 1100, '#FFF1D6')
    area((6, -3, 4), (math.radians(70), 0, math.radians(60)), 6, 600, '#CFA054')
    area((0, 5, 10), (math.radians(-30), 0, 0), 10, 500 if dark else 900, '#FFFFFF')
    sw = area((-6, -4, 3.6), (math.radians(80), 0, math.radians(-60)), 1.2, 450, '#EBDAC1')
    ease(sw, 'location', (-6, -4, 3.6), (6, -4, 3.6))
    camera((-4.0, -14.0, 3.0), (4.0, -12.4, 4.2), (0, 0, 2.4), 34, sh, 5.6)

else:
    # PlayVault: fanned disc cases on an ink plinth, discs drifting, orange accents.
    w.node_tree.nodes['Background'].inputs[0].default_value = lin('#130E0C' if dark else '#FCF5F3')
    w.node_tree.nodes['Background'].inputs[1].default_value = 0.3 if dark else 0.7
    wall = mat('wall', '#1E1815' if dark else '#F3ECEA', 0.6); floor = mat('floor', '#0E0E0D' if dark else '#ECE8E0', 0.28, 0, 0.4)
    ink = mat('ink', '#141413', 0.25, 0, 0.8); orange = mat('orange', '#E45C34', 0.2, 0, 0.9)
    paper = mat('paper', '#FCF5F3', 0.4); chrome = mat('chrome', '#D9D6CF', 0.06, 1.0)
    plast = mat('case', '#1C1C1B', 0.08, 0, 1.0, 0.0)
    add('plane', floor, size=80, location=(0, 0, 0))
    back = add('plane', wall, size=80, location=(0, 9, 20)); back.rotation_euler = (math.radians(90), 0, 0)
    # low horizontal orange strip on the wall, like a shelf light
    band = add('cube', orange, size=1, location=(0, 8.8, 2.4)); band.scale = (30, 0.1, 0.12)
    s.view_settings.look = 'AgX - Punchy'
    pl = add('cylinder', ink, radius=2.3, depth=0.9, location=(0, 0, 0.45), vertices=128); bevel(pl, 0.04)
    rim = add('cylinder', orange, radius=2.36, depth=0.05, location=(0, 0, 0.92), vertices=128)
    # fanned cases (thin boxes with paper insert edge)
    fan = bpy.data.objects.new('fan', None); s.collection.objects.link(fan); fan.location = (0, 0, 0.95)
    for i in range(5):
        a = math.radians(-24 + i * 12)
        c = add('cube', plast, size=1, location=(0, 0, 0)); c.scale = (1.35, 0.14, 1.7); bevel(c, 0.03)
        c.location = (math.sin(a) * 0.9, -0.15 * i, 0.85); c.rotation_euler = (0, a, 0); c.parent = fan
        ins = add('cube', paper if i % 2 else orange, size=1, location=c.location); ins.scale = (1.28, 0.145, 1.62); ins.rotation_euler = (0, a, 0); ins.parent = fan
    ease(fan, 'rotation_euler', (0, 0, math.radians(-18)), (0, 0, math.radians(18)))
    # discs drifting (chrome with a center hole look via ring)
    for i, (x, y, z) in enumerate([(-3.4, 0.6, 3.3), (3.3, 1.0, 3.8), (2.2, -0.8, 1.8)]):
        d = smooth(add('cylinder', chrome, radius=0.7, depth=0.03, location=(x, y, z), vertices=128))
        d.rotation_mode = 'ZYX'; w0 = math.radians(-22 + 14 * i)
        ease(d, 'rotation_euler', (math.radians(78), w0, 0), (math.radians(64), -w0, math.radians(120)))
        ease(d, 'location', (x, y, z - 0.2), (x, y, z + 0.2))
        hub = smooth(add('cylinder', ink, radius=0.18, depth=0.04, location=(x, y, z))); hub.parent = d; hub.location = (0, 0, 0); hub.rotation_euler = (0, 0, 0)
    smooth(add('uv_sphere', orange, radius=0.5, location=(-3.2, -1.6, 0.5), segments=96, ring_count=48))
    smooth(add('uv_sphere', paper, radius=0.28, location=(-2.4, -2.3, 0.28), segments=64, ring_count=32))
    for i in range(3):
        b = add('cube', ink if i % 2 else paper, size=1, location=(4.2 + i * 0.9, 1.0 + i * 0.5, 0.3 + i * 0.3)); b.scale = (0.85, 1.4, 0.6 + i * 0.6); bevel(b, 0.04)
    area((-5, -7, 8), (math.radians(55), 0, math.radians(-38)), 9, 1500 if dark else 1100, '#FFF3E6')
    area((6, -3, 4), (math.radians(70), 0, math.radians(60)), 6, 700, '#E45C34')
    area((0, 5, 10), (math.radians(-30), 0, 0), 10, 500 if dark else 900, '#FFFFFF')
    sw = area((-6, -4, 3.6), (math.radians(80), 0, math.radians(-60)), 1.2, 450, '#FFE2D6')
    ease(sw, 'location', (-6, -4, 3.6), (6, -4, 3.6))
    camera((-4.0, -13.6, 2.8), (4.0, -12.0, 4.0), (0, 0, 1.9), 34, pl, 5.6)

s.render.filepath = os.path.join(outdir, 'f####')
if os.environ.get('STILL'):
    s.frame_set(int(os.environ['STILL'])); s.render.filepath = os.path.join(outdir, f"{site}-{theme}-{os.environ['STILL']}.jpg")
    bpy.ops.render.render(write_still=True)
else:
    s.frame_start = int(os.environ.get('FS', '1')); s.frame_end = int(os.environ.get('FE', N))
    bpy.ops.render.render(animation=True)
