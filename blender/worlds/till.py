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
def screen(name,big,small,col,tick):
    def d(q):
        q.rectangle((0,0,900,96),fill=(18,24,30)); q.text((44,48),'Till %s'%name[-1].upper(),font=F(44),fill=(150,164,174),anchor='lm'); q.text((856,48),'1 x tin',font=F(44),fill=(150,164,174),anchor='rm')
        q.text((450,330),big,font=F(150),fill=col,anchor='mm'); q.text((450,470),small,font=F(50),fill=(190,200,208),anchor='mm')
        if tick: q.rounded_rectangle((44,520,856,556),18,fill=(30,38,45)); q.rounded_rectangle((44,520,44+812*tick,556),18,fill=col)
    return art(name,900,600,(8,11,14),d)
A0,A1=screen('ask-a','Checking','Is it still there?',(236,240,242),.55),screen('sold-a','Sold','Receipt printed',(96,226,158),1)
B0,B1=screen('ask-b','Checking','Is it still there?',(236,240,242),.55),screen('none-b','None left','Nothing was charged',(255,176,84),1)
def digit(c): return art('d'+c,600,800,(13,14,15),lambda q:(q.text((300,398),c,font=F(820,640),fill=(240,234,220),anchor='mm')))
D1,D0=digit('1'),digit('0')
def label(q):
    q.rectangle((0,0,2400,90),fill=(196,146,60)); q.rectangle((0,710,2400,800),fill=(196,146,60))
    for x in(0,1200): q.text((x+600,330),'LAST',font=F(250,700),fill=(246,238,220),anchor='mm'); q.text((x+600,560),'ONE',font=F(250,700),fill=(246,238,220),anchor='mm')
LB=art('label',2400,800,(122,26,22),label)
def slip(q):
    q.text((200,80),'RECEIPT',font=F(48,700),fill=(30,30,34),anchor='mm'); y=150
    for a,b in(('1 x tin',''),('Tax 12%',''),('Total','')): q.text((40,y),a,font=F(38),fill=(40,40,44),anchor='lm'); q.rectangle((270,y-10,360,y+10),fill=(60,60,64)); y+=64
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
put(cube((5.2,1.5,.09),oak,.012),(0,0,-.045)); put(cube((5.2,.05,1.2),oak),(0,-.70,-.66)); put(cube((16,.1,9),wall),(0,3.2,1.2)); put(cube((16,9,.1),wall),(0,0,-1.3))
R=random.Random(3); tins=[mat('t%d'%i,c,.4,metal=.4,bump=80,depth=.0006) for i,c in enumerate([(.20,.035,.028),(.03,.10,.13),(.32,.18,.05),(.10,.10,.10),(.035,.10,.06)])]; paperl=mat('paperl',(.52,.47,.38),.6); ln=glow('ln',(1,.50,.20),.55)
for s in range(4):
    z=.28+s*.52; put(cube((9,.42,.035),oak),(0,2.95,z)); put(cube((9,.012,.010),ln),(0,2.75,z-.024)); light('AREA',(0,2.70,z+.44),(0,2.95,z+.05),11,(1,.70,.42),8.6,.05); x=-4.3
    while x<4.3:
        w=R.uniform(.07,.12); h=R.uniform(.16,.34)
        if R.random()<.62:        # gaps where things have sold
            m,k=R.choice(tins),R.choice(tins); zc=z+.018+h/2
            if R.random()<.62: put(cyl(w,h,m,v=40,bev=.006),(x,2.90,zc)); put(cyl(w*1.006,h*R.uniform(.35,.6),paperl,v=40),(x,2.90,zc)); put(cyl(w*1.012,h*.07,k,v=40),(x,2.90,zc+h*.1)); put(cyl(w*1.02,.012,steel,v=40,bev=.003),(x,2.90,zc+h/2)); put(cyl(w*1.02,.010,steel,v=40,bev=.003),(x,2.90,zc-h/2+.004))
            else: put(cube((w*2,.16,h),m,.006),(x,2.90,zc)); put(cube((w*1.5,.162,h*.34),paperl),(x,2.90,zc+h*.08)); put(cube((w*1.1,.164,h*.06),k),(x,2.90,zc+h*.10))
        x+=w*2+R.choice([.02,.02,.03,.16])
def quad(w,h,m,loc,rot,parent,v0=0,v1=1): me=bpy.data.meshes.new('q'); me.from_pydata([(-w/2,0,-h/2),(w/2,0,-h/2),(w/2,0,h/2),(-w/2,0,h/2)],[],[(0,1,2,3)]); me.materials.append(m); l=me.uv_layers.new(); l.data.foreach_set('uv',[0,v0,1,v0,1,v1,0,v1]); return put(me,loc,rot,parent)
def till(x,y,rz,scr,body):
    e=empty((x,y,0),(0,0,rz)); put(cube((.56,.50,.12),body,.014),(0,0,.072),parent=e); put(cube((.50,.012,.078),steel,.006),(0,-.252,.070),parent=e); put(cyl(.016,.02,brass,v=32,bev=.003),(0,-.262,.080),(math.pi/2,0,0),e); [put(cyl(.018,.016,rubber,v=24),(a*.24,b*.2,.004),parent=e) for a in(-1,1) for b in(-1,1)]
    k=empty((0,-.10,.150),(math.radians(17),0,0),e); put(cube((.54,.29,.055),body,.012),(0,0,-.002),parent=k)
    for r in range(4):
        for c in range(6): put(cube((.052,.040,.022),keyg if (c,r)==(5,0) else keyr if (c,r)==(5,3) else cream if c<3 else key,.006),(-.205+c*.066+(.012 if c>2 else 0)+(.012 if c>4 else 0),-.096+r*.056,.034),parent=k)
    put(cube((.09,.05,.20),body,.012),(0,.13,.24),parent=e); d=empty((0,.095,.445),(math.radians(-13),0,0),e); put(cube((.56,.034,.385),body,.014),parent=d); put(cube((.528,.004,.353),black,.001),(0,-.0168,0),parent=d); quad(.51,.34,scr,(0,-.0195,0),(0,0,0),d)
    put(cube((.17,.17,.13),body,.014),(.375,.06,.075),parent=e); put(cube((.112,.014,.004),black),(.375,.045,.1415),parent=e); put(cube((.13,.004,.008),steel),(.375,.032,.1425),parent=e); return e
sa,ka=pic('sa',A0,2.1,.3,A1); sb,kb=pic('sb',B0,2.1,.3,B1); XA=.88 if not tall else .60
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
# light: one warm lamp over the counter, cool light from the street
sh=lathe([(.030,.16),(.034,.15),(.10,.10),(.19,.0),(.187,-.004),(.096,.092),(.028,.142)],brass); 
for x_ in(-.62,.62): put(sh,(x_,-.02,1.62)); put(cyl(.004,2,rubber,v=12),(x_,-.02,2.76)); put(lathe([(0,-.05),(.035,-.035),(.045,0),(.03,.04),(0,.05)],glow('bulb%f'%x_,(1,.62,.28),9),32),(x_,-.02,1.655)); light('SPOT',(x_,-.02,1.585),(x_*.7,-.12,0),150,(1,.74,.46),.05,spot=112)
light('AREA',(-3.2,-2.2,2.0),(0,0,.3),110,(.42,.62,1),1.2,2); light('AREA',(3.4,-1.0,1.6),(0,0,.3),70,(.50,.68,1),.8,2); light('AREA',(0,-2.6,1.7),(0,0,.45),55,(1,.88,.74),1.8,.6); light('AREA',(0,2.0,2.7),(0,3.1,1.0),14,(1,.72,.46),5,.3); world((.20,.28,.45),.10)
win=light('POINT',(-XA+.1,-.55,.55),(0,0,0),0,(.30,1,.60),.12); lose=light('POINT',(XA-.1,-.55,.55),(0,0,0),0,(1,.55,.16),.12)
def setf(i,t):
    e=ss(-.1,1.0,t); a=lerp(-.36,.10,e); d=lerp(4.3,3.72,e); q=Vector((0,.05,lerp(.52,.50,e))); look((q.x+d*math.sin(a),q.y-d*math.cos(a),lerp(1.25,.88,e)),q,36 if not tall else 66,focus=d-.1,f=3.2,shift=(-.158,0) if not tall else (0,-.36))
    beam=ss(.12,.16,t); both=ss(.16,.26,t)
    for k,(s,lv,fo,lo,li) in enumerate(SC):
        off=1-(ss(.34,.37,t) if k else ss(.50,.53,t)); f_=beam*off*(1+.25*math.sin(i*2.1+k)); s.default_value=.55*f_; lv.default_value=22*f_; fo.hide_render=lo.hide_render=f_<.01; li.data.energy=.9*f_
    b_=ss(.27,.36,t)*(1-ss(.56,.66,t)); up=1-b_; bell.location=(0,-.12,.030+.62*up); [setattr(c,'hide_render',up>.995) for c in bell.children]
    ka.default_value=ss(.41,.44,t); kb.default_value=ss(.36,.39,t); win.data.energy=5*ss(.41,.44,t)*lerp(1,.45,ss(.5,.8,t)); lose.data.energy=4*ss(.36,.39,t)*lerp(1,.45,ss(.5,.8,t))
    x=clamp((t-.44)/.11); fall=x*x*math.pi; 
    if t>.55: u=(t-.55)/.10; fall=math.pi-abs(math.sin(u*math.pi*2))*.16*math.exp(-u*3)
    flap.rotation_euler=(fall,0,0)
    g_=ss(.68,.90,t); tin.location=(lerp(0,-.24,g_),lerp(-.12,-.50,g_),.030-.030*ss(0,.25,g_)*1); tin.location.z=.030*(1-ss(.35,.45,g_))+.05*math.sin(clamp(g_/.45)*math.pi)*(g_<.45); tin.rotation_euler=(0,0,math.radians(-34)+.45*ss(0,1,t)-g_*(math.tau-.10))
    slipshape(max(.002,.40*ss(.46,.84,t))); rec.hide_render=t<.46
run(setf,.35)
