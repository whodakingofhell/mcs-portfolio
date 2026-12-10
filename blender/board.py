"""Composite the raw renders and build a labeled before/after board."""
import sys, glob, os
from PIL import Image, ImageDraw, ImageFont
import numpy as np
sys.path.insert(0, '/tmp/hr')
from bgcomp import sky

def warm(w, h):
    # hybrid: a sky toned to the site cobalt (#1E40AF) fading to a pale cobalt tint
    y = np.linspace(0, 1, h)[:, None]
    top = np.array([30, 64, 175]); bot = np.array([221, 228, 245])
    t = np.clip(y * 1.1, 0, 1) ** 0.85
    c = top * (1 - t) + bot * t
    return Image.fromarray(np.repeat(c[:, None, :], w, axis=1).reshape(h, w, 3).astype('uint8'))

frames = sys.argv[1].split(',')
out = sys.argv[2]; os.makedirs(out, exist_ok=True)
rows = []
for f in frames:
    pair = []
    for variant, bgf in (('before', sky), ('after', warm)):
        fg = Image.open(f'/tmp/hr/out/{variant}_{int(f):03d}.png').convert('RGBA')
        bg = bgf(*fg.size).convert('RGBA'); bg.alpha_composite(fg)
        im = bg.convert('RGB'); im.save(f'{out}/{variant}_{int(f):03d}.jpg', quality=88)
        pair.append(im)
    rows.append(pair)

W, H = rows[0][0].size; s = 0.5; w, h = int(W * s), int(H * s); pad = 24; head = 56
board = Image.new('RGB', (pad * 3 + w * 2, head + (h + pad) * len(rows)), (250, 249, 246))
d = ImageDraw.Draw(board)
try: font = ImageFont.load_default(size=26)
except TypeError: font = ImageFont.load_default()
d.text((pad, 14), 'Before (shipped)', fill=(20, 20, 19), font=font)
d.text((pad * 2 + w, 14), 'After (hybrid: new light, cobalt sky)', fill=(30, 64, 175), font=font)
for i, (a, b) in enumerate(rows):
    y = head + i * (h + pad)
    board.paste(a.resize((w, h)), (pad, y)); board.paste(b.resize((w, h)), (pad * 2 + w, y))
board.save(f'{out}/board.png')
print('board saved')
