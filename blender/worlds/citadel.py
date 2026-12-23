# Citadel: a small fortress that throws bolts of light at its own walls. Fourteen towers, one for each check. A tower's lamp lights when its wall has held.
# usage: python citadel.py W H samples outdir frames...|all
from common import *
R=random.Random(11)
stone=mat('stone',(.20,.185,.17),.82,bump=5.5,depth=.03,vary=.45); dark=mat('dark',(.075,.072,.072),.8,bump=9,depth=.02,vary=.4); roof=mat('roof',(.035,.055,.075),.42,metal=.3,bump=16,depth=.01,vary=.4); rock=mat('rock',(.060,.056,.054),.9,bump=1.6,depth=.16,vary=.5); brass=mat('brass',(.72,.44,.16),.28,metal=1,bump=30,depth=.002)
water=mat('water',(.001,.002,.004),.06,coat=1,bump=2.6,depth=.016)
def glowmat(name,col): m=mat(name,col,emit=1); return m,bsdf(m).inputs['Emission Strength']
warm,_=glowmat('warm',(1,.52,.16)); _.default_value=9
T=14; RR=2.35; WH=.62
# brick courses cut into the stone by hand, so the walls have a scale
def courses(m,s):
    n=m.node_tree.nodes; l=m.node_tree.links; p=bsdf(m).inputs; g=n.new('ShaderNodeTexCoord'); x=n.new('ShaderNodeTexBrick'); mp=n.new('ShaderNodeVectorMath'); mp.operation='MULTIPLY'; mp.inputs[1].default_value=(1,1,1); u=n.new('ShaderNodeSeparateXYZ'); at=n.new('ShaderNodeMath'); at.operation='ARCTAN2'; l.new(g.outputs['Object'],u.inputs[0]); l.new(u.outputs[1],at.inputs[0]); l.new(u.outputs[0],at.inputs[1]); cm=n.new('ShaderNodeCombineXYZ'); l.new(at.outputs[0],cm.inputs[0]); l.new(u.outputs[2],cm.inputs[1]); l.new(cm.outputs[0],x.inputs[0])
    x.inputs['Scale'].default_value=1; x.inputs['Brick Width'].default_value=s; x.inputs['Row Height'].default_value=.021; x.inputs['Mortar Size'].default_value=.0018; x.inputs['Color1'].default_value=(.86,.86,.86,1); x.inputs['Color2'].default_value=(1.10,1.07,1.03,1); x.inputs['Mortar'].default_value=(.55,.53,.50,1)
    k=p['Base Color'].links[0].from_socket; q=n.new('ShaderNodeMix'); q.data_type='RGBA'; q.blend_type='MULTIPLY'; q.inputs[0].default_value=1; l.new(k,q.inputs[6]); l.new(x.outputs[0],q.inputs[7]); l.new(q.outputs[2],p['Base Color'])
    b=n.new('ShaderNodeBump'); b.inputs['Strength'].default_value=.7; b.inputs['Distance'].default_value=.008; b.invert=True; l.new(x.outputs[1],b.inputs['Height']); l.new(p['Normal'].links[0].from_socket,b.inputs['Normal']); l.new(b.outputs[0],p['Normal'])
towerS=stone.copy(); courses(towerS,.17); wallS=stone.copy(); courses(wallS,.018); keepS=stone.copy(); courses(keepS,.085); roofS=roof.copy(); courses(roofS,.09)
def crown(r,z,n,h,m,parent=None,w=.5,d=.05,rot=0):
    for i in range(n): a=rot+i*math.tau/n; put(cube((d,w*math.tau*r/n,h),m,.006,2),(r*math.cos(a),r*math.sin(a),z+h/2),(0,0,a),parent)
def tower(x,y,r,h,rot,top=.36,spire=True):
    e=empty((x,y,0),(0,0,rot)); put(lathe([(r*1.22,-.25),(r*1.12,0),(r*1.0,.16),(r*.96,h-.10),(r*1.16,h-.03),(r*1.18,h+.03),(r*.0,h+.03)],towerS,64),parent=e)
    crown(r*1.12,h+.03,12,.065,stone,e,.55,.045)
    if spire: put(cyl(r*.80,.10,towerS),(0,0,h+.08),parent=e,smooth=False); put(lathe([(r*1.0,h+.125),(r*.98,h+.14),(r*.55,h+.14+top*.45),(r*.10,h+.13+top),(0,h+.14+top)],roofS,64),parent=e); put(cyl(.007,.16,brass),(0,0,h+.18+top),parent=e); put(cyl(.018,.03,brass,r2=0),(0,0,h+.28+top),parent=e)
    for a,z in((0,h*.42),(0,h*.70),(2.2,h*.55),(-2.2,h*.55)): put(cube((.03,.026,.10),dark),(r*.985*math.cos(a),r*.985*math.sin(a),z),(0,0,a),e)
    return e
# the rock it stands on
bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=6,radius=1)
from mathutils import noise
for v in bm.verts:
    p=v.co.copy(); k=1+.16*noise.noise(p*2.1)+.09*noise.noise(p*5.3)+.045*noise.noise(p*13); v.co=Vector((p.x*3.05*k,p.y*3.05*k,(p.z*.62*k) if p.z<0 else p.z*.13*k))
put(finish(bm,rock),(0,0,-.17),smooth=True)
wt=bmesh.new(); bmesh.ops.create_grid(wt,x_segments=2,y_segments=2,size=60); put(finish(wt,water),(0,0,-.42))
# ring wall, fourteen towers, inner wall, keep
def arcwall(r,h,th,a0,a1,m,n=24):
    vs=[];fs=[]
    for i in range(n+1):
        a=lerp(a0,a1,i/n); c,s=math.cos(a),math.sin(a); vs+=[((r+th)*c,(r+th)*s,-.2),((r+th)*c,(r+th)*s,h),((r-th)*c,(r-th)*s,h),((r-th)*c,(r-th)*s,-.2)]
    for i in range(n): b=i*4; fs+=[(b,b+4,b+5,b+1),(b+1,b+5,b+6,b+2),(b+2,b+6,b+7,b+3)]
    me=bpy.data.meshes.new('w'); me.from_pydata(vs,[],fs); me.materials.append(m); return put(me)
arcwall(RR,WH,.075,0,math.tau,wallS,320); crown(RR+.055,WH,168,.055,stone,w=.55,d=.035); arcwall(1.32,.80,.06,0,math.tau,wallS,160); crown(1.36,.80,96,.05,stone,w=.55,d=.035)
LAMP=[]; TOP=[]; HT=[]
for i in range(T):
    a=(i+.5)*math.tau/T-math.pi/2; x,y=RR*math.cos(a),RR*math.sin(a); h=.98+.10*((i*5)%3)/2; tower(x,y,.185,h,a,.34); m,s=glowmat('lamp%d'%i,(1,.60,.22)); ox,oy=(RR+.23)*math.cos(a),(RR+.23)*math.sin(a)
    put(lathe([(0,-.055),(.034,-.05),(.040,0),(.034,.05),(0,.055)],m,24),(ox,oy,h*.86)); put(cube((.10,.012,.012),brass),((RR+.19)*math.cos(a),(RR+.19)*math.sin(a),h*.86+.07),(0,0,a)); put(cyl(.046,.012,brass,v=24),(ox,oy,h*.86+.060))
    li=light('POINT',((RR+.33)*math.cos(a),(RR+.33)*math.sin(a),h*.86),(0,0,0),0,(1,.56,.22),.04); m2,s2=glowmat('win%d'%i,(1,.50,.15)); [put(cube((.012,.020,.085),m2),((RR*math.cos(a)+.184*math.cos(a+b)),(RR*math.sin(a)+.184*math.sin(a+b)),h*z),(0,0,a+b)) for b,z in((0,.42),(.9,.62),(-.9,.62),(math.pi,.6))]
    LAMP.append((s,s2,li)); TOP.append(Vector((x,y,h+.10))); HT.append(h)
for i in range(6): a=(i+.5)*math.tau/6; tower(1.32*math.cos(a),1.32*math.sin(a),.15,1.16,a,.30)
for i in range(46):
    a=R.uniform(0,math.tau); r=R.uniform(1.58,2.06); w,d,h=R.uniform(.12,.2),R.uniform(.14,.24),R.uniform(.16,.34); e=empty((r*math.cos(a),r*math.sin(a),0),(0,0,a+R.choice([0,math.pi/2]))); put(cube((w,d,h),stone,.004),(0,0,h/2),parent=e); q=bpy.data.meshes.new('g'); q.from_pydata([(-w*.6,-d*.56,h),(w*.6,-d*.56,h),(0,-d*.56,h+w*.75),(-w*.6,d*.56,h),(w*.6,d*.56,h),(0,d*.56,h+w*.75)],[],[(0,1,2),(5,4,3),(0,2,5,3),(1,4,5,2),(0,3,4,1)]); q.materials.append(roof); put(q,parent=e)
    if R.random()<.75: [put(cube((.022,.006,.034),warm),(x_,sg*d*.503,h*.55),parent=e) for x_ in(-w*.22,w*.22) for sg in(-1,1)]
put(cube((.80,.80,1.15),keepS,.01),(0,0,.575)); put(cube((.90,.90,.07),stone,.01),(0,0,1.17)); [put(cube((.07,.07,.075),stone,.006),(sx*.415 if q else (k-3)*.138,(k-3)*.138 if q else sx*.415,1.24)) for k in range(7) for sx in(-1,1) for q in(0,1)]
for x,y in((-.40,-.40),(.40,-.40),(-.40,.40),(.40,.40)): tower(x,y,.115,1.42,math.atan2(y,x),.30)
tower(0,0,.24,1.92,0,.0,False); core,cs=glowmat('core',(1,.66,.28)); put(lathe([(0,-.12),(.07,-.10),(.105,0),(.07,.10),(0,.12)],core,48),(0,0,2.17)); [put(cyl(.010,.40,brass,v=12),(.15*math.cos(k*math.tau/6),.15*math.sin(k*math.tau/6),2.15)) for k in range(6)]; put(lathe([(.20,2.33),(.19,2.36),(.03,2.60),(0,2.62)],brass,48)); cl=light('POINT',(0,0,2.17),(0,0,0),70,(1,.62,.28),.10)
for s in range(4):
    for z in(.42,.78):
        for k in(-1,0,1): p=Vector((k*.20,-.402,z)); p.rotate(Matrix.Rotation(s*math.pi/2,3,'Z')); put(cube((.045,.008,.085),warm),p,(0,0,s*math.pi/2))
gate=(-math.pi/2); 
# bolts: each leaves the keep, bends over the houses and is stopped by the wall under one tower
bolt,bs=glowmat('bolt',(.10,.36,1)); bs.default_value=8; 
def shield(i):
    m=bpy.data.materials.new('sh%d'%i); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links; n.clear(); w=n.new('ShaderNodeLayerWeight'); w.inputs[0].default_value=.22; t=n.new('ShaderNodeBsdfTransparent'); e=n.new('ShaderNodeEmission'); e.inputs[0].default_value=(.10,.36,1,1); a=n.new('ShaderNodeAddShader'); o=n.new('ShaderNodeOutputMaterial'); k=n.new('ShaderNodeMath'); k.operation='MULTIPLY'; k.inputs[1].default_value=0; l.new(w.outputs[1],k.inputs[0]); l.new(k.outputs[0],e.inputs[1]); l.new(t.outputs[0],a.inputs[0]); l.new(e.outputs[0],a.inputs[1]); l.new(a.outputs[0],o.inputs[0]); return m,k.inputs[1]
ORDER=[0,13,3,10,6,1,12,7,4,9,2,11,5,8]; T0=[.07+.050*k for k in range(T)]; FLY=.13
def curve(i,k):
    a=Vector((0,0,2.17)); b=Vector((TOP[i].x*.955,TOP[i].y*.955,HT[i]*.80)); m=(a+b)/2+Vector((-b.y,b.x,0)).normalized()*(.7 if i%2 else -.7)+Vector((0,0,1.5)); return a*(1-k)**2+m*2*k*(1-k)+b*k*k
TR=26; TAIL=[]
for i in range(T):
    cu=bpy.data.curves.new('tr','CURVE'); cu.dimensions='3D'; cu.bevel_depth=.017; cu.bevel_resolution=3; q=cu.splines.new('POLY'); q.points.add(TR-1); cu.materials.append(bolt); o=bpy.data.objects.new('tr',cu); C.objects.link(o); o.visible_shadow=False
    b=light('POINT',(0,0,0),(0,0,0),0,(.45,.72,1),.03); sm,sk=shield(i); ring=put(lathe([(math.sin(u*math.pi/24),-math.cos(u*math.pi/24)) for u in range(25)],sm,64)); ring.visible_shadow=False; ring.location=(TOP[i].x,TOP[i].y,HT[i]*.66); TAIL.append((o,q,b,ring,sk))
# life on the rock: pines, a gate with a bridge, banners in the wind, smoke, a boat with a lantern
pine=mat('pine',(.026,.046,.028),.85,bump=60,depth=.01,vary=.5); bark=mat('bark',(.03,.02,.014),.9,bump=60,depth=.004); PN=[]
for v_ in range(4):
    bm=bmesh.new(); z_=random.Random(v_); 
    for l_ in range(15):
        zz=.10+l_*.058; rr=.21*(1-l_/15.5)**.85; n_=13
        for b_ in range(n_): a=b_*math.tau/n_+z_.uniform(-.2,.2)+l_*.7; L_=rr*z_.uniform(.75,1.12); c,s=math.cos(a),math.sin(a); w=.026+.03*(1-l_/15); vs=[bm.verts.new(p) for p in((0,0,zz+.035),(c*L_*.55-s*w,s*L_*.55+c*w,zz-.012),(c*L_,s*L_,zz-.052-z_.uniform(0,.02)),(c*L_*.55+s*w,s*L_*.55-c*w,zz-.012))]; bm.faces.new((vs[0],vs[1],vs[2])); bm.faces.new((vs[0],vs[2],vs[3]))
    bmesh.ops.create_cone(bm,segments=8,radius1=.014,radius2=.004,depth=.9,matrix=Matrix.Translation((0,0,.40))); PN.append(finish(bm,pine))
rq=random.Random(3); bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get(); GA=-math.pi/2+math.tau/14*2.0
def ground(x,y):
    ok,p,n,_,o,_m=S.ray_cast(dg,Vector((x,y,1.0)),Vector((0,0,-1))); return p.z if ok and p.z>-.40 and p.z<.16 else None
for q in range(520):
    a=rq.uniform(0,math.tau); r_=rq.choice([rq.uniform(2.58,3.15),rq.uniform(2.58,3.15),rq.uniform(1.52,2.12)]); x,y=r_*math.cos(a),r_*math.sin(a); z=ground(x,y)
    if z is None or abs((a-GA+math.pi)%math.tau-math.pi)<.13: continue
    if r_<2.3 and rq.random()<.75: continue
    if noise.noise(Vector((x*1.3,y*1.3,4)))<(-.02 if r_>2.3 else -.5): continue
    s_=rq.uniform(.16,.40)*(1 if r_>2.3 else .7); o=put(PN[rq.randrange(4)],(x,y,z-.02),(rq.uniform(-.05,.05),rq.uniform(-.05,.05),rq.uniform(0,6.3))); o.scale=(s_*.9,s_*.9,s_)
gt=empty((RR*math.cos(GA),RR*math.sin(GA),0),(0,0,GA)); put(cube((.34,.46,.86),keepS,.01),(0,0,.33),parent=gt); put(cube((.38,.50,.05),stone,.008),(0,0,.77),parent=gt); [put(cube((.05,.05,.06),stone,.005),(.15,(k-2)*.105,.82),parent=gt) for k in range(5)]; put(cube((.02,.22,.36),glow_:=mat('gate',(1,.46,.14),emit=5)),(.165,0,.13),parent=gt); [put(cube((.03,.008,.38),dark),(.176,(k-2.5)*.036,.13),parent=gt) for k in range(6)]; [put(cube((.03,.23,.008),dark),(.176,0,.02+k*.075),parent=gt) for k in range(5)]
plank=mat('plank',(.10,.062,.035),.7,bump=30,depth=.004,vary=.4); [put(cube((.052,.24,.018),plank,.003),(.24+k*.058,0,-.06-.011*k),(0,.18+0*k,rq.uniform(-.02,.02)),gt) for k in range(17)]; [tube([(.22+q*.25,sy*.115,.02-.047*q+(.0 if q%2 else .035)) for q in range(5)],.006,plank,gt) for sy in(-1,1)]; [put(cyl(.011,.16 if q else .2,plank,v=10),(.22+q*.25,sy*.115,-.05-.047*q),parent=gt) for q in range(5) for sy in(-1,1)]; gl1=light('POINT',((RR+.55)*math.cos(GA),(RR+.55)*math.sin(GA),.16),(0,0,0),5,(1,.52,.2),.05)
cloth=[mat('cl%d'%k,c,.7,bump=200,depth=.0006) for k,c in enumerate([(.15,.022,.016),(.20,.10,.028)])]; FL=[]
for k in(0,1):
    me=bpy.data.meshes.new('fl'); X_,Y_=16,6; me.from_pydata([(0,0,0)]*((X_+1)*(Y_+1)),[],[(b*(X_+1)+a,b*(X_+1)+a+1,(b+1)*(X_+1)+a+1,(b+1)*(X_+1)+a) for b in range(Y_) for a in range(X_)]); me.materials.append(cloth[k]); me.polygons.foreach_set('use_smooth',[True]*(X_*Y_)); FL.append((me,X_,Y_,[.30,.22][k],[.085,.065][k],k*1.7))
def wind(i):
    for me,X_,Y_,L_,h_,f in FL:
        co_=[]
        for b in range(Y_+1):
            for a in range(X_+1): u,v=a/X_,b/Y_-.5; co_+=[L_*u*.96,.034*u**.7*math.sin(u*8.5-math.tau*3*(i-STORY)/LOOP+f+v*1.1)+.012*u*math.sin(u*17-math.tau*5*(i-STORY)/LOOP+v*2),v*h_*(1-.62*u)-.05*u*u+.010*u*math.sin(u*6-math.tau*3*(i-STORY)/LOOP)]
        me.vertices.foreach_set('co',co_); me.update()
for i_ in range(T): put(FL[1 if i_%2 else 0][0],(TOP[i_].x,TOP[i_].y,HT[i_]+.62),(0,0,.45))
put(cyl(.008,.62,brass),(0,0,2.90)); o_=put(FL[0][0],(0,0,3.12),(0,0,.45)); o_.scale=(1.4,1.4,1.4)
sq=random.Random(8); [steam(.22,.62,(x_,y_,.36),.050,rz=-1.45+math.pi/2,seed=q) for q,(x_,y_) in enumerate((r_*math.cos(a),r_*math.sin(a)) for r_,a in((1.82,-2.3),(1.75,-1.35),(1.9,-.75),(1.8,-3.0),(1.85,.1),(1.8,1.6)))]
def boat(x,y,rz,s=1):
    e=empty((x,y,-.41),(0,0,rz)); vs=[];K=14
    for q in range(K+1): u=q/K*2-1; w=.085*(1-abs(u)**2.6)**.7; z=.045+.035*u*u; vs+=[(u*.26,-w,z),(u*.24,-w*.55,-.012),(u*.24,w*.55,-.012),(u*.26,w,z)]
    me=bpy.data.meshes.new('bt'); me.from_pydata(vs,[],[(q*4+j,q*4+j+1,q*4+j+5,q*4+j+4) for q in range(K) for j in range(3)]); me.materials.append(plank); o=put(me,parent=e,smooth=True); md=o.modifiers.new('s','SOLIDIFY'); md.thickness=.010; put(cube((.03,.13,.008),plank),(.02,0,.036),parent=e); put(cyl(.005,.26,plank,v=8),(-.19,0,.16),parent=e); put(lathe([(0,-.022),(.014,-.018),(.016,0),(.014,.018),(0,.022)],glow_,20),(-.19,.0,.30),parent=e); e.scale=(s,)*3; li=light('POINT',(-.15,0,.34),(0,0,0),1.6,(1,.56,.22),.02); li.parent=e; return e,rz
BO=[boat((RR+1.75)*math.cos(GA)-.25,(RR+1.75)*math.sin(GA),GA+.5,1.25),boat(-3.9 if not tall else -1.5,-3.3 if not tall else -3.9,.9,1.1)]
# the water keeps moving, in a circle small enough to come back to where it started
wn=water.node_tree; wt_=next(n for n in wn.nodes if n.type=='TEX_NOISE'); wt_.noise_dimensions='4D'; wm=wn.nodes.new('ShaderNodeMapping'); src=wt_.inputs['Vector'].links[0].from_socket; wn.links.new(src,wm.inputs[0]); wn.links.new(wm.outputs[0],wt_.inputs['Vector']); wm.inputs['Scale'].default_value=(1,2.1,1)
# night: a low moon behind, haze over the water
wd=world((.05,.09,.20),.03); g=wd.node_tree; N_=g.nodes.new; Lk=g.links.new; bgd=next(x for x in g.nodes if x.type=='BACKGROUND'); tc=N_('ShaderNodeTexCoord'); mp=N_('ShaderNodeMapping'); mp.inputs['Rotation'].default_value=(.62,.25,.55); Lk(tc.outputs['Generated'],mp.inputs[0]); sx_=N_('ShaderNodeVectorMath'); sx_.operation='DOT_PRODUCT'; Lk(tc.outputs['Generated'],sx_.inputs[0]); sx_.inputs[1].default_value=(0.4222,0.4645,-0.7785); BZ=sx_.outputs['Value']
def ma(op,a,b=None):
    x=N_('ShaderNodeMath'); x.operation=op
    for j,v in enumerate((a,b)):
        if v is not None: (Lk(v,x.inputs[j]) if hasattr(v,'node') else setattr(x.inputs[j],'default_value',v))
    return x.outputs[0]
def nz_(s,d,r_=.6,dist=0): x=N_('ShaderNodeTexNoise'); x.inputs['Scale'].default_value=s; x.inputs['Detail'].default_value=d; x.inputs['Roughness'].default_value=r_; x.inputs['Distortion'].default_value=dist; Lk(mp.outputs[0],x.inputs['Vector']); return x.outputs[0]
n1,n2,n3=nz_(3.2,12,.66,.5),nz_(7,14,.70,.35),nz_(760,1); band_=ma('POWER',2.718,ma('MULTIPLY',ma('POWER',ma('ADD',BZ,ma('MULTIPLY',ma('SUBTRACT',n1,.5),.28)),2),-48)); lane=ma('SUBTRACT',1,ma('MULTIPLY',ma('MULTIPLY',ma('POWER',2.718,ma('MULTIPLY',ma('POWER',BZ,2),-160)),ma('MINIMUM',ma('MULTIPLY',ma('MAXIMUM',ma('SUBTRACT',n2,.40),0),6),1)),.92)); glowb=ma('MULTIPLY',ma('MULTIPLY',band_,lane),ma('ADD',.25,ma('MULTIPLY',n2,1.2))); dots_=ma('MULTIPLY',ma('POWER',ma('MAXIMUM',ma('SUBTRACT',n3,.665),0),1.4),ma('ADD',.8,ma('MULTIPLY',band_,7)))
rp=N_('ShaderNodeValToRGB'); e_=rp.color_ramp.elements; e_[0].color=(.10,.13,.30,1); e_[0].position=.25; e_[1].color=(1.0,.50,.26,1); e_[1].position=.8; k_=e_.new(.52); k_.color=(.52,.28,.58,1); Lk(ma('ADD',ma('MULTIPLY',n1,.55),ma('MULTIPLY',glowb,.55)),rp.inputs[0]); mx=N_('ShaderNodeVectorMath'); mx.operation='SCALE'; Lk(rp.outputs[0],mx.inputs[0]); Lk(ma('ADD',ma('MULTIPLY',glowb,.135),ma('ADD',.012,ma('MULTIPLY',dots_,2.6))),mx.inputs['Scale']); Lk(mx.outputs[0],bgd.inputs[0]); bgd.inputs[1].default_value=1.25; light('SUN',(-6,7,5.2),(0,0,0),4.2,(.50,.68,1),.012); light('AREA',(5,-6,4),(0,0,.4),55,(.75,.55,.42),3,3); light('AREA',(-5.5,-3,2.2),(0,0,.5),150,(.40,.60,1),2,3)
vm=bpy.data.materials.new('haze'); vm.use_nodes=True; n=vm.node_tree.nodes; n.clear(); sc=n.new('ShaderNodeVolumePrincipled'); sc.inputs['Color'].default_value=(.72,.80,1,1); sc.inputs['Density'].default_value=.0007; sc.inputs['Anisotropy'].default_value=.35; ou=n.new('ShaderNodeOutputMaterial'); vm.node_tree.links.new(sc.outputs[0],ou.inputs[1]); put(cube((70,70,5),vm),(0,0,2.05))
import numpy as np
rng=np.random.default_rng(5); st=mat('star',(.86,.93,1),emit=5); bm=bmesh.new()
for _ in range(900):
    v=rng.normal(size=3); v/=np.linalg.norm(v); v[2]=abs(v[2])*.7+.02; p=Vector(v*55); bmesh.ops.create_icosphere(bm,subdivisions=1,radius=.02+.07*rng.random()**8,matrix=Matrix.Translation(p))
put(finish(bm,st)).visible_diffuse=False
def setf(i,t):
    wind(i); steamstep(i); c_=math.tau*(i-STORY)/LOOP; wm.inputs['Location'].default_value=(.10*math.cos(c_),.10*math.sin(c_),0); wt_.inputs['W'].default_value=.16*math.sin(c_)
    for q,(e,rz) in enumerate(BO): e.location.z=-.41+.010*beat(i,1,q*2); e.rotation_euler=(.06*beat(i,1,q+1),.03*beat(i,2,q),rz+.03*beat(i,1,q))
    gl1.data.energy=5+.8*beat(i,3)+.5*beat(i,7,1)
    a=lerp(-1.95,-1.30,ss(-.15,1.0,t)); d=lerp(11.4,9.3,ss(0,1,t))*(.80 if tall else 1); z=lerp(4.2,1.75,ss(0,1,t)); q=Vector((0,0,lerp(.85,1.45,ss(.1,1,t)))); look((d*math.cos(a),d*math.sin(a),z),q,40 if not tall else 34,f=11,shift=(-.17,.0) if not tall else (0,-.20))
    cs.default_value=14+3*beat(i,2); cl.data.energy=60
    for k,j in enumerate(ORDER):
        x=(t-T0[k])/FLY; o,sp,b,ring,sk=TAIL[j]; on=0<x<1.25; o.hide_render=not on; b.data.energy=0; e=x*x*(3-2*x) if x<1 else 1
        if on:
            h0=clamp(x); t0=clamp(x-.30); 
            for m in range(TR): u=lerp(t0,h0,m/(TR-1)); p=curve(j,u); sp.points[m].co=(*p,1); sp.points[m].radius=(m/(TR-1))**1.6+.02
            b.location=curve(j,h0); b.data.energy=9
        f=(x-1)/.9; ring.hide_render=not(0<f<1); 
        if 0<f<1: s=.86+.14*(1-(1-f)**3); ring.scale=(.33*s,.33*s,.66*s); sk.default_value=3.2*(1-f)**1.4; b.location=curve(j,.97); b.data.energy=46*(1-f)**2
        g=ss(1.0,1.5,x); s_,s2,li=LAMP[j]; s_.default_value=.02+30*g; fl_=1+.05*beat(i,3+j%4,j)+.03*beat(i,8+j%3,j*2); s_.default_value*=fl_; s2.default_value=.05+11*g*fl_; li.data.energy=7*g*fl_
run(setf,.55,volume=0)
