"""Star lantern (a parol's bones) as two seamless loops on black, for the two "Hire me" cards.

    pip install bpy
    python star.py solid OUT_DIR [first last]
    python star.py lamp  OUT_DIR [first last]

The star looks the same from the back, so half a turn over 96 frames loops cleanly.
"""
import math, os, sys
import bpy, bmesh
from mathutils import Vector

kind, out = sys.argv[1], sys.argv[2]
first, last = (int(sys.argv[3]), int(sys.argv[4])) if len(sys.argv) > 4 else (0, 95)
FRAMES = 96
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = "CYCLES"
sc.cycles.samples = 48 if kind == "solid" else 80
sc.cycles.use_denoising = True
sc.cycles.max_bounces = 8
sc.render.resolution_x = sc.render.resolution_y = int(os.environ.get("SIZE", 1200))
sc.view_settings.view_transform = "AgX"
sc.view_settings.look = "AgX - High Contrast"
sc.render.image_settings.file_format = "PNG"
w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True
w.node_tree.nodes["Background"].inputs[0].default_value = (0, 0, 0, 1)


def mat(name, color, metal, rough, **kw):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*color, 1)
    b.inputs["Metallic"].default_value = metal
    b.inputs["Roughness"].default_value = rough
    for k, v in kw.items():
        b.inputs[k.replace("_", " ")].default_value = v
    return m, b


def P(rad, deg, y=0.0):
    a = math.radians(deg)
    return Vector((rad * math.sin(a), y, rad * math.cos(a)))


R, r, H = 1.0, 0.43, 0.34
root = bpy.data.objects.new("root", None); sc.collection.objects.link(root)


def add(data, m):
    o = bpy.data.objects.new(data.name, data); sc.collection.objects.link(o)
    o.parent = root
    if m: data.materials.append(m)
    return o


V = [Vector((0, -H, 0)), Vector((0, H, 0))]
for k in range(5):
    V += [P(R, 72 * k), P(r, 72 * k + 36)]
F, E = [], set()
for k in range(5):
    t, a, b = 2 + 2 * k, 3 + 2 * k, 3 + 2 * ((k - 1) % 5)
    for c in (0, 1):
        F += [(c, t, a) if c else (c, a, t), (c, b, t) if c else (c, t, b)]
        E |= {(c, t), (c, a)}
    E |= {(t, a), (t, b)}

if kind == "solid":
    steel, b = mat("steel", (0.42, 0.44, 0.47), 1, 0.26, Anisotropic=0.7)
    nt = steel.node_tree
    tc = nt.nodes.new("ShaderNodeTexCoord"); mp = nt.nodes.new("ShaderNodeMapping"); n = nt.nodes.new("ShaderNodeTexNoise"); bp = nt.nodes.new("ShaderNodeBump")
    mp.inputs["Scale"].default_value = (4, 4, 160); n.inputs["Scale"].default_value = 3; bp.inputs["Strength"].default_value = 0.07
    nt.links.new(tc.outputs["Object"], mp.inputs[0]); nt.links.new(mp.outputs[0], n.inputs[0]); nt.links.new(n.outputs[0], bp.inputs["Height"]); nt.links.new(bp.outputs[0], b.inputs["Normal"])
    me = bpy.data.meshes.new("star"); me.from_pydata(V, [], F); me.update()
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    o = add(me, steel)
    bv = o.modifiers.new("b", "BEVEL"); bv.width = 0.014; bv.segments = 3
else:
    rod, _ = mat("rod", (0.75, 0.77, 0.8), 1, 0.16)
    glass, _ = mat("glass", (0.8, 0.85, 0.9), 0, 0.03, Transmission_Weight=1.0, IOR=1.2)
    cu = bpy.data.curves.new("frame", "CURVE"); cu.dimensions = "3D"; cu.bevel_depth = 0.016; cu.bevel_resolution = 6
    for a, b_ in E:
        s = cu.splines.new("POLY"); s.points.add(1)
        for q, i in zip(s.points, (a, b_)): q.co = (*V[i], 1)
    add(cu, rod)
    for v in V:
        me = bpy.data.meshes.new("joint"); bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=24, v_segments=12, radius=0.027); bm.to_mesh(me); bm.free(); me.shade_smooth()
        add(me, rod).location = v
    gv, gf = [], []
    for f in F:
        c = sum((V[i] for i in f), Vector()) / 3; k = len(gv)
        gv += [c + (V[i] - c) * 0.9 for i in f]; gf.append((k, k + 1, k + 2))
    me = bpy.data.meshes.new("panes"); me.from_pydata(gv, [], gf); me.update()
    add(me, glass).modifiers.new("s", "SOLIDIFY").thickness = 0.012
    me = bpy.data.meshes.new("light"); bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=32, v_segments=16, radius=0.05); bm.to_mesh(me); bm.free()
    em, b = mat("em", (1, 1, 1), 0, 1); b.inputs["Emission Color"].default_value = (1, 1, 1, 1); b.inputs["Emission Strength"].default_value = 60
    add(me, em)


def area(loc, size, power, sy=None):
    d = bpy.data.lights.new("a", "AREA"); d.energy = power; d.size = size
    if sy: d.shape = "RECTANGLE"; d.size_y = sy
    o = bpy.data.objects.new("a", d); sc.collection.objects.link(o); o.location = loc
    o.rotation_euler = (-Vector(loc)).to_track_quat("-Z", "Y").to_euler()


k = 1.0 if kind == "solid" else 0.55
area((-3.0, -1.6, 2.2), 0.5, 170 * k, 3.2)
area((3.2, -0.6, 0.6), 0.35, 130 * k, 3.6)
area((0.4, 2.8, 2.6), 2.0, 120 * k)
area((0.6, -3.6, -2.6), 1.4, 26 * k)

cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); sc.collection.objects.link(cam); sc.camera = cam
cam.data.lens = 80; cam.location = (0, -5.9, 0.5)
cam.rotation_euler = (Vector((0, 0, -0.02)) - cam.location).to_track_quat("-Z", "Y").to_euler()
os.makedirs(out, exist_ok=True)
for f in range(first, last + 1):
    root.rotation_euler = (math.radians(-10), math.radians(9), math.pi * f / FRAMES + math.radians(28))
    sc.render.filepath = f"{out}/{f:04d}.png"
    bpy.ops.render.render(write_still=True)
