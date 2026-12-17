import glob, os
from PIL import Image
os.makedirs('/home/user/mcs-portfolio/public/scenes', exist_ok=True)
for f in sorted(glob.glob('/home/user/mcs-render/out/*.png')):
    n=os.path.basename(f)[:-4]; im=Image.open(f).convert('RGB')
    for w,q in ((1920,82),(960,80)):
        o=f'/home/user/mcs-portfolio/public/scenes/{n}-{w}.webp'
        im.resize((w,int(w*10/16)),Image.LANCZOS).save(o,'WEBP',quality=q,method=6)
        print(o, os.path.getsize(o)//1024,'KB')
