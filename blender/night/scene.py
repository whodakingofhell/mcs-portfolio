# Night over the islands to the Skyland house. One unbroken camera move, rendered with Cycles.
# usage: python scene.py W H samples outdir frames...|all
import bpy, sys, math, random, os, numpy as np
from mathutils import Vector, noise
W,H,SPP,OUT=int(sys.argv[1]),int(sys.argv[2]),int(sys.argv[3]),sys.argv[4]; FR=sys.argv[5:]
N=int(os.environ.get('N','150')); random.seed(4); rng=np.random.default_rng(4)
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene; C=S.collection
def ss(a,b,x): x=min(1,max(0,(x-a)/(b-a))); return x*x*(3-2*x)
FOG=(.040,.056,.076)
# ---------- materials: every one fades into night haze with distance, so no volume render is needed
def mat(name,col=(.5,.5,.5),rough=.6,metal=0,emit=None,bump=None,noise_col=None,spec=.5,fog=92,trans=0,shore=None,grain=None,joints=None):
    m=bpy.data.materials.new(name); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links; n.clear()
    out=n.new('ShaderNodeOutputMaterial'); p=n.new('ShaderNodeBsdfPrincipled')
    p.inputs['Base Color'].default_value=(*col,1); p.inputs['Roughness'].default_value=rough; p.inputs['Metallic'].default_value=metal
    p.inputs['Specular IOR Level'].default_value=spec
    if trans: p.inputs['Transmission Weight'].default_value=trans; p.inputs['IOR'].default_value=1.1
    if emit: p.inputs['Emission Color'].default_value=(*emit[0],1); p.inputs['Emission Strength'].default_value=emit[1]
    geo=n.new('ShaderNodeNewGeometry')
    if noise_col:
        t=n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=noise_col[1]; t.inputs['Detail'].default_value=9; l.new(geo.outputs['Position'],t.inputs['Vector'])
        r=n.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.36; r.color_ramp.elements[1].position=.66
        r.color_ramp.elements[0].color=(*col,1); r.color_ramp.elements[1].color=(*noise_col[0],1); l.new(t.outputs[0],r.inputs[0]); l.new(r.outputs[0],p.inputs['Base Color'])
    if shore:
        sx=n.new('ShaderNodeSeparateXYZ'); l.new(geo.outputs['Position'],sx.inputs[0]); mr=n.new('ShaderNodeMapRange'); mr.interpolation_type='SMOOTHSTEP'; mr.inputs['From Min'].default_value=.42; mr.inputs['From Max'].default_value=.14; l.new(sx.outputs[2],mr.inputs['Value'])
        mc=n.new('ShaderNodeMixRGB'); l.new(mr.outputs[0],mc.inputs[0]); l.new(p.inputs['Base Color'].links[0].from_socket,mc.inputs[1]); mc.inputs[2].default_value=(*shore,1); l.new(mc.outputs[0],p.inputs['Base Color'])
    if grain:                                              # wood: long streaks along one axis, darker pores between
        mp=n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=grain; l.new(geo.outputs['Position'],mp.inputs[0])
        t=n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=1; t.inputs['Detail'].default_value=10; t.inputs['Roughness'].default_value=.68; t.inputs['Distortion'].default_value=.6; l.new(mp.outputs[0],t.inputs['Vector'])
        r=n.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.34; r.color_ramp.elements[1].position=.64; r.color_ramp.elements[0].color=(*[v*.42 for v in col],1); r.color_ramp.elements[1].color=(*[min(1,v*1.45) for v in col],1); l.new(t.outputs[0],r.inputs[0]); l.new(r.outputs[0],p.inputs['Base Color'])
        b=n.new('ShaderNodeBump'); b.inputs['Strength'].default_value=.5; b.inputs['Distance'].default_value=.0016; l.new(t.outputs[0],b.inputs['Height']); l.new(b.outputs[0],p.inputs['Normal'])
        mr=n.new('ShaderNodeMapRange'); mr.inputs['To Min'].default_value=min(1,rough*1.35); mr.inputs['To Max'].default_value=rough*.75; l.new(t.outputs[0],mr.inputs['Value']); l.new(mr.outputs[0],p.inputs['Roughness'])
    if joints:                                             # panel or tile joints: (width, height, gap, plane)
        sx=n.new('ShaderNodeSeparateXYZ'); l.new(geo.outputs['Position'],sx.inputs[0]); cb=n.new('ShaderNodeCombineXYZ'); a_,b_={'xz':(0,2),'xy':(0,1)}[joints[3]]; l.new(sx.outputs[a_],cb.inputs[0]); l.new(sx.outputs[b_],cb.inputs[1])
        bk=n.new('ShaderNodeTexBrick'); bk.inputs['Scale'].default_value=1; bk.inputs['Brick Width'].default_value=joints[0]; bk.inputs['Row Height'].default_value=joints[1]; bk.inputs['Mortar Size'].default_value=joints[2]; bk.inputs['Mortar Smooth'].default_value=.1; bk.offset=0
        bk.inputs['Color1'].default_value=(.88,.88,.88,1); bk.inputs['Color2'].default_value=(1.08,1.08,1.08,1); bk.inputs['Mortar'].default_value=(.22,.22,.22,1); l.new(cb.outputs[0],bk.inputs['Vector'])
        mm=n.new('ShaderNodeMixRGB'); mm.blend_type='MULTIPLY'; mm.inputs[0].default_value=1; bc=p.inputs['Base Color']
        if bc.links: l.new(bc.links[0].from_socket,mm.inputs[1])
        else: mm.inputs[1].default_value=(*col,1)
        l.new(bk.outputs[0],mm.inputs[2]); l.new(mm.outputs[0],bc)
    if bump:
        t=n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=bump[0]; t.inputs['Detail'].default_value=8; l.new(geo.outputs['Position'],t.inputs['Vector'])
        b=n.new('ShaderNodeBump'); b.inputs['Strength'].default_value=bump[1]; b.inputs['Distance'].default_value=bump[2]; l.new(t.outputs[0],b.inputs['Height']); l.new(b.outputs[0],p.inputs['Normal'])
    cam=n.new('ShaderNodeCameraData'); mth=n.new('ShaderNodeMath'); mth.operation='DIVIDE'; mth.inputs[1].default_value=-fog; l.new(cam.outputs['View Distance'],mth.inputs[0])
    ex=n.new('ShaderNodeMath'); ex.operation='EXPONENT'; l.new(mth.outputs[0],ex.inputs[0]); inv=n.new('ShaderNodeMath'); inv.operation='SUBTRACT'; inv.inputs[0].default_value=1; l.new(ex.outputs[0],inv.inputs[1])
    lp=n.new('ShaderNodeLightPath'); mul=n.new('ShaderNodeMath'); mul.operation='MULTIPLY'; l.new(inv.outputs[0],mul.inputs[0]); l.new(lp.outputs['Is Camera Ray'],mul.inputs[1])
    fe=n.new('ShaderNodeEmission'); fe.inputs[0].default_value=(*FOG,1); mx=n.new('ShaderNodeMixShader'); l.new(mul.outputs[0],mx.inputs[0]); l.new(p.outputs[0],mx.inputs[1]); l.new(fe.outputs[0],mx.inputs[2]); l.new(mx.outputs[0],out.inputs[0])
    m['p']=p.name; return m
WARM=(1,.80,.56); LIT=(1,.90,.76)
M=dict(
 ground=mat('ground',(.030,.038,.030),.95,shore=(.30,.29,.26),noise_col=((.055,.060,.050),1.6),bump=(9,.5,.05)),
 sand=mat('sand',(.17,.165,.15),.9,bump=(30,.3,.01)),
 sea=mat('sea',(.004,.009,.014),.27,bump=(3.2,.7,.05),spec=.30),
 plaster=mat('plaster',(.60,.60,.58),.82,noise_col=((.645,.645,.622),26),bump=(130,.30,.003)),
 concrete=mat('concrete',(.20,.205,.21),.70,noise_col=((.35,.355,.36),19),bump=(150,.45,.003),joints=(.24,.12,.0022,'xz')),
 dark=mat('dark',(.018,.019,.021),.38,metal=.6), wood=mat('wood',(.23,.128,.066),.46,grain=(150,150,9)), door=mat('door',(.40,.21,.10),.42,grain=(150,150,9)), deck=mat('deck',(.21,.135,.085),.55,grain=(8,170,170)), rug=mat('rug',(.33,.30,.26),.98,noise_col=((.18,.16,.14),70),bump=(420,.9,.004)), art=mat('art',(.55,.50,.42),.7,noise_col=((.06,.10,.12),7)), book=mat('book',(.30,.10,.07),.6,noise_col=((.08,.14,.17),18)),
 floor=mat('floor',(.27,.195,.13),.34,grain=(9,120,120),joints=(.34,.034,.0009,'xy')), pave=mat('pave',(.33,.325,.31),.58,noise_col=((.17,.17,.168),34),bump=(160,.55,.003)),
 pool=mat('pool',(.012,.032,.042),.03,bump=(9,.35,.006),spec=.8), leaf=mat('leaf',(.022,.042,.024),.55), leaf2=mat('leaf2',(.035,.058,.030),.6),
 trunk=mat('trunk',(.085,.068,.052),.9,bump=(40,.6,.02)), roof=mat('roof',(.05,.053,.058),.55,joints=(.075,3,.004,'xy')), fabric=mat('fabric',(.45,.42,.38),.95,noise_col=((.36,.335,.30),90),bump=(520,.8,.0025)),
 bld=mat('bld',(.09,.095,.10),.8), win=mat('win',emit=(WARM,5.5)), win2=mat('win2',emit=((.86,.93,1),4.0)), lampg=mat('lampg',emit=(WARM,5)), lamp=mat('lamp',emit=(LIT,30)),
 star=mat('star',emit=((1,.95,.86),260),fog=400))
g=bpy.data.materials.new('glass'); g.use_nodes=True; nn=g.node_tree.nodes; nn.clear(); o=nn.new('ShaderNodeOutputMaterial'); t=nn.new('ShaderNodeBsdfTransparent'); gl=nn.new('ShaderNodeBsdfGlossy'); gl.inputs['Roughness'].default_value=.02
mx=nn.new('ShaderNodeMixShader'); fr=nn.new('ShaderNodeFresnel'); fr.inputs[0].default_value=1.45; g.node_tree.links.new(fr.outputs[0],mx.inputs[0]); g.node_tree.links.new(t.outputs[0],mx.inputs[1]); g.node_tree.links.new(gl.outputs[0],mx.inputs[2]); g.node_tree.links.new(mx.outputs[0],o.inputs[0]); M['glass']=g
def mesh(name,v,f,m,smooth=False):
    me=bpy.data.meshes.new(name); me.from_pydata(v,[],f); me.materials.append(m); me.update()
    if smooth: me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
    return me
def obj(me,loc=(0,0,0),rot=(0,0,0),s=1):
    ob=bpy.data.objects.new(me.name,me); ob.location=loc; ob.rotation_euler=rot; ob.scale=(s,s,s) if not hasattr(s,'__len__') else s; C.objects.link(ob); return ob
BV=[(-.5,-.5,-.5),(.5,-.5,-.5),(.5,.5,-.5),(-.5,.5,-.5),(-.5,-.5,.5),(.5,-.5,.5),(.5,.5,.5),(-.5,.5,.5)]; BF=[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
def box(x0,x1,y0,y1,z0,z1,m,bev=.004):
    c=((x0+x1)/2,(y0+y1)/2,(z0+z1)/2); d=(x1-x0,y1-y0,z1-z0)
    ob=obj(mesh('b',[(a*d[0],b*d[1],e*d[2]) for a,b,e in BV],BF,M[m]),c)
    if bev: b=ob.modifiers.new('b','BEVEL'); b.width=min(bev,min(d)*.3); b.segments=2
    return ob
# ---------- terrain
G=1.25                                                    # house ground level
def fbm(x,y,o=5,s=1.):
    a=.5;t=0
    for i in range(o): t+=a*noise.noise((x*s,y*s,3.1)); s*=2.05; a*=.5
    return t
ISL=[(4,16,30,20,9),(-46,34,22,16,8),(52,40,20,22,9),(-30,-22,7,5,2.0),(34,-14,9,6,2.8),(-74,-4,14,10,5),(8,78,46,16,13)]
def height(x,y):
    w=fbm(x,y,4,.055)*.55; z=-1.2
    for cx,cy,rx,ry,h in ISL:
        d=1-math.hypot((x-cx)/rx,(y-cy)/ry)+w
        if d>0: z=max(z,-1.2+min(d*9,1.45)+h*max(0,d-.12)**1.5*(1+.9*fbm(x,y,5,.12)))
    r=math.hypot(x*.9,y+.3); k=1-ss(2.6,7.5,r)
    return z*(1-k)+(G-.02 - max(0,-y-2.2)*.42)*k if k>0 else z
n=int(os.environ.get('GRID','620')); u=np.linspace(-1,1,n); ax=np.sign(u)*(np.abs(u)*7+np.abs(u)**3.2*105)
V=[(x,y,height(x,y)) for y in ax for x in ax]; F=[(j*n+i,j*n+i+1,(j+1)*n+i+1,(j+1)*n+i) for j in range(n-1) for i in range(n-1)]
te=mesh('terrain',V,F,M['ground'],True); zz=np.array([v[2] for v in V]).reshape(n,n); zc=(zz[:-1,:-1]+zz[1:,1:])/2; obj(te)
obj(mesh('sea',[(-400,-400,0),(400,-400,0),(400,400,0),(-400,400,0)],[(0,1,2,3)],M['sea']))
# ---------- distant towns
blds=[]
for k in range(8):
    v=[];f=[];mi=[]
    def add(c,d,m):
        b=len(v); v.extend([(c[0]+a*d[0],c[1]+q*d[1],c[2]+e*d[2]) for a,q,e in BV]); f.extend([tuple(b+i for i in q) for q in BF]); mi.extend([m]*6)
    w,dp,h=random.uniform(.5,1.1),random.uniform(.5,1),random.choice([.35,.35,.6,.6,1.0,1.7]); add((0,0,h/2),(w,dp,h),0)
    for side in(-1,1):
        for zf in np.arange(.17,h,.27):
            for xf in np.linspace(-w*.36,w*.36,4):
                if random.random()<.42: add((xf,side*(dp/2),zf),(.09,.02,.12),1 if random.random()<.8 else 2)
                if random.random()<.36: add((side*(w/2),xf*dp/w,zf),(.02,.09,.12),1)
    me=mesh('bld%d'%k,v,f,M['bld']); me.materials.append(M['win']); me.materials.append(M['win2']); me.polygons.foreach_set('material_index',mi); blds.append(me)
lampv=[];cnt=0
for _ in range(60000):
    if cnt>2600: break
    x,y=random.uniform(-85,85),random.uniform(-30,92); z=height(x,y)
    if z<.3 or z>4.2 or math.hypot(x,y+1)<9.5 or fbm(x+50,y,3,.09)<-.02: continue
    if abs(height(x+.5,y)-z)+abs(height(x,y+.5)-z)>.5: continue
    cnt+=1; a=round(fbm(x,y,2,.03)*6)*.5; obj(random.choice(blds),(x,y,z-.05),(0,0,a+random.choice([0,math.pi/2])),random.uniform(.55,.95))
    if random.random()<.75: lampv.append((x+random.uniform(-.8,.8),y+random.uniform(-.8,.8),z+.45))
v=[];f=[]
for p in lampv:
    b=len(v); v+= [(p[0]+a*.07,p[1]+q*.07,p[2]+e*.07) for a,q,e in BV]; f+=[tuple(b+i for i in q) for q in BF]
obj(mesh('lamps',v,f,M['lamp']))
# ---------- palms, trees and grass near the house
def palm(k):
    r=random.Random(k); v=[];f=[];mi=[]; h=r.uniform(.85,1.35); bend=r.uniform(-.28,.28); R=[]
    for i in range(13):
        t=i/12; c=(bend*t*t,0,h*t); rad=.032*(1-.45*t)*(1+.16*(i%2)); R.append(len(v)); v+= [(c[0]+rad*math.cos(a),rad*math.sin(a),c[2]) for a in [j*math.pi/4 for j in range(8)]]
    for i in range(12):
        for j in range(8): f.append((R[i]+j,R[i]+(j+1)%8,R[i+1]+(j+1)%8,R[i+1]+j)); mi.append(0)
    for q in range(19):
        a=q*2.399; el=r.uniform(-.25,1.0); L=r.uniform(.46,.62); prev=None
        for i in range(25):
            t=i/24; d=L*t; z=h+math.sin(el)*d-1.15*d*d*(1.1-.35*math.sin(el))*1.25; rr=math.cos(el)*d*(1-.12*t); c=Vector((bend+math.cos(a)*rr,math.sin(a)*rr,z))
            if i>2:
                side=Vector((-math.sin(a),math.cos(a),0)); fw=(c-prev).normalized(); ll=.17*math.sin(math.pi*min(1,t*.93+.08))**.7
                for s in(-1,1):
                    tip=c+side*s*ll+fw*ll*.55-Vector((0,0,ll*.42)); b=len(v); v+=[tuple(c-fw*.006),tuple(c+fw*.008),tuple(tip)]; f.append((b,b+1,b+2)); mi.append(1)
            prev=c
    me=mesh('palm%d'%k,v,f,M['trunk']); me.materials.append(M['leaf']); me.polygons.foreach_set('material_index',mi); return me
P=[palm(k) for k in range(5)]
def bush(k):
    r=random.Random(k+9); v=[];f=[]
    for i in range(520):
        d=Vector((r.gauss(0,1),r.gauss(0,1),abs(r.gauss(0,.9)))).normalized()*r.uniform(.55,1)*.2; a=Vector((r.gauss(0,1),r.gauss(0,1),r.gauss(0,1))).normalized()*.034; c=a.cross(d).normalized()*.013
        b=len(v); v+=[tuple(d-a),tuple(d+c),tuple(d+a),tuple(d-c)]; f.append((b,b+1,b+2,b+3))
    return mesh('bush%d'%k,v,f,M['leaf2'])
B=[bush(k) for k in range(4)]
def free(x,y): return not(-1.75<x<1.95 and -2.35<y<1.25)
for x,y,s in [(-1.95,-.6,1.05),(-2.2,.8,1.2),(2.15,.5,1.15),(2.35,-1.2,.95),(-.6,1.6,1.25),(1.1,1.75,1.3),(-2.6,-1.9,.9),(3.0,.9,1.2),(-3.1,.1,1.25),(1.9,2.3,1.35),(-1.6,2.2,1.3)]: obj(random.choice(P),(x,y,height(x,y)-.03),(0,0,random.uniform(0,6)),s)
for _ in range(1500):
    x,y=random.gauss(0,6),random.gauss(1,6)
    if not free(x,y): continue
    z=height(x,y)
    if z<.35: continue
    if random.random()<.16 and math.hypot(x,y)>3 and not(abs(x)<2.2 and y<0): obj(random.choice(P),(x,y,z-.03),(0,0,random.uniform(0,6)),random.uniform(.85,1.35))
    elif not(abs(x)<1.7 and y<-2): obj(random.choice(B),(x,y,z),(0,0,random.uniform(0,6)),random.uniform(.5,1.7))
for _ in range(2600):
    x,y=random.uniform(-80,80),random.uniform(-26,90); z=height(x,y)
    if .4<z<9 and math.hypot(x,y)>7: obj(random.choice(B),(x,y,z),(0,0,random.uniform(0,6)),random.uniform(2.2,5))
gv=[];gf=[]
for _ in range(90000):
    x,y=random.uniform(-3.4,3.4),random.uniform(-3.4,2)
    if not free(x,y) and not(-1.75<x<-1.32 or 1.5<x<1.95 or y<-2.15): continue
    z=height(x,y); a=random.uniform(0,6.3); h=random.uniform(.018,.06); b=len(gv); dx,dy=math.cos(a)*.003,math.sin(a)*.003
    gv+=[(x-dx,y-dy,z-.01),(x+dx,y+dy,z-.01),(x+random.gauss(0,.014),y+random.gauss(0,.014),z+h)]; gf.append((b,b+1,b+2))
obj(mesh('grass',gv,gf,M['leaf2']))
# ---------- the Skyland house (1 unit = 10 m)
g0=G
box(-1.32,1.5,-2.15,1.15,g0-.3,g0,'pave',.002)
for i in range(9): box(-1.3+i*.311,-1.3+i*.311+.302,-2.13,-.62,g0,g0+.006,'pave',.002)
box(-1.30,1.02,-.60,.95,g0,g0+.03,'concrete')                               # plinth
f1,h1=g0+.03,.30; f2=f1+h1+.035
box(-1.36,1.42,-.86,1.0,f1+h1,f2,'plaster')                                # floor slab, cantilevered
box(-1.10,1.10,-.98,1.0,f2+.29,f2+.335,'plaster'); box(-1.12,1.12,-1.0,1.02,f2+.335,f2+.35,'roof')
box(-1.28,-1.24,-.5,.95,f1,f1+h1,'concrete'); box(-1.28,1.0,.90,.95,f1,f2+.29,'plaster'); box(.96,1.0,-.5,.95,f1,f1+h1,'plaster'); box(-.08,-.04,-.5,.9,f1,f1+h1,'plaster')
box(-1.04,-1.0,-.78,.95,f2,f2+.29,'plaster'); box(1.0,1.04,-.62,.95,f2,f2+.29,'plaster'); box(.16,.2,-.62,.9,f2,f2+.29,'plaster')
box(-1.24,.96,-.5,.9,f1,f1+.006,'floor',0); box(-1.0,1.0,-.76,.9,f2,f2+.006,'floor',0)
box(1.18,1.24,-.80,-.74,f1-.03,f1+h1,'dark'); box(1.18,1.24,.3,.36,f1-.03,f1+h1,'dark')     # carport posts
def glaze(x0,x1,y,z0,z1,nx,bar=.010):
    box(x0,x1,y-.002,y+.002,z0,z1,'glass',0)
    for i in range(nx+1): x=x0+(x1-x0)*i/nx; box(x-bar/2,x+bar/2,y-.014,y+.014,z0,z1,'dark',.001)
    for z in(z0,z1): box(x0,x1,y-.014,y+.014,z-bar/2,z+bar/2,'dark',.001)
glaze(-1.22,-.10,-.46,f1+.004,f1+h1-.004,5); glaze(.34,.94,-.46,f1+.004,f1+h1-.004,3); glaze(-.98,.14,-.72,f2+.004,f2+.286,5); glaze(.22,.98,-.60,f2+.004,f2+.286,3)
box(.02,.30,-.49,-.46,f1,f1+h1,'wood'); box(.05,.055,-.50,-.49,f1+.10,f1+.20,'dark',.001); box(-.04,.02,-.5,-.44,f1,f1+h1,'plaster'); box(.30,.34,-.5,-.44,f1,f1+h1,'plaster')
for i in range(27): x=.215+i*.029; box(x,x+.011,-.80,-.775,f2,f2+.29,'wood',.001) if i<15 else None        # timber screen
for i in range(47): x=-1.0+i*.0262; box(x,x+.004,-.845,-.841,f2,f2+.105,'dark',0)
box(-1.0,.21,-.85,-.836,f2+.105,f2+.113,'dark',.001)
for i in range(4): box(-.12+i*.0,.46,-.66-.075*i,-.58-.075*i,g0-.002,g0+.028-.008*i,'concrete',.002)
box(-1.24,-.34,-1.86,-.98,g0-.004,g0+.016,'plaster'); box(-1.19,-.39,-1.81,-1.03,g0+.012,g0+.0175,'pool',0)
box(-.24,-.05,-1.5,-1.38,g0+.03,g0+.045,'wood'); box(-.24,-.05,-1.7,-1.58,g0+.03,g0+.045,'wood')
for y in(-1.44,-1.64): box(-.23,-.06,y-.05,y+.05,g0+.045,g0+.058,'fabric')
box(1.44,1.5,-2.1,1.1,g0,g0+.16,'plaster'); box(-1.36,-1.32,-2.1,-1.0,g0,g0+.12,'plaster')
# interiors, seen through the glass
box(-1.0,-.45,.30,.48,f1,f1+.055,'fabric',.01); box(-1.0,-.45,.46,.52,f1,f1+.10,'fabric',.01); box(-.88,-.6,.02,.16,f1+.03,f1+.038,'wood'); box(.4,.85,.3,.5,f1+.07,f1+.085,'wood'); box(.42,.45,.32,.35,f1,f1+.07,'dark'); box(.8,.83,.45,.48,f1,f1+.07,'dark')
for x in(.48,.62,.76): box(x,x+.05,.2,.25,f1,f1+.05,'dark'); box(x,x+.05,.245,.25,f1+.05,f1+.10,'dark')
box(-.8,-.3,.25,.75,f2,f2+.05,'fabric',.012); box(-.82,-.28,.74,.77,f2,f2+.13,'wood'); box(.5,.9,.5,.8,f2,f2+.05,'fabric',.012); box(-.6,-.2,.885,.895,f1+.12,f1+.23,'dark'); box(-.95,-.90,.0,.7,f2,f2+.26,'wood')
for x0,x1,y in((-1.2,-1.08,-.42),(-.97,-.86,-.68),(.04,.12,-.68),(.24,.34,-.56)):
    z=f1 if y==-.42 else f2
    for i in range(9): x=x0+(x1-x0)*i/9; box(x,x+.012,y+.008*(i%2),y+.014+.008*(i%2),z+.01,z+.275,'fabric',.002)
box(-1.12,-.34,-.08,.44,f1+.006,f1+.011,'rug',0); box(-.52,-.2,.884,.892,f1+.125,f1+.225,'art',0)
for i in range(3): box(-.95+i*.17,-.95+i*.17+.10,.40,.455,f1+.07,f1+.125,'book' if i==1 else 'fabric',.012)
for i in range(4): box(.05+i*.0635,.05+i*.0635+.0605,-.494,-.488,f1+.004,f1+h1-.004,'door',.0015)              # door boards
box(.268,.274,-.512,-.506,f1+.09,f1+.21,'dark',.001)
for x in(.53,.66,.79): box(x,x+.0016,.39,.3916,f1+.2,f1+h1,'dark',0); box(x-.014,x+.0156,.376,.4056,f1+.185,f1+.2,'lampg',.003)
for i in range(6): box(-.944,-.942+.0,.02+i*.11,.10+i*.11,f2+.03,f2+.24,'dark',0)
for z in(.06,.12,.18): 
    box(.30,.92,.80,.89,f1+z,f1+z+.006,'wood',.001); x=.31
    while x<.89: w_=random.uniform(.008,.02); box(x,x+w_,.82,.875,f1+z+.006,f1+z+.006+random.uniform(.028,.046),random.choice(['book','fabric','dark','plaster']),.0008); x+=w_+random.choice([.001,.001,.03])
box(-.34,-.24,.30,.40,f2+.05,f2+.052,'dark',0); box(-.76,-.56,.58,.72,f2+.05,f2+.085,'plaster',.012); box(-.54,-.34,.58,.72,f2+.05,f2+.085,'plaster',.012)
box(-.62,-.38,.88,.89,f2+.15,f2+.25,'art',0)
for i in range(12): box(-.24+i*.0,.0,-1.86+i*.072,-1.86+i*.072+.066,g0+.004,g0+.012,'deck',.001)                 # timber deck by the pool
for x,y,s_ in((-.02,.62,.55),(.90,-.30,.5),(-1.12,.62,.6)): 
    box(x-.03,x+.03,y-.03,y+.03,f1,f1+.055,'plaster',.008); obj(random.choice(B),(x,y,f1+.05),(0,0,x*9),s_)
for x in(1.32,): box(x-.035,x+.035,-.95,-.88,g0,g0+.07,'concrete',.006); obj(random.choice(B),(x,-.915,g0+.065),(0,0,x*7),.5)
ROOMS=[(-.66,.2,f1+h1-.02,1.0,.9,.62),(-.42,.1,f2+.27,1.0,1.1,.72),(.6,.2,f1+h1-.02,.5,.9,.80),(.6,.15,f2+.27,.7,1.0,.86)]    # x,y,z,w,d,wake time
rl=[]
for x,y,z,w,d,tw in ROOMS:
    L=bpy.data.lights.new('room','AREA'); L.shape='RECTANGLE'; L.size=w*.7; L.size_y=d*.6; L.color=(1,.78,.52); o=bpy.data.objects.new('room',L); o.location=(x,y,z); C.objects.link(o); rl.append((L,tw))
spots=[]
for x,y in((-1.1,-.75),(-.6,-.75),(-.1,-.75),(.62,-.75),(1.0,-.7)):
    L=bpy.data.lights.new('sp','SPOT'); L.spot_size=1.5; L.spot_blend=.8; L.shadow_soft_size=.01; L.color=(1,.80,.56); o=bpy.data.objects.new('sp',L); o.location=(x,y,f1+h1-.005); C.objects.link(o); spots.append((L,.70+.03*len(spots)))
PL=bpy.data.lights.new('pool','AREA'); PL.size=.6; PL.color=(.55,.86,1); po=bpy.data.objects.new('pool',PL); po.location=(-.8,-1.42,g0+.03); po.rotation_euler=(math.pi,0,0); C.objects.link(po)
# garden lights from the beach up to the terrace
for i in range(9):
    y=-2.5-i*.42; x=(-.62 if i%2 else -.98)-.03*i; z=height(x,y)
    if z<.35: continue
    box(x-.008,x+.008,y-.008,y+.008,z,z+.055,'dark',.001); box(x-.012,x+.012,y-.012,y+.012,z+.055,z+.064,'lampg',.001)
    L=bpy.data.lights.new('path','POINT'); L.energy=.26; L.color=(1,.76,.48); L.shadow_soft_size=.012; o=bpy.data.objects.new('path',L); o.location=(x,y,z+.085); C.objects.link(o)
# ---------- the light that leads, moon, sky
me=bpy.data.meshes.new('star'); import bmesh; bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=3,radius=1); bm.to_mesh(me); bm.free(); me.materials.append(M['star']); star=obj(me); star.visible_shadow=False; star.visible_glossy=False
sl=bpy.data.lights.new('sl','POINT'); sl.color=(1,.88,.70); sl.shadow_soft_size=.03; slo=bpy.data.objects.new('sl',sl); C.objects.link(slo); slo.visible_glossy=False; slo.visible_camera=False
sun=bpy.data.lights.new('moon','SUN'); sun.energy=1.05; sun.angle=.03; sun.color=(.62,.78,1); so=bpy.data.objects.new('moon',sun); so.rotation_euler=(math.radians(64),0,math.radians(-158)); C.objects.link(so)
w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; nt=w.node_tree; nt.nodes.clear(); out=nt.nodes.new('ShaderNodeOutputWorld'); bg=nt.nodes.new('ShaderNodeBackground'); tc=nt.nodes.new('ShaderNodeTexCoord'); sep=nt.nodes.new('ShaderNodeSeparateXYZ'); rp=nt.nodes.new('ShaderNodeValToRGB')
nt.links.new(tc.outputs['Generated'],sep.inputs[0]); nt.links.new(sep.outputs[2],rp.inputs[0]); e=rp.color_ramp.elements; e[0].position=0; e[0].color=(*FOG,1); e[1].position=.55; e[1].color=(.0022,.0035,.006,1); m_=e.new(.30); m_.color=(.012,.017,.025,1)
vor=nt.nodes.new('ShaderNodeTexVoronoi'); vor.inputs['Scale'].default_value=130; nt.links.new(tc.outputs['Generated'],vor.inputs['Vector']); lt=nt.nodes.new('ShaderNodeMath'); lt.operation='LESS_THAN'; lt.inputs[1].default_value=.045; nt.links.new(vor.outputs['Distance'],lt.inputs[0])
sc=nt.nodes.new('ShaderNodeSeparateColor'); nt.links.new(vor.outputs['Color'],sc.inputs[0]); pw=nt.nodes.new('ShaderNodeMath'); pw.operation='POWER'; pw.inputs[1].default_value=5; nt.links.new(sc.outputs[0],pw.inputs[0]); mu=nt.nodes.new('ShaderNodeMath'); mu.operation='MULTIPLY'; nt.links.new(lt.outputs[0],mu.inputs[0]); nt.links.new(pw.outputs[0],mu.inputs[1])
ad=nt.nodes.new('ShaderNodeMixRGB'); ad.blend_type='ADD'; ad.inputs[0].default_value=1; nt.links.new(rp.outputs[0],ad.inputs[1]); nt.links.new(mu.outputs[0],ad.inputs[2]); nt.links.new(ad.outputs[0],bg.inputs[0]); lpw=nt.nodes.new('ShaderNodeLightPath'); st_=nt.nodes.new('ShaderNodeMapRange'); st_.inputs['To Min'].default_value=2.6; st_.inputs['To Max'].default_value=1; nt.links.new(lpw.outputs['Is Camera Ray'],st_.inputs['Value']); nt.links.new(st_.outputs[0],bg.inputs[1]); nt.links.new(bg.outputs[0],out.inputs[0])
# ---------- camera path
def cr(keys,t):                                           # Catmull-Rom through timed keys
    i=max(j for j in range(len(keys)) if keys[j][0]<=t+1e-9); i=min(i,len(keys)-2)
    t0,p1=keys[i]; t1,p2=keys[i+1]; k=(t-t0)/(t1-t0); p0=keys[i-1] if i else (t0-(t1-t0),tuple(2*a-b for a,b in zip(p1,p2))); p3=keys[i+2] if i+2<len(keys) else (t1+(t1-t0),p2)
    o=[]
    for a in range(len(p1)):
        m1=(p2[a]-p0[1][a])/(t1-p0[0])*(t1-t0); m2=(p3[1][a]-p1[a])/(p3[0]-t0)*(t1-t0); k2=k*k;k3=k2*k
        o.append((2*k3-3*k2+1)*p1[a]+(k3-2*k2+k)*m1+(-2*k3+3*k2)*p2[a]+(k3-k2)*m2)
    return o
CAM=[(0,(-16,-66,30)),(.22,(-11,-44,17)),(.42,(-5.5,-22,6.2)),(.58,(-2.3,-8.6,2.55)),(.72,(-1.35,-4.0,1.86)),(.88,(.35,-3.05,1.66)),(1,(.95,-2.85,1.62))]
TGT=[(0,(2,6,0)),(.22,(1,2,.6)),(.42,(.4,-1,1.3)),(.58,(.05,-.6,1.6)),(.72,(-.05,-.5,1.62)),(.88,(.0,-.4,1.62)),(1,(-.02,-.4,1.60))]
STAR=[(0,(-7,-44,17)),(.22,(-3.5,-25,6.6)),(.42,(-1.7,-9.5,1.25)),(.56,(-1.05,-3.0,1.56)),(.66,(-.95,-1.35,1.52)),(.76,(-.25,-1.12,1.80)),(.86,(.52,-1.10,1.56)),(.95,(.30,-.80,1.42)),(1,(.18,-.56,1.40))]
cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); C.objects.link(co); S.camera=co; cam.clip_start=.02; cam.clip_end=600; cam.dof.use_dof=True
def setf(i):
    t=i/(N-1); p=Vector(cr(CAM,t)); q=Vector(cr(TGT,t)); st=Vector(cr(STAR,t)); d=q-p
    co.location=p; ro=d.to_track_quat('-Z','Y').to_euler(); co.rotation_euler=ro; cam.lens=(26+12*ss(.35,.85,t))*(1.42 if W<H else 1); cam.sensor_fit='HORIZONTAL'; S.view_settings.exposure=1.2+.6*ss(.46,.68,t)
    cam.dof.focus_distance=max(.4,(Vector((0,-.55,1.6))-p).length if t>.5 else d.length); cam.dof.aperture_fstop=11
    star.location=slo.location=st; dist=(st-p).length; fade=1-ss(.955,1,t); r=max(.0075,dist*.0030)*max(fade,.02); star.scale=(r,r,r)
    sl.energy=(1.1 if t>.5 else 1.1+130*(1-ss(.2,.5,t)))*fade
    for L,tw in rl: L.energy=1.5*(ss(tw-.03,tw+.05,t)*(.7+.3*ss(tw+.02,tw+.09,t)))
    for L,tw in spots: L.energy=.42*ss(tw-.02,tw+.03,t)
    PL.energy=.42*ss(.60,.70,t)
S.render.engine='CYCLES'; c=S.cycles; c.samples=SPP; c.use_adaptive_sampling=True; c.adaptive_threshold=.02; c.use_denoising=True; c.denoising_input_passes='RGB_ALBEDO_NORMAL'; c.denoising_prefilter='ACCURATE'; c.denoiser='OPENIMAGEDENOISE'; c.max_bounces=5; c.diffuse_bounces=3; c.glossy_bounces=3; c.transparent_max_bounces=12; c.sample_clamp_indirect=2; c.caustics_reflective=False; c.caustics_refractive=False; c.use_light_tree=True
S.render.use_persistent_data=True
if os.environ.get('CROP'): x0,x1,y0,y1=map(float,os.environ['CROP'].split(',')); S.render.use_border=S.render.use_crop_to_border=True; S.render.border_min_x,S.render.border_max_x,S.render.border_min_y,S.render.border_max_y=x0,x1,y0,y1
S.render.threads_mode='AUTO'
S.render.resolution_x=W; S.render.resolution_y=H; S.view_settings.view_transform='AgX'; S.view_settings.look='AgX - Medium High Contrast'; S.view_settings.exposure=1.0; S.render.image_settings.file_format='PNG'
print('objects',len(bpy.data.objects),flush=True); import time
for i in ([*range(0,N,4),*range(2,N,4),*range(1,N,2)] if FR==['all'] else map(int,FR)):
    fn=f'{OUT}/{i:04d}.png'
    if FR==['all'] and os.path.exists(fn): continue
    setf(i); S.render.filepath=fn; t0=time.time(); bpy.ops.render.render(write_still=True); print('FRAME',i,round(time.time()-t0,1),flush=True)
