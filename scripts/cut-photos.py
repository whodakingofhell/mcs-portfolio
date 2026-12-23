"""Cuts Chester out of the uploaded photos, for the introduction and the story section.

usage: python cut-photos.py <folder with <name>.png and <name>-m.png (matte)>
The mattes come from BiRefNet-portrait, run on this machine. The faces are not changed.
"""
import sys, numpy as np, cv2
from PIL import Image

src, out = sys.argv[1], 'public/hello/'
for name, sizes in {'cover': (1440, 800), 'standing': (1080, 640), 'beanie': (540,)}.items():
    rgb = np.asarray(Image.open(f'{src}/{name}.png').convert('RGB')).astype(np.float32)
    m = np.asarray(Image.open(f'{src}/{name}-m.png')).astype(np.float32) / 255
    m = np.clip((m - .06) / .88, 0, 1)
    # Under the soft edge, use the nearest solid colour so no old backdrop shows round the hair.
    solid = (m > .97).astype(np.float32); w = cv2.GaussianBlur(solid, (0, 0), 5) + 1e-4
    near = cv2.GaussianBlur(rgb * solid[..., None], (0, 0), 5) / w[..., None]
    k = np.clip((1 - m) * 1.6, 0, 1)[..., None] * (w[..., None] > .01)
    im = np.dstack([rgb * (1 - k) + near * k, m * 255]).clip(0, 255).astype('uint8')
    for s in sizes:
        a = Image.fromarray(im); a.resize((s, round(a.height * s / a.width)), Image.LANCZOS).save(f'{out}{name}-{s}.webp', quality=86, method=6)
