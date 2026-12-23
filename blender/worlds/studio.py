# BGround: a coffee dripper photographed in a messy kitchen. The kitchen comes apart into small squares and leaves; the product stays exactly where it was, now in a studio.
# usage: python studio.py W H samples outdir frames...|all      First run draws the kitchen itself (/tmp/kitchen.png), the photo that the squares carry.
from common import *
import subprocess
KP=os.environ.get('KITCHEN','/tmp/kitchen.png'); PW,PH=4.4,2.75; Z0=-.27                                     # size of the photo in metres, and the floor
R=random.Random(21)
def kitchen():
    pal=[(.55,.12,.05),(.06,.22,.26),(.62,.40,.10),(.55,.50,.42),(.10,.24,.13),(.30,.08,.10),(.12,.15,.30),(.60,.28,.16)]; ms=[mat('k%d'%i,c,.35,coat=.4,bump=60,depth=.001) for i,c in enumerate(pal)]; white=mat('w',(.62,.60,.55),.3,coat=.5); oak=wood('oak',(.12,.06,.028),(.30,.17,.08),(2.4,40,40)); steel=mat('st',(.5,.5,.52),.22,metal=1); iron=mat('ir',(.03,.03,.033),.45,metal=.6); leaf=mat('lf',(.05,.20,.05),.5,bump=20,vary=.4); paper=mat('pp',(.62,.56,.44),.8,bump=30,depth=.004); lab=mat('lab',(.75,.70,.58),.6); green=mat('gl',(.02,.10,.05),.08,coat=1); amber=mat('am',(.22,.07,.01),.08,coat=1)
    tile=mat('tl',(.36,.42,.40),.18,coat=.6); n=tile.node_tree.nodes; l=tile.node_tree.links; g=n.new('ShaderNodeNewGeometry'); mp=n.new('ShaderNodeMapping'); mp.inputs['Rotation'].default_value=(math.pi/2,0,0); b=n.new('ShaderNodeTexBrick'); b.inputs['Scale'].default_value=1; b.inputs['Brick Width'].default_value=.20; b.inputs['Row Height'].default_value=.10; b.inputs['Mortar Size'].default_value=.004; b.inputs['Color1'].default_value=(.050,.085,.080,1); b.inputs['Color2'].default_value=(.085,.125,.112,1); b.inputs['Mortar'].default_value=(.025,.03,.03,1); l.new(g.outputs['Position'],mp.inputs[0]); l.new(mp.outputs[0],b.inputs[0]); l.new(b.outputs[0],bsdf(tile).inputs['Base Color'])
    CT=.42; put(cube((6,.1,4),tile),(0,.55,1.4)); put(cube((6,.9,.06),oak,.01),(0,.05,CT-.03)); put(cube((6,.05,1),mat('cab',(.06,.10,.12),.5,bump=20,vary=.2)),(0,-.36,CT-.56)); [put(cube((.012,.06,.8),iron),(x*.72-1.8,-.37,CT-.56)) for x in range(6)]; [put(cyl(.012,.18,steel,v=16),(x*.72-1.44,-.42,CT-.20),(0,math.pi/2,0)) for x in range(5)]
    def bottle(x,y,z,s,m,h=.30): put(lathe([(0,0),(.040*s,0),(.043*s,.01),(.043*s,h*.62),(.034*s,h*.72),(.015*s,h*.80),(.014*s,h*.97),(.018*s,h*.975),(.018*s,h),(0,h)],m,48),(x,y,z)); put(cyl(.0445*s,h*.28,lab,v=48),(x,y,z+h*.34))
    def jar(x,y,z,m,r=.06,h=.15): put(cyl(r,h,m,bev=.012),(x,y,z+h/2)); put(cyl(r*.96,.024,steel,bev=.004),(x,y,z+h+.010)); put(cyl(r*1.012,h*.4,lab),(x,y,z+h*.48))
    def boxy(x,y,z,m,w,d,h,rz=0): put(cube((w,d,h),m,.004),(x,y,z+h/2),(0,0,rz)); put(cube((w*.76,d*1.01,h*.32),lab),(x,y,z+h*.62),(0,0,rz)); put(cube((w*.55,d*1.02,h*.05),R.choice(ms)),(x,y,z+h*.62),(0,0,rz))
    def plates(x,y,z,k): [put(lathe([(0,0),(.07,0),(.13,.018),(.135,.022),(.13,.024),(.07,.008),(0,.008)],R.choice([white,ms[1],ms[7],white]),64),(x+R.uniform(-.006,.006),y,z+q*.016)) for q in range(k)]
    def mug(x,y,z,m): put(lathe([(0,0),(.040,0),(.043,.006),(.043,.10),(.040,.103),(.038,.10),(.038,.01),(0,.01)],m,48),(x,y,z)); t=bpy.data.curves.new('h','CURVE'); t.dimensions='3D'; t.bevel_depth=.006; q=t.splines.new('POLY'); q.points.add(12); [setattr(p,'co',(.040+.030*math.sin(i*math.pi/12),0,.052+.032*math.cos(i*math.pi/12),1)) for i,p in enumerate(q.points)]; t.materials.append(m); o=bpy.data.objects.new('h',t); o.location=(x,y,z); o.rotation_euler=(0,0,R.uniform(-1,.6)); C.objects.link(o)
    def plant(x,y,z,s):
        put(lathe([(0,0),(.06*s,0),(.08*s,.13*s),(.076*s,.13*s),(0,.12*s)],ms[7],48),(x,y,z))
        for i in range(70):
            a=R.uniform(0,math.tau); L=R.uniform(.12,.30)*s; b=[(0,0,0),(-.018*s,L*.45,.05*s),(0,L,.0),(.018*s,L*.45,.05*s),(0,L*.45,.035*s)]; me=bpy.data.meshes.new('lf'); me.from_pydata(b,[],[(0,1,4),(1,2,4),(2,3,4),(3,0,4)]); me.materials.append(leaf); put(me,(x,y,z+.13*s),(R.uniform(.25,1.35),0,a))
    # two shelves, crowded
    for z,x0,x1 in((1.18,-2.1,.55),(1.62,-1.7,2.1),(1.14,.95,2.2)):
        put(cube((x1-x0,.26,.032),oak,.004),((x0+x1)/2,.36,z)); x=x0+.10; zt=z+.016
        while x<x1-.08:
            k=R.random(); y=.34+R.uniform(-.03,.05)
            if k<.24: jar(x,y,zt,R.choice(ms),R.uniform(.045,.065),R.uniform(.10,.18)); x+=.145
            elif k<.42: bottle(x,y,zt,R.uniform(.9,1.2),R.choice([green,amber,ms[1],ms[5]]),R.uniform(.24,.31)); x+=.12
            elif k<.62: w=R.uniform(.09,.17); boxy(x+w/2-.04,y,zt,R.choice(ms),w,.08,R.uniform(.18,.29),R.uniform(-.2,.2)); x+=w+.03
            elif k<.76: plates(x+.09,y-.02,zt,R.randint(4,9)); x+=.31
            elif k<.92: mug(x,y,zt,R.choice(ms+[white])); x+=.13
            else: x+=.05
    plant(1.72,.30,CT,1.35); plant(-1.92,.30,1.636,.9)
    for x,y in((-1.95,.25),(-1.80,.10),(-1.62,.30)): bottle(x,y,CT,R.uniform(1.0,1.3),R.choice([green,amber,ms[1]]),R.uniform(.30,.40))
    boxy(-1.36,.26,CT,ms[2],.20,.09,.32,.2); boxy(-1.13,.22,CT,ms[0],.17,.08,.27,-.15); jar(-.90,.10,CT,ms[1],.07,.19); jar(-.72,.24,CT,ms[7],.06,.15); mug(-.60,-.05,CT,ms[0]); mug(-1.02,-.12,CT,white); plates(-1.42,-.08,CT,7); plates(.72,.02,CT,11)
    # kettle, pan, board, bag, fruit
    put(lathe([(0,0),(.11,0),(.125,.02),(.12,.10),(.085,.17),(.04,.19),(0,.19)],steel),(1.16,.16,CT)); put(lathe([(0,.19),(.018,.192),(.020,.21),(0,.22)],iron,32),(1.16,.16,CT)); put(cyl(.014,.16,steel,r2=.009),(1.29,.16,CT+.13),(0,.9,0)); 
    put(cube((.26,.02,.36),oak,.012),(.30,.44,CT+.18),(-.16,0,.0)); put(cube((.20,.02,.30),ms[7],.03),(.46,.40,CT+.15),(-.2,0,0)); put(cube((.20,.12,.30),paper,.01),(1.46,.05,CT+.15),(0,0,.3)); put(lathe([(0,0),(.05,0),(.15,.07),(.146,.072),(.05,.012),(0,.012)],ms[1]),(.10,.02,CT)); [put(lathe([(.042*math.sin(u*math.pi/14),-.042*math.cos(u*math.pi/14)) for u in range(15)],m_,32),(.10+dx,.02+dy,CT+.085+dz)) for dx,dy,dz,m_ in((-.06,0,0,ms[2]),(.05,.03,0,ms[0]),(0,-.05,0,ms[2]),(.01,.02,.05,ms[4]),(.07,-.05,.0,ms[2]))]
    for i,x in enumerate((-.30,-.08,.14,.36)): put(cyl(.0035,.10,steel,v=12),(x,.40,1.10)); put(cyl([.07,.055,.085,.05][i],.03,[iron,steel,iron,ms[0]][i],bev=.006),(x,.42,.84),(math.pi/2,0,0)); put(cube((.018,.012,.17),iron,.004),(x,.42,.99))
    put(cube((.34,.20,.05),ms[6],.03),(-.30,.0,CT+.025),(0,0,.25)); put(cube((.30,.17,.02),lab,.004),(-.28,.0,CT+.062),(0,0,.1)); put(cube((.16,.10,.045),ms[2],.012),(1.92,-.12,CT+.022),(0,0,.4)); [put(cyl(.007,.25,m_,v=12),(.92+.012*k,.30,CT+.24),(.1*k-.1,.12*k-.2,0)) for k,m_ in enumerate((oak,steel,oak,iron))]; put(cyl(.055,.15,ms[5],bev=.006),(.93,.30,CT+.075))
    light('AREA',(-3.2,-2.4,2.6),(0,.3,.8),120,(1,.74,.46),1.6,1.6); light('AREA',(2.6,-2.8,1.6),(0,.3,.8),38,(.60,.76,1),1.4,1.4); light('AREA',(0,-1.4,2.9),(0,.2,.6),36,(1,.88,.72),3,.6); world((.6,.7,.8),.06)
    cam.type='ORTHO'; cam.ortho_scale=PW; co.location=(0,-6,PH/2+.24); co.rotation_euler=(math.pi/2,0,0); cam.dof.use_dof=False
if os.environ.get('ROOM'):
    kitchen(); run(lambda i,t:None,.2); sys.exit()
if not os.path.exists(KP):
    d=KP+'.d'; subprocess.run([sys.executable,os.path.abspath(__file__),'2816','1760',os.environ.get('KS','64'),d,'0'],env={**os.environ,'ROOM':'1'},check=True); os.replace(d+'/0000.png',KP)
# ---------- the product: white glaze that runs into orange, on a saucer, on a dark plinth
def glaze(name,z0,z1,a,b):
    m=mat(name,a,.22,coat=.7); n=m.node_tree.nodes; l=m.node_tree.links; g=n.new('ShaderNodeTexCoord'); s=n.new('ShaderNodeSeparateXYZ'); q=n.new('ShaderNodeMapRange'); q.inputs['From Min'].default_value=z0; q.inputs['From Max'].default_value=z1; t=n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=9; t.inputs['Detail'].default_value=4; ad=n.new('ShaderNodeMath'); ad.operation='MULTIPLY_ADD'; ad.inputs[1].default_value=.022; r=n.new('ShaderNodeValToRGB'); e=r.color_ramp.elements; e[0].color=(.34,.045,.008,1); e[1].color=(*a,1); e[1].position=.86; k=e.new(.45); k.color=(*b,1); k=e.new(.74); k.color=(*b,1)
    l.new(g.outputs['Object'],t.inputs[0]); l.new(g.outputs['Object'],s.inputs[0]); l.new(t.outputs[0],ad.inputs[0]); l.new(s.outputs[2],ad.inputs[2]); l.new(ad.outputs[0],q.inputs[0]); l.new(q.outputs[0],r.inputs[0]); l.new(r.outputs[0],bsdf(m).inputs['Base Color'])
    f=n.new('ShaderNodeTexNoise'); f.inputs['Scale'].default_value=420; l.new(g.outputs['Object'],f.inputs[0]); bp=n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.10; bp.inputs['Distance'].default_value=.0006; l.new(f.outputs[0],bp.inputs['Height']); l.new(bp.outputs[0],bsdf(m).inputs['Normal']); return m
ORA=(.80,.17,.045); gz=glaze('gz',.02,.135,(.72,.68,.62),ORA); sau=mat('sau',(.70,.15,.045),.32,coat=.5,bump=300,depth=.0004); pl=mat('pl',(.018,.017,.017),.42,bump=26,depth=.0015,vary=.3)
base=empty((0,0,0)); put(cyl(.27,.27,pl,v=128,bev=.010),(0,0,-.135),parent=base); hero=empty((0,0,.215)); hero.scale=(.86,)*3; put(lathe([(0,0),(.236,0),(.243,.004),(.243,.010),(.236,.014),(0,.014)],sau,128),(0,0,.018),parent=hero); put(lathe([(0,.0),(.112,.0),(.112,.02),(.192,.028),(.200,.020),(.200,.034),(.192,.040),(0,.040)],sau,128),parent=hero)
wall=[(.0,.040),(.080,.040),(.086,.046),(.090,.060),(.206,.300),(.210,.306),(.208,.312),(.200,.312),(.196,.306),(.082,.066),(.0,.060)]; b=lathe(wall,gz,160); body=put(b,parent=hero); 
for k in range(18): a=k*math.tau/18; rb=cube((.0045,.005,.246),gz,.002); o=put(rb,(.1497*math.cos(a),.1497*math.sin(a),.180),parent=hero); o.rotation_euler=(Matrix.Rotation(a,4,'Z')@Matrix.Rotation(math.atan2(.116,.240),4,'Y')).to_euler()
def bent(pts,w,h,m):
    q=[pts[0]*2-pts[1]]+pts+[pts[-1]*2-pts[-2]]; pts=[.5*(2*b+(c-a)*u+(2*a-5*b+4*c-d)*u*u+(3*b-a-3*c+d)*u**3) for a,b,c,d in zip(q,q[1:],q[2:],q[3:]) for u in [k/8 for k in range(8)]]+[pts[-1]]
    bm=bmesh.new(); rs=[]
    for i,p in enumerate(pts):
        d=(pts[min(i+1,len(pts)-1)]-pts[max(i-1,0)]).normalized(); u=Vector((0,1,0)); v=d.cross(u); rs.append([bm.verts.new(p+u*w*math.copysign(abs(math.cos(q))**.6,math.cos(q))+v*h*math.copysign(abs(math.sin(q))**.6,math.sin(q))) for q in [j*math.tau/16 for j in range(16)]])
    for a,b_ in zip(rs,rs[1:]): [bm.faces.new((a[j],a[(j+1)%16],b_[(j+1)%16],b_[j])) for j in range(16)]
    bm.faces.new(rs[-1]); bm.normal_update(); return finish(bm,m)
hd=empty((0,0,0),(0,0,math.radians(12)),hero); put(bent([Vector((-.196,0,.290)),Vector((-.225,0,.292)),Vector((-.262,0,.288)),Vector((-.290,0,.266)),Vector((-.296,0,.226)),Vector((-.276,0,.184)),Vector((-.232,0,.158)),Vector((-.180,0,.150)),Vector((-.146,0,.150))],.017,.009,gz),parent=hd,smooth=True)
# ---------- it is brewing: a paper filter with wet grounds, a glass server that fills drop by drop, steam
fp=mat('fp',(.66,.56,.42),.85,bump=170,depth=.0009); fv=[]; FN=160
for z_,r_ in((.075,.074),(.20,.140),(.318,.202),(.352,.219)): fv+=[((r_+(.0035*math.cos(q*math.tau*20/FN)*(z_-.05)/.3))*math.cos(q*math.tau/FN),(r_+(.0035*math.cos(q*math.tau*20/FN)*(z_-.05)/.3))*math.sin(q*math.tau/FN),z_+(.004*math.sin(q*math.tau*7/FN+1) if z_>.33 else 0)) for q in range(FN)]
fme=bpy.data.meshes.new('fp'); fme.from_pydata(fv,[],[(a*FN+q,a*FN+(q+1)%FN,(a+1)*FN+(q+1)%FN,(a+1)*FN+q) for a in range(3) for q in range(FN)]); fme.materials.append(fp); put(fme,parent=hero,smooth=True)
wet=mat('wet',(.020,.008,.004),.16,coat=.8,bump=95,depth=.007); bm=bmesh.new(); bmesh.ops.create_circle(bm,cap_ends=True,cap_tris=True,segments=96,radius=.178); put(finish(bm,wet),(0,0,.272),parent=hero); put(lathe([(.178,.272),(.186,.284),(.190,.296)],wet,96),parent=hero)
gl=bpy.data.materials.new('gl'); gl.use_nodes=True; g=gl.node_tree; g.nodes.clear(); a=g.nodes.new('ShaderNodeBsdfTransparent'); a.inputs[0].default_value=(.94,.97,.96,1); b=g.nodes.new('ShaderNodeBsdfGlossy'); b.inputs['Roughness'].default_value=.02; f=g.nodes.new('ShaderNodeLayerWeight'); f.inputs[0].default_value=.30; x=g.nodes.new('ShaderNodeMixShader'); o=g.nodes.new('ShaderNodeOutputMaterial'); g.links.new(f.outputs[0],x.inputs[0]); g.links.new(a.outputs[0],x.inputs[1]); g.links.new(b.outputs[0],x.inputs[2]); g.links.new(x.outputs[0],o.inputs[0])
GP=[(.118,.002),(.150,.006),(.164,.022),(.168,.050),(.160,.095),(.138,.145),(.114,.185),(.106,.205),(.110,.216)]; put(lathe([(0,.0)]+GP,gl,128),(0,0,.001)); put(lathe([(0,.008)]+[(r_-.005,z_+.004) for r_,z_ in GP[1:]],gl,128),(0,0,.001)); put(lathe([(.108,.186),(.120,.186),(.121,.204),(.109,.206)],mat('col',(.30,.31,.32),.22,metal=1),128))
srv=mat('srv',(.045,.012,.003),.05,coat=1); bsdf(srv).inputs['Transmission Weight'].default_value=.35; cof=put(lathe([(0,0),(.140,0),(.155,.02),(.1595,.05),(.153,.092),(0,.092)],srv,128),(0,0,.009)); DP=[put(lathe([(0,-.011),(.0055,-.007),(.0062,-.002),(.0035,.006),(0,.014)],srv,24)) for _ in(0,1)]; ring_=put(lathe([(.9,0),(.95,.012),(1.0,0)],srv,64))
beanm=mat('bean',(.060,.022,.009),.30,coat=.5,bump=70,depth=.0012,vary=.35); bean=[]
for q in range(3):
    bm=bmesh.new(); bmesh.ops.create_uvsphere(bm,u_segments=40,v_segments=24,radius=1); 
    for v in bm.verts: x_,y_,z_=v.co; k=1-.16*x_*x_; v.co=Vector((x_*.0155,y_*.0105*k,(max(z_,-.25)*.0085-(.0035*math.exp(-((y_-.10*math.sin(x_*2.4+q))/.13)**2)*(1-x_**4) if z_>0 else 0))))
    bean.append(finish(bm,beanm))
bq=random.Random(12)
for q in range(170):
    if q<26: a_=bq.uniform(3.4,5.6); r_=bq.uniform(.185,.255); p_=(r_*math.cos(a_),r_*math.sin(a_),.004)
    else: a_=bq.uniform(math.pi*.9,math.pi*2.05); r_=.31+abs(bq.gauss(0,.24)); p_=(r_*math.cos(a_),r_*math.sin(a_),Z0+.005)
    put(bq.choice(bean),p_,(bq.uniform(-.5,.5)+(math.pi if bq.random()<.35 else 0),bq.uniform(-.3,.3),bq.uniform(0,6.28)),smooth=True)
steam(.52,.62,(0,.02,.45),.36,seed=2); steam(.40,.50,(.05,-.03,.44),.26,rz=.3,seed=5); motes(60,((-1.2,1.2),(-.6,.5),(-.1,1.0)),mat('dust',(1,.75,.5),emit=.05),3)
# ---------- the studio: a paper sweep that was behind the mess all along
sw=mat('sw',(.060,.026,.020),.75,bump=240,depth=.0004); n=sw.node_tree.nodes; pts=[(-3.0,Z0),(1.55,Z0)]+[(1.55+.9*math.sin(q*math.pi/2/20),Z0+.9-.9*math.cos(q*math.pi/2/20)) for q in range(1,21)]+[(2.45,5)]; me=bpy.data.meshes.new('sw'); me.from_pydata([(x,y,z) for y,z in pts for x in(-6,6)],[],[(i*2,i*2+1,i*2+3,i*2+2) for i in range(len(pts)-1)]); me.materials.append(sw); put(me,smooth=True)
# ---------- the photo, cut into squares
NX,NY=44,27; TW,TH=PW/NX,PH/NY; PY=.86; im=bpy.data.images.load(KP); pm=mat('pm',(1,1,1),.55); n=pm.node_tree.nodes; l=pm.node_tree.links; tx=n.new('ShaderNodeTexImage'); tx.image=im; tx.interpolation='Cubic'; l.new(tx.outputs[0],bsdf(pm).inputs['Base Color']); l.new(tx.outputs[0],bsdf(pm).inputs['Emission Color']); bsdf(pm).inputs['Emission Strength'].default_value=.45; bsdf(pm).inputs['Specular IOR Level'].default_value=.1; edge=mat('edge',(1,.30,.08),emit=1.6)
TL=[]
for j in range(NY):
    for i in range(NX):
        me=bpy.data.meshes.new('t'); a,b_,d=TW/2+.0002,TH/2+.0002,.008; me.from_pydata([(-a,0,-b_),(a,0,-b_),(a,0,b_),(-a,0,b_),(-a,d,-b_),(a,d,-b_),(a,d,b_),(-a,d,b_)],[],[(0,1,2,3),(5,4,7,6),(4,0,3,7),(1,5,6,2),(3,2,6,7),(4,5,1,0)]); me.materials.append(pm); me.materials.append(edge); me.polygons.foreach_set('material_index',[0,1,1,1,1,1]); ul=me.uv_layers.new(); u0,u1,v0,v1=i/NX,(i+1)/NX,j/NY,(j+1)/NY; q=[(u0,v0),(u1,v0),(u1,v1),(u0,v1)]; ul.data.foreach_set('uv',[c for k in range(6) for p in q for c in p])
        x,z=(i+.5)*TW-PW/2,(j+.5)*TH+Z0; o=put(me,(x,PY,z)); dd=math.hypot(x/1.25,(z-.25)); TL.append((o,Vector((x,PY,z)),.13+.21*dd+R.uniform(0,.05),Vector((R.uniform(-1,1),R.uniform(-1,1),R.uniform(-1,1))).normalized(),R.uniform(3.5,8)*R.choice([-1,1]),Vector((x*.9+R.uniform(-.25,.25),R.uniform(-.55,.15),(z-.2)*.7+R.uniform(.25,.8)))))
# ---------- light
K1=light('AREA',(-1.9,-1.5,1.9),(0,0,.15),52,(1,.90,.78),.9,1.3); K2=light('AREA',(1.7,.35,1.0),(0,0,.2),46,(1,.52,.28),.25,1.3); K3=light('AREA',(-1.4,.7,.9),(0,0,.2),20,(.60,.75,1),.2,1.1); halo=light('AREA',(0,.55,.35),(0,2.4,.9),0,(1,.46,.20),.6,.6); world((.4,.45,.6),.03)
light('AREA',(-1.1,-1.9,.35),(0,0,-.05),17,(1,.80,.62),1.0,.5); light('AREA',(.75,.55,.25),(0,0,.08),16,(1,.60,.34),.2,.5); light('AREA',(-.8,.5,.15),(0,0,.05),9,(.70,.82,1),.15,.5)
def setf(i,t):
    e=ss(-.1,1.05,t); a=lerp(.10,-.20,e); d=lerp(2.75,2.24,e)*(1.0 if not tall else 1.02); q=Vector((0,0,.17)); look((d*math.sin(a),-d*math.cos(a),lerp(.42,.52,e)),q,34 if not tall else 58,focus=d-.12,f=9,shift=(-.02,.02) if not tall else (0,-.04))
    for o,p,t0,ax,sp,fl in TL:
        x=(t-t0)/.24
        if x<=0: o.hide_render=False; o.location=p; o.rotation_euler=(0,0,0); o.scale=(1,1,1); continue
        if x>=1: o.hide_render=True; continue
        o.hide_render=False; g=x*x*(1.6-.6*x); o.location=p+fl*g; o.rotation_mode='QUATERNION'; from mathutils import Quaternion; o.rotation_quaternion=Quaternion(ax,sp*x*x*.6); s=1-ss(.45,1,x); o.scale=(s,s,s)
    steamstep(i); motestep(i); lv=lerp(.35,.88,clamp(i/(N-1)) if i<STORY else (STORY-1)/(N-1)); cof.scale=(1,1,lv); top=.009+.092*lv
    for w_,dp in enumerate(DP): x=((i-STORY)/LOOP*5+w_*.5)%1; fall=clamp((x-.35)/.30); dp.location=(0,0,.222-.004*ss(0,.35,x)-(.215-top)*fall*fall); s_=ss(0,.35,x)*(fall<1); dp.scale=(s_,s_,s_*(1+fall)); dp.hide_render=s_<.02
    x=((i-STORY)/LOOP*10+.25)%1; ring_.location=(0,0,top); ring_.scale=(.01+.13*x,.01+.13*x,.20*(1-x)**2); ring_.hide_render=x>.95
    k=ss(.22,.72,t); halo.data.energy=64*k; K1.data.energy=lerp(26,52,k); K2.data.energy=lerp(12,46,k)
run(setf,.25)
