"""Cuts Chester out of the uploaded photos and saves a depth map, for the 3D portrait and the story section.

usage: python cut-photos.py <folder with <name>.png, <name>-m.png (matte) and <name>-d.npy (depth)>
The mattes come from BiRefNet-portrait and the depth from MiDaS 2.1, both run on this machine. The faces are not changed.
"""
import sys, numpy as np, cv2
from PIL import Image

src, out = sys.argv[1], 'public/hello/'
for name, sizes in {'cover': (1440, 800), 'graduation': (1440, 800), 'standing': (1080, 640), 'beanie': (540,)}.items():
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
    if name == 'cover':
        d = np.load(f'{src}/{name}-d.npy').astype(np.float32); s = (m > .9).astype(np.float32)
        lo, hi = np.percentile(d[s > 0], [1, 99]); d = np.clip((d - lo) / (hi - lo), 0, 1)
        g = cv2.GaussianBlur(cv2.cvtColor(rgb.astype('uint8'), cv2.COLOR_RGB2GRAY).astype(np.float32) / 255, (0, 0), 9)
        d = np.clip(d * .8 + (g - .4) * .35, 0, 1)                    # light on skin stands in for the finer relief
        for r in (6, 24, 80): d = np.where(s > 0, d, cv2.GaussianBlur(d * s, (0, 0), r) / (cv2.GaussianBlur(s, (0, 0), r) + 1e-3)); s = np.maximum(s, cv2.GaussianBlur(s, (0, 0), r) > .02)
        Image.fromarray((cv2.resize(cv2.GaussianBlur(d.astype(np.float32), (0, 0), 4), (256, 256), interpolation=cv2.INTER_AREA) * 255).clip(0, 255).astype('uint8')).save(out + 'cover-depth.webp', quality=92)
