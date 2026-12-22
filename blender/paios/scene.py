# PAIOS: a black sphere opens on a clockwork planetarium. One light in the middle for the coordinator, nine bodies for the
# other scheduled agents, 601 star lights for the runs so far with 47 of them bright (7.8% finished). Rendered with Cycles.
# usage: python scene.py W H samples outdir frames...|all
import bpy, bmesh, sys, math, random, os, time
from mathutils import Vector, Matrix
W,H,SPP,OUT=int(sys.argv[1]),int(sys.argv[2]),int(sys.argv[3]),sys.argv[4]; FR=sys.argv[5:]
N=int(os.environ.get('N','120')); R=random.Random(11); tau=math.tau; tall=W<H
RUNS,DONE=601,47
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene; C=S.collection
def ss(a,b,x): x=min(1,max(0,(x-a)/(b-a))); return x*x*(3-2*x)

# ---------- materials: worn metal, enamel, stone
class Mat:
    def __init__(s,name,col,rough=.4,metal=0,coat=0,emit=0):
        s.m=bpy.data.materials.new(name); s.m.use_nodes=True; s.n=s.m.node_tree.nodes; s.l=s.m.node_tree.links; s.p=next(x for x in s.n if x.type=='BSDF_PRINCIPLED'); s.rough=rough; s.col=col
        for k,v in(('Base Color',(*col,1)),('Roughness',rough),('Metallic',metal),('Coat Weight',coat),('Coat Roughness',.05)): s.p.inputs[k].default_value=v
        if emit: s.p.inputs['Emission Color'].default_value=(*col,1); s.p.inputs['Emission Strength'].default_value=emit
    def add(s,t,**k):
        x=s.n.new(t)
        for a,b in k.items():
            if a in x.inputs: x.inputs[a].default_value=b
            else: setattr(x,a,b)
        return x
    def link(s,a,b): s.l.new(a,b); return s
    def ramp(s,src,stops):
        r=s.add('ShaderNodeValToRGB'); e=r.color_ramp.elements; e[0].position,e[0].color=stops[0][0],(*stops[0][1],1); e[1].position,e[1].color=stops[-1][0],(*stops[-1][1],1)
        for q,c in stops[1:-1]: e.new(q).color=(*c,1)
        s.link(src,r.inputs[0]); return r.outputs[0]
    def wear(s,scale=14,amount=.5,bump=.06,stretch=(1,1,1)):
        """Smudges in the shine and fine scratches, in the object's own space so they turn with it."""
        tc=s.add('ShaderNodeTexCoord'); mp=s.add('ShaderNodeMapping'); mp.inputs['Scale'].default_value=stretch; s.link(tc.outputs['Object'],mp.inputs[0])
        a=s.add('ShaderNodeTexNoise',Scale=scale,Detail=7.,Roughness=.62); s.link(mp.outputs[0],a.inputs['Vector'])
        r=s.add('ShaderNodeMapRange'); r.inputs['From Min'].default_value=.3; r.inputs['From Max'].default_value=.7; r.inputs['To Min'].default_value=s.rough*(1-amount); r.inputs['To Max'].default_value=min(1,s.rough*(1+amount)); s.link(a.outputs[0],r.inputs['Value']).link(r.outputs[0],s.p.inputs['Roughness'])
        f=s.add('ShaderNodeTexNoise',Scale=scale*9,Detail=4.); s.link(mp.outputs[0],f.inputs['Vector']); b=s.add('ShaderNodeBump',Strength=bump,Distance=.004); s.link(f.outputs[0],b.inputs['Height']).link(b.outputs[0],s.p.inputs['Normal']); s.coord=mp.outputs[0]; return s
BRASS=(.72,.44,.16); STEEL=(.33,.35,.38)
M=dict(shell=Mat('shell',(.007,.008,.010),.16,coat=.8).wear(3,.45,.03),inner=Mat('inner',(.012,.022,.045),.45,.35).wear(1.6,.25,.015),
 brass=Mat('brass',BRASS,.24,1).wear(16,.5,.05),brush=Mat('brush',BRASS,.30,1).wear(6,.45,.16,(1,1,22)),dark=Mat('dark',(.10,.105,.115),.30,1).wear(20,.5,.06),rod=Mat('rod',BRASS,.22,1).wear(9,.25,.008),steel=Mat('steel',STEEL,.22,1).wear(18,.5,.05),
 blade=Mat('blade',(.24,.25,.28),.30,1).wear(5,.45,.10,(1,14,1)),enamel=Mat('enamel',(.006,.010,.020),.26,coat=.25).wear(2,.3,.01),white=Mat('white',(.78,.76,.71),.35,coat=.6),
 dim=Mat('dim',(.42,.58,.95),.5,emit=1.6),lit=Mat('lit',(1,.86,.62),.5,emit=60),cove=Mat('cove',(1,.72,.42),.5,emit=1.3))
# the nine bodies, each its own stuff
marble=Mat('marble',(.8,.8,.8),.18,coat=.7).wear(6,.4,.01); w_=marble.add('ShaderNodeTexNoise',Scale=2.6,Detail=9.,Roughness=.58,Distortion=1.6); marble.link(marble.coord,w_.inputs['Vector']).link(marble.ramp(w_.outputs[0],[(.40,(.80,.78,.74)),(.485,(.74,.72,.69)),(.505,(.16,.17,.19)),(.525,(.72,.70,.67)),(.7,(.82,.80,.77))]),marble.p.inputs['Base Color'])
lapis=Mat('lapis',(.02,.06,.32),.20,coat=.8).wear(9,.4,.01); w_=lapis.add('ShaderNodeTexNoise',Scale=7.,Detail=10.,Roughness=.7); lapis.link(lapis.coord,w_.inputs['Vector']).link(lapis.ramp(w_.outputs[0],[(.3,(.006,.018,.13)),(.52,(.018,.065,.36)),(.64,(.05,.13,.46)),(.70,(.70,.46,.16)),(.76,(.62,.60,.55))]),lapis.p.inputs['Base Color'])
wood=Mat('wood',(.2,.08,.03),.32,coat=.5).wear(8,.4,.05,(1,1,9)); w_=wood.add('ShaderNodeTexWave',Scale=3.2,Distortion=5.,Detail=5.); w_.bands_direction='X'; wood.link(wood.coord,w_.inputs['Vector']).link(wood.ramp(w_.outputs[0],[(0,(.055,.020,.009)),(.55,(.16,.062,.024)),(1,(.30,.135,.055))]),wood.p.inputs['Base Color'])
gas=Mat('gas',(.7,.5,.3),.30,coat=.6).wear(5,.3,.01); w_=gas.add('ShaderNodeTexWave',Scale=1.5,Distortion=2.4,Detail=6.); w_.bands_direction='Z'; w_.inputs['Detail Scale'].default_value=1.6; gas.link(gas.coord,w_.inputs['Vector']).link(gas.ramp(w_.outputs[0],[(0,(.62,.42,.25)),(.35,(.74,.62,.46)),(.6,(.42,.19,.085)),(1,(.78,.70,.58))]),gas.p.inputs['Base Color'])
M.update(marble=marble,lapis=lapis,wood=wood,gas=gas,copper=Mat('copper',(.78,.30,.16),.20,1).wear(14,.6,.05),jade=Mat('jade',(.05,.24,.16),.18,coat=.8).wear(7,.4,.01),black=Mat('black',(.006,.006,.007),.08,coat=1).wear(7,.6,.01),pearl=Mat('pearl',(.80,.78,.74),.22,.1,coat=1).wear(8,.4,.01),red=Mat('red',(.36,.022,.016),.20,coat=1).wear(8,.5,.01))
# a frosted bulb that is brightest in the middle
bulb=bpy.data.materials.new('bulb'); bulb.use_nodes=True; n=bulb.node_tree.nodes; n.clear(); lw=n.new('ShaderNodeLayerWeight'); lw.inputs[0].default_value=.35; rr=n.new('ShaderNodeMapRange'); rr.inputs['To Min'].default_value=5.5; rr.inputs['To Max'].default_value=1.1; em=n.new('ShaderNodeEmission'); em.inputs[0].default_value=(1,.79,.52,1); oo=n.new('ShaderNodeOutputMaterial'); L=bulb.node_tree.links; L.new(lw.outputs['Facing'],rr.inputs['Value']); L.new(rr.outputs[0],em.inputs[1]); L.new(em.outputs[0],oo.inputs[0])
mat=lambda k: M[k].m if k in M else bulb

# ---------- shapes
def obj(me,loc=(0,0,0),rot=(0,0,0),parent=None):
    o=bpy.data.objects.new(me.name,me); o.location=loc; o.rotation_euler=rot; C.objects.link(o); o.parent=parent; return o
def empty(loc=(0,0,0),parent=None): o=bpy.data.objects.new('e',None); o.location=loc; C.objects.link(o); o.parent=parent; return o
def mesh(name,v,f,m,smooth=0):
    me=bpy.data.meshes.new(name); me.from_pydata(v,[],f); me.materials.append(mat(m)); me.validate()
    if smooth: me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(smooth))
    return me
def lathe(name,prof,m,seg=128,closed=False,smooth=32):
    """Turns a (radius, height) outline round Z."""
    v=[(r*math.cos(i*tau/seg),r*math.sin(i*tau/seg),z) for i in range(seg) for r,z in prof]; k=len(prof); e=k if closed else k-1
    return mesh(name,v,[(i*k+j,((i+1)%seg)*k+j,((i+1)%seg)*k+(j+1)%k,i*k+(j+1)%k) for i in range(seg) for j in range(e)],m,smooth)
def rod(a,b,r,m,parent=None,seg=20):
    a,b=Vector(a),Vector(b); o=obj(lathe('rod',[(0,0),(r,0),(r,(b-a).length),(0,(b-a).length)],m,seg),a,(0,0,0),parent); o.rotation_euler=(b-a).to_track_quat('Z','Y').to_euler(); return o
def ball(r,m,loc=(0,0,0),parent=None,seg=96): return obj(lathe('ball',[(r*math.sin(i*math.pi/(seg//2)),-r*math.cos(i*math.pi/(seg//2))) for i in range(seg//2+1)],m,seg,smooth=60),loc,(0,0,0),parent)
def ring(r,t,m,loc=(0,0,0),rot=(0,0,0),parent=None,seg=160): return obj(lathe('ring',[(r+t*math.cos(i*tau/12),t*math.sin(i*tau/12)) for i in range(12)],m,seg,True,60),loc,rot,parent)
def gear(r,teeth,h,m,hole,spokes=5,loc=(0,0,0),parent=None):
    """A cut wheel: real teeth, a rim, spokes and a hub, with softened edges."""
    d=tau*r/teeth*.52; bm=bmesh.new(); prof=[]
    for i in range(teeth):
        a=i*tau/teeth
        for q,rr in((-.25,r-d),(-.13,r+d*.55),(.13,r+d*.55),(.25,r-d)): prof.append((rr*math.cos(a+q*tau/teeth),rr*math.sin(a+q*tau/teeth)))
    ri=r-d*2.6; rh=hole*2.0; loops=[prof]
    if ri-rh>.05:
        for i in range(spokes):
            a0,a1=i*tau/spokes,(i+1)*tau/spokes; g0=.022/ri; g1=.022/rh; loops.append([(ri*math.cos(a0+g0+(a1-a0-2*g0)*j/15),ri*math.sin(a0+g0+(a1-a0-2*g0)*j/15)) for j in range(16)]+[(rh*math.cos(a1-g1-(a1-a0-2*g1)*j/7),rh*math.sin(a1-g1-(a1-a0-2*g1)*j/7)) for j in range(8)])
    loops.append([(hole*math.cos(i*tau/24),hole*math.sin(i*tau/24)) for i in range(24)])
    cu=bpy.data.curves.new('gear','CURVE'); cu.dimensions='2D'; cu.fill_mode='BOTH'; cu.extrude=h/2; cu.bevel_depth=.004; cu.bevel_resolution=2; cu.offset=-.004
    for pts in loops:
        s=cu.splines.new('POLY'); s.points.add(len(pts)-1); s.use_cyclic_u=True
        for p,(x,y) in zip(s.points,pts): p.co=(x,y,0,1)
    cu.materials.append(mat(m)); o=bpy.data.objects.new('gear',cu); o.location=loc; C.objects.link(o); o.parent=parent; return o
def ticks(count,r0,r1,w,h,m,z,every=1,skip=0,parent=None):
    v,f=[],[]
    for i in range(count):
        if i%every or (skip and i%skip==0): continue
        a=i*tau/count; c,s=math.cos(a),math.sin(a); b=len(v)
        for zz in(z,z+h): v+=[(r*c-q*s,r*s+q*c,zz) for r,q in((r0,-w),(r1,-w),(r1,w),(r0,w))]
        f+=[tuple(b+x for x in q) for q in((4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7))]
    return obj(mesh('ticks',v,f,m),parent=parent)

# ---------- the sphere, its porthole and the iris. It is built round Z, then turned so the porthole faces -Y.
RS=4.0; RH=1.30; a0=math.asin(RH/RS); body=empty(); body.rotation_euler=(math.pi/2,0,0)
arc=lambda r,n=90:[(r*math.sin(a0+(math.pi-a0)*i/n),r*math.cos(a0+(math.pi-a0)*i/n)) for i in range(n+1)]
obj(lathe('shell',arc(RS),'shell',256,smooth=60),parent=body); obj(lathe('inner',arc(RS-.10)[::-1],'inner',256,smooth=60),parent=body)
ZF=RS*math.cos(a0)
collar=[(1.27,ZF-.26),(1.27,ZF+.10),(1.30,ZF+.13),(1.40,ZF+.13),(1.42,ZF+.105),(1.46,ZF+.105),(1.48,ZF+.125),(1.84,ZF+.055),(1.88,ZF+.03),(1.90,ZF-.02),(1.90,ZF-.40),(1.86,ZF-.44),(1.30,ZF-.44)]
obj(lathe('collar',collar,'brush',256,True,28),parent=body); ring(1.44,.012,'steel',(0,0,ZF+.115),parent=body)
for i in range(20):                                                                 # screws round the collar
    a=(i+.5)*tau/20; p=(1.66*math.cos(a),1.66*math.sin(a),ZF+.088); s=obj(lathe('screw',[(0,.026),(.030,.024),(.038,.014),(.038,-.02)],'steel',28),p,parent=body); k=obj(mesh('slot',[(-.032,-.005,.0265),(.032,-.005,.0265),(.032,.005,.0265),(-.032,.005,.0265)],[(0,1,2,3)],'black'),(0,0,0),(0,0,R.uniform(0,3)),s)
o=ticks(120,1.51,1.545,.0035,.004,'black',0,parent=body); o.location=(0,0,ZF+.115)
for lat in(.55,.95,1.35,1.75,2.2,2.65): ring((RS+.001)*math.sin(lat),.007,'brass',(0,0,(RS+.001)*math.cos(lat)),parent=body,seg=256)   # inlaid seams outside
for i in range(12):                                                                 # and lengthwise, stopping at the porthole
    cu=bpy.data.curves.new('seam','CURVE'); cu.dimensions='3D'; cu.bevel_depth=.005; q=cu.splines.new('POLY'); q.points.add(120); f=i*tau/12+.26
    for j,p in enumerate(q.points): b=a0+.18+(math.pi-a0-.18)*j/120; p.co=((RS+.001)*math.sin(b)*math.cos(f),(RS+.001)*math.sin(b)*math.sin(f),(RS+.001)*math.cos(b),1)
    cu.materials.append(mat('brass')); o=bpy.data.objects.new('seam',cu); C.objects.link(o); o.parent=body
IP,IW,NB=1.55,.27,14; blades=[]
def blade():
    n_=40; v=[]; f=[]
    for z in(0,.004):
        for i in range(n_+1):
            a=-.12+2.14*i/n_; w=IW
            for r in(IP-w,IP+w): v.append((r*math.cos(a)-IP,r*math.sin(a),z))
    m=2*(n_+1)
    for i in range(n_): j=2*i; f+=[(j,j+1,j+3,j+2)[::-1],(m+j,m+j+1,m+j+3,m+j+2),(j,j+2,m+j+2,m+j)[::-1],(j+1,j+3,m+j+3,m+j+1)]
    f+=[(0,1,m+1,m),(2*n_,2*n_+1,m+2*n_+1,m+2*n_)[::-1]]; return mesh('blade',v,f,'blade')
bl=blade()
for i in range(NB):
    a=i*tau/NB; e=empty((IP*math.cos(a),IP*math.sin(a),ZF-.12-.0055*i),body); o=obj(bl,parent=e); blades.append((e,a))
# ---------- 601 lights on the inside, placed evenly, then nudged so they read as a sky
pts=[]; g=math.pi*(3-math.sqrt(5)); k=0; total=int(RUNS/(1-(1-math.cos(math.asin(2.1/RS)))/2))+6
while len(pts)<RUNS and k<total+40:
    z=1-2*(k+.5)/total; k+=1
    if abs(z)>1: break
    d=(Vector((math.sqrt(1-z*z)*math.cos(g*k),math.sqrt(1-z*z)*math.sin(g*k),z))+Vector([R.gauss(0,.055) for _ in range(3)])).normalized()
    if d.z>.86: continue                                                            # not behind the porthole
    pts.append(d)
while len(pts)<RUNS:
    d=Vector([R.gauss(0,1) for _ in range(3)]).normalized()
    if d.z<.86: pts.append(d)
order=list(range(RUNS)); R.shuffle(order); bright=set(order[:DONE]); assert len(pts)==RUNS and len(bright)==DONE
def studs(idx,r,m,seg=14):
    v,f=[],[]
    for i in idx:
        d=pts[i]; u=d.orthogonal().normalized(); w=d.cross(u); b=len(v); rr=r*(1 if m=='lit' else R.uniform(.7,1.25))
        v.append(d*(RS-.135)); v+=[d*(RS-.128)+(u*math.cos(q*tau/seg)+w*math.sin(q*tau/seg))*rr*.7 for q in range(seg)]+[d*(RS-.10)+(u*math.cos(q*tau/seg)+w*math.sin(q*tau/seg))*rr for q in range(seg)]
        f+=[(b,b+1+(q+1)%seg,b+1+q) for q in range(seg)]+[(b+1+q,b+1+(q+1)%seg,b+1+seg+(q+1)%seg,b+1+seg+q) for q in range(seg)]
    return obj(mesh('studs',v,f,m,40),parent=body)
studs([i for i in range(RUNS) if i not in bright],.011,'dim'); studs(sorted(bright),.021,'lit')
def cups(idx):                                                                      # a small brass bezel round each finished run
    for i in idx: o=ring(.043,.009,'brass',pts[i]*(RS-.108),parent=body,seg=32); o.rotation_euler=pts[i].to_track_quat('Z','Y').to_euler()
cups(sorted(bright))
near=lambda i,s: sorted((j for j in s if j!=i),key=lambda j:(pts[i]-pts[j]).length)
done=set()                                                                          # inlaid lines between neighbouring finished runs
for i in bright:
    for j in near(i,bright)[:2]:
        if (min(i,j),max(i,j)) in done or (pts[i]-pts[j]).length>.75: continue
        done.add((min(i,j),max(i,j))); ang=pts[i].angle(pts[j]); q0=.055/RS/ang*1.0; seg_=14; P=[pts[i].slerp(pts[j],q0+(1-2*q0)*s/seg_)*(RS-.104) for s in range(seg_+1)]
        cu=bpy.data.curves.new('ln','CURVE'); cu.dimensions='3D'; cu.bevel_depth=.0032; s=cu.splines.new('POLY'); s.points.add(seg_)
        for p,q in zip(s.points,P): p.co=(*q,1)
        cu.materials.append(mat('brass')); o=bpy.data.objects.new('ln',cu); C.objects.link(o); o.parent=body
# ---------- floor of the machine: a 24-hour dial with gears under the glass-black rim
DZ=-1.55; RD=math.sqrt((RS-.1)**2-DZ**2)-.02
obj(lathe('dial',[(1.30,-.06),(1.30,0),(1.32,.012),(RD-.34,.012),(RD-.32,0),(RD-.32,-.06)],'enamel',256),(0,0,DZ))
obj(lathe('rim',[(RD-.32,-.05),(RD-.32,.05),(RD-.30,.07),(RD-.02,.07),(RD,.05)],'brush',256,smooth=28),(0,0,DZ)); ring(RD-.36,.010,'cove',(0,0,DZ+.022),seg=256)
hours=empty((0,0,DZ+.012)); ticks(288,RD-.52,RD-.44,.0035,.005,'brass',0,skip=12,parent=hours); ticks(24,RD-.70,RD-.44,.010,.007,'brass',0,parent=hours)
for r,t in((RD-.76,.004),(2.05,.004),(1.40,.012)): ring(r,t,'brass',parent=hours,seg=256)
for i in range(24):                                                                 # hour marks: dots, twice at the quarters
    for q in range(2 if i%6==0 else 1): a=i*tau/24; ball(.022,'white',((RD-.86-.075*q)*math.cos(a),(RD-.86-.075*q)*math.sin(a),.004),hours,20)
hand=empty((0,0,DZ+.05)); obj(mesh('hand',[(1.2,-.030,0),(RD-.50,-.006,0),(RD-.50,.006,0),(1.2,.030,0),(1.2,0,.022),(RD-.50,0,.008)],[(0,1,5,4),(4,5,2,3),(1,2,5),(0,4,3)],'white'),parent=hand)
obj(lathe('well',[(0,-.45),(1.30,-.45),(1.30,0)],'dark',128),(0,0,DZ))
wheels=[]
def turn(o,rate,ph=0): wheels.append((o,rate,ph)); return o
turn(gear(1.05,84,.05,'brass',.14,6,(0,0,DZ-.30)),.5)
for i,(r,t_,m) in enumerate(((.30,24,'steel'),(.26,21,'brass'),(.22,18,'copper'))):
    a=i*tau/3+.5; rr=.86; turn(gear(r,t_,.05,m,.05,4,(rr*math.cos(a),rr*math.sin(a),DZ-.18)),-1.05*(.30/r)*(1 if i!=1 else -1)); rod((rr*math.cos(a),rr*math.sin(a),DZ-.4),(rr*math.cos(a),rr*math.sin(a),DZ-.10),.035,'steel')
# ---------- the middle column and the light of the coordinator
CZ=.10
obj(lathe('column',[(0,DZ-.4),(.30,DZ-.4),(.30,DZ-.02),(.22,DZ+.02),(.17,DZ+.06),(.13,DZ+.16),(.105,DZ+.24),(.105,-.90),(.15,-.86),(.15,-.80),(.085,-.76),(.085,-.42),(.13,-.38),(.16,-.33),(.12,-.29),(.075,-.24),(.07,-.18),(.13,-.14),(.20,-.10),(.235,-.03),(.22,0),(.20,0)],'brush',96,smooth=26))
ball(.30,'bulb',(0,0,CZ+.06),seg=128)
for i in range(4): ring(.345,.0085,'brass',(0,0,CZ+.06),(math.pi/2,0,i*math.pi/4),seg=128)
ring(.345,.011,'brass',(0,0,CZ+.06),seg=128); obj(lathe('cap',[(0,.12),(.018,.10),(.024,.07),(.018,.045),(.05,.03),(.06,0),(.05,-.02)],'brass',40),(0,0,CZ+.40))
# ---------- nine arms, each on its own collar and gear, each at its own pace
bodies=[]
#      radius  height size  stuff    start  laps  extra
SET=[(.72,-.06,.085,'copper',.55,1.10,''),(1.00,.10,.125,'pearl',2.9,.86,'moon'),(1.28,-.10,.115,'red',4.3,.70,''),(1.58,.12,.165,'marble',1.55,.56,'moon'),(1.86,-.02,.125,'jade',5.75,.46,''),
     (2.16,.06,.245,'gas',.20,.36,'ring'),(2.44,-.14,.150,'lapis',3.70,.30,'moon'),(2.70,.10,.170,'wood',2.35,.25,''),(2.96,-.04,.185,'black',5.05,.21,'cage')]
for i,(r,z,s,m,a,laps,x) in enumerate(SET):
    zc=-.42-.055*i; e=empty((0,0,0)); wheels.append((e,laps*tau/4.4,a))
    obj(lathe('hub',[(.087,zc-.022),(.150,zc-.022),(.156,zc-.016),(.156,zc+.016),(.150,zc+.022),(.087,zc+.022)],'brass' if i%2 else 'steel',64),parent=e)
    k=.20+.0*i; bend=r-.16; rod((.15,0,zc),(bend,0,zc),.0125,'rod',e); rod((bend,0,zc),(r,0,zc+.10),.0125,'rod',e); ball(.0165,'brass',(bend,0,zc),e,24); rod((r,0,zc+.10),(r,0,z-s*.95),.0095,'steel',e); ball(.018,'brass',(r,0,zc+.10),e,24)
    rod((-.15,0,zc),(-.34-.03*i,0,zc),.0125,'rod',e); obj(lathe('weight',[(0,-.05),(.034,-.05),(.040,-.044),(.040,.044),(.034,.05),(0,.05)],'dark',40),(-.36-.03*i,0,zc),(0,math.pi/2,0),e)
    obj(lathe('cup',[(.0095,-s-.05),(.026,-s-.045),(.030,-s-.02),(s*.42,-s*.90),(s*.44,-s*.86)],'brass',40),(r,0,z),parent=e)
    b=empty((r,0,z),e); b.rotation_euler=(.35*R.uniform(-1,1),.35,R.uniform(0,6)); q=ball(s,m,parent=b,seg=128); wheels.append((q,1.6+.3*i,0)); bodies.append(b)
    if x=='moon':
        me=empty((0,0,0),b); wheels.append((me,3.2-.2*i,i)); rod((s*.9,0,0),(s+.12,0,0),.0045,'steel',me,12); ball(.034+.006*(i%3),'steel' if i!=3 else 'brass',(s+.14,0,0),me,40)
    if x=='ring': obj(lathe('band',[(s*1.32,-.006),(s*1.32,.006),(s*1.62,.006),(s*1.62,-.006)],'brush',160,True),parent=b); ring(s*1.72,.006,'brass',parent=b); [rod((s*.98*math.cos(v),s*.98*math.sin(v),0),(s*1.33*math.cos(v),s*1.33*math.sin(v),0),.004,'steel',b,10) for v in(0,tau/3,2*tau/3)]
    if x=='cage': [ring(s*1.22,.006,'brass',(0,0,0),(math.pi/2,0,v*math.pi/3),b,96) for v in range(3)]; ring(s*1.22,.008,'brass',parent=b,seg=96)
turn(gear(.40,40,.028,'brass',.09,5,(0,0,-.97)),.9); turn(gear(.33,34,.028,'steel',.09,5,(0,0,-1.03)),-.7); turn(gear(.24,24,.028,'copper',.09,4,(0,0,-1.09)),1.3)
# ---------- light: black outside, the bulb and a few soft sources inside
def area(loc,to,a,b,e,col,shape='RECTANGLE'):
    q=bpy.data.lights.new('a','AREA'); q.shape=shape; q.size=a; q.size_y=b; q.energy=e; q.color=col; o=bpy.data.objects.new('a',q); o.location=loc; o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); C.objects.link(o); o.visible_camera=False; return q
pl=bpy.data.lights.new('b','POINT'); pl.energy=85; pl.color=(1,.80,.55); pl.shadow_soft_size=.31; po=bpy.data.objects.new('b',pl); po.location=(0,0,CZ+.06); C.objects.link(po); po.visible_camera=False
inside=[(area((-2.2,-.6,2.6),(0,0,-.3),1.5,.5,1,(.62,.78,1)),48),(area((2.4,1.0,2.3),(0,0,-.3),1.6,.35,1,(.72,.84,1)),40),(area((0,-2.6,1.9),(0,0,-.4),1.8,.25,1,(1,.88,.72)),20)]
# space outside: the sphere hangs in the same stars as the galaxy and shows by its lit edges
w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; nt=w.node_tree; bg=next(x for x in nt.nodes if x.type=='BACKGROUND'); bg.inputs[0].default_value=(.55,.70,1,1); lp=nt.nodes.new('ShaderNodeLightPath'); mr=nt.nodes.new('ShaderNodeMapRange'); mr.inputs['To Min'].default_value=.05; mr.inputs['To Max'].default_value=0; nt.links.new(lp.outputs['Is Camera Ray'],mr.inputs['Value']); nt.links.new(mr.outputs[0],bg.inputs[1])
import numpy as np
rng=np.random.default_rng(9); OV=np.array([(1,0,0),(-1,0,0),(0,1,0),(0,-1,0),(0,0,1),(0,0,-1)],float); OF=np.array([(0,2,4),(2,1,4),(1,3,4),(3,0,4),(2,0,5),(1,2,5),(3,1,5),(0,3,5)])
def dots(P,r,col,e):
    n=len(P); me=bpy.data.meshes.new('dots'); me.vertices.add(n*6); me.vertices.foreach_set('co',(P[:,None]+OV[None]*r[:,None,None]).ravel()); me.loops.add(n*24); me.loops.foreach_set('vertex_index',(OF[None]+np.arange(n)[:,None,None]*6).ravel()); me.polygons.add(n*8); me.polygons.foreach_set('loop_start',np.arange(n*8)*3); me.update()
    m=bpy.data.materials.new('dot'); m.use_nodes=True; q=m.node_tree.nodes; q.clear(); a=q.new('ShaderNodeEmission'); a.inputs[0].default_value=(*col,1); a.inputs[1].default_value=e; b=q.new('ShaderNodeOutputMaterial'); m.node_tree.links.new(a.outputs[0],b.inputs[0]); me.materials.append(m)
    o=bpy.data.objects.new('dots',me); C.objects.link(o); o.visible_diffuse=o.visible_shadow=False; return o
n_=2600; v=rng.normal(size=(n_,3)); v/=np.linalg.norm(v,axis=1)[:,None]; v[:,1]=np.abs(v[:,1]); space=[dots(v*110,.030+.11*rng.random(n_)**9,(.86,.93,1),7)]
# a thin ring of dust, tilted like a planet's
n_=46000; r=RS*(1.42+.92*rng.random(n_)); gap=np.exp(-((r/RS-1.95)/.05)**2)+np.exp(-((r/RS-1.62)/.018)**2); r=np.where(rng.random(n_)<gap,r*1.12,r); a=rng.random(n_)*tau; P=np.stack([r*np.cos(a),r*np.sin(a),rng.normal(0,.012,n_)],1); sz=.0021+.009*rng.random(n_)**9; warm=rng.random(n_)<.14
for o in(dots(P[~warm],sz[~warm],(.86,.93,1),4.5),dots(P[warm],sz[warm],(1,.70,.36),5)): o.rotation_euler=(math.radians(17),math.radians(-13),0); space.append(o)
area((-9,2.5,7),(0,0,0),2,9,950,(.74,.87,1)); area((9,1.5,-1),(0,0,0),1.2,8,650,(.74,.87,1)); area((-3,-11,8),(0,0,0),6,.8,420,(1,.95,.88))
# ---------- the camera: up to the porthole, through it, then round the machine
cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); C.objects.link(co); S.camera=co; cam.clip_start=.01; cam.dof.use_dof=True; cam.sensor_fit='HORIZONTAL'; cam.dof.aperture_blades=9
def path(keys,t):
    i=min(max(j for j in range(len(keys)) if keys[j][0]<=t+1e-9),len(keys)-2); t0,p1=keys[i]; t1,p2=keys[i+1]; k=(t-t0)/(t1-t0); p0=keys[i-1] if i else (t0-(t1-t0),tuple(2*a-b for a,b in zip(p1,p2))); p3=keys[i+2] if i+2<len(keys) else (t1+(t1-t0),p2); o=[]
    for a in range(len(p1)):
        m1=(p2[a]-p0[1][a])/(t1-p0[0])*(t1-t0); m2=(p3[1][a]-p1[a])/(p3[0]-t0)*(t1-t0); k2=k*k;k3=k2*k; o.append((2*k3-3*k2+1)*p1[a]+(k3-2*k2+k)*m1+(-2*k3+3*k2)*p2[a]+(k3-k2)*m2)
    return o
D=-19. if not tall else -17.
#      t    x    y    z      look at          lens  focus(0 = the look point)
EYE=[(0,(-3.4,D,2.4)),(.16,(-1.3,D*.62,1.2)),(.30,(-.15,-6.4,.25)),(.40,(0,-3.9,.18)),(.52,(.25,-2.75,.62)),(.70,(1.75,-2.35,1.20)),(.86,(2.75,-1.10,.95)),(1,(2.95,-.35,.62))]
SEE=[(0,(0,0,0)),(.30,(0,-3.2,0)),(.42,(0,0,.05)),(.60,(-.1,0,-.05)),(.86,(-.15,.15,-.12)),(1,(-.15,.2,-.16))] if not tall else [(0,(0,0,0)),(.30,(0,-3.2,0)),(.42,(0,0,0)),(.60,(0,0,-.30)),(1,(0,.1,-.42))]
LENS=[(0,(46,)),(.30,(34,)),(.45,(22,)),(.75,(24,)),(1,(25,))] if not tall else [(0,(42,)),(.30,(30,)),(.45,(24,)),(.75,(24,)),(1,(25,))]
def setf(i):
    t=i/(N-1); e=Vector(path(EYE,t)); s=Vector(path(SEE,t)); co.location=e; co.rotation_euler=(s-e).to_track_quat('-Z','Y').to_euler(); cam.lens=path(LENS,t)[0]; cam.dof.focus_distance=max(.5,(s-e).length-(.2 if t>.4 else RS*ss(.34,.2,t))); cam.dof.aperture_fstop=9
    th=math.radians(58)*(1-ss(.13,.31,t))
    for o in space: o.hide_render=t>.44
    for o in space[1:]: o.rotation_euler.z=.5*t
    for e_,a in blades: e_.rotation_euler=(0,0,a+th)
    for o,rate,ph in wheels: o.rotation_euler.z=ph+rate*t*1.5
    hand.rotation_euler.z=-tau*.5*t-.6; body.rotation_euler=(math.pi/2,0,0); body.rotation_euler.rotate_axis('Z',.35*(1-ss(0,.3,t)))
    for q,p_ in inside: q.energy=p_*ss(.12,.34,t)
    S.view_settings.exposure=.55*ss(.36,.55,t)
S.render.engine='CYCLES'; c=S.cycles; c.samples=SPP; c.use_adaptive_sampling=True; c.adaptive_threshold=.02; c.use_denoising=True; c.denoising_input_passes='RGB_ALBEDO_NORMAL'; c.denoising_prefilter='ACCURATE'; c.denoiser='OPENIMAGEDENOISE'; c.max_bounces=6; c.diffuse_bounces=3; c.glossy_bounces=4; c.sample_clamp_indirect=3; c.caustics_reflective=False; c.caustics_refractive=False; c.use_light_tree=True
S.render.use_persistent_data=True
if os.environ.get('CROP'): x0,x1,y0,y1=map(float,os.environ['CROP'].split(',')); S.render.use_border=S.render.use_crop_to_border=True; S.render.border_min_x,S.render.border_max_x,S.render.border_min_y,S.render.border_max_y=x0,x1,y0,y1
S.render.resolution_x=W; S.render.resolution_y=H; S.view_settings.view_transform='AgX'; S.view_settings.look='AgX - Medium High Contrast'; S.render.image_settings.file_format='PNG'
print('objects',len(bpy.data.objects),flush=True)
if FR==['path']:                                                                    # nothing may touch the lens
    for i in range(N):
        setf(i); bpy.context.view_layer.update(); d=min(((b.matrix_world.translation-co.location).length-SET[j][2]*1.7,j) for j,b in enumerate(bodies)); print(i,round(d[0],2),d[1]) if d[0]<.45 else None
    sys.exit()
for i in (range(N) if FR==['all'] else map(int,FR)):
    setf(i); S.render.filepath=f'{OUT}/{i:04d}.png'; t0=time.time(); bpy.ops.render.render(write_still=True); print('FRAME',i,round(time.time()-t0,1),flush=True)
