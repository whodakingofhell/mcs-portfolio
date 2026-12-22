# Step 3: crops and saves to public/work. Run from the repo root: python3 blender/orrery/stills/pack.py blender/orrery/stills
import sys,glob,os
from PIL import Image
S=sys.argv[1]
for f in sorted(glob.glob(S+'/pl-*.png')):
    n=os.path.basename(f)[3:-4]; a=Image.open(f).convert('RGB'); w=a.width
    # pull the last few levels to true black so the picture has no edge against the page
    a=a.point([0 if v<3 else v for v in range(256)]*3)
    if n!='saturn':
        x0,y0,x1,y1=a.convert('L').point(lambda v:255 if v>9 else 0).getbbox(); r=max(x1-x0,y1-y0)*0.53; cx,cy=(x0+x1)/2,(y0+y1)/2
        a=a.crop((round(cx-r),round(cy-r),round(cx+r),round(cy+r)))
        a=a.resize((1400,1400),Image.LANCZOS)
        w=a.width
    e=max(a.crop((0,0,w,4)).getextrema()+a.crop((0,0,4,a.height)).getextrema())
    a.save(f'public/work/{n}-v1.webp',quality=86,method=6)
    a.resize((w//2 if w>1600 else 800,a.height//2 if w>1600 else 800),Image.LANCZOS).save(f'public/work/{n}-v1-sm.webp',quality=84,method=6)
    print(n,a.size,'edge',e,a.getbbox(),os.path.getsize(f'public/work/{n}-v1.webp')//1024,'KB')
