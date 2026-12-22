import sys,os,numpy as np; sys.path.insert(0,'/home/user/next/blender/planets')
from PIL import Image
T='/tmp/ast/package/src/assets/textures/'; O='/home/user/next/public/orrery/'
Image.MAX_IMAGE_PIXELS=None
def save(im,n,q=82):
    im.resize((2048,1024),Image.LANCZOS).save(O+n+'-2k-v1.webp',quality=q,method=6); im.resize((1024,512),Image.LANCZOS).save(O+n+'-1k-v1.webp',quality=q,method=6)
for n,f in dict(saturn='saturn-2k',mars='mars-2k',earth='earth-bmng-july-4k',moon='moon-lroc-2k',mercury='mercury-2k',neptune='neptune-2k',jupiter='jupiter-2k',venus='venus-2k-balanced').items():
    im=Image.open(T+f+'.jpg').convert('RGB'); print(n,im.size); save(im,n)
save(Image.open('/home/user/next/public/opening/earth-4k-v1.webp').convert('RGB'),'earth-air')
g=Image.open('gal.png'); g.save(O+'galaxy-2k-v1.webp',quality=84,method=6); g.resize((1024,1024),Image.LANCZOS).save(O+'galaxy-1k-v1.webp',quality=84,method=6)
