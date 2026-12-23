# Point of sale: two tills reach for the last tin in the same moment. One sale goes through, the other is told there is none left, and the count drops from 1 to 0 once.
# usage: python till.py W H samples outdir frames...|all
from common import *
from PIL import Image, ImageDraw, ImageFont
TMP='/tmp/till-art'; os.makedirs(TMP,exist_ok=True)
F=lambda s,w=600:(lambda f:(f.set_variation_by_axes([100,w]) if hasattr(f,'set_variation_by_axes') and _var(f) else None,f)[1])(ImageFont.truetype(os.path.join(HERE,'sign.ttf'),s))
def _var(f):
    try: return len(f.get_variation_axes())==2
    except Exception: return False
def art(name,w,h,bg,draw): im=Image.new('RGB',(w,h),bg); draw(ImageDraw.Draw(im)); p=f'{TMP}/{name}.png'; im.save(p); return p
GRN,AMB,INK=(96,226,158),(255,176,84),(236,240,242)
def thumb(q,x,y,k):
    if k==0: q.rounded_rectangle((x,y,x+58,y+58),8,fill=(52,40,30)); q.rounded_rectangle((x+16,y+10,x+42,y+50),4,fill=(214,204,184)); q.rectangle((x+16,y+22,x+42,y+34),fill=(60,110,76))
    if k==1: q.rounded_rectangle((x,y,x+58,y+58),8,fill=(24,42,48)); q.rounded_rectangle((x+8,y+20,x+50,y+42),9,fill=(196,206,210))
    if k==2: q.rounded_rectangle((x,y,x+58,y+58),8,fill=(56,20,18)); q.rounded_rectangle((x+14,y+9,x+44,y+50),4,fill=(150,34,28)); q.rectangle((x+14,y+20,x+44,y+35),fill=(236,220,184))
def screen(n,mode,k,i):
    """The till's own screen, drawn again for every frame. mode: ask, yes, no. k: how far the check is."""
    im=Image.new('RGB',(1200,800),(8,11,14)); q=ImageDraw.Draw(im); col={'ask':INK,'yes':GRN,'no':AMB}[mode]
    q.rectangle((0,0,1200,84),fill=(17,23,28)); q.text((40,42),'Till '+n,font=F(40,650),fill=(206,214,220),anchor='lm'); q.text((1160,42),'20:14',font=F(38),fill=(150,164,174),anchor='rm'); q.ellipse((1030,34,1046,50),fill=tuple(int(c*(.62+.38*beat(i,2,ord(n)))) for c in GRN))
    for r,(a,b) in enumerate((('Rice','5 kg'),('Soap','1 bar'),('Coffee','250 g'))):
        y=112+r*112; last=r==2; q.rounded_rectangle((28,y,540,y+94),12,fill=(26,34,40) if last else (13,18,22)); thumb(q,46,y+18,r); g=.35 if last and mode=='no' else 1; q.text((126,y+32),a,font=F(38,600),fill=tuple(int(c*g) for c in INK),anchor='lm'); q.text((126,y+68),b,font=F(27),fill=(130,144,154),anchor='lm'); q.text((516,y+47),'1' if not(last and mode=='no') else '0',font=F(40,600),fill=col if last else (150,164,174),anchor='rm')
        if last and mode=='no': q.line((126,y+33,232,y+33),fill=AMB,width=4)
    q.line((28,470,540,470),fill=(32,42,49),width=3); q.text((40,512),'Items',font=F(34),fill=(150,164,174),anchor='lm'); q.text((516,512),'2' if mode=='no' else '3',font=F(40,650),fill=INK,anchor='rm')
    cx,cy=872,270; q.ellipse((cx-104,cy-104,cx+104,cy+104),outline=(28,37,43),width=14)
    if mode=='ask': a=i*13; q.arc((cx-104,cy-104,cx+104,cy+104),a,a+90+60*math.sin(i*.2),fill=INK,width=14)
    else:
        q.arc((cx-104,cy-104,cx+104,cy+104),-90,-90+360*k,fill=col,width=14)
        if mode=='yes': q.line([(cx-46,cy+4),(cx-14,cy+38),(cx+50,cy-34)],fill=col,width=17,joint='curve')
        else: q.line((cx-40,cy,cx+40,cy),fill=col,width=17)
    big,small={'ask':('Checking','Is it still there?'),'yes':('Sold','The last one is yours'),'no':('None left','Nothing was charged')}[mode]
    q.text((cx,470),big,font=F(108,640),fill=col,anchor='mm'); q.text((cx,560),small,font=F(38),fill=(176,188,196),anchor='mm')
    for b,(x0,x1,w) in enumerate(((28,280,'Hold'),(300,540,'Clear'),(620,1164,{'ask':'Please wait','yes':'Next customer','no':'Take it off'}[mode]))): on=b==2 and mode!='ask'; q.rounded_rectangle((x0,650,x1,760),14,fill=tuple(int(c*(.30 if mode=='no' else .26)) for c in col) if on else (18,24,29),outline=col if on else (38,49,57),width=3); q.text(((x0+x1)/2,705),w,font=F(42,600),fill=col if on else (130,144,154),anchor='mm')
    return im
def show(m,path,im):
    im.save(path); n=next(n for n in m.node_tree.nodes if n.type=='TEX_IMAGE'); old=n.image; n.image=bpy.data.images.load(path); bpy.data.images.remove(old)      # a new picture each time, or the renderer keeps the first
[screen(n,'ask',0,0).save(f'{TMP}/scr-{n}.png') for n in 'AB']
def digit(c): return art('d'+c,600,800,(13,14,15),lambda q:(q.text((300,398),c,font=F(820,640),fill=(240,234,220),anchor='mm')))
D1,D0=digit('1'),digit('0')
def rosette(q,cx,cy,r0,r1,n,col,w=2):
    for k in range(n): a=k*math.tau/n; q.line((cx+r0*math.cos(a),cy+r0*math.sin(a),cx+r1*math.cos(a+.22),cy+r1*math.sin(a+.22)),fill=col,width=w); q.line((cx+r0*math.cos(a),cy+r0*math.sin(a),cx+r1*math.cos(a-.22),cy+r1*math.sin(a-.22)),fill=col,width=w)
def bars(q,x,y,w,h,seed=1,ink=(24,22,22)):
    z=random.Random(seed); u=x
    while u<x+w: b=z.choice([3,3,5,8]); q.rectangle((u,y,min(u+b,x+w),y+h),fill=ink); u+=b+z.choice([4,6,9])
def label(q):
    gold,cream_,red=(206,160,78),(240,228,200),(112,22,20)
    for y0,y1 in((0,60),(740,800)): q.rectangle((0,y0,2400,y1),fill=gold)
    for y0 in(74,718): q.rectangle((0,y0,2400,y0+7),fill=gold)
    for x in(0,1200):
        cx=x+600; q.rounded_rectangle((cx-410,120,cx+410,680),250,fill=(84,14,14)); rosette(q,cx,400,120,470,120,(150,64,40),2); q.rounded_rectangle((cx-352,214,cx+352,586),186,fill=cream_); q.rounded_rectangle((cx-336,230,cx+336,570),170,outline=red,width=6); q.rounded_rectangle((cx-322,244,cx+322,556),156,outline=gold,width=3)
        q.text((cx,376),'COFFEE',font=F(186,720),fill=red,anchor='mm'); q.text((cx,494),'DARK ROAST',font=F(56,600),fill=(70,40,26),anchor='mm')
        q.text((cx,292),'250 g',font=F(50,600),fill=(70,40,26),anchor='mm'); q.rectangle((x+1064 if x==0 else x+1064,220,x+1136,580),fill=cream_); bars(q,x+1074,236,52,328,5)
LB=art('label',2400,800,(122,26,22),label)
GOODS=['COFFEE','RICE','TEA','SALT','SUGAR','COCOA','SOAP','FLOUR','OATS','BEANS','HONEY','MATCHES','PEPPER','STARCH']
SHADE=[((116,30,24),(238,226,198),(206,160,78)),((18,62,70),(232,226,206),(222,120,62)),((196,132,44),(250,238,206),(92,30,22)),((36,40,48),(226,216,194),(190,74,44)),((34,74,50),(236,228,200),(214,166,80)),((214,204,178),(120,34,26),(40,66,74)),((58,36,64),(236,222,200),(214,150,72))]
def good(k):
    a,b,c=SHADE[k%len(SHADE)]; w=GOODS[k%len(GOODS)]; st=k%4
    def d(q):
        for x in(0,600):
            cx=x+300
            if st==0: q.rectangle((x,0,x+600,56),fill=c); q.rectangle((x,344,x+600,400),fill=c); q.ellipse((cx-190,70,cx+190,330),fill=b); q.ellipse((cx-178,82,cx+178,318),outline=a,width=4); ink=a
            if st==1: [q.line((x+u,0,x+u+200,400),fill=tuple(int(m*.82) for m in a),width=10) for u in range(-200,600,34)]; q.rectangle((cx-215,96,cx+215,304),fill=b); q.rectangle((cx-203,108,cx+203,292),outline=c,width=5); ink=a
            if st==2: rosette(q,cx,200,40,420,72,tuple(int(m*.80) for m in a),3); q.rectangle((x,128,x+600,272),fill=c); ink=b
            if st==3: q.rectangle((x,250,x+600,400),fill=b); q.rectangle((x,238,x+600,250),fill=c); ink=b
            y=200 if st!=3 else 130; q.text((cx,y),w,font=F(92 if len(w)<7 else 76,700),fill=ink,anchor='mm')
            if st==3: [q.rectangle((cx-150+(u%2)*20,280+u*26,cx+150-(u*37)%90,288+u*26),fill=a) for u in range(3)]
            else: q.rectangle((cx-90,y+54,cx+90,y+59),fill=c if st!=2 else b)
    return art('g%d'%k,1200,400,a,d)
def tag(k): return art('tag%d'%k,300,170,(228,218,192),lambda q:(q.text((150,52),GOODS[k%len(GOODS)],font=F(54,650),fill=(40,34,30),anchor='mm'),bars(q,40,94,220,50,k)))
def legend(c,bg): return art('k_'+'-'.join(str(ord(q)) for q in c),120,96,bg,lambda q:q.text((60,48),c,font=F(56 if len(c)<2 else 34,600),fill=(26,26,28) if sum(bg)>300 else (232,232,228),anchor='mm'))
def slip(q):
    q.text((200,80),'RECEIPT',font=F(48,700),fill=(30,30,34),anchor='mm'); y=150
    for a,b in(('Rice',''),('Coffee',''),('Total','')): q.text((40,y),a,font=F(38),fill=(40,40,44),anchor='lm'); q.rectangle((270,y-10,360,y+10),fill=(60,60,64)); y+=64
    q.line((40,y,360,y),fill=(60,60,64),width=3); q.text((200,y+60),'Stock saved: 0',font=F(38,600),fill=(30,30,34),anchor='mm')
    for i in range(46): w=2+(i*7)%5; q.rectangle((46+i*6.8,y+120,46+i*6.8+w,y+220),fill=(30,30,34))
RC=art('slip',400,760,(236,232,222),slip)
def pic(name,path,emit=0,rough=.4,path2=None,coat=0):
    m=mat(name,(1,1,1),rough,coat=coat); n=m.node_tree.nodes; l=m.node_tree.links; p=bsdf(m).inputs; t=n.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(path); t.interpolation='Cubic'; out=t.outputs[0]; k=None
    if path2: u=n.new('ShaderNodeTexImage'); u.image=bpy.data.images.load(path2); x=n.new('ShaderNodeMix'); x.data_type='RGBA'; x.inputs[0].default_value=0; l.new(out,x.inputs[6]); l.new(u.outputs[0],x.inputs[7]); out=x.outputs[2]; k=x.inputs[0]
    l.new(out,p['Base Color']) 
    if emit: l.new(out,p['Emission Color']); p['Emission Strength'].default_value=emit
    return m,k
oak=wood('oak',(.040,.019,.009),(.125,.062,.028),(3.0,48,48),.30); shell=mat('shell',(.020,.022,.025),.34,coat=.5,bump=220,depth=.0006); cream=mat('cream',(.46,.43,.37),.38,coat=.4,bump=260,depth=.0005); steel=mat('steel',(.42,.43,.45),.24,metal=1); brass=mat('brass',(.74,.46,.17),.24,metal=1,bump=140,depth=.0002); rubber=mat('rubber',(.012,.012,.013),.6); key=mat('key',(.30,.29,.27),.42,coat=.3); keyg=mat('keyg',(.05,.30,.17),.4,coat=.4); keyr=mat('keyr',(.42,.05,.035),.4,coat=.4); black=mat('black',(.004,.004,.005),.35); wall=mat('wall',(.020,.022,.027),.75,bump=9,depth=.004,vary=.25)
glow=lambda n,c,e:mat(n,c,emit=e)
# the shop at night: a counter, a wall far behind with shelves out of the light
mw=oak.node_tree; g_=mw.nodes.new('ShaderNodeNewGeometry'); sc_=mw.nodes.new('ShaderNodeTexNoise'); sc_.inputs['Scale'].default_value=2.3; sc_.inputs['Detail'].default_value=9; sc_.inputs['Roughness'].default_value=.68; mw.links.new(g_.outputs['Position'],sc_.inputs['Vector']); rg=mw.nodes.new('ShaderNodeMapRange'); [setattr(rg.inputs[a],'default_value',b) for a,b in(('From Min',.34),('From Max',.70),('To Min',.20),('To Max',.58))]; mw.links.new(sc_.outputs[0],rg.inputs['Value']); mw.links.new(rg.outputs[0],bsdf(oak).inputs['Roughness']); mw.links.new(rg.outputs[0],bsdf(oak).inputs['Coat Roughness'])      # hands and years have dulled the varnish in places
y=-.75
for b_ in(.27,.31,.25,.33,.34): put(cube((5.2,b_-.003,.055),oak,.004),(0,y+b_/2,-.0275)); y+=b_
put(cube((5.2,1.46,.05),oak),(0,0,-.085)); put(cube((5.2,.05,1.2),oak),(0,-.66,-.70)); [put(cube((.70,.014,.80),oak,.010),(-2.05+k*.82,-.692,-.62)) for k in range(6)]; put(cube((5.2,.012,.016),brass,.003),(0,-.754,-.030)); put(cube((16,.1,9),wall),(0,3.2,1.2)); put(cube((16,9,.1),wall),(0,0,-1.3))
R=random.Random(8); steel2=mat('steel2',(.36,.36,.37),.34,metal=1); lid=[mat('lid%d'%k,c,.35,metal=.6,coat=.3) for k,c in enumerate([(.10,.012,.010),(.42,.30,.12),(.03,.05,.06)])]; ln=glow('ln',(1,.50,.20),.55); glass=[mat('gb%d'%k,c,.06,coat=1) for k,c in enumerate([(.012,.045,.022),(.10,.028,.006),(.03,.034,.036)])]; fillm=[mat('fi%d'%k,c,.6,bump=130,depth=.006,vary=.6) for k,c in enumerate([(.09,.035,.012),(.42,.36,.24),(.26,.10,.02),(.10,.13,.04)])]; kraft=mat('kraft',(.27,.165,.085),.8,bump=36,depth=.003,vary=.15); gm=[pic('gm%d'%k,good(k),0,.42,coat=.25)[0] for k in range(28)]; tg=[pic('tg%d'%k,tag(k),0,.7)[0] for k in range(14)]
def item(k,kind,x,y,z,w,h):
    m=gm[k%28]; rz=R.gauss(0,.10)+math.pi/2+math.pi; W_=lambda zc,hh,rr:put(wrap(rr,hh,m,48),(x,y,zc),(0,0,rz-math.pi/2+.02))
    if kind=='tin': put(lathe([(0,0),(w*.97,0),(w*1.03,.004),(w*1.03,.010),(w,.014),(w,h-.014),(w*1.03,h-.010),(w*1.03,h-.004),(w*.97,h),(w*.94,h-.008),(0,h-.008)],steel2,40),(x,y,z)); W_(z+h/2,h-.034,w*1.004)
    elif kind=='jar': f=fillm[k%4]; put(lathe([(0,0),(w*.9,0),(w,.010),(w,h*.80),(w*.80,h*.88)],f,40),(x,y,z)); put(cyl(w*.86,h*.13,lid[k%3],v=40,bev=.004),(x,y,z+h*.94)); W_(z+h*.40,h*.40,w*1.006)
    elif kind=='bottle': put(lathe([(0,0),(w*.92,0),(w,.008),(w,h*.56),(w*.80,h*.66),(w*.34,h*.76),(w*.32,h*.93),(w*.40,h*.935),(w*.40,h),(0,h)],glass[k%3],40),(x,y,z)); W_(z+h*.32,h*.34,w*1.006)
    elif kind=='sack': put(lathe([(0,0),(w*.86,0),(w,.03),(w*1.04,h*.4),(w*.93,h*.74),(w*.50,h*.84),(w*.42,h*.88),(w*.62,h),(w*.50,h*.99),(0,h*.90)],kraft,40),(x,y,z)); W_(z+h*.42,h*.36,w*1.05)
    else: e=empty((x,y,z),(0,0,R.gauss(0,.05))); put(cube((w*2,w*1.3,h),m,.003),(0,0,h/2),parent=e); quad(w*2-.006,h-.006,m,(0,-w*.65-.0012,h/2),(0,0,0),e).data.uv_layers[0].data.foreach_set('uv',[0,0,.5,0,.5,1,0,1])
SHX=(-4.3,-2.72,-1.98,-.1,1.72,3.6)       # uprights; the narrow bay holds the clock
for x in SHX: put(cube((.045,.40,2.5),oak,.004),(x,2.95,1.10))
for s in range(5):
    z=.02+s*.47; [put(cube((b-a-.045,.40,.032),oak,.003),((a+b)/2,2.95,z)) for a,b in zip(SHX,SHX[1:]) if not(a==-2.72 and s in(2,3))]
    for a,b in zip(SHX,SHX[1:]):
        if a==-2.72 and s in(2,3): continue
        put(cube((b-a-.05,.010,.007),ln),((a+b)/2,2.768,z-.020)); light('AREA',((a+b)/2,2.78,z+.43),((a+b)/2,2.95,z+.04),3.2*(b-a)/1.8,(1,.70,.42),b-a-.1,.05)
        if a==-2.72 and s==1: continue
        x=a+.07
        while x<b-.12:
            k=R.randrange(28); kind=R.choice(['tin','tin','tin','jar','jar','bottle','box','box','sack']); w={'tin':R.uniform(.045,.068),'jar':R.uniform(.046,.062),'bottle':R.uniform(.034,.044),'box':R.uniform(.05,.085),'sack':R.uniform(.075,.095)}[kind]; h={'tin':R.uniform(.11,.19),'jar':R.uniform(.13,.20),'bottle':R.uniform(.26,.33),'box':R.uniform(.15,.29),'sack':R.uniform(.22,.29)}[kind]; n_=R.randint(2,5); x0=x
            for q_ in range(n_):
                if x+2*w>b-.04: break
                gone=R.random()<.10
                if kind in('tin','box') and h<.14 and R.random()<.6 and not gone: item(k,kind,x+w,2.86,z+.016+h,w,h)
                if not gone: item(k,kind,x+w,2.86+R.gauss(0,.006),z+.016,w,h)
                if R.random()<.85: item(k,kind,x+w+R.gauss(0,.004),2.86+w*2.1,z+.016,w,h)
                x+=2*w+.008
            if x>x0: put(cube((.088,.004,.052),paperq:=mat('pq',(.5,.46,.38),.7)),((x0+x)/2,2.7455,z+.004)); quad(.084,.048,tg[k%14],((x0+x)/2,2.7428,z+.004))
            x+=R.choice([.012,.02,.03,.13])
# a wall clock whose pendulum keeps time
ck=empty((-2.35,2.88,1.38)); put(cube((.42,.16,.90),oak,.012),(0,.04,-.08),parent=ck); put(cube((.34,.02,.40),black,.004),(0,-.038,-.28),parent=ck); put(lathe([(0,0),(.155,0),(.165,.008),(.165,.020),(.150,.024),(.146,.012),(0,.012)],brass,64),(0,-.040,.16),(math.pi/2,0,0),ck); face=pic('face',art('face',800,800,(232,222,198),lambda q:[q.text((400+300*math.sin(h_*math.tau/12),400-300*math.cos(h_*math.tau/12)),str(h_),font=F(86,600),fill=(34,28,24),anchor='mm') for h_ in range(1,13)]+[q.line((400+368*math.sin(u*math.tau/60),400-368*math.cos(u*math.tau/60),400+384*math.sin(u*math.tau/60),400-384*math.cos(u*math.tau/60)),fill=(34,28,24),width=5) for u in range(60)]),.12,.5)[0]
fm=cyl(.144,.002,face,v=64); ul_=fm.uv_layers.active or fm.uv_layers.new(); [setattr(ul_.data[l_],'uv',(fm.vertices[fm.loops[l_].vertex_index].co.x/.288+.5,fm.vertices[fm.loops[l_].vertex_index].co.y/.288+.5)) for f in fm.polygons for l_ in f.loop_indices]; put(fm,(0,-.054,.16),(math.pi/2,0,0),ck)
for an,l_,w_ in((8.23/12,.075,.010),(14/60,.115,.006)): h=empty((0,-.058,.16),(0,an*math.tau,0),ck); put(cube((w_,.003,l_),black,.001),(0,0,l_/2-.012),parent=h)
pend=empty((0,-.055,-.02),parent=ck); put(cube((.006,.004,.30),brass),(0,0,-.15),parent=pend); put(lathe([(0,-.006),(.030,-.005),(.044,0),(.030,.005),(0,.006)],brass,48),(0,0,-.32),(math.pi/2,0,0),pend); light('AREA',(-2.35,2.62,2.05),(-2.35,2.9,1.2),3,(1,.74,.46),.3,.1)
DR=[]
def till(x,y,rz,scr,body):
    e=empty((x,y,0),(0,0,rz)); put(cube((.56,.50,.12),body,.014),(0,0,.072),parent=e); put(cube((.512,.008,.086),black),(0,-.2475,.068),parent=e); dw=empty((0,0,0),parent=e); DR.append(dw); put(cube((.50,.014,.078),steel,.005),(0,-.254,.068),parent=dw); put(cyl(.013,.012,brass,v=32,bev=.002),(.19,-.264,.080),(math.pi/2,0,0),dw); put(cube((.0025,.002,.012),black),(.19,-.2705,.080),parent=dw); put(cube((.13,.012,.010),black,.003),(0,-.264,.060),parent=dw)
    put(cube((.48,.30,.004),black),(0,-.10,.034),parent=dw); [put(cube((.004,.30,.050),black),(sx*.24,-.10,.058),parent=dw) for sx in(-1,1)]; [put(cube((.003,.29,.040),black),(-.12+q*.12,-.10,.054),parent=dw) for q in range(3)]
    for q in range(4):
        for u in range(3): [put(cyl(.0125-.001*q,.0021,[brass,steel,steel2,brass][q],v=28,bev=.0004),(-.18+q*.12+random.Random(q*9+u*3+n).uniform(-.004,.004),-.215+u*.034,.037+n*.0023),parent=dw) for n in range(4+(q*3+u*5)%7)]
    [put(cyl(.018,.016,rubber,v=24),(a*.24,b*.2,.004),parent=e) for a in(-1,1) for b in(-1,1)]
    k=empty((0,-.10,.150),(math.radians(17),0,0),e); put(cube((.54,.29,.055),body,.012),(0,0,-.002),parent=k)
    LG=['0','00','.','Esc','x','Pay','1','2','3','Tab','+','%','4','5','6','Qty','-','No','7','8','9','Find','/','Del']
    for r in range(4):
        for c in range(6):
            km,bg=(keyg,(24,98,60)) if (c,r)==(5,0) else (keyr,(132,34,26)) if (c,r)==(5,3) else (cream,(196,190,174)) if c<3 else (key,(74,74,74)); px,py=-.205+c*.066+(.012 if c>2 else 0)+(.012 if c>4 else 0),-.096+r*.056; put(cube((.054,.043,.020),km,.0055,4),(px,py,.0335),parent=k); s_=LG[r*6+c]; quad(.034,.026,pic('lg',legend(s_,bg),0,.45,coat=.2)[0],(px,py,.0439),(-math.pi/2,0,0),k)
    [put(cube((.003,.005,.05),black),(.281,-.02+q*.016,.085),parent=e) for q in range(12)]; put(cube((.563,.503,.0022),black),(0,0,.0955),parent=e); [put(cyl(.005,.002,steel,v=16),(sx*.262,-.2505,.112),(math.pi/2,0,0),e) for sx in(-1,1)]; quad(.10,.055,pic('note',art('note',360,200,(222,190,84),lambda q:(q.text((180,66),'Count the',font=F(58),fill=(40,34,60),anchor='mm'),q.text((180,132),'last one',font=F(58),fill=(40,34,60),anchor='mm'))),0,.8)[0],(-.225,.0705,.315),(math.radians(-13),.05,0),e) if x<0 else None
    put(cube((.09,.05,.20),body,.012),(0,.13,.24),parent=e); d=empty((0,.095,.445),(math.radians(-13),0,0),e); put(cube((.56,.034,.385),body,.014),parent=d); put(cube((.528,.004,.353),black,.001),(0,-.0168,0),parent=d); quad(.51,.34,scr,(0,-.0195,0),(0,0,0),d)
    put(cube((.17,.17,.13),body,.014),(.375,.06,.075),parent=e); put(cube((.112,.014,.004),black),(.375,.045,.1415),parent=e); put(cube((.13,.004,.008),steel),(.375,.032,.1425),parent=e); return e
sa,_=pic('sa',TMP+'/scr-A.png',2.1,.3); sb,_=pic('sb',TMP+'/scr-B.png',2.1,.3); XA=.82 if not tall else .60
TA=till(-XA,.04,.40,sa,shell); TB=till(XA,.04,-.40,sb,shell)
# receipt: a strip that grows out of the winner's printer and curls over
rc,_=pic('rc',RC,0,.8); NR=40; rme=bpy.data.meshes.new('r'); rme.from_pydata([(0,0,0)]*(NR*2),[],[(i*2,i*2+1,i*2+3,i*2+2) for i in range(NR-1)]); rme.materials.append(rc); ul=rme.uv_layers.new(); [setattr(f,'use_smooth',True) for f in rme.polygons]; rec=put(rme,(.375,.045,.140),parent=TA)
def slipshape(L):
    s=0; y=z=0; an=math.pi/2; pts=[]
    for i in range(NR): pts.append((y,z)); ds=L/(NR-1); u=(NR-1-i)/(NR-1)*L; an=math.pi/2+ (L-u)*0; k=2.2*(i/(NR-1))*L; a=math.pi/2+k*k*1.5; y+=-math.cos(a)*-1*ds*-1 if False else math.cos(a)*ds; z+=math.sin(a)*ds
    for i,(y_,z_) in enumerate(pts): rme.vertices[i*2].co=(-.050,y_,z_); rme.vertices[i*2+1].co=(.050,y_,z_)
    for f in range(NR-1):
        a,b=f/(NR-1),(f+1)/(NR-1); top=1; T=lambda q:1-(1-q)*L/.42      # the top of the slip comes out first
        for j,(u,v) in enumerate(((0,T(a)),(1,T(a)),(1,T(b)),(0,T(b)))): ul.data[f*4+j].uv=(u,v)
    rme.update()
# the last tin, on a small turntable of brass
stand=put(lathe([(.17,0),(.17,.018),(.160,.026),(.150,.030),(0,.030)],brass),(0,-.12,0)); lab,_=pic('lab',LB,0,.32,coat=.6); tin=empty((0,-.12,.030)); body=lathe([(.082,.012),(.082,.208)],lab,128); uv=body.uv_layers.new(); V=128
for f in body.polygons:
    for j,li in enumerate(f.loop_indices): c=[(0,0),(1,0),(1,1),(0,1)][j]; uv.data[li].uv=((f.index%V+c[0])/V,c[1])
put(body,parent=tin); put(lathe([(0,0),(.080,0),(.0865,.003),(.0870,.008),(.083,.012)],steel),parent=tin); put(lathe([(.083,.208),(.0870,.212),(.0865,.217),(.080,.219),(.077,.212),(.060,.211),(.058,.213),(.040,.212),(0,.212)],steel),parent=tin)
# a glass bell comes down over it while one till holds it: nobody else can take it
gl=bpy.data.materials.new('gl'); gl.use_nodes=True; g=gl.node_tree; g.nodes.clear(); a=g.nodes.new('ShaderNodeBsdfTransparent'); a.inputs[0].default_value=(.95,.98,.97,1); b=g.nodes.new('ShaderNodeBsdfGlossy'); b.inputs['Roughness'].default_value=.02; f=g.nodes.new('ShaderNodeLayerWeight'); f.inputs[0].default_value=.22; x=g.nodes.new('ShaderNodeMixShader'); o=g.nodes.new('ShaderNodeOutputMaterial'); g.links.new(f.outputs[0],x.inputs[0]); g.links.new(a.outputs[0],x.inputs[1]); g.links.new(b.outputs[0],x.inputs[2]); g.links.new(x.outputs[0],o.inputs[0])
bell=empty((0,-.12,0)); put(lathe([(.146,0),(.146,.21)]+[(.146*math.cos(q*math.pi/2/14),.21+.10*math.sin(q*math.pi/2/14)) for q in range(15)],gl),parent=bell); put(lathe([(.150,0),(.152,.006),(.150,.012),(.143,.012),(.142,.0),(.150,0)],brass),parent=bell); put(lathe([(0,.308),(.016,.310),(.010,.322),(.021,.338),(.016,.354),(0,.358)],brass,48),parent=bell)
# count board: one flap, 1 above its hinge and 1 below, that falls to 0
bd=empty((0,.40,.0)); put(cube((.62,.13,.84),shell,.02),(0,.05,.78),parent=bd); put(cube((.50,.02,.62),black,.008),(0,-.018,.735),parent=bd); [put(cyl(.013,.36,brass,v=24),(sx*.22,.05,.18),parent=bd) for sx in(-1,1)]; put(cube((.56,.16,.022),brass,.005),(0,.05,.011),parent=bd)
lt=mat('lt',(.90,.86,.76),emit=.9); text('IN STOCK',.062,lt,(0,-.0165,1.115),parent=bd)
d1,_=pic('d1',D1,.10,.45); d0,_=pic('d0',D0,.10,.45); FW,FH=.44,.285; hz=.735
for m,v0,v1,z,y in((d0,.5,1,hz+FH/2+.003,-.030),(d1,0,.5,hz-FH/2-.003,-.030)): put(cube((FW,.006,FH),black,.006),(0,y+.0045,z),parent=bd); quad(FW,FH,m,(0,y,z),(0,0,0),bd,v0,v1)
flap=empty((0,-.0335,hz),parent=bd); fr=quad(FW,FH,d1,(0,-.0022,FH/2+.003),(0,0,0),flap,.5,1); bk=quad(FW,FH,d0,(0,.0022,FH/2+.003),(math.pi,0,0),flap,0,.5); put(cube((FW,.0034,FH),black,.001),(0,0,FH/2+.003),parent=flap); [put(cyl(.010,.030,brass,v=24),(sx*(FW/2+.016),-.0335,hz),(0,math.pi/2,0),bd) for sx in(-1,1)]
# scanners: each on its stand, each with a fan of red light
def fan(name):
    m=bpy.data.materials.new(name); m.use_nodes=True; g=m.node_tree; g.nodes.clear(); t=g.nodes.new('ShaderNodeBsdfTransparent'); e=g.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value=(1,.035,.02,1); a=g.nodes.new('ShaderNodeAddShader'); o=g.nodes.new('ShaderNodeOutputMaterial'); g.links.new(t.outputs[0],a.inputs[0]); g.links.new(e.outputs[0],a.inputs[1]); g.links.new(a.outputs[0],o.inputs[0]); return m,e.inputs[1]
SC=[]
for sd in(-1,1):
    p=Vector((sd*(.46 if not tall else .27),-.36,0)); to=Vector((0,-.12,.125)); dirn=(to-(p+Vector((0,0,.235)))); rz=math.atan2(dirn.y,dirn.x)-math.pi/2; e=empty(p,(0,0,rz)); put(lathe([(.062,0),(.062,.010),(.052,.018),(.012,.024),(.010,.12),(0,.12)],steel,48),parent=e); h=empty((0,0,.235),(math.radians(-14),0,0),e)
    put(cube((.072,.115,.052),shell,.016,4),(0,.010,0),parent=h); put(cube((.040,.046,.135),shell,.014,4),(0,-.030,-.066),(math.radians(-14),0,0),h); put(cube((.054,.004,.026),mat('lens%d'%sd,(.10,.004,.004),.08,coat=1),.004),(0,.069,0),parent=h); put(cube((.012,.010,.030),brass,.003),(0,.012,-.044),parent=h); li,ls=glowmat('led%d'%sd) if False else (mat('led%d'%sd,(1,.05,.03),emit=1),None); put(cube((.020,.006,.004),li,.001),(0,-.02,.0265),parent=h)
    m,s=fan('fan%d'%sd); src=p+Vector((dirn.x,dirn.y,0)).normalized()*.072+Vector((0,0,.218)); n_=Vector((dirn.x,dirn.y,0)).normalized(); sidev=Vector((-n_.y,n_.x,0)); end=Vector((0,-.12,.125))-n_*.0835; me=bpy.data.meshes.new('fan'); me.from_pydata([src,end+sidev*.062+n_*.024,end+n_*.0,end-sidev*.062+n_*.024],[],[(0,1,2),(0,2,3)]); me.materials.append(m); fo=put(me); fo.visible_shadow=False; fo.visible_glossy=False
    ar=bpy.data.meshes.new('line'); an=math.atan2(-n_.y,-n_.x); pt=[]
    for q in range(25): aa=an+(q/24-.5)*1.7; [pt.append((.0826*math.cos(aa),.0826*math.sin(aa)-.12,.125+z_)) for z_ in(-.0012,.0012)]
    ar.from_pydata(pt,[],[(q*2,q*2+2,q*2+3,q*2+1) for q in range(24)]); lm,lsv=fan('line%d'%sd); ar.materials.append(lm); lo=put(ar); lo.visible_shadow=False; SC.append((s,lsv,fo,lo,light('POINT',end-n_*.02,(0,0,0),0,(1,.05,.03),.01)))
# what a counter collects in a day
def coil(a,b,n,r,sag,m):
    a,b=Vector(a),Vector(b); d=(b-a).normalized(); u=d.cross(Vector((0,0,1))).normalized(); v=d.cross(u); K=n*8; tube([a+(b-a)*(q/K)+Vector((0,0,-sag*4*(q/K)*(1-q/K)))+(u*math.cos(q*math.tau/8)+v*math.sin(q*math.tau/8))*r*min(1,q/6,(K-q)/6) for q in range(K+1)],.0021,m)
for sd,xs in((-1,-.46 if not tall else -.27),(1,.46 if not tall else .27)): coil((xs+sd*.012,-.38,.085),(sd*(XA-.27),-.14,.030),26,.0085,.050,rubber)
[tube([(sx*XA,.28,.05),(sx*XA*1.02,.40,.012),(sx*XA*1.25,.52,.006),(sx*XA*1.2,.72,.006),(sx*XA*1.2,.80,-.10)],.0045,rubber) for sx in(-1,1)]
cr=empty((XA*.62,-.50,0),(0,0,-.35)); cs_=empty((0,0,.030),(math.radians(24),0,0),cr); put(cube((.082,.150,.026),shell,.010,4),parent=cs_); quad(.062,.044,pic('crs',art('crs',620,440,(10,16,20),lambda q:(q.text((310,170),'Tap or insert',font=F(80,600),fill=(214,226,230),anchor='mm'),[q.arc((250-u*34+60,270-u*34+40,250+u*34+60,270+u*34+40),-60,60,fill=(120,210,170),width=9) for u in(1,2,3)])),1.5,.3)[0],(0,.038,.0136),(-math.pi/2,0,0),cs_); [put(cube((.016,.012,.005),[cream,cream,cream,keyr,key,keyg][q%3 if q<9 else 3+q-9],.0025),((q%3-1)*.021,-.004-(q//3)*.0165,.0145),parent=cs_) for q in range(12)]; crl=glow('crl',(.20,1,.55),2); put(cube((.010,.003,.002),crl),(0,.066,.0135),parent=cs_)
bagx=-1.33 if not tall else .98; bg=empty((bagx,.42 if not tall else .16,0),(0,0,.22)); bw,bd_,bh=.30,.17,.36
for sx,sy,w_,rz in((0,-1,bw,0),(0,1,bw,0),(-1,0,bd_,math.pi/2),(1,0,bd_,math.pi/2)):
    bm=bmesh.new(); bmesh.ops.create_grid(bm,x_segments=22,y_segments=26,size=.5); 
    from mathutils import noise as nz
    for v in bm.verts: u,z_=v.co.x,v.co.y+.5; v.co=Vector((u*w_,.010*nz.noise(Vector((u*5+sx*9,z_*4,sy*7)))*(1-abs(u*2)**4)*(.3+z_)+(-.012*math.sin(z_*3.1) if sx else 0),z_*bh))
    put(finish(bm,kraft),(sx*bw/2,sy*bd_/2,0),(0,0,rz),bg,True)
tube([(-.06,-bd_/2-.004,bh-.03),(-.058,-bd_/2-.006,bh+.05),(0,-bd_/2-.012,bh+.095),(.058,-bd_/2-.006,bh+.05),(.06,-bd_/2-.004,bh-.03)],.0045,kraft,bg); [put(cyl(r_,h_,m_,v=40,bev=.004),(x_,y_,bh-.12+h_/2),(.10,q_,0),bg) for x_,y_,r_,h_,m_,q_ in((-.07,.01,.042,.24,gm[4],.12),(.06,.02,.05,.17,gm[9],-.10))]
mg=empty((-1.42 if not tall else -.86,-.30,0)); enam=mat('enam',(.55,.52,.46),.25,coat=.7,bump=40,depth=.0006); put(lathe([(0,0),(.036,0),(.040,.006),(.042,.092),(.0435,.096),(.040,.097),(.0385,.090),(.0375,.074)],enam,64),parent=mg); put(cyl(.0375,.002,mat('cof',(.020,.007,.003),.08,coat=1),v=48),(0,0,.074),parent=mg); tube([(.040,0,.080),(.066,0,.082),(.074,0,.050),(.062,0,.022),(.040,0,.024)],.0055,enam,mg); put(lathe([(0,0),(.05,0),(.072,.008),(.070,.010),(.05,.003),(0,.003)],enam,64),(0,0,-.001),parent=mg); steam(.13,.30,(0,0,.076),.34,parent=mg)
nb=empty((-1.10 if not tall else -.66,-.52,0),(0,0,.28)); put(cube((.15,.21,.014),mat('nbk',(.035,.05,.045),.6,bump=80,depth=.0005),.003),(0,0,.007),parent=nb); put(cube((.144,.204,.010),mat('nbp',(.52,.48,.40),.8)),(.002,0,.0075),parent=nb); put(cyl(.0042,.145,brass,v=16,bev=.001),(.02,.01,.0185),(math.pi/2,0,.5),nb)
cq=random.Random(4); [put(cyl(.0115,.0019,cq.choice([brass,steel,steel2]),v=32,bev=.0004),(-.02+cq.uniform(-.07,.07),-.56+cq.uniform(-.035,.035),.001+u*.0004),(cq.uniform(-.02,.02),0,0)) for u in range(7)]
cx_=-1.86; [put(cube((.44,.012,.052),oak,.002),(cx_,.18+sy*.15,.034+q*.064)) for sy in(-1,1) for q in range(3)]; [put(cube((.012,.30,.052),oak,.002),(cx_+sx*.22,.18,.034+q*.064)) for sx in(-1,1) for q in range(3)]; citr=mat('citr',(.58,.20,.016),.38,coat=.3,bump=260,depth=.0012,vary=.2); fr_=random.Random(2)
for q in range(34): u=q%17; r_=fr_.uniform(.036,.043); o=put(lathe([(r_*math.sin(w*math.pi/14),-r_*.94*math.cos(w*math.pi/14)) for w in range(15)],citr,32),(cx_-.165+(u%5)*.082+fr_.uniform(-.008,.008),.07+(u//5)*.074+fr_.uniform(-.008,.008),.13+(q//17)*.055+fr_.uniform(-.008,.012)),(fr_.uniform(-.6,.6),fr_.uniform(-.6,.6),0))
dust=glow('dust',(1,.80,.55),.16); motes(110,((-1.5,1.6),(-.75,.55),(.12,1.45)),dust)
# light: one warm lamp over the counter, cool light from the street
sh=lathe([(.030,.16),(.034,.15),(.10,.10),(.19,.0),(.187,-.004),(.096,.092),(.028,.142)],brass); 
LP=[]
for x_ in(-.62,.62):
    pv=(x_,-.02,3.6); e=empty(pv); LP.append((e,x_)); [hang(o,e,pv) for o in(put(sh,(x_,-.02,1.62)),put(cyl(.004,2,rubber,v=12),(x_,-.02,2.76)),put(lathe([(0,-.05),(.035,-.035),(.045,0),(.03,.04),(0,.05)],glow('bulb%f'%x_,(1,.62,.28),9),32),(x_,-.02,1.655)))]; hang(light('SPOT',(x_,-.02,1.585),(x_*.7,-.12,0),150,(1,.74,.46),.05,spot=112),e,pv)
car=light('AREA',(-6,-3.4,1.5),(0,3,.6),0,(.86,.92,1),.5,.35)
light('AREA',(-3.2,-2.2,2.0),(0,0,.3),110,(.42,.62,1),1.2,2); light('AREA',(3.4,-1.0,1.6),(0,0,.3),70,(.50,.68,1),.8,2); light('AREA',(0,-2.6,1.7),(0,0,.45),55,(1,.88,.74),1.8,.6); light('AREA',(0,2.0,2.7),(0,3.1,1.0),14,(1,.72,.46),5,.3); world((.20,.28,.45),.10)
win=light('POINT',(-XA+.1,-.55,.55),(0,0,0),0,(.30,1,.60),.12); lose=light('POINT',(XA-.1,-.55,.55),(0,0,0),0,(1,.55,.16),.12)
def setf(i,t):
    e=ss(-.1,1.0,t); a=lerp(-.36,.10,e); d=lerp(4.3,3.72,e); q=Vector((0,.05,lerp(.52,.50,e))); look((q.x+d*math.sin(a),q.y-d*math.cos(a),lerp(1.25,.88,e)),q,39 if not tall else 66,focus=d-.1,f=3.2,shift=(-.158,.01) if not tall else (0,-.36))
    beam=ss(.12,.16,t); both=ss(.16,.26,t)
    for k,(s,lv,fo,lo,li) in enumerate(SC):
        off=1-(ss(.34,.37,t) if k else ss(.50,.53,t)); f_=beam*off*(1+.25*math.sin(i*2.1+k)); s.default_value=.55*f_; lv.default_value=22*f_; fo.hide_render=lo.hide_render=f_<.01; li.data.energy=.9*f_
    b_=ss(.27,.36,t)*(1-ss(.56,.66,t)); up=1-b_; bell.location=(0,-.12,.030+.62*up); [setattr(c,'hide_render',up>.995) for c in bell.children]
    show(sa,TMP+'/scr-A%d.png'%i,screen('A','yes' if t>=.425 else 'ask',ss(.425,.53,t),i)); show(sb,TMP+'/scr-B%d.png'%i,screen('B','no' if t>=.375 else 'ask',ss(.375,.48,t),i))
    steamstep(i); motestep(i); pend.rotation_euler=(0,.17*beat(i,2),0); [setattr(e_,'rotation_euler',(.004*beat(i,1,x_),.007*beat(i,1,x_*2+1),0)) for e_,x_ in LP]; dq=clamp((t-.47)/.07); DR[0].location=(0,-.135*(dq*(2-dq))+.006*math.sin(clamp((t-.54)/.08)*math.pi),0)
    u_=clamp((t-.52)/.40); car.data.energy=170*math.sin(u_*math.pi)**2; car.location=(lerp(-6,6,u_),-3.4,1.5); car.rotation_euler=(Vector((lerp(2.6,-2.6,u_),3,.7))-car.location).to_track_quat('-Z','Y').to_euler(); bsdf(crl).inputs['Emission Strength'].default_value=2.2+1.8*beat(i,2)
    win.data.energy=5*ss(.41,.44,t)*lerp(1,.45,ss(.5,.8,t)); lose.data.energy=4*ss(.36,.39,t)*lerp(1,.45,ss(.5,.8,t))
    x=clamp((t-.44)/.11); fall=x*x*math.pi; 
    if t>.55: u=(t-.55)/.10; fall=math.pi-abs(math.sin(u*math.pi*2))*.16*math.exp(-u*3)
    flap.rotation_euler=(fall,0,0)
    g_=ss(.68,.90,t); tin.location=(lerp(0,-.24,g_),lerp(-.12,-.50,g_),.030-.030*ss(0,.25,g_)*1); tin.location.z=.030*(1-ss(.35,.45,g_))+.05*math.sin(clamp(g_/.45)*math.pi)*(g_<.45); tin.rotation_euler=(0,0,math.radians(-34)+.45*ss(0,1,t)-g_*(math.tau-.10))
    slipshape(max(.002,.40*ss(.46,.84,t))); rec.hide_render=t<.46
run(setf,.35)
