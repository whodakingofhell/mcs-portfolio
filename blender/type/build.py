"""Turns the letters used by the introduction and the section headings into beveled 3D meshes.
A heading with a character that is missing here stays plain text, so run this again after new wording.

usage: python build.py ../../lib/share/display.ttf "I automate the work you repeat. Hi, I'm Chester. <every heading>" ../../public/hello/type-v3.bin
needs: pip install bpy fonttools numpy
Font: Instrument Sans (SIL Open Font License), github.com/google/fonts/tree/main/ofl/instrumentsans
Then gzip it (gzip -9 -n) and keep the name.
File: uint32 length of the JSON header, the header, then vertices (int16 x y z pad, int8 normal pad) and uint16 indices.
"""
import json, os, struct, sys, tempfile
import bpy, numpy as np
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

ttf, text, out = sys.argv[1:4]
font = TTFont(ttf)
if 'fvar' in font: font = instancer.instantiateVariableFont(font, {'wght': 500, 'wdth': 84})
path = os.path.join(tempfile.mkdtemp(), 'f.ttf'); font.save(path)
upm, hh, adv, cmap = font['head'].unitsPerEm, font['hhea'], font['hmtx'], font.getBestCmap()
CLOSE = set("Iauthew")                                      # the introduction's camera starts beside these
DEPTH, BEVEL, Q = .11, .014, 16000                      # half thickness and bevel in em, units per em
bpy.ops.wm.read_factory_settings(use_empty=True)
face = bpy.data.fonts.load(path)

def collect(curve):
    ob = bpy.data.objects.new('o', curve); bpy.context.scene.collection.objects.link(ob)
    me = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); me.calc_loop_triangles()
    P = np.array([v.co for v in me.vertices]); keys, V, I = {}, [], []
    # Split normals by hand: flat front and back, smooth round the outline.
    face_n = [np.array(p.normal) for p in me.polygons]; at = {}
    for p in me.polygons:
        for v in p.vertices: at.setdefault(v, []).append(p.index)
    for t in me.loop_triangles:
        n0 = face_n[t.polygon_index]
        for v in t.vertices:
            n = n0 if abs(n0[2]) > .99 else sum((face_n[i] * me.polygons[i].area ** .25 for i in at[v] if face_n[i] @ n0 > .55), np.zeros(3))
            n = n / (np.linalg.norm(n) or 1)
            k = (v, *np.round(n * 24).astype(int))
            if k not in keys: keys[k] = len(V); V.append((*P[v], *n))
            I.append(keys[k])
    bpy.data.objects.remove(ob); return np.array(V), np.array(I)

def letter(c):
    cu = bpy.data.curves.new('c', 'FONT'); cu.font = face; cu.body = c; cu.size = 1
    cu.extrude = DEPTH - BEVEL; cu.bevel_depth = BEVEL; cu.bevel_resolution = 1; cu.offset = -BEVEL; cu.resolution_u = 7 if c in CLOSE else 4
    return collect(cu)

# Blender scales a font by its own idea of line height, so measure one letter and correct to the em.
glyphs = font.getGlyphSet(); from fontTools.pens.boundsPen import BoundsPen
pen = BoundsPen(glyphs); glyphs[cmap[ord('k')]].draw(pen); real = (pen.bounds[3] - pen.bounds[1]) / upm
V, _ = letter('k'); fix = real / (V[:, 1].max() - V[:, 1].min()); print('font scale', fix)
head, verts, idx, nv, ni = {'q': Q, 'asc': hh.ascent / upm, 'mid': (hh.ascent + hh.descent) / 2 / upm, 'g': {}}, [], [], 0, 0
for c in sorted(set(text) - {' '}):
    V, I = letter(c)
    V[:, :2] *= fix
    pen = BoundsPen(glyphs); glyphs[cmap[ord(c)]].draw(pen); b = np.array(pen.bounds) / upm
    V[:, :2] = np.clip(V[:, :2], b[:2], b[2:])                    # Blender's bevel leaves thin spikes at sharp joins: cut them at the outline
    a = np.zeros(len(V), dtype=[('p', '<i2', 4), ('n', 'i1', 4)]); a['p'][:, :3] = np.round(V[:, :3] * Q); a['n'][:, :3] = np.round(V[:, 3:] * 127)
    head['g'][c] = [nv, ni, len(I), round(adv[cmap[ord(c)]][0] / upm, 4)]
    verts.append(a.tobytes()); idx.append((I + nv).astype('<u2').tobytes()); nv += len(V); ni += len(I); print(c, len(V), len(I) // 3)
assert nv < 65536
head['n'] = nv; j = json.dumps(head, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
open(out, 'wb').write(struct.pack('<I', len(j)) + j + b''.join(verts) + b''.join(idx)); print(out, os.path.getsize(out))
