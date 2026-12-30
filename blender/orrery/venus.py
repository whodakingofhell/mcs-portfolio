"""Original false-colour cloud bands for Venus. Run from the project root with numpy, scipy and Pillow."""
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates

out = Path("public/orrery")
rng = np.random.default_rng(84)
lat, lon = np.mgrid[-1:1:1024j, 0:1:2048j].astype("float32")
def cloud(x, y, n, m):
    field = rng.standard_normal((m, n)).astype("float32")
    return map_coordinates(field, [y*m, x*n], mode="grid-wrap", order=3)

# A sheared cloud deck. Longitude repeats while the turbulence tapers at both poles.
weight = np.cos(lat*np.pi/2)
x = lon + .27*lat**2
y = lat + weight*(.046*np.sin(2*np.pi*x) + .021*cloud(x, lat, 5, 7))
for n in (8, 18, 42, 86):
    y += weight * (.085/n) * cloud(x, y, n, 2*n)
f = .45 + .16*np.sin(12*y+1.4) + .055*np.sin(43*y)
for n in (4, 8, 16, 32, 64, 128, 256):
    f += weight*(.28/n**.43)*cloud(x,y,n,n*3)
f = np.clip(f, 0, 1)
palette = ['251326','613147','b55852','f59774','ffce95','fff2cd']
rgb = np.array([list(bytes.fromhex(p)) for p in palette])
pixels = np.stack([np.interp(f, np.linspace(0,1,len(rgb)), c) for c in rgb.T], axis=2)
im = Image.fromarray(pixels.astype('uint8'))
for k in (1, 2):
    im.resize((1024*k,512*k), Image.Resampling.LANCZOS).save(out/f'venus-{k}k-v1.webp',quality=92)
# Match the index's 144px cells and keep Jupiter last.
v, u = np.mgrid[-1:1:576j,-1:1:576j] / .86
z = np.sqrt(np.maximum(0, 1-u*u-v*v))
light = np.maximum(0,-.72*u-.32*v+.48*z)**.68
tex = pixels[(np.arcsin(np.clip(v,-1,1))*325+512).astype(int), (np.arctan2(u,z)*325+1024).astype(int)]
icon = Image.fromarray(np.clip(tex*(light[...,None]+.055),0,255).astype('uint8'))
icon.putalpha(Image.fromarray((255*(z>0)).astype('uint8')))
old = Image.open(out/'index.webp').convert('RGBA')
sheet = Image.new('RGBA',(144,144*8))
sheet.paste(old.crop((0,0,144,864)))
sheet.paste(icon.resize((144,144),Image.Resampling.LANCZOS),(0,864))
sheet.paste(old.crop((0,old.height-144,144,old.height)),(0,1008))
sheet.save(out/'index.webp', lossless=True)

# Render the same cloud deck for project navigation and the reduced-motion orbit.
from scipy.ndimage import map_coordinates as sample
for side, suffix in [(1400, ""), (800, "-sm")]:
    v, u = np.mgrid[:side, :side].astype("float32") / (side/2) - 1
    z = np.sqrt(np.maximum(0, 1-u*u-v*v))
    uv = [(np.arcsin(np.clip(v,-1,1))/np.pi+.5)*1023, (np.arctan2(u,z)/(2*np.pi)+.5)*2047]
    tex = np.stack([sample(pixels[:,:,i], uv, order=1) for i in range(3)], axis=2)
    for mode, sun in [("", .49), ("-dark", -.95)]:
        light = np.maximum(0,-.68*u-.32*v+sun*z)**.68
        glow = (1-z)**3
        col = tex*(light[...,None]+.025) + glow[...,None]*[70,35,28]
        sphere = Image.fromarray(np.clip(col,0,255).astype("uint8"))
        sphere.putalpha(Image.fromarray((255*(z>0)).astype("uint8")))
        sphere.save(Path("public/work")/f"venus{mode}-v1{suffix}.webp",quality=91)
