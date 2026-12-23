# Packs the painted sky for the site. usage: python pack.py sky.ppm pair.png outdir
import sys; from PIL import Image
s,p,o=sys.argv[1:4]; a=Image.open(s).convert('RGB')
for w,q in((6144,80),(3072,76)): a.resize((w,round(w*85/360)),Image.LANCZOS).save(f'{o}/heaven-{w}-v1.webp',quality=q,method=6)
b=Image.open(p).convert('RGB'); b.save(f'{o}/pair-1536-v1.webp',quality=84,method=6); b.resize((768,384),Image.LANCZOS).save(f'{o}/pair-768-v1.webp',quality=82,method=6)
