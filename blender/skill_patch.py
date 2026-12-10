"""Make two runnable copies of the hero reel scene for a fair before/after test.

before: the shipped scene, with only the asset paths made robust for CI.
after:  the same scene with the free-3d-pipeline rules applied:
        studio HDRI lighting, palette snapped to site tokens (cobalt #1E40AF, no neon cyan),
        warm background instead of the blue sky gradient (set in board.py), higher samples (set in the workflow).
"""
import sys, pathlib

src = pathlib.Path(sys.argv[1]).read_text()

def robust(s):
    s = s.replace("FB=bpy.data.fonts.load('/tmp/fonts/instrument-sans-latin-700-normal.ttf')",
                  "import os\nFB=bpy.data.fonts.load('/tmp/fonts/instrument-sans.woff') if os.path.exists('/tmp/fonts/instrument-sans.woff') else None")
    s = s.replace("tx.data.font=FB", "tx.data.font=FB or tx.data.font")
    return s

before = robust(src)

after = before
for old, new in (("lin('#5FE4FF')", "lin('#1E40AF')"),):
    after = after.replace(old, new)
for old in ("'#5FE4FF'", "'#3B6AF0'", "'#2F55C8'"):
    after = after.replace(old, "'#1E40AF'")

hdri = '''
# skill: studio HDRI lighting (Poly Haven, CC0) instead of the sky-gradient world
import os as _os
_h='/tmp/hdri/studio.hdr'
if _os.path.exists(_h):
    _env=nt.nodes.new('ShaderNodeTexEnvironment'); _env.image=bpy.data.images.load(_h)
    nt.links.new(_env.outputs[0], bg.inputs[0]); bg.inputs[1].default_value=1.1
'''
marker = "nt.links.new(ramp.outputs[0],bg.inputs[0]); bg.inputs[1].default_value=1.0"
assert marker in after, "world marker not found"
after = after.replace(marker, marker + "\n" + hdri)

out = pathlib.Path(sys.argv[2])
(out / "sky_before.py").write_text(before)
(out / "sky_after.py").write_text(after)
print("patched")
