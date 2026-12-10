import json, os, sys, math
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import numpy as np
sys.path.insert(0,'/tmp/hr'); from bgcomp import sky
W,H=1280,720
OUT='/tmp/hr/out/final'; os.makedirs(OUT,exist_ok=True)
F=lambda p,s: ImageFont.truetype(p,s)
SANS_B='/tmp/fonts/instrument-sans-latin-700-normal.ttf'; SANS_M='/tmp/fonts/instrument-sans-latin-500-normal.ttf'
MONO='/usr/share/fonts/truetype/jetbrains-mono/JetBrainsMono-Regular.ttf'; MONO_B='/usr/share/fonts/truetype/jetbrains-mono/JetBrainsMono-Bold.ttf'
CYAN=(199,210,254); NAVY=(20,32,90)  # pale cobalt lines on cobalt panels (no neon)
proj=json.load(open('/tmp/hr/out/proj.json'))
SKY=sky(W,H).convert('RGBA')

def ease(t): t=max(0,min(1,t)); return 1-(1-t)**3
def white(im,a):
    if a<=0: return im
    return Image.blend(im, Image.new('RGBA',im.size,(255,255,255,255)), min(1,a))

calls=[('roof','ROOF','Gable, insulated',24,(70,-70)),('windows','WINDOWS','Double-glazed',36,(-230,-40)),
       ('door','ENTRY','Solid wood door',48,(-250,60)),('garage','GARAGE','1 car, roll-up door',60,(120,40)),
       ('lot','LOT','150 sqm lot, 110 sqm floor',72,(60,80))]
def callout(d, ov, f, name, title, val, f0, off):
    if f<f0: return
    p=proj[str(f)][name]; x,y=p[0],p[1]
    t=(f-f0)/8.0; k=ease(t)
    flick = 1.0 if (f-f0)>3 or (f-f0)%2==0 else 0.35
    ex,ey=x+off[0]*k, y+off[1]*k
    a=int(255*flick)
    # glow line
    g=ImageDraw.Draw(ov)
    g.line([(x,y),(ex,ey)],fill=CYAN+(int(90*flick),),width=7)
    d.line([(x,y),(ex,ey)],fill=CYAN+(a,),width=2)
    r=6; d.ellipse([x-r,y-r,x+r,y+r],outline=CYAN+(a,),width=2); d.ellipse([x-2.5,y-2.5,x+2.5,y+2.5],fill=CYAN+(a,))
    if t>=0.6:
        k2=ease((t-0.6)/0.6)
        ft=F(MONO_B,15); fv=F(SANS_M,21)
        tw=max(d.textlength(title,font=ft), d.textlength(val,font=fv))+28; th=64
        bx = ex if off[0]>=0 else ex-tw
        by = ey-th/2
        d.rounded_rectangle([bx,by,bx+tw,by+th],radius=8,fill=NAVY+(int(170*k2),),outline=CYAN+(int(230*k2*flick),),width=2)
        d.text((bx+14,by+9),title,font=ft,fill=CYAN+(int(255*k2),))
        d.text((bx+14,by+30),val,font=fv,fill=(255,255,255,int(255*k2)))

def tag(d,text,x,y,a,font=None,fill=(255,255,255)):
    font=font or F(MONO,15)
    w=d.textlength(text,font=font)+24
    d.rounded_rectangle([x,y,x+w,y+30],radius=15,fill=(10,20,40,int(140*a)))
    d.text((x+12,y+6),text,font=font,fill=fill+(int(255*a),))

def kinetic(d, text, x, y, size, f, f0, color=(255,255,255), echoes=True):
    """Big caps title that slides up from a mask with colour echoes, reference style."""
    if f<f0: return
    t=ease((f-f0)/10); font=F(SANS_B,size)
    dy=(1-t)*size*0.9
    if echoes and f-f0<14:
        for i,c in enumerate([(107,138,224),(30,64,175),(199,210,254)]):
            ee=max(0,1-(f-f0)/14); d.text((x-(i+1)*6*ee, y+dy+(i+1)*9*ee), text, font=font, fill=c+(int(200*ee),))
    d.text((x,y+dy),text,font=font,fill=color+(int(255*t),))

def frame_paper(i):
    im=Image.open(f'/tmp/hr/out/paper/{i:04d}.png').convert('RGBA')
    if i<=6: im=white(im,1-i/6)
    if i>=122: im=white(im,(i-122)/12)
    return im

def frame_sky(j):
    im=SKY.copy(); fg=Image.open(f'/tmp/hr/out/sky_fix/{j:04d}.png' if j<=105 and os.path.exists(f'/tmp/hr/out/sky_fix/{j:04d}.png') else f'/tmp/hr/out/sky/{j:04d}.png').convert('RGBA')
    if j>205:
        a=np.array(fg.getchannel('A'),dtype=np.float32)
        ramp=np.clip((np.arange(W)-0)/260.0,0,1)[None,:]
        fg.putalpha(Image.fromarray((a*ramp).astype('uint8')))
        im.alpha_composite(fg,(230,0))
    else: im.alpha_composite(fg)
    ov=Image.new('RGBA',(W,H),(0,0,0,0)); d=ImageDraw.Draw(ov)
    glow=Image.new('RGBA',(W,H),(0,0,0,0))
    if j<=105:
        for c in calls: callout(d,glow,j,*c)
        kinetic(d,'REAL ESTATE PLATFORMS',48,40,44,j,10)
        if j>=14: tag(d,'Listings, filters and specs, like this sample',50,96,ease((j-14)/10))
        tag(d,'Concept render, sample specs',W-300,H-52,1.0,font=F(MONO,13))
    elif j<=205:
        k=j-105
        kinetic(d,'WHAT I BUILD WITH',48,40,44,k,4)
    else:
        k=j-205
        if k>=40:
            kinetic(d,'MARK CHESTER SANTOS',48,40,44,k,40)
        if k>=50: tag(d,'AI automation, full-stack web apps and UI design',50,96,ease((k-50)/10))
        if k>=58: tag(d,'Available for remote work. mcs-portfolio.vercel.app',50,132,ease((k-58)/10))
    glow=glow.filter(ImageFilter.GaussianBlur(4))
    im.alpha_composite(glow); im.alpha_composite(ov)
    if j<=8: im=white(im,1-j/8)
    if j>=303: im=white(im,(j-303)/12)
    return im

def logoclip():
    os.makedirs('/tmp/hr/out/logoclip',exist_ok=True)
    for j in range(206,316):
        im=SKY.copy(); im.alpha_composite(Image.open(f'/tmp/hr/out/sky/{j:04d}.png').convert('RGBA'))
        im.convert('RGB').crop((160,0,1120,720)).save(f'/tmp/hr/out/logoclip/{j-205:04d}.png')

if __name__=='__main__':
    which=sys.argv[1]
    if which=='logoclip':
        logoclip(); sys.exit()
    rng=[int(x) for x in sys.argv[2:4]] if len(sys.argv)>3 else None
    if which=='paper':
        for i in range(rng[0] if rng else 1,(rng[1] if rng else 135)+1):
            frame_paper(i).convert('RGB').save(f'{OUT}/{i:04d}.png')
    else:
        for j in range(rng[0] if rng else 1,(rng[1] if rng else 315)+1):
            frame_sky(j).convert('RGB').save(f'{OUT}/{135+j:04d}.png')
