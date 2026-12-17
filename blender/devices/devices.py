"""Realistic device scenes for mcs-portfolio.

Usage: python devices.py <out.png> <laptop_img|-> <phone_img|-> <preset> [width] [samples] [theme]
A generic laptop and phone (no brand marks) on a seamless studio sweep, lit like a product shot.
The screens show real screenshots of Mark's projects.
"""
import math
import sys

import bpy
from mathutils import Vector

out, laptop_img, phone_img, preset = sys.argv[1:5]
width = int(sys.argv[5]) if len(sys.argv) > 5 else 1920
samples = int(sys.argv[6]) if len(sys.argv) > 6 else 128
theme = sys.argv[7] if len(sys.argv) > 7 else "dark"

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.cycles.device = "CPU"
scene.cycles.samples = samples
scene.cycles.use_denoising = True
try:
    scene.cycles.denoiser = "OPENIMAGEDENOISE"
except TypeError:
    pass
scene.render.resolution_x = width
scene.render.resolution_y = int(width * 10 / 16)
scene.render.film_transparent = False
scene.view_settings.view_transform = "Khronos PBR Neutral"
scene.cycles.max_bounces = 8


def mat(name, color=(0.8, 0.8, 0.8), metallic=0.0, rough=0.5, coat=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*color, 1)
    b.inputs["Metallic"].default_value = metallic
    b.inputs["Roughness"].default_value = rough
    if coat:
        b.inputs["Coat Weight"].default_value = coat
        b.inputs["Coat Roughness"].default_value = 0.03
    return m


def screen_mat(name, path, strength=1.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (0.0, 0.0, 0.0, 1)
    b.inputs["Roughness"].default_value = 0.04
    b.inputs["Coat Weight"].default_value = 1.0
    b.inputs["Coat Roughness"].default_value = 0.02
    if path and path != "-":
        tex = nt.nodes.new("ShaderNodeTexImage")
        tex.image = bpy.data.images.load(path)
        tex.interpolation = "Cubic"
        nt.links.new(tex.outputs["Color"], b.inputs["Emission Color"])
        b.inputs["Emission Strength"].default_value = strength
    return m


def box(name, size, loc=(0, 0, 0), bevel=0.0, segs=6, material=None, parent=None):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    o = bpy.context.active_object
    o.name = name
    o.scale = size
    bpy.ops.object.transform_apply(scale=True)
    if bevel:
        md = o.modifiers.new("bevel", "BEVEL")
        md.width = bevel
        md.segments = segs
        md.limit_method = "NONE"
    bpy.ops.object.shade_smooth()
    if material:
        o.data.materials.append(material)
    if parent:
        o.parent = parent
    return o


def plane(name, size, loc, material, parent=None, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_plane_add(size=1, location=loc, rotation=rot)
    o = bpy.context.active_object
    o.name = name
    o.scale = (size[0], size[1], 1)
    bpy.ops.object.transform_apply(scale=True)
    o.data.materials.append(material)
    if parent:
        o.parent = parent
    return o


dark = theme == "dark"
alu = mat("alu", (0.56, 0.57, 0.6) if dark else (0.72, 0.73, 0.75), metallic=1.0, rough=0.3)
alu_dark = mat("alu_dark", (0.09, 0.09, 0.1), metallic=1.0, rough=0.35)
black = mat("bezel", (0.004, 0.004, 0.005), rough=0.15, coat=1.0)
rubber = mat("rubber", (0.01, 0.01, 0.01), rough=0.8)

# Keyboard: a brick texture gives a clean key grid without modelling 78 keys.
keys = bpy.data.materials.new("keys")
keys.use_nodes = True
kn = keys.node_tree
kb = kn.nodes["Principled BSDF"]
kb.inputs["Roughness"].default_value = 0.55
brick = kn.nodes.new("ShaderNodeTexBrick")
brick.offset = 0.0
brick.inputs["Color1"].default_value = (0.02, 0.02, 0.022, 1)
brick.inputs["Color2"].default_value = (0.025, 0.025, 0.027, 1)
brick.inputs["Mortar"].default_value = (0.25, 0.25, 0.27, 1)
brick.inputs["Scale"].default_value = 1.0
brick.inputs["Mortar Size"].default_value = 0.06
brick.inputs["Brick Width"].default_value = 1.0
brick.inputs["Row Height"].default_value = 1.0
coord = kn.nodes.new("ShaderNodeTexCoord")
mapping = kn.nodes.new("ShaderNodeMapping")
mapping.inputs["Scale"].default_value = (14, 5.5, 1)
kn.links.new(coord.outputs["UV"], mapping.inputs["Vector"])
kn.links.new(mapping.outputs["Vector"], brick.inputs["Vector"])
kn.links.new(brick.outputs["Color"], kb.inputs["Base Color"])
bump = kn.nodes.new("ShaderNodeBump")
bump.inputs["Strength"].default_value = 0.4
kn.links.new(brick.outputs["Fac"], bump.inputs["Height"])
kn.links.new(bump.outputs["Normal"], kb.inputs["Normal"])

# ---------- laptop (units: decimetres) ----------
laptop = None
if laptop_img != "-":
    bpy.ops.object.empty_add(location=(0, 0, 0))
    laptop = bpy.context.active_object
    laptop.name = "laptop"
    W, D, T = 3.04, 2.12, 0.075
    box("base", (W, D, T), (0, 0, T / 2), bevel=0.045, material=alu, parent=laptop)
    plane("keyboard", (W * 0.82, D * 0.38), (0, 0.22, T + 0.0005), keys, parent=laptop)
    plane("trackpad", (W * 0.4, D * 0.3), (0, -0.62, T + 0.0005), mat("pad", (0.5, 0.51, 0.54), metallic=1, rough=0.22), parent=laptop)
    for x in (-1.2, 1.2):
        box("foot", (0.3, 0.06, 0.01), (x, 0.8, -0.004), bevel=0.004, material=rubber, parent=laptop)
    # Lid pivots on the back edge.
    bpy.ops.object.empty_add(location=(0, D / 2 - 0.02, T))
    hinge = bpy.context.active_object
    hinge.parent = laptop
    LH, LT = 2.0, 0.045
    lid = box("lid", (W, LT, LH), (0, 0, LH / 2), bevel=0.04, material=alu, parent=hinge)
    box("bezel", (W - 0.04, 0.004, LH - 0.04), (0, -LT / 2 - 0.001, LH / 2), bevel=0.03, material=black, parent=hinge)
    sw = W - 0.2
    sh = sw * 10 / 16
    plane("screen", (sw, sh), (0, -LT / 2 - 0.004, LH / 2 + 0.03), screen_mat("lscreen", laptop_img, 0.85), parent=hinge, rot=(math.radians(90), 0, 0))
    hinge.rotation_euler = (math.radians(-12), 0, 0)  # opened past vertical

# ---------- phone ----------
phone = None
if phone_img != "-":
    bpy.ops.object.empty_add(location=(0, 0, 0))
    phone = bpy.context.active_object
    phone.name = "phone"
    PW, PH, PT = 0.72, 1.48, 0.078
    box("phone_body", (PW, PH, PT), (0, 0, 0), bevel=0.1, segs=10, material=alu_dark, parent=phone)
    box("phone_glass", (PW - 0.02, PH - 0.02, 0.004), (0, 0, PT / 2 - 0.0005), bevel=0.09, segs=10, material=black, parent=phone)
    ssw, ssh = PW - 0.07, PH - 0.07
    plane("pscreen", (ssw, ssh), (0, 0, PT / 2 + 0.0025), screen_mat("pscreen", phone_img, 0.85), parent=phone)
    # Camera island on the back hints at a real phone without copying one.
    box("cam", (0.22, 0.22, 0.012), (-PW / 2 + 0.17, PH / 2 - 0.17, -PT / 2 - 0.004), bevel=0.05, material=alu_dark, parent=phone)

# ---------- studio sweep ----------
floor_col = (0.018, 0.015, 0.012) if dark else (0.78, 0.75, 0.71)
floor = mat("floor", floor_col, rough=0.45 if dark else 0.6)
bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 0, 0))
sweep = bpy.context.active_object
sweep.scale = (40, 40, 1)
bpy.ops.object.transform_apply(scale=True)
bpy.ops.object.mode_set(mode="EDIT")
bpy.ops.mesh.subdivide(number_cuts=40)
bpy.ops.object.mode_set(mode="OBJECT")
for v in sweep.data.vertices:
    y = v.co.y
    if y > 4:  # curve up into a wall behind the set
        t = y - 4
        v.co.z = t * t * 0.18
sweep.data.materials.append(floor)
bpy.ops.object.shade_smooth()

world = bpy.data.worlds.new("w")
scene.world = world
world.use_nodes = True
world.node_tree.nodes["Background"].inputs["Color"].default_value = (*([0.004] * 3 if dark else [0.35] * 3), 1)


def area(name, loc, target, size, energy, color):
    bpy.ops.object.light_add(type="AREA", location=loc)
    l = bpy.context.active_object
    l.name = name
    l.data.size = size
    l.data.energy = energy
    l.data.color = color
    d = Vector(target) - Vector(loc)
    l.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    return l


# Big soft key from front-left, cool accent rim from behind-right, small warm fill.
area("key", (-4.5, -4.5, 6), (0, 0, 0.6), 4.0, 1400 if dark else 1100, (1.0, 0.95, 0.88))
area("rim", (4.5, 5.5, 3.2), (0, 0, 0.8), 2.5, 900 if dark else 500, (0.42, 0.55, 1.0))
area("fill", (5, -3, 1.5), (0, 0, 0.6), 3.0, 160, (1.0, 0.85, 0.7))
area("top", (0, 0, 7), (0, 0, 0), 6.0, 250 if dark else 400, (1, 1, 1))

# ---------- presets ----------
cam_data = bpy.data.cameras.new("cam")
cam_data.lens = 55
cam = bpy.data.objects.new("cam", cam_data)
scene.collection.objects.link(cam)
scene.camera = cam
cam_data.dof.use_dof = True
cam_data.dof.aperture_fstop = 3.2


def look(loc, target, fstop=3.2):
    cam.location = loc
    d = Vector(target) - Vector(loc)
    cam.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    cam_data.dof.focus_distance = d.length
    cam_data.dof.aperture_fstop = fstop


if preset == "duo":  # laptop with the phone leaning in front-right
    phone.location = (2.05, -1.25, 0.74)
    phone.rotation_euler = (math.radians(76), 0, math.radians(-14))
    look((4.3, -8.2, 2.8), (0.6, -0.35, 0.9), 4.0)
elif preset == "laptop":  # three-quarter laptop
    laptop.rotation_euler = (0, 0, math.radians(18))
    look((3.1, -7.6, 2.7), (-0.25, 0.1, 0.95), 3.6)
elif preset == "laptop-front":
    look((0.6, -8.4, 2.5), (0, 0.3, 0.95), 3.4)
elif preset == "phone":  # one phone standing, slight turn
    phone.location = (0, 0, 0.74)
    phone.rotation_euler = (math.radians(78), 0, math.radians(-22))
    look((1.25, -4.4, 1.55), (0, 0, 0.74), 2.6)
elif preset == "phones":  # phone lying flat, top-down three quarter
    phone.location = (0, 0, 0.04)
    phone.rotation_euler = (0, 0, math.radians(-28))
    look((1.6, -2.4, 2.4), (0, 0, 0.0), 2.6)

scene.render.filepath = out
scene.render.image_settings.file_format = "PNG"
bpy.ops.render.render(write_still=True)
print("wrote", out)
