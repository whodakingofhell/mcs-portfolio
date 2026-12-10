# composite transparent frame over sky gradient
import sys; from PIL import Image
import numpy as np
def sky(w,h):
    y=np.linspace(0,1,h)[:,None]
    top=np.array([42,120,220]); bot=np.array([214,234,250])
    t=np.clip(y*1.15,0,1)**0.9
    c=top*(1-t)+bot*t
    a=np.repeat(c[:,None,:],w,axis=1).reshape(h,w,3)
    return Image.fromarray(a.astype('uint8'))
if __name__=='__main__':
    for f in sys.argv[1:]:
        im=Image.open(f).convert('RGBA'); bg=sky(*im.size).convert('RGBA'); bg.alpha_composite(im); bg.convert('RGB').save(f.replace('.png','_c.png'))
