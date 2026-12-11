# BGround hero background (half loop, eased, ping-ponged by encode.sh):
#   blender -b --python bgsite.py -- <dark|light> <outdir>   env FS/FE, FRAMES(300), RX/RY, SAMPLES, STILL
# A ceramic pour-over on a plinth. A cluttered backdrop drops away strip by strip and leaves a clean warm
# studio sweep: what the tool does, in one move. Ping-pong plays it back, so the loop is seamless.
import bpy, math, os, sys, random
sys.path.insert(0, '/mnt/project-files/3d/hero-reel')
from common import lin, bevel, add

theme, outdir = sys.argv[-2], sys.argv[-1]
dark = theme == 'dark'
N = int(os.environ.get('FRAMES', '300'))
bpy.ops.wm.read_factory_settings(use_empty=True)
s = bpy.context.scene
s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'
s.cycles.samples = int(os.environ.get('SAMPLES', '24')); s.cycles.use_denoising = True
s.cycles.use_adaptive_sampling = True; s.cycles.max_bounces = 6
s.render.resolution_x = int(os.environ.get('RX', '1920')); s.render.resolution_y = int(os.environ.get('RY', '1080'))
s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'
if not dark: s.view_settings.exposure = -0.3
s.render.image_settings.file_format = 'JPEG'; s.render.image_settings.quality = 92
s.frame_start = 1; s.frame_end = N; s.render.fps = 60
s.render.use_motion_blur = True; s.render.motion_blur_shutter = 0.35
w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True
w.node_tree.nodes['Background'].inputs[0].default_value = lin('#14110F' if dark else '#F7F4EE')
w.node_tree.nodes['Background'].inputs[1].default_value = 0.25 if dark else 0.4

def mat(name, hexc, rough=0.4, metal=0.0, coat=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = lin(hexc); b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = 0.05
    return m

def area(loc, rot, size, power, hexc='#FFFFFF'):
    bpy.ops.object.light_add(type='AREA', location=loc, rotation=rot)
    l = bpy.context.active_object; l.data.size = size; l.data.energy = power; l.data.color = lin(hexc)[:3]; l.visible_camera = False
    return l

def curves(obj):
    ad = obj.animation_data
    try: return ad.action.fcurves
    except AttributeError: return [fc for l in ad.action.layers for st in l.strips for cb in st.channelbags for fc in cb.fcurves]

def keys(obj, path, pts):
    for f, v in pts:
        setattr(obj, path, v); obj.keyframe_insert(path, frame=f)
    for fc in curves(obj):
        for k in fc.keyframe_points: k.interpolation = 'SINE'; k.easing = 'EASE_IN_OUT'

def smooth(o):
    for p in o.data.polygons: p.use_smooth = True
    return o

# palette (BGround tokens)
alab = '#F7F4EE'; linen = '#EFEAE0'; terra = '#B85D3B'; espresso = '#1F1B18'; sage = '#4A6B5D'; amber = '#C68B3C'
sweep_c = '#211C19' if dark else '#B9C8BC'  # light: the 'Soft Sage' backdrop preset, so the white cup reads
floor_c = '#1A1613' if dark else '#AEBDB1'

# clean studio sweep: floor curving up into the back wall
add('plane', mat('floor', floor_c, 0.5), size=80, location=(0, 0, 0))
back = add('plane', mat('wall', sweep_c, 0.55), size=80, location=(0, 4.2, 30)); back.rotation_euler = (math.radians(90), 0, 0)

# plinth
stone = mat('stone', '#2B2420' if dark else '#D8CFC2', 0.5)
p = add('cylinder', stone, radius=1.7, depth=0.8, location=(0, 0, 0.4), vertices=128); bevel(p, 0.04)
rim = add('cylinder', mat('rim', terra, 0.3, 0, 0.6), radius=1.72, depth=0.03, location=(0, 0, 0.81), vertices=128)

# ceramic pour-over (glazed alabaster top, raw terracotta foot and saucer), slow turntable
cup = bpy.data.objects.new('cup', None); s.collection.objects.link(cup); cup.location = (0, 0, 0.83); cup.scale = (1.35, 1.35, 1.35)
glaze = mat('glaze', '#F4EFE6', 0.32, 0, 0.35); clay = mat('clay', terra, 0.7); inner = mat('inner', '#DCD3C5', 0.4)
def part(o, parent):
    o.parent = parent; smooth(o); return o
sau = part(add('cylinder', clay, radius=1.05, depth=0.14, location=(0, 0, 0.07), vertices=128), cup); bevel(sau, 0.04)
bpy.ops.mesh.primitive_cone_add(radius1=0.42, radius2=0.62, depth=0.55, location=(0, 0, 0.42), vertices=128)
foot = part(bpy.context.active_object, cup); foot.data.materials.append(clay)
bpy.ops.mesh.primitive_cone_add(radius1=0.62, radius2=1.12, depth=0.95, location=(0, 0, 1.17), vertices=128)
top = part(bpy.context.active_object, cup); top.data.materials.append(glaze); bevel(top, 0.03)
hole = part(add('cylinder', inner, radius=1.02, depth=0.02, location=(0, 0, 1.6), vertices=128), cup)
tab = part(add('cylinder', glaze, radius=0.2, depth=0.1, location=(-1.22, 0, 1.55), vertices=64), cup); bevel(tab, 0.03)
keys(cup, 'rotation_euler', [(1, (0, 0, math.radians(-25))), (N, (0, 0, math.radians(25)))])

# the clutter: a backdrop of strips covered in random household mess, which drop away left to right
random.seed(7)
mess = ['#3E6FB0', '#D9B23A', '#6E8F3C', '#9C3D54', '#2F2A3B', '#C9703A', '#7A5BA6', '#3A8C8C', '#B8B0A3', '#5A4636']
mess_m = [mat(f'm{i}', c, random.uniform(0.25, 0.7), 0, random.choice([0, 0.5])) for i, c in enumerate(mess)]
board_m = mat('board', '#6B5A4A' if dark else '#8C7A66', 0.6)
STRIPS, W = 16, 1.6
x0 = -STRIPS * W / 2 + W / 2 - 1.5
for i in range(STRIPS):
    st = bpy.data.objects.new(f'strip{i}', None); s.collection.objects.link(st); st.location = (x0 + i * W, 3.2, 0)
    b = add('cube', board_m, size=1, location=(0, 0, 4.5)); b.scale = (W - 0.02, 0.12, 9); b.parent = st
    for j in range(7):  # cluttered shelf items: boxes, jars, books
        z = 0.5 + j * 1.25 + random.uniform(-0.2, 0.2)
        for k in range(random.randint(1, 3)):
            kind = random.random()
            if kind < 0.5:
                o = add('cube', random.choice(mess_m), size=1, location=(random.uniform(-0.5, 0.5), -0.35, z))
                o.scale = (random.uniform(0.2, 0.55), random.uniform(0.25, 0.5), random.uniform(0.3, 0.9)); bevel(o, 0.02)
            else:
                o = smooth(add('cylinder', random.choice(mess_m), radius=random.uniform(0.12, 0.3), depth=random.uniform(0.3, 0.8), location=(random.uniform(-0.5, 0.5), -0.35, z), vertices=48))
            o.rotation_euler = (0, 0, random.uniform(-0.4, 0.4)); o.parent = st
    t0 = 30 + i * 9  # stagger: left to right, like the site's staircase wipe
    keys(st, 'location', [(1, (x0 + i * W, 3.2, 0)), (t0, (x0 + i * W, 3.2, 0)), (min(N - 30, t0 + 70), (x0 + i * W, 3.2, -10.5))])

# light: warm key, terracotta rim, soft top; a slow sweep across the cup
area((-5, -6, 7), (math.radians(55), 0, math.radians(-40)), 8, 1300 if dark else 1200, '#FFF1E2')
area((6, -2, 4), (math.radians(70), 0, math.radians(65)), 5, 600, '#E08A63')
area((0, 2, 10), (0, 0, 0), 9, 450 if dark else 500, '#FFFFFF')
sw = area((-6, -4, 3.2), (math.radians(80), 0, math.radians(-60)), 1.0, 380, '#FFE6D2')
keys(sw, 'location', [(1, (-6, -4, 3.2)), (N, (6, -4, 3.2))])

bpy.ops.object.camera_add(location=(-3.4, -12.5, 3.4)); c = bpy.context.active_object; c.data.lens = 34
tgt = bpy.data.objects.new('tgt', None); s.collection.objects.link(tgt); tgt.location = (-2.4, 0, 2.3)
tc = c.constraints.new('TRACK_TO'); tc.target = tgt
c.data.dof.use_dof = True; c.data.dof.focus_object = cup; c.data.dof.aperture_fstop = 4.0
s.camera = c; keys(c, 'location', [(1, (-3.4, -12.5, 3.4)), (N, (0.6, -11.8, 3.9))])

s.render.filepath = os.path.join(outdir, 'f####')
if os.environ.get('STILL'):
    s.frame_set(int(os.environ['STILL'])); s.render.filepath = os.path.join(outdir, f"bgsite-{theme}-{os.environ['STILL']}.jpg")
    bpy.ops.render.render(write_still=True)
else:
    s.frame_start = int(os.environ.get('FS', '1')); s.frame_end = int(os.environ.get('FE', N))
    bpy.ops.render.render(animation=True)
