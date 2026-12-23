"""Run with Blender -b -t 5 -P blender/orrery/stellar_disc.py -- OUTPUT_DIRECTORY.
The original portfolio Milky Way is the density field for the spiral arms.
Render one distant sky plate. The web camera and front stars move independently.
"""
import bpy
import numpy as np
import sys
from pathlib import Path

out = Path(sys.argv[sys.argv.index("--") + 1]).resolve()
out.mkdir(parents=True, exist_ok=True)
root = Path(__file__).resolve().parents[2]
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 5
scene.cycles.max_bounces = 0
scene.cycles.use_denoising = False
scene.render.resolution_x = scene.render.resolution_y = 2048
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGB'
scene.view_settings.view_transform = 'AgX'
scene.view_settings.look = 'AgX - Medium High Contrast'
scene.world = bpy.data.worlds.new("Interstellar black")
scene.world.color = (0, 0, 0)
scene.render.filepath = str(out / "disc.png")
bpy.ops.object.camera_add(location=(0, 0, 14))
cam = scene.camera = bpy.context.object
cam.data.type = 'ORTHO'
cam.data.ortho_scale = 20
cam.name = "Polar camera"
scene.frame_end = 240
scene.render.fps = 24
for frame, angle in [(1,0.), (240,.065)]:
    cam.rotation_euler.z = angle
    cam.keyframe_insert(data_path="rotation_euler", frame=frame)
scene.frame_set(1)

def emitter(name, color, power):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    nodes.clear()
    light = nodes.new("ShaderNodeEmission")
    light.inputs[0].default_value = (*color,1)
    light.inputs[1].default_value = power
    output = nodes.new("ShaderNodeOutputMaterial")
    mat.node_tree.links.new(light.outputs[0], output.inputs[0])
    return mat, light

# Dense dust ridges interrupt the warmer diffuse light between stellar nurseries.
field = bpy.data.images.load(str(root / 'public/orrery/galaxy-2k-v1.webp'))
bpy.ops.mesh.primitive_plane_add(size=20)
base = bpy.context.object
base.name = "Milky Way | interstellar dust"
mat, light = emitter("Dust and unresolved starlight", (1,1,1), 1.6)
base.data.materials.append(mat)
nodes, link = mat.node_tree.nodes, mat.node_tree.links.new
tex = nodes.new("ShaderNodeTexImage")
tex.image = field
coords = nodes.new("ShaderNodeTexCoord")
cloud = nodes.new("ShaderNodeTexNoise")
link(coords.outputs['UV'],cloud.inputs['Vector'])
for name,val in [('Scale',28),('Detail',9),('Roughness',.72),('Distortion',.42)]:
    cloud.inputs[name].default_value = val
ramp = nodes.new("ShaderNodeValToRGB")
a,b = ramp.color_ramp.elements
a.position, a.color = .39, (.06,.038,.032,1.)
b.position, b.color = .58, (1.,1.,1.,1.)
link(cloud.outputs['Fac'],ramp.inputs[0])
mix = nodes.new("ShaderNodeMixRGB")
mix.blend_type = 'MULTIPLY'
mix.inputs[0].default_value = .86
link(tex.outputs[0],mix.inputs[1])
link(ramp.outputs[0],mix.inputs[2])
link(mix.outputs[0],light.inputs[0])
field.pack()

# Use real positions and depth so the scene can be revisited from an oblique camera.
rng = np.random.default_rng(1214)
w,h = field.size
data = np.empty(w*h*4,dtype=np.float32)
field.pixels.foreach_get(data)
density = data.reshape(h,w,4)[:,:,:3].mean(axis=2).astype(float)
density = np.maximum(density,0.) ** .84
density /= density.sum()
def cluster(name, count, radius, color, power, depth):
    pixels = rng.choice(w*h, count, p=density.ravel())
    xy = np.stack([pixels%w,pixels//w],axis=1)
    xy = ((xy+rng.random((count,2)))/[w,h]-.5)*20
    center = np.column_stack([xy, .04+np.abs(rng.normal(0,depth,count))])
    size = radius*rng.uniform(.45,1.45,(count,1,1))
    # Octahedra catch the camera from off-axis as well as face-on.
    verts = center[:,None,:]+size*np.vstack([np.eye(3),-np.eye(3)])
    faces = np.array([[x,y,z] for x in (0,3) for y in (1,4) for z in (2,5)])
    faces = faces[None,:,:]+6*np.arange(count)[:,None,None]
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts.reshape(-1,3).tolist(),[],faces.reshape(-1,3).tolist())
    mesh.update()
    obj = bpy.data.objects.new(name,mesh)
    scene.collection.objects.link(obj)
    mesh.materials.append(emitter(name,color,power)[0])
cluster("Blue associations",43000,.0042,(.38,.59,1.),3.6,.14)
cluster("Older stellar population",28000,.0038,(1.,.68,.40),2.3,.19)
cluster("Hydrogen regions",1600,.009,(1.,.14,.26),2.2,.09)
cluster("Hot giants",1400,.007,(.69,.84,1.),8.,.26)
bpy.ops.wm.save_as_mainfile(filepath=str(out/"Milky-Way.blend"), compress=True)
bpy.ops.render.render(write_still=True)
