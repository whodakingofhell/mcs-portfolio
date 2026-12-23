"""Sixty covers for the shop's shelves. All drawn here from shapes: no real game, title, character or logo.
usage: python covers.py out.png     An atlas of 10 x 6 covers, 384 x 480 each."""
import sys, math, random
from PIL import Image, ImageDraw, ImageFilter, ImageChops
W,H,K=384,480,2; R=random.Random(20)
PAL=[((8,14,34),(38,70,140),(250,170,90),(255,236,200)),((30,6,18),(150,24,40),(250,120,50),(255,226,160)),((4,26,30),(10,96,104),(120,220,190),(240,255,240)),((20,12,44),(92,44,150),(240,110,170),(255,220,230)),((12,16,20),(60,74,88),(200,210,220),(255,255,255)),((38,22,8),(150,84,24),(244,190,80),(255,244,210)),((6,20,10),(30,90,50),(180,210,90),(250,250,200)),((2,8,20),(8,60,120),(60,170,240),(220,244,255)),((26,4,6),(110,10,20),(220,40,40),(255,200,190)),((14,14,16),(44,44,50),(236,120,30),(255,220,180))]
mix=lambda a,b,t: tuple(int(x+(y-x)*max(0,min(1,t))) for x,y in zip(a,b))
def sky(p,a=0,b=1,mid=.6):
    im=Image.new('RGB',(W*K,H*K)); d=ImageDraw.Draw(im)
    for y in range(H*K): t=y/(H*K); d.line((0,y,W*K,y),fill=mix(p[a],p[b],t/mid) if t<mid else mix(p[b],p[2],(t-mid)/(1-mid)*.8))
    return im,d
def glow(im,x,y,r,c,s=1.):
    g=Image.new('RGB',im.size); ImageDraw.Draw(g).ellipse((x-r,y-r,x+r,y+r),fill=mix((0,0,0),c,s)); return ImageChops.screen(im,g.filter(ImageFilter.GaussianBlur(r*.6)))
def ridge(d,y0,amp,c,n=7,jag=.55):
    pts=[y0+R.uniform(-amp,amp) for _ in range(3)]
    for k in range(n): amp*=jag; pts=[v for a,b in zip(pts,pts[1:]) for v in (a,(a+b)/2+R.uniform(-amp,amp))]+[pts[-1]]
    s=W*K/(len(pts)-1); d.polygon([(0,H*K)]+[(i*s,y) for i,y in enumerate(pts)]+[(W*K,H*K)],fill=c)
def stars(d,n,c,top=.7):
    for _ in range(n): x,y,r=R.uniform(0,W*K),R.uniform(0,H*K*top),R.choice([1,1,1,2,3]); d.ellipse((x-r,y-r,x+r,y+r),fill=c)
def peaks(p):
    im,d=sky(p); stars(d,70,p[3],.5); x,y=R.uniform(.25,.75)*W*K,R.uniform(.28,.42)*H*K; im=glow(im,x,y,150,p[3],.8); d=ImageDraw.Draw(im); r=R.uniform(60,120); d.ellipse((x-r,y-r,x+r,y+r),fill=p[3])
    for i in range(5): ridge(d,H*K*(.50+.09*i),110-i*10,mix(p[2],p[0],.25+i*.19))
    return im
def city(p):
    im,d=sky(p,mid=.8); im=glow(im,W*K/2,H*K*.62,260,p[2],.8); d=ImageDraw.Draw(im)
    for lay in range(3):
        x=-20; c=mix(p[1],p[0],.35+lay*.32)
        while x<W*K:
            w=R.uniform(36,100); h=R.uniform(.18,.62-.1*lay)*H*K; y=H*K-h; d.rectangle((x,y,x+w,H*K),fill=c)
            if R.random()<.4: d.line((x+w/2,y,x+w/2,y-R.uniform(20,70)),fill=c,width=4)
            for wy in range(int(y)+14,H*K,16):
                for wx in range(int(x)+8,int(x+w)-10,14):
                    if R.random()<.22+.1*lay: d.rectangle((wx,wy,wx+6,wy+8),fill=mix(p[2],p[3],R.random()))
            x+=w+R.choice([0,2,6])
    return im
def road(p):
    im,d=sky(p,mid=.52); hz=int(H*K*.55); im=glow(im,W*K/2,hz-90,170,p[2],1); d=ImageDraw.Draw(im)
    for i in range(-22,23): pass
    r=140; d.ellipse((W*K/2-r,hz-90-r,W*K/2+r,hz-90+r),fill=p[3]); ridge(d,hz-14,34,mix(p[1],p[0],.7)); d.rectangle((0,hz,W*K,H*K),fill=mix(p[0],p[1],.25))
    for i in range(1,16): y=hz+(H*K-hz)*(i/15)**2.2; d.line((0,y,W*K,y),fill=mix(p[1],p[2],.4),width=2)
    c=W*K/2; d.polygon([(c-12,hz),(c+12,hz),(c+330,H*K),(c-330,H*K)],fill=mix(p[0],(0,0,0),.4)); d.line((c-12,hz,c-330,H*K),fill=p[3],width=6); d.line((c+12,hz,c+330,H*K),fill=p[3],width=6)
    for i in range(7): a,b=(i/7)**2,((i+.5)/7)**2; y0,y1=hz+(H*K-hz)*a,hz+(H*K-hz)*b; d.polygon([(c-1-9*a,y0),(c+1+9*a,y0),(c+1+9*b,y1),(c-1-9*b,y1)],fill=p[3])
    y=H*K*.80; d.rounded_rectangle((c-92,y-40,c+92,y+34),18,fill=mix(p[2],p[0],.3)); d.polygon([(c-62,y-40),(c-44,y-86),(c+44,y-86),(c+62,y-40)],fill=mix(p[0],(0,0,0),.2)); [d.rounded_rectangle((c+s-22,y-18,c+s+22,y-4),5,fill=(255,70,50)) for s in(-60,60)]; [d.rounded_rectangle((c+s-18,y+20,c+s+18,y+52),6,fill=(8,8,8)) for s in(-68,68)]
    return im
def planet(p):
    im=Image.new('RGB',(W*K,H*K),mix(p[0],(0,0,0),.5)); im=glow(im,R.uniform(0,W*K),R.uniform(0,H*K),320,p[1],.7); d=ImageDraw.Draw(im); stars(d,260,p[3],1); x,y,r=R.uniform(.3,.7)*W*K,R.uniform(.38,.6)*H*K,R.uniform(150,240); g=Image.new('RGB',im.size); m=Image.new('L',im.size); ImageDraw.Draw(m).ellipse((x-r,y-r,x+r,y+r),fill=255); e=ImageDraw.Draw(g)
    for yy in range(int(y-r),int(y+r)): e.line((x-r,yy+10*math.sin(yy*.05),x+r,yy-26),fill=mix(p[1],p[2],.5+.5*math.sin(yy*.045+2*math.sin(yy*.013))),width=2)
    sh=Image.new('L',im.size); ImageDraw.Draw(sh).ellipse((x-r*1.25,y-r*1.25,x+r*.75,y+r*.75),fill=255); g=ImageChops.multiply(g,Image.merge('RGB',[sh.filter(ImageFilter.GaussianBlur(50))]*3)); im.paste(g,(0,0),m); d=ImageDraw.Draw(im)
    for k in range(9): rr=r*(1.35+.07*k); d.arc((x-rr,y-rr*.26,x+rr,y+rr*.26),-8 if k%3 else 0,188,fill=mix(p[2],p[3],k/9),width=5)
    return im
def shards(p):
    im=Image.new('RGB',(W*K,H*K),p[0]); d=ImageDraw.Draw(im); cx,cy=W*K/2,H*K*.46
    for i in range(46): a=R.uniform(0,math.tau); b=a+R.uniform(.04,.22); l=R.uniform(.5,1.4)*H*K; r=R.uniform(20,150); d.polygon([(cx+r*math.cos(a),cy+r*math.sin(a)),(cx+l*math.cos(a),cy+l*math.sin(a)),(cx+l*math.cos(b),cy+l*math.sin(b))],fill=mix(p[R.choice([1,1,2])],p[0],R.uniform(0,.75)))
    im=glow(im,cx,cy,110,p[3],1); d=ImageDraw.Draw(im); s=R.choice([3,4,5,6]); r=120; d.polygon([(cx+r*math.cos(i*math.tau/s-math.pi/2),cy+r*math.sin(i*math.tau/s-math.pi/2)) for i in range(s)],fill=p[3]); r=84; d.polygon([(cx+r*math.cos(i*math.tau/s-math.pi/2),cy+r*math.sin(i*math.tau/s-math.pi/2)) for i in range(s)],fill=p[0]); return im
def sea(p):
    im,d=sky(p,mid=.5); x=R.uniform(.3,.7)*W*K; im=glow(im,x,H*K*.36,150,p[3],1); d=ImageDraw.Draw(im); d.ellipse((x-80,H*K*.36-80,x+80,H*K*.36+80),fill=p[3])
    for i in range(12): y=H*K*(.50+i*.045); f=R.uniform(.008,.016); o=R.uniform(0,9); d.polygon([(0,H*K)]+[(xx,y+(5+i*2.4)*math.sin(xx*f+o)+(2+i)*math.sin(xx*f*2.7+o*2)) for xx in range(0,W*K+8,8)]+[(W*K,H*K)],fill=mix(p[2],p[0],.12+i*.075))
    bx,by=W*K*.44,H*K*.60; d.polygon([(bx-90,by),(bx+100,by),(bx+70,by+34),(bx-66,by+34)],fill=p[0]); d.polygon([(bx,by-6),(bx,by-190),(bx+86,by-6)],fill=p[3]); d.polygon([(bx-10,by-6),(bx-10,by-150),(bx-66,by-6)],fill=mix(p[3],p[2],.5)); return im
def forest(p):
    im,d=sky(p,mid=.9); im=glow(im,W*K*.5,H*K*.5,230,p[3],.85); 
    for lay in range(4):
        d=ImageDraw.Draw(im); c=mix(p[1],p[0],.15+lay*.28); 
        for i in range(16-lay*2): x=R.uniform(-20,W*K+20); w=R.uniform(60,120)*(1+lay*.3); y=H*K*R.uniform(.20,.42)+lay*50; [d.polygon([(x,y+j*w*.75),(x-w*(.4+.22*j),y+(j+1.5)*w),(x+w*(.4+.22*j),y+(j+1.5)*w)],fill=c) for j in range(6)]; d.rectangle((x-6,y,x+6,H*K),fill=c)
        d.rectangle((0,H*K*(.80+lay*.05),W*K,H*K),fill=c)
    x,y=W*K*.5,H*K*.80; d=ImageDraw.Draw(im); d.ellipse((x-13,y-120,x+13,y-94),fill=p[3]); d.polygon([(x-24,y-90),(x+24,y-90),(x+36,y),(x-36,y)],fill=p[2]); d.line((x+30,y-130,x+30,y+4),fill=p[3],width=5); return im
def blocks(p):
    im=Image.new('RGB',(W*K,H*K),p[0]); d=ImageDraw.Draw(im); c=48; g=[[R.random()<.42 for _ in range(6)] for _ in range(14)]
    for j in range(20):
        for i in range(8): 
            m=min(i,15-i); d.rectangle((i*96+4,j*48+4,i*96+92,j*48+44),fill=mix(p[0],p[1],R.uniform(.1,.5)))
    for j,row in enumerate(g):
        for i,v in enumerate(row):
            if v:
                for X in(i,11-i): x,y=96+X*c,150+j*c; d.rectangle((x,y,x+c-3,y+c-3),fill=mix(p[2],p[3],j/14)); d.rectangle((x+7,y+7,x+c-16,y+13),fill=p[3])
    return im
def ship(p):
    im=Image.new('RGB',(W*K,H*K),mix(p[0],(0,0,0),.3)); d=ImageDraw.Draw(im); cx,cy=W*K*.5,H*K*.30
    for i in range(170): a=R.uniform(0,math.tau); r=R.uniform(90,900); l=r*R.uniform(.1,.35); d.line((cx+r*math.cos(a),cy+r*math.sin(a),cx+(r+l)*math.cos(a),cy+(r+l)*math.sin(a)),fill=mix(p[1],p[3],R.random()),width=R.choice([1,2,4]))
    im=glow(im,cx,cy,90,p[3],1); im=glow(im,W*K*.5,H*K*.74,120,p[2],.9); d=ImageDraw.Draw(im); x,y=W*K*.5,H*K*.66; d.polygon([(x,y-190),(x+46,y+40),(x+230,y+120),(x+60,y+110),(x,y+80),(x-60,y+110),(x-230,y+120),(x-46,y+40)],fill=mix(p[1],p[3],.35)); d.polygon([(x,y-190),(x+46,y+40),(x,y+80)],fill=p[3]); d.polygon([(x,y-60),(x+18,y),(x,y+30),(x-18,y)],fill=p[0]); return im
def pitch(p):
    im=Image.new('RGB',(W*K,H*K),p[0]); d=ImageDraw.Draw(im)
    for i in range(11): d.polygon([(W*K*.5+(i-5.5)*50,H*K*.36),(W*K*.5+(i-4.5)*50,H*K*.36),(W*K*.5+(i-4.5)*210,H*K),(W*K*.5+(i-5.5)*210,H*K)],fill=mix(p[1],p[2],.12 if i%2 else .3))
    for x in(.16,.84): im=glow(im,W*K*x,H*K*.14,90,p[3],1)
    d=ImageDraw.Draw(im); [d.ellipse((W*K*x+a*26-9,H*K*.14+b*26-9,W*K*x+a*26+9,H*K*.14+b*26+9),fill=p[3]) for x in(.16,.84) for a in(-1,0,1) for b in(-1,0,1)]
    x,y,r=W*K*.5,H*K*.60,118; d.ellipse((x-r,y-r,x+r,y+r),fill=p[3]); [d.polygon([(x+q*math.cos(t)+s*26*math.cos(u*math.tau/5),y+q*math.sin(t)+s*26*math.sin(u*math.tau/5)) for u in range(5)],fill=p[0]) for q,s,t in [(0,1.25,0)]+[(84,.95,k*math.tau/5+.6) for k in range(5)]]; return im
KIND=[peaks,city,road,planet,shards,sea,forest,blocks,ship,pitch]; atlas=Image.new('RGB',(W*10,H*6))
for n in range(60):
    p=PAL[(n*7+n//10*3)%10]; im=KIND[n%10](p).resize((W,H),Image.LANCZOS); d=ImageDraw.Draw(im)
    # where a title would sit: a few solid blocks, never readable letters
    top=R.random()<.6; y=26 if top else H-86; x=(W-(w:=R.randint(190,300)))//2; c=p[3] if top or n%3 else p[2]; q=x
    while q<x+w: b=R.randint(14,26); d.rectangle((q,y,q+b-5,y+34),fill=c); q+=b
    d.rectangle((W//2-60,y+42,W//2+60,y+47),fill=c); d.rectangle((0,H-14,W,H),fill=p[2]); atlas.paste(im,((n%10)*W,(n//10)*H))
atlas.save(sys.argv[1])
