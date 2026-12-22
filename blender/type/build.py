"""Turns the letters used by the section headings and the ending into beveled 3D meshes.
A heading with a character that is missing here stays plain text, so run this again after new wording.

usage: python build.py ../../lib/share/display.ttf "<every heading, and end.lines and end.orbit>" ../../public/hello/type-v5.bin
needs: pip install fonttools numpy "shapely>=2.1"
Font: Instrument Sans (SIL Open Font License), github.com/google/fonts/tree/main/ofl/instrumentsans
Then gzip it (gzip -9 -n) and keep the name.
File: uint32 length of the JSON header, the header, then vertices (int16 x y z pad, int8 normal pad) and uint16 indices.
The bevel is cut here, ring by ring inside the outline: Blender's own text bevel leaves spikes at sharp joins such as the foot of an "a".
"""
import json, os, struct, sys
import numpy as np, shapely
from shapely.geometry import Polygon
from shapely.geometry.polygon import orient
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

ttf, text, out = sys.argv[1:4]
font = TTFont(ttf)
if 'fvar' in font: font = instancer.instantiateVariableFont(font, {'wght': 500, 'wdth': 84})
upm, hh, adv, cmap, glyphs = font['head'].unitsPerEm, font['hhea'], font['hmtx'], font.getBestCmap(), font.getGlyphSet()
CLOSE = set("Iauthew")                                      # the introduction's camera starts beside these
DEPTH, BEVEL, Q = .11, .014, 16000                          # half thickness and bevel in em, units per em
RINGS = [(BEVEL * (1 - np.sin(a)), DEPTH - BEVEL * (1 - np.cos(a)), a) for a in np.radians([90, 45, 0])]  # inset, height, tilt of the surface

def outline(c, steps):
    """The letter as clean polygons: curves cut into steps, overlapping strokes joined."""
    pen = DecomposingRecordingPen(glyphs); glyphs[cmap[ord(c)]].draw(pen); loops, now = [], []
    for op, a in pen.value:
        if op == 'moveTo': now = [a[0]]
        elif op == 'lineTo': now.append(a[0])
        elif op == 'qCurveTo':
            off = list(a[:-1]); ends = [tuple((np.array(off[i]) + off[i + 1]) / 2) for i in range(len(off) - 1)] + [a[-1]]
            for q, e in zip(off, ends):
                s = np.array(now[-1], float)
                for t in np.arange(1, steps + 1) / steps: now.append(tuple((1 - t) ** 2 * s + 2 * t * (1 - t) * np.array(q) + t * t * np.array(e)))
        elif op == 'curveTo':
            p0, p1, p2, p3 = map(np.array, (now[-1], *a))
            for t in np.arange(1, 2 * steps + 1) / (2 * steps): now.append(tuple((1 - t) ** 3 * p0 + 3 * t * (1 - t) ** 2 * p1 + 3 * t * t * (1 - t) * p2 + t ** 3 * p3))
        elif op == 'closePath': loops.append(np.array(now) / upm)
    # Strokes overlap themselves in this font, so keep every area the outline winds round at least once.
    lines = shapely.union_all([shapely.LineString([*p, p[0]]) for p in loops])
    def winds(q):
        w = 0
        for p in loops:
            a, b = p - q, np.roll(p, -1, 0) - q; side = a[:, 0] * b[:, 1] - b[:, 0] * a[:, 1]
            w += np.sum((a[:, 1] <= 0) & (b[:, 1] > 0) & (side > 0)) - np.sum((a[:, 1] > 0) & (b[:, 1] <= 0) & (side < 0))
        return w
    return shapely.simplify(shapely.union_all([p for p in shapely.polygonize([lines]).geoms if winds(np.array(p.representative_point().coords[0]))]), 2e-4)

def rings(shape):
    for p in getattr(shape, 'geoms', [shape]):
        if isinstance(p, Polygon) and not p.is_empty:
            p = orient(p)
            for r in (p.exterior, *p.interiors): yield np.array(r.coords)[:-1]

def letter(c):
    shape = outline(c, 7 if c in CLOSE else 4); keys, V, I = {}, [], []
    cuts = [shape] + [shape.buffer(-d, join_style='mitre', mitre_limit=4) for d, _, _ in RINGS[1:]]
    lean = {}                                               # which way the outline faces at each point: one way on a curve, two at a corner
    for r in (r for s in cuts for r in rings(s)):
        e = np.roll(r, -1, 0) - r; n = np.stack([e[:, 1], -e[:, 0]], 1) / np.linalg.norm(e, axis=1)[:, None]
        for i, p in enumerate(r): lean.setdefault(tuple(np.round(p, 6)), []).extend([n[i - 1], n[i]])
    def face(p, own):                                       # the smooth direction near `own`, the flat direction of one triangle
        near = [n for n in lean.get(tuple(np.round(p, 6)), []) if n @ own > .6]
        n = np.sum(near, 0) if near else own
        return n / np.linalg.norm(n)
    def add(tri):
        for p, n in tri:
            k = (*np.round(np.array(p) * Q).astype(int), *np.round(np.array(n) * 48).astype(int))
            if k not in keys: keys[k] = len(V); V.append((*p, *n))
            I.append(keys[k])
    def both(tri):                                          # front, and the same turned over for the back
        add(tri); add([((x, y, -z), (a, b, -k)) for (x, y, z), (a, b, k) in reversed(tri)])
    for t in shapely.constrained_delaunay_triangles(cuts[-1]).geoms: both([((x, y, DEPTH), (0, 0, 1)) for x, y in np.array(orient(t).exterior.coords)[:3]])
    for k in (1, 2):
        (_, z0, a0), (_, z1, a1) = RINGS[k - 1], RINGS[k]
        inner = {tuple(np.round(p, 6)) for r in rings(cuts[k]) for p in r}
        for t in shapely.constrained_delaunay_triangles(cuts[k - 1].difference(cuts[k])).geoms:
            P = np.array(orient(t).exterior.coords)[:3]; up = [tuple(np.round(p, 6)) in inner for p in P]
            if all(up): both([((*p, z1), (0, 0, 1)) for p in P]); continue
            T = [np.array([*p, z1 if u else z0]) for p, u in zip(P, up)]; own = np.cross(T[1] - T[0], T[2] - T[0])[:2]
            if np.linalg.norm(own) < 1e-12: own = None
            tri = []
            for p, q, u in zip(P, T, up):
                a = a1 if u else a0; n = (0, 0) if own is None else face(p, own / np.linalg.norm(own))
                tri.append((tuple(q), (n[0] * np.sin(a), n[1] * np.sin(a), np.cos(a)) if own is not None else (0, 0, 1)))
            both(tri)
    z = RINGS[0][1]
    for r in rings(shape):
        for a, b in zip(r, np.roll(r, -1, 0)):
            own = np.array([b[1] - a[1], a[0] - b[0]]); own /= np.linalg.norm(own); na, nb = (*face(a, own), 0), (*face(b, own), 0)
            A, B, C, D = ((*a, -z), na), ((*b, -z), nb), ((*b, z), nb), ((*a, z), na); add([A, B, C]); add([A, C, D])
    return np.array(V), np.array(I)

if __name__ == '__main__':
    head, verts, idx, nv, ni = {'q': Q, 'asc': hh.ascent / upm, 'mid': (hh.ascent + hh.descent) / 2 / upm, 'g': {}}, [], [], 0, 0
    for c in sorted(set(text) - {' '}):
        V, I = letter(c)
        a = np.zeros(len(V), dtype=[('p', '<i2', 4), ('n', 'i1', 4)]); a['p'][:, :3] = np.round(V[:, :3] * Q); a['n'][:, :3] = np.round(V[:, 3:] * 127)
        head['g'][c] = [nv, ni, len(I), round(adv[cmap[ord(c)]][0] / upm, 4)]
        verts.append(a.tobytes()); idx.append((I + nv).astype('<u2').tobytes()); nv += len(V); ni += len(I); print(c, len(V), len(I) // 3, end='  ')
    assert nv < 65536
    head['n'] = nv; j = json.dumps(head, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
    open(out, 'wb').write(struct.pack('<I', len(j)) + j + b''.join(verts) + b''.join(idx)); print(out, nv, os.path.getsize(out))
