"""The introduction's sentence and name as a map of how deep inside its stroke each point lies, for cutting them into stone.

usage: python carve.py ../../lib/share/display.ttf "I automate|the work|you repeat.||Hi, I'm|Chester." ../../public/hello/carved-v1.bin
needs: the same as build.py. One | is a new line, || a new block. Then gzip it (gzip -9 -n) and keep the name.
File: uint32 length of the JSON header, the header, then the high bytes and the low bytes of uint16 values, each stored as the step from the value to its left.
Value: 0 is RANGE em outside the letter, 32768 the edge, 65535 RANGE em inside. Blocks are stacked; each has its place, its size in em and its first baseline.
"""
import json, os, struct, sys
import numpy as np, shapely
from shapely.affinity import translate
from build import adv, cmap, outline, upm

PX, RANGE, PAD, LEAD, TIGHT = 224, .08, .09, .96, -.008
blocks = []
for text in sys.argv[2].split('||'):
    lines = text.split('|'); shapes, wide = [], 0
    for l, line in enumerate(lines):
        x = 0
        for c in line:
            if c == ' ': x += .21; continue
            shapes.append(translate(outline(c, 14), x, -l * LEAD)); x += adv[cmap[ord(c)]][0] / upm + TIGHT
        wide = max(wide, x)
    all_ = shapely.union_all(shapes); x0, y0, x1, y1 = all_.bounds; x0 -= PAD; y0 -= PAD; x1 += PAD; y1 += PAD
    w, h = round((x1 - x0) * PX), round((y1 - y0) * PX)
    X, Y = np.meshgrid(x0 + (np.arange(w) + .5) / PX, y1 - (np.arange(h) + .5) / PX); P = shapely.points(X, Y)
    edge = all_.boundary; shapely.prepare(edge); shapely.prepare(all_)
    near = shapely.dwithin(edge, P, RANGE); d = np.full(X.shape, RANGE); d[near] = shapely.distance(edge, P[near])
    d[~shapely.contains(all_, P)] *= -1
    blocks.append((d, {'x': x0, 'y': y1, 'w': w / PX, 'h': h / PX, 'wide': wide}))
W = max(d.shape[1] for d, _ in blocks); W += -W % 4; H = sum(d.shape[0] for d, _ in blocks)
out, at = np.full((H, W), -RANGE), 0
for d, m in blocks:
    out[at:at + d.shape[0], :d.shape[1]] = d; m.update(px=[0, at, *d.shape[::-1]]); at += d.shape[0]
v = np.round((out / RANGE * .5 + .5) * 65535).astype(np.uint16); s = np.diff(v, axis=1, prepend=np.uint16(0)).astype(np.uint16)
j = json.dumps({'w': W, 'h': H, 'range': RANGE, 'lead': LEAD, 'blocks': [m for _, m in blocks]}, separators=(',', ':')).encode()
open(sys.argv[3], 'wb').write(struct.pack('<I', len(j)) + j + (s >> 8).astype(np.uint8).tobytes() + (s & 255).astype(np.uint8).tobytes()); print(W, H, j.decode(), out.max(), os.path.getsize(sys.argv[3]))
