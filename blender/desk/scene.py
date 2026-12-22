# The desk at night. The galaxy turns out to be on a screen; the camera backs away, finds a keepsake from every project
# on the desk, then leaves through the window and goes back up to the galaxy. Rendered with Cycles, in metres.
# usage: python scene.py W H samples outdir frames...|all        screen.jpg is this site's own opening.
import bpy, bmesh, sys, math, random, os, time
import numpy as np
from mathutils import Vector, noise
W,H,SPP,OUT=int(sys.argv[1]),int(sys.argv[2]),int(sys.argv[3]),sys.argv[4]; FR=sys.argv[5:]
N=int(os.environ.get('N','120')); R=random.Random(5); rng=np.random.default_rng(5); tau=math.tau; tall=W<H
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene; C=S.collection
def ss(a,b,x): x=min(1,max(0,(x-a)/(b-a))); return x*x*(3-2*x)
# ---------- materials
class Mat:
    def __init__(s,name,col,rough=.5,metal=0,coat=0,emit=0,spec=.5):
        s.m=bpy.data.materials.new(name); s.m.use_nodes=True; s.n=s.m.node_tree.nodes; s.l=s.m.node_tree.links; s.p=next(x for x in s.n if x.type=='BSDF_PRINCIPLED'); s.rough=rough; s.col=col
        for k,v in(('Base Color',(*col,1)),('Roughness',rough),('Metallic',metal),('Coat Weight',coat),('Coat Roughness',.06),('Specular IOR Level',spec)): s.p.inputs[k].default_value=v
        if emit: s.p.inputs['Emission Color'].default_value=(*col,1); s.p.inputs['Emission Strength'].default_value=emit
    def add(s,t,**k):
        x=s.n.new(t)
        for a,b in k.items():
            if a in x.inputs: x.inputs[a].default_value=b
            else: setattr(x,a,b)
        return x
    def link(s,a,b): s.l.new(a,b); return s
    def noise(s,scale,stretch=(1,1,1),detail=8.,dist=0.):
        g=s.add('ShaderNodeNewGeometry'); mp=s.add('ShaderNodeMapping'); mp.inputs['Scale'].default_value=stretch; t=s.add('ShaderNodeTexNoise',Scale=scale,Detail=detail,Roughness=.62,Distortion=dist); s.link(g.outputs['Position'],mp.inputs[0]).link(mp.outputs[0],t.inputs['Vector']); return t.outputs[0]
    def wear(s,scale=30,amount=.4,bump=.1,depth=.0004,stretch=(1,1,1)):
        r=s.add('ShaderNodeMapRange'); r.inputs['From Min'].default_value=.3; r.inputs['From Max'].default_value=.7; r.inputs['To Min'].default_value=s.rough*(1-amount); r.inputs['To Max'].default_value=min(1,s.rough*(1+amount)); s.link(s.noise(scale,stretch),r.inputs['Value']).link(r.outputs[0],s.p.inputs['Roughness'])
        b=s.add('ShaderNodeBump',Strength=bump,Distance=depth); s.link(s.noise(scale*7,stretch,5.),b.inputs['Height']).link(b.outputs[0],s.p.inputs['Normal']); return s
    def tint(s,src,stops):
        r=s.add('ShaderNodeValToRGB'); e=r.color_ramp.elements; e[0].position,e[0].color=stops[0][0],(*stops[0][1],1); e[1].position,e[1].color=stops[-1][0],(*stops[-1][1],1)
        for q,c in stops[1:-1]: e.new(q).color=(*c,1)
        s.link(src,r.inputs[0]).link(r.outputs[0],s.p.inputs['Base Color']); return s
walnut=Mat('walnut',(.12,.055,.026),.34,coat=.25).wear(20,.3,.35,.0005,(.25,8,8)); walnut.tint(walnut.noise(2.2,(.55,13,13),10.,1.1),[(.30,(.030,.013,.007)),(.48,(.105,.047,.022)),(.60,(.165,.080,.038)),(.75,(.072,.030,.014))])
BRASS=(.72,.44,.16)
M=dict(walnut=walnut,wall=Mat('wall',(.075,.082,.092),.85).wear(9,.1,.5,.0012),frame=Mat('frame',(.016,.017,.019),.42,.5).wear(40,.3,.06),alu=Mat('alu',(.52,.53,.55),.30,1).wear(60,.25,.10,.0001,(1,30,1)),black=Mat('black',(.010,.010,.011),.42).wear(80,.25,.12,.0001),gloss=Mat('gloss',(.008,.008,.009),.10,coat=1),
 key=Mat('key',(.030,.032,.036),.46).wear(160,.25,.10,.0001),key2=Mat('key2',(.79,.105,.026),.46),legend=Mat('legend',(.62,.62,.60),.6),cer=Mat('cer',(.62,.60,.55),.28,coat=.7).wear(70,.4,.12,.0004),coffee=Mat('coffee',(.020,.009,.004),.06,coat=1),
 cloth=Mat('cloth',(.020,.042,.060),.82).wear(420,.1,.9,.0006),page=Mat('page',(.70,.67,.60),.85).wear(200,.1,.3,.0003),brass=Mat('brass',BRASS,.24,1).wear(50,.45,.08,.0001),steel=Mat('steel',(.42,.44,.47),.20,1).wear(60,.4,.06,.0001),foam=Mat('foam',(.016,.016,.018),.75).wear(300,.1,.9,.0008),
 felt=Mat('felt',(.034,.036,.040),.95).wear(500,.05,1,.0010),white=Mat('white',(.70,.69,.66),.5).wear(90,.2,.1),orange=Mat('orange',(.79,.105,.026),.35,coat=.4),red=Mat('red',(.36,.022,.016),.2,coat=1),lapis=Mat('lapis',(.02,.07,.34),.2,coat=.8),marble=Mat('marble',(.74,.72,.68),.2,coat=.7),
 bulb=Mat('bulb',(1,.78,.50),.5,emit=9),room=Mat('room',(1,.72,.42),.5,emit=3.2),shade=Mat('shade',(.012,.028,.024),.32,.4,coat=.6).wear(60,.3,.05),inner=Mat('inner',(.80,.74,.62),.45),leaf=Mat('leaf',(.022,.085,.030),.42,coat=.2).wear(30,.3,.3,.0008),soil=Mat('soil',(.018,.012,.008),.95).wear(200,.1,1,.003),clay=Mat('clay',(.30,.125,.065),.75).wear(60,.2,.3,.0008),
 b1=Mat('b1',(.33,.075,.03),.7).wear(300,.1,.6,.0004),b2=Mat('b2',(.055,.10,.12),.7).wear(300,.1,.6,.0004),b3=Mat('b3',(.42,.39,.32),.7).wear(300,.1,.6,.0004),
 land=Mat('land',(.010,.013,.013),.95),sea=Mat('sea',(.004,.008,.013),.20),town=Mat('town',(1,.74,.44),.5,emit=22),mw0=Mat('mw0',(1,.70,.34),.5,emit=3.0),mw1=Mat('mw1',(1,.42,.38),.5,emit=1.5),mw2=Mat('mw2',(.24,.48,1),.5,emit=1.5),mw3=Mat('mw3',(.40,.28,1),.5,emit=1.4),mw4=Mat('mw4',(1,.16,.42),.5,emit=2.4),mw5=Mat('mw5',(.90,.95,1),.5,emit=1.6))
s_=M['sea']; b=s_.add('ShaderNodeBump',Strength=.5,Distance=.25); s_.link(s_.noise(.9,(1,1,1),6.),b.inputs['Height']).link(b.outputs[0],s_.p.inputs['Normal'])
sc=bpy.data.materials.new('screen'); sc.use_nodes=True; n=sc.node_tree.nodes; l=sc.node_tree.links; n.clear(); im=n.new('ShaderNodeTexImage'); im.image=bpy.data.images.load(os.path.join(os.path.dirname(os.path.abspath(__file__)),'screen.jpg')); mxs=n.new('ShaderNodeMixRGB'); mxs.inputs[2].default_value=(1,1,1,1); e=n.new('ShaderNodeEmission'); o_=n.new('ShaderNodeOutputMaterial'); l.new(im.outputs[0],mxs.inputs[1]); l.new(mxs.outputs[0],e.inputs[0]); l.new(e.outputs[0],o_.inputs[0])
gl=bpy.data.materials.new('glass'); gl.use_nodes=True; n=gl.node_tree.nodes; l=gl.node_tree.links; n.clear(); o_=n.new('ShaderNodeOutputMaterial'); t=n.new('ShaderNodeBsdfTransparent'); t.inputs[0].default_value=(.94,.97,.97,1); q=n.new('ShaderNodeBsdfGlossy'); q.inputs['Roughness'].default_value=.01; fr=n.new('ShaderNodeFresnel'); fr.inputs[0].default_value=1.45; mx=n.new('ShaderNodeMixShader'); l.new(fr.outputs[0],mx.inputs[0]); l.new(t.outputs[0],mx.inputs[1]); l.new(q.outputs[0],mx.inputs[2]); l.new(mx.outputs[0],o_.inputs[0])
mat=lambda k: sc if k=='screen' else gl if k=='glass' else M[k].m
# ---------- shapes
def obj(me,loc=(0,0,0),rot=(0,0,0),parent=None):
    o=bpy.data.objects.new(me.name,me); o.location=loc; o.rotation_euler=rot; C.objects.link(o); o.parent=parent; return o
def empty(loc=(0,0,0),rot=(0,0,0),parent=None): o=bpy.data.objects.new('e',None); o.location=loc; o.rotation_euler=rot; C.objects.link(o); o.parent=parent; return o
def mesh(name,v,f,m,smooth=0):
    me=bpy.data.meshes.new(name); me.from_pydata(v,[],f); me.materials.append(mat(m)); me.update()
    if smooth: me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(smooth))
    return me
BV=[(-.5,-.5,-.5),(.5,-.5,-.5),(.5,.5,-.5),(-.5,.5,-.5),(-.5,-.5,.5),(.5,-.5,.5),(.5,.5,.5),(-.5,.5,.5)]; BF=[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
def boxm(d,m,bev=.001,seg=3):
    me=mesh('b',[(a*d[0],b*d[1],c*d[2]) for a,b,c in BV],BF,m)
    if bev: bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.bevel(bm,geom=bm.edges[:],offset=min(bev,min(d)*.45),segments=seg,affect='EDGES',profile=.5); bm.to_mesh(me); bm.free(); me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(50))
    return me
def box(x0,x1,y0,y1,z0,z1,m,bev=.001,parent=None,rot=(0,0,0)): return obj(boxm((x1-x0,y1-y0,z1-z0),m,bev),((x0+x1)/2,(y0+y1)/2,(z0+z1)/2),rot,parent)
def lathe(prof,m,seg=96,closed=False,smooth=35):
    v=[(r*math.cos(i*tau/seg),r*math.sin(i*tau/seg),z) for i in range(seg) for r,z in prof]; k=len(prof)
    return mesh('lathe',v,[(i*k+j,((i+1)%seg)*k+j,((i+1)%seg)*k+(j+1)%k,i*k+(j+1)%k) for i in range(seg) for j in range(k if closed else k-1)],m,smooth)
def ball(r,m,loc=(0,0,0),parent=None,seg=48): return obj(lathe([(r*math.sin(i*math.pi/(seg//2)),-r*math.cos(i*math.pi/(seg//2))) for i in range(seg//2+1)],m,seg,smooth=70),loc,(0,0,0),parent)
def tube(pts,r,m,parent=None,cyc=False,res=5):
    cu=bpy.data.curves.new('tube','CURVE'); cu.dimensions='3D'; cu.bevel_depth=r; cu.bevel_resolution=res; cu.resolution_u=16; cu.use_fill_caps=True; s=cu.splines.new('BEZIER'); s.bezier_points.add(len(pts)-1); s.use_cyclic_u=cyc
    for p,c in zip(s.bezier_points,pts): p.co=c; p.handle_left_type=p.handle_right_type='AUTO'
    cu.materials.append(mat(m)); o=bpy.data.objects.new('tube',cu); C.objects.link(o); o.parent=parent; return o
def rod(a,b,r,m,parent=None): 
    a,b=Vector(a),Vector(b); L=(b-a).length; o=obj(lathe([(0,0),(r*.9,0),(r,r*.1),(r,L-r*.1),(r*.9,L),(0,L)],m,24),a,(0,0,0),parent); o.rotation_euler=(b-a).to_track_quat('Z','Y').to_euler(); return o
def ring(r,t,m,loc=(0,0,0),rot=(0,0,0),parent=None): return obj(lathe([(r+t*math.cos(i*tau/12),t*math.sin(i*tau/12)) for i in range(12)],m,96,True,70),loc,rot,parent)
# ---------- room and window
T=.74; WY=.62; WX=1.35; Z0,Z1=.98,2.28
for x0,x1,z0,z1 in((-3.4,-WX,-.1,3),(WX,3.4,-.1,3),(-WX,WX,-.1,Z0),(-WX,WX,Z1,3)): box(x0,x1,WY,WY+.18,z0,z1,'wall',0)
box(-3.4,3.4,-3.6,WY,2.75,2.8,'wall',0); box(-3.4,-3.35,-3.6,WY,-.1,2.8,'wall',0); box(3.35,3.4,-3.6,WY,-.1,2.8,'wall',0); box(-3.4,3.4,-3.6,WY,-.12,-.1,'walnut',0); box(-3.4,3.4,-3.65,-3.6,-.1,2.8,'wall',0)
box(-WX-.05,WX+.05,WY-.07,WY+.02,Z0-.03,Z0,'walnut',.004)                                                     # sill
for x in(-WX,WX): box(x-.025,x+.025,WY,WY+.12,Z0,Z1,'frame',.002)
for z in(Z0,Z1): box(-WX,WX,WY,WY+.12,z-.025,z+.025,'frame',.002)
def leaf(x0,x1,y):
    e=empty(); f=.022
    for a,b_,c,d in((x0,x0+2*f,Z0+.02,Z1-.02),(x1-2*f,x1,Z0+.02,Z1-.02),(x0,x1,Z0+.02,Z0+.02+2*f),(x0,x1,Z1-.02-2*f,Z1-.02)): box(a,b_,y-.014,y+.014,c,d,'frame',.002,e)
    box(x0+f,x1-f,y-.002,y+.002,Z0+.04,Z1-.04,'glass',0,e); return e
w3=2*WX/3; leaf(-WX,-WX+w3+.02,WY+.085); leaf(WX-w3-.02,WX,WY+.085); mid=leaf(-w3/2-.03,w3/2+.03,WY+.040); box(w3/2-.05,w3/2-.035,WY+.012,WY+.026,1.5,1.66,'steel',.003,mid)
# ---------- desk
box(-.92,.92,-.42,.40,T-.034,T,'walnut',.006); [box(x-.03,x+.03,-.36,.34,-.1,T-.034,'frame',.004) for x in(-.84,.84)]
box(-.46,.52,-.37,.02,T,T+.0035,'felt',.0015)
# monitor
MY=.17; mz=T+.125; mw,mh=.614,.352; box(-mw/2-.006,mw/2+.006,MY,MY+.012,mz-.010,mz+mh+.006,'black',.004); box(-.20,.20,MY+.012,MY+.05,mz+.04,mz+.28,'black',.012)
me=mesh('screen',[(-mw/2,MY-.0006,mz),(mw/2,MY-.0006,mz),(mw/2,MY-.0006,mz+mh),(-mw/2,MY-.0006,mz+mh)],[(0,1,2,3)],'screen'); uv=me.uv_layers.new(); [setattr(uv.data[i],'uv',c) for i,c in enumerate(((0,0),(1,0),(1,1),(0,1)))]; obj(me)
box(-.022,.022,MY+.05,MY+.066,T+.01,mz+.18,'alu',.004); box(-.12,.12,MY-.06,MY+.13,T,T+.008,'alu',.004)
# keyboard
kb=empty((-.03,-.215,T+.0035),(0,0,0)); box(-.158,.158,-.062,.062,.004,.018,'alu',.005,kb); kp=.0193; caps={}
rows=[(13,1),(13,1),(12,1.35),(11,1.6)]
def cap(w):
    if w in caps: return caps[w]
    a,b_=w*kp*.5-.0011,kp*.5-.0011; v=[(sx*a*k,sy*b_*k+(0 if z else 0),z) for z,k in((0,1),(.0075,.80)) for sx,sy in((-1,-1),(1,-1),(1,1),(-1,1))]; me=mesh('cap',v,[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],'key'); bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.bevel(bm,geom=bm.edges[:],offset=.0012,segments=3,affect='EDGES'); bm.to_mesh(me); bm.free(); me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(60)); caps[w]=me; return me
def key(x,y,w,orange=False,leg=True):
    c=obj(cap(w),(x,y,.0175),(0,0,0),kb)
    if orange: c.material_slots[0].link='OBJECT'; c.material_slots[0].material=M['key2'].m
    if leg: q=R.uniform(.0012,.0022); box(x-.0045,x-.0045+q*2,y+.0005,y+.0032,.0249,.02515,'legend',0,kb)
for r_,(cnt,first) in enumerate(rows):
    x=-.150; y=.0465-r_*kp; wd=[first]+[1]*(cnt-1); wd.append((.300/kp)-sum(wd)); 
    for i,w_ in enumerate(wd): key(x+w_*kp/2,y,round(w_,3),orange=(r_==0 and i==0) or (r_==2 and i==len(wd)-1)); x+=w_*kp
x=-.150
for w_ in(1.25,1.25,1.25,6.2,1.25,1.25,1.25,round(.300/kp-13.7,3)): key(x+w_*kp/2,.0465-4*kp,w_,leg=w_<2); x+=w_*kp
# mouse
bm=bmesh.new(); bmesh.ops.create_uvsphere(bm,u_segments=64,v_segments=32,radius=1); 
for v in bm.verts: x,y,z=v.co; v.co=(x*.031*(1-.10*math.cos(y*2)),y*.056,max(z,-.12)*.034*(1-.22*y))
me=bpy.data.meshes.new('mouse'); bm.to_mesh(me); bm.free(); me.materials.append(mat('black')); me.shade_smooth(); obj(me,(.235,-.20,T+.0085),(0,0,-.12)); obj(lathe([(0,-.004),(.0085,-.004),(.0095,-.003),(.0095,.003),(.0085,.004),(0,.004)],'orange',40),(.231,-.166,T+.034),(0,math.pi/2,-.12))
# mug, with coffee
mug=empty((-.36,-.10,T+.0035),(0,0,2.4)); obj(lathe([(0,0),(.034,0),(.038,.003),(.041,.010),(.042,.085),(.0415,.092),(.0395,.093),(.038,.090),(.037,.012),(.030,.006),(0,.006)],'cer',96),parent=mug); obj(lathe([(0,.074),(.0378,.074)],'coffee',64),parent=mug); tube([(.040,0,.074),(.064,0,.070),(.071,0,.047),(.062,0,.024),(.040,0,.020)],.0052,'cer',mug)
# notebook and pen
nb=empty((-.60,-.20,T),(0,0,.16)); box(-.072,.072,-.105,.105,.0015,.013,'page',.001,nb); box(-.074,.076,-.108,.108,0,.0018,'cloth',.0008,nb); box(-.074,.076,-.108,.108,.0128,.0146,'cloth',.0008,nb); box(-.077,-.072,-.108,.108,0,.0146,'cloth',.002,nb); box(.052,.057,-.1085,.1085,.0144,.0152,'orange',.0003,nb)
pen=empty((-.585,-.19,T+.0195),(0,math.pi/2,.75)); obj(lathe([(0,-.070),(.0008,-.069),(.0035,-.056),(.0044,-.050),(.0044,.052),(.0036,.056),(.0030,.066),(0,.067)],'brass',40),parent=pen); box(-.0062,-.0050,-.0012,.0012,.018,.056,'brass',.0004,pen)
# books, with the shop's keyhole mark on the case beside them
bk=[(.150,.028,'b2'),(.140,.022,'b1'),(.146,.034,'b3')]; z=T
for i,(d,h,m) in enumerate(bk):
    e=empty((.70,.19,z),(0,0,.10-.13*i)); box(-.105,.102,-d/2+.003,d/2-.003,.002,h-.002,'page',.001,e); box(-.108,.106,-d/2,d/2,0,.0024,m,.001,e); box(-.108,.106,-d/2,d/2,h-.0024,h,m,.001,e); box(-.108,.106,-d/2-.0015,-d/2+.002,0,h,m,.001,e); z+=h
    for x0,x1 in((-.07,.02),(.055,.085)): box(x0,x1,-d/2-.0021,-d/2-.0014,h*.38,h*.62,'brass',0,e)
case=empty((.735,.17,z+.001),(-.10,0,-.32)); box(-.067,.067,-.007,.007,0,.170,'black',.003,case)
def keyhole(s): 
    r_=.324; a=-math.radians(64); return [(s*r_*math.cos(t),s*(r_*math.sin(t)+.17)) for t in [a+(math.pi-2*a)*i/40 for i in range(41)]]+[(-.28*s,-.57*s),(.28*s,-.57*s)]
P=keyhole(.075); obj(mesh('kh',[(x,-.0078,z_+.088) for x,z_ in P],[tuple(range(len(P)))],'orange'),parent=case)
# little planetarium
o_=empty((.45,.21,T)); obj(lathe([(0,0),(.046,0),(.048,.004),(.044,.010),(.014,.014),(.006,.022),(.005,.112),(0,.112)],'brass',80),parent=o_); ball(.019,'bulb',(0,0,.130),o_); orbs=[]
for i,(r_,z_,s,m,a) in enumerate(((.045,.070,.008,'red',.6),(.068,.082,.0115,'marble',2.7),(.092,.062,.014,'lapis',4.4),(.112,.076,.009,'steel',5.7))): e=empty((0,0,0),(0,0,a),o_); obj(lathe([(.005,z_-.028-.004),(.010,z_-.028-.004),(.010,z_-.020),(.005,z_-.020)],'brass',32),parent=e); tube([(.008,0,z_-.026),(r_*.7,0,z_-.026),(r_*.97,0,z_-.018),(r_,0,z_)],.0012,'brass',e); ball(s,m,(r_,0,z_+s*.8),e,40); orbs.append((e,a,1.5/(1+i)))
# little three-bell clock
ck=empty((-.47,.22,T),(0,0,.26)); cr=.047; obj(lathe([(0,-.018),(cr-.004,-.018),(cr,-.015),(cr,.015),(cr-.003,.019),(cr-.007,.019),(cr-.008,.013),(0,.013)],'steel',96),(0,0,.064),(math.pi/2,0,0),ck); obj(lathe([(0,.0135),(cr-.008,.0135)],'white',80),(0,0,.064),(math.pi/2,0,0),ck)
for i in range(12): a=i*tau/12; box(-.0009,.0009,-.0142,-.0138,-.004 if i%3 else -.006,.004 if i%3 else .006,'gloss',0,ck).location=((cr-.0155)*math.sin(a),-.0140,.064+(cr-.0155)*math.cos(a)); C.objects[-1].rotation_euler=(0,a,0)
for a,L,w_ in((-.95,.019,.0013),(.62,.028,.0009)): q=box(-w_,w_,-.0003,.0003,0,L,'gloss',0,ck); q.location=(math.sin(a)*L/2,-.0150,.064+math.cos(a)*L/2); q.rotation_euler=(0,a,0)
for i in(-1,0,1): a=i*.62; p=((cr+.017)*math.sin(a),0,.064+(cr+.017)*math.cos(a)); g=obj(lathe([(.0165,-.004),(.0170,-.002),(.0145,.006),(.008,.0115),(0,.013)],'brass',64),p,(0,a,0),ck); rod(((cr-.002)*math.sin(a),0,.064+(cr-.002)*math.cos(a)),((cr+.028)*math.sin(a),0,.064+(cr+.028)*math.cos(a)),.0016,'steel',ck)
for s in(-1,1): rod((s*.026,0,.028),(s*.036,0,0),.0035,'steel',ck)
# little house, lit
hs=empty((-.66,.13,T),(0,0,.38)); box(-.085,.085,-.055,.055,0,.006,'walnut',.001,hs); box(-.072,.066,-.030,.038,.006,.010,'white',.0006,hs); box(-.072,.070,-.036,.040,.033,.037,'white',.0006,hs); box(-.058,.056,-.036,.040,.060,.064,'white',.0006,hs)
for x0,x1,z0,z1,y in((-.066,-.008,.010,.033,-.020),(.016,.052,.010,.033,-.020),(-.052,.006,.037,.060,-.026),(.012,.050,.037,.060,-.022)):
    box(x0,x1,y+.012,y+.013,z0,z1,'room',0,hs); [box(x0+(x1-x0)*i/4-.0005,x0+(x1-x0)*i/4+.0005,y-.0005,y+.0005,z0,z1,'black',0,hs) for i in range(5)]
box(-.066,.060,.032,.036,.010,.060,'white',0,hs); [box(x,x+.003,-.022,.036,.010,.060,'white',0,hs) for x in(-.069,.058)]; box(-.004,.012,-.021,-.019,.010,.033,'b1',0,hs); [box(.013+i*.003,.0142+i*.003,-.031,-.029,.037,.060,'b1',0,hs) for i in range(8)]; box(-.066,-.020,-.050,-.036,.006,.0068,'lapis',.0002,hs)
# headset, for the support years
hd=empty((.50,-.10,T+.0035),(math.radians(-90),0,-.55)); hd.location.z+=.016; tube([(-.078,0,0),(-.082,.05,0),(-.060,.105,0),(0,.128,0),(.060,.105,0),(.082,.05,0),(.078,0,0)],.0044,'steel',hd); tube([(-.055,.100,0),(0,.119,0),(.055,.100,0)],.0085,'foam',hd)
for s in(-1,1): e=empty((s*.070,-.012,0),(0,math.pi/2*s,0),hd); obj(lathe([(0,.012),(.024,.012),(.028,.009),(.030,.002),(.030,-.002),(0,-.002)],'black',64),parent=e); obj(lathe([(.014+.0095*math.cos(i*tau/16)+.006,-.009+.009*math.sin(i*tau/16)) for i in range(16)],'foam',64,True,70),parent=e); ring(.0285,.0010,'orange',(0,0,.0085),(0,0,0),e)
tube([(-.082,-.02,.004),(-.088,-.055,.012),(-.060,-.098,.020),(-.028,-.108,.020)],.0020,'black',hd); ball(.0068,'foam',(-.024,-.108,.020),hd,32)
# lamp
lp=empty((-.80,.20,T)); obj(lathe([(0,0),(.075,0),(.078,.004),(.076,.013),(.070,.016),(.012,.018),(.010,.030),(0,.030)],'shade',96),parent=lp); A,B_,D_=(0,0,.02),(-.10,.04,.40),(.20,-.10,.62)
rod(A,B_,.006,'brass',lp); rod(B_,D_,.005,'brass',lp); ball(.012,'brass',B_,lp); ball(.010,'brass',D_,lp); hd2=empty(D_,(.42,.55,0),lp); obj(lathe([(.012,.030),(.020,.028),(.024,.010),(.034,-.010),(.074,-.085),(.0755,-.088),(.073,-.087),(.032,-.010),(.020,.008),(0,.012)],'shade',96),parent=hd2); obj(lathe([(.0725,-.0855),(.0318,-.0105),(.0,.0)],'inner',80),parent=hd2); ball(.022,'bulb',(0,0,-.040),hd2)
sp=bpy.data.lights.new('sp','SPOT'); sp.energy=11; sp.color=(1,.77,.50); sp.spot_size=2.6; sp.spot_blend=.7; sp.shadow_soft_size=.022; so=bpy.data.objects.new('sp',sp); so.location=(0,0,-.066); C.objects.link(so); so.parent=hd2; so.visible_camera=False
# plant on the sill side
pt=empty((.98,.44,Z0)); obj(lathe([(0,0),(.042,0),(.045,.004),(.058,.095),(.062,.097),(.062,.112),(.055,.113),(.050,.098),(0,.096)],'clay',80),parent=pt); obj(lathe([(0,.100),(.052,.097)],'soil',40),parent=pt)
for i in range(17):
    a=i*2.4; L=R.uniform(.13,.26); el=R.uniform(.75,1.35); v=[];f=[]
    for j in range(15):
        t=j/14; d=L*t; r_=math.cos(el)*d+.10*L*t*t; z_=.10+math.sin(el)*d-.9*L*t*t*math.cos(el); w_=.021*math.sin(math.pi*min(1,t*.92+.05))**.75*(1 if t>.22 else .12+t*3.5); c=Vector((math.cos(a)*r_,math.sin(a)*r_,z_)); sd=Vector((-math.sin(a),math.cos(a),0)); v+=[c-sd*w_+Vector((0,0,w_*.35)),c,c+sd*w_+Vector((0,0,w_*.35))]
    for j in range(14): f+=[(3*j,3*j+1,3*j+4,3*j+3),(3*j+1,3*j+2,3*j+5,3*j+4)]
    obj(mesh('leaf',v,f,'leaf',80),parent=pt)
# ---------- outside: sea, islands, towns, stars and the galaxy
obj(mesh('sea',[(-900,0,-30),(900,0,-30),(900,1400,-30),(-900,1400,-30)],[(0,1,2,3)],'sea'))
def fb(x,y,o=6,s=.012):
    a,t=.5,0
    for _ in range(o): t+=a*noise.noise((x*s,y*s,7.7)); s*=2.1; a*=.5
    return t
ISL=[(-150,300,95,45,44),(120,340,130,50,38),(-10,470,120,50,52),(260,250,60,30,26),(-300,220,80,36,30)]
def hgt(x,y):
    z=-34.
    for cx,cy,rx,ry,h in ISL:
        d=1-math.hypot((x-cx)/rx,(y-cy)/ry)+fb(x,y)*.9
        if d>0: z=max(z,-34+min(d*40,5)+h*max(0,d-.08)**1.35*(1+.8*fb(x,y,6,.03)))
    return z
gx,gy=np.linspace(-420,420,420),np.linspace(150,540,200); V=[(x,y,hgt(x,y)) for y in gy for x in gx]; k=len(gx); obj(mesh('land',V,[(j*k+i,j*k+i+1,(j+1)*k+i+1,(j+1)*k+i) for j in range(len(gy)-1) for i in range(k-1) if max(V[j*k+i][2],V[(j+1)*k+i+1][2])>-31],'land',180))
OC=[(1,0,0),(-1,0,0),(0,1,0),(0,-1,0),(0,0,1),(0,0,-1)]; OF=[(0,2,4),(2,1,4),(1,3,4),(3,0,4),(2,0,5),(1,2,5),(3,1,5),(0,3,5)]
def dots(name,P,rad,m):
    P=np.asarray(P,float); rad=np.asarray(rad,float); v=(P[:,None]+np.array(OC)[None]*rad[:,None,None]).reshape(-1,3); f=(np.arange(len(P))[:,None,None]*6+np.array(OF)[None]).reshape(-1,3); me=bpy.data.meshes.new(name); me.vertices.add(len(v)); me.vertices.foreach_set('co',v.ravel()); me.loops.add(f.size); me.loops.foreach_set('vertex_index',f.ravel()); me.polygons.add(len(f)); me.polygons.foreach_set('loop_start',np.arange(0,f.size,3)); me.update(); me.validate(); me.materials.append(mat(m)); o=obj(me); o.visible_diffuse=False; o.visible_shadow=False; return o
tw=[]
while len(tw)<900:
    cx,cy,rx,ry,h=R.choice(ISL); x,y=R.gauss(cx,rx*.42),R.gauss(cy-ry*.45,ry*.22); z=hgt(x,y)
    if -29.5<z<-12 and fb(x+90,y,3,.03)>-.05: tw.append((x,y,z+.9))
dots('town',tw,[R.uniform(.22,.55) for _ in tw],'town')
n_=60000; GR,GC=150.,Vector((26,420,196)); r=GR*(.02+rng.random(n_)**.85*.86)*(1+.13*rng.standard_normal(n_)); r=np.abs(r); a=rng.random(n_)*tau; arm=np.floor(rng.random(n_)*2)*math.pi; keep=rng.random(n_)<.78; a=np.where(keep,arm-np.log(r/GR+.05)*2.6+rng.normal(0,.26,n_),a); y_=rng.normal(0,1,n_)*(1.6+7*np.exp(-r/9.)); P=np.stack([r*np.cos(a),r*np.sin(a),y_],1)
q=(Vector((0,0,1)).rotation_difference(Vector((.34,-.80,.36)).normalized())).to_matrix(); P=P@np.array(q).T+np.array(GC); sz=.12+.46*rng.random(n_)**7; hot=(rng.random(n_)<.10)|(rng.random(n_)<np.exp(-r/14.))
# Milky Way colours by distance from the core, the same families as the opening: gold, rose, blue, violet, and knots of rose gas on the arms.
u_=r/GR+rng.normal(0,.05,n_); band=np.digitize(u_,[.14,.27,.62]); band=np.where(keep&(u_>.2)&(rng.random(n_)<.16),4,band); band=np.where(rng.random(n_)<.12,5,band)
gal=[dots(f'gal{b}',P[band==b],sz[band==b]*(1.1 if b in(0,4) else 1.),f'mw{b}') for b in range(6)]
w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; nt=w.node_tree; nt.nodes.clear(); ad=lambda t:nt.nodes.new('ShaderNode'+t); K=nt.links.new; out=ad('OutputWorld'); bg=ad('Background'); tc=ad('TexCoord'); sep=ad('SeparateXYZ'); rp=ad('ValToRGB'); K(tc.outputs['Generated'],sep.inputs[0]); K(sep.outputs[2],rp.inputs[0])
e=rp.color_ramp.elements; e[0].position=0; e[0].color=(.026,.038,.056,1); e[1].position=.42; e[1].color=(.0003,.0005,.0010,1); e.new(.14).color=(.0062,.0095,.0155,1)
vo=ad('TexVoronoi'); vo.inputs['Scale'].default_value=150; K(tc.outputs['Generated'],vo.inputs['Vector']); lt=ad('Math'); lt.operation='LESS_THAN'; lt.inputs[1].default_value=.05; K(vo.outputs['Distance'],lt.inputs[0]); se=ad('SeparateColor'); K(vo.outputs['Color'],se.inputs[0]); pw=ad('Math'); pw.operation='POWER'; pw.inputs[1].default_value=5; K(se.outputs[0],pw.inputs[0]); mu=ad('Math'); mu.operation='MULTIPLY'; K(lt.outputs[0],mu.inputs[0]); K(pw.outputs[0],mu.inputs[1]); a2=ad('MixRGB'); a2.blend_type='ADD'; a2.inputs[0].default_value=1; K(rp.outputs[0],a2.inputs[1]); K(mu.outputs[0],a2.inputs[2]); K(a2.outputs[0],bg.inputs[0]); lq=ad('LightPath'); mr=ad('MapRange'); mr.inputs['To Min'].default_value=1.6; mr.inputs['To Max'].default_value=1; K(lq.outputs['Is Camera Ray'],mr.inputs['Value']); K(mr.outputs[0],bg.inputs[1]); K(bg.outputs[0],out.inputs[0])
def area(loc,to,a,b,e,col,glossy=True):
    q=bpy.data.lights.new('a','AREA'); q.shape='RECTANGLE'; q.size=a; q.size_y=b; q.energy=e; q.color=col; o=bpy.data.objects.new('a',q); o.location=loc; o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); C.objects.link(o); o.visible_camera=False; o.visible_glossy=glossy; return q
area((0,WY+.4,2.0),(0,-.2,T),2.4,1.0,26,(.52,.70,1),False); area((2.0,-1.6,2.4),(.3,0,T),1.2,.8,22,(1,.84,.66),False); area((-1.6,-2.2,2.2),(0,0,T),1.6,.8,14,(.80,.88,1),False); sg=area((0,MY-.012,mz+mh/2),(0,-1,mz+mh/2-.2),mw,mh,1,(1,1,1))
# ---------- camera
cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); C.objects.link(co); S.camera=co; cam.clip_start=.01; cam.clip_end=3000; cam.dof.use_dof=True; cam.sensor_fit='HORIZONTAL'; cam.dof.aperture_blades=9
def path(keys,t):
    i=min(max(j for j in range(len(keys)) if keys[j][0]<=t+1e-9),len(keys)-2); t0,p1=keys[i]; t1,p2=keys[i+1]; k=(t-t0)/(t1-t0); p0=keys[i-1] if i else (t0-(t1-t0),tuple(2*a-b for a,b in zip(p1,p2))); p3=keys[i+2] if i+2<len(keys) else (t1+(t1-t0),p2); o=[]
    for a in range(len(p1)):
        m1=(p2[a]-p0[1][a])/(t1-p0[0])*(t1-t0); m2=(p3[1][a]-p1[a])/(p3[0]-t0)*(t1-t0); k2=k*k;k3=k2*k; o.append((2*k3-3*k2+1)*p1[a]+(k3-2*k2+k)*m1+(-2*k3+3*k2)*p2[a]+(k3-k2)*m2)
    return o
zc=mz+mh/2
EYE=[(0,(0,MY-.13,zc)),(.14,(-.03,-.30,zc+.02)),(.32,(-.24,-.98,zc+.20)),(.46,(-.10,-1.12,zc+.36)),(.60,(.0,-.62,1.62)),(.72,(0,.20,1.72)),(.84,(0,1.10,1.90)),(1,(.4,3.4,3.0))]
AIM=[(0,(0,MY+.9,zc)),(.14,(-.02,MY+.7,zc)),(.32,(-.02,MY+.2,zc-.10)),(.46,(0,MY+.3,zc-.02)),(.60,(0,1.6,1.55)),(.72,(0,2.4,2.05)),(.84,(.1,3.2,2.62)),(1,(.52,6.4,3.72))]
LEN=[(0,(26,)),(.4,(27,)),(.7,(25,)),(1,(27,))] if not tall else [(0,(26,)),(.4,(31,)),(.7,(27,)),(1,(30,))]
def setf(i):
    t=.10+.90*i/(N-1); e=Vector(path(EYE,t)); s=Vector(path(AIM,t)); co.location=e; co.rotation_euler=(s-e).to_track_quat('-Z','Y').to_euler(); cam.lens=path(LEN,t)[0]
    d=max(.12,(Vector((0,MY-.1,T+.15))-e).length); cam.dof.focus_distance=d*(1-ss(.56,.70,t))+300*ss(.56,.70,t) if t<.70 else 300; cam.dof.aperture_fstop=5.6 if t<.6 else 11
    k_=0; mxs.inputs[0].default_value=k_; em=[n for n in sc.node_tree.nodes if n.type=='EMISSION'][0]; em.inputs[1].default_value=1.5+16*k_; sg.energy=1.2+3.*k_
    mid.location.x=-.86*ss(.44,.62,t)
    for o,a,v in orbs: o.rotation_euler.z=a+v*t*2
    S.view_settings.exposure=.45+.35*ss(.6,.8,t)
S.render.engine='CYCLES'; c=S.cycles; c.samples=SPP; c.use_adaptive_sampling=True; c.adaptive_threshold=.02; c.use_denoising=True; c.denoising_input_passes='RGB_ALBEDO_NORMAL'; c.denoising_prefilter='ACCURATE'; c.denoiser='OPENIMAGEDENOISE'; c.max_bounces=6; c.diffuse_bounces=3; c.glossy_bounces=3; c.transparent_max_bounces=12; c.sample_clamp_indirect=2; c.caustics_reflective=False; c.caustics_refractive=False; c.use_light_tree=True
S.render.use_persistent_data=True
if os.environ.get('CROP'): x0,x1,y0,y1=map(float,os.environ['CROP'].split(',')); S.render.use_border=S.render.use_crop_to_border=True; S.render.border_min_x,S.render.border_max_x,S.render.border_min_y,S.render.border_max_y=x0,x1,y0,y1
S.render.resolution_x=W; S.render.resolution_y=H; S.view_settings.view_transform='AgX'; S.view_settings.look='AgX - Medium High Contrast'; S.render.image_settings.file_format='PNG'
print('objects',len(bpy.data.objects),flush=True)
for i in (range(N) if FR==['all'] else map(int,FR)):
    setf(i); S.render.filepath=f'{OUT}/{i:04d}.png'; t0=time.time(); bpy.ops.render.render(write_still=True); print('FRAME',i,round(time.time()-t0,1),flush=True)
