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
    x.inputs['Scale'].default_value=1; x.inputs['Brick Width'].default_value=s; x.inputs['Row Height'].default_value=.036; x.inputs['Mortar Size'].default_value=.0028; x.inputs['Color1'].default_value=(.86,.86,.86,1); x.inputs['Color2'].default_value=(1.10,1.07,1.03,1); x.inputs['Mortar'].default_value=(.55,.53,.50,1)
    k=p['Base Color'].links[0].from_socket; q=n.new('ShaderNodeMix'); q.data_type='RGBA'; q.blend_type='MULTIPLY'; q.inputs[0].default_value=1; l.new(k,q.inputs[6]); l.new(x.outputs[0],q.inputs[7]); l.new(q.outputs[2],p['Base Color'])
    b=n.new('ShaderNodeBump'); b.inputs['Strength'].default_value=.7; b.inputs['Distance'].default_value=.008; b.invert=True; l.new(x.outputs[1],b.inputs['Height']); l.new(p['Normal'].links[0].from_socket,b.inputs['Normal']); l.new(b.outputs[0],p['Normal'])
towerS=stone.copy(); courses(towerS,.27); wallS=stone.copy(); courses(wallS,.030); keepS=stone.copy(); courses(keepS,.14)
def crown(r,z,n,h,m,parent=None,w=.5,d=.05,rot=0):
    for i in range(n): a=rot+i*math.tau/n; put(cube((d,w*math.tau*r/n,h),m,.006,2),(r*math.cos(a),r*math.sin(a),z+h/2),(0,0,a),parent)
def tower(x,y,r,h,rot,top=.36,spire=True):
    e=empty((x,y,0),(0,0,rot)); put(lathe([(r*1.22,-.25),(r*1.12,0),(r*1.0,.16),(r*.96,h-.10),(r*1.16,h-.03),(r*1.18,h+.03),(r*.0,h+.03)],towerS,64),parent=e)
    crown(r*1.12,h+.03,12,.065,stone,e,.55,.045)
    if spire: put(cyl(r*.80,.10,towerS),(0,0,h+.08),parent=e,smooth=False); put(lathe([(r*1.0,h+.125),(r*.98,h+.14),(r*.55,h+.14+top*.45),(r*.10,h+.13+top),(0,h+.14+top)],roof,64),parent=e); put(cyl(.007,.16,brass),(0,0,h+.18+top),parent=e); put(cyl(.018,.03,brass,r2=0),(0,0,h+.28+top),parent=e)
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
# night: a low moon behind, haze over the water
world((.05,.09,.20),.03); light('SUN',(-6,7,5.2),(0,0,0),4.2,(.50,.68,1),.012); light('AREA',(5,-6,4),(0,0,.4),55,(.75,.55,.42),3,3); light('AREA',(-5.5,-3,2.2),(0,0,.5),150,(.40,.60,1),2,3)
vm=bpy.data.materials.new('haze'); vm.use_nodes=True; n=vm.node_tree.nodes; n.clear(); sc=n.new('ShaderNodeVolumePrincipled'); sc.inputs['Color'].default_value=(.72,.80,1,1); sc.inputs['Density'].default_value=.0007; sc.inputs['Anisotropy'].default_value=.35; ou=n.new('ShaderNodeOutputMaterial'); vm.node_tree.links.new(sc.outputs[0],ou.inputs[1]); put(cube((70,70,5),vm),(0,0,2.05))
import numpy as np
rng=np.random.default_rng(5); st=mat('star',(.86,.93,1),emit=5); bm=bmesh.new()
for _ in range(900):
    v=rng.normal(size=3); v/=np.linalg.norm(v); v[2]=abs(v[2])*.7+.02; p=Vector(v*55); bmesh.ops.create_icosphere(bm,subdivisions=1,radius=.02+.07*rng.random()**8,matrix=Matrix.Translation(p))
put(finish(bm,st)).visible_diffuse=False
def setf(i,t):
    a=lerp(-1.95,-1.30,ss(-.15,1.1,t)); d=lerp(12.0,10.2,ss(0,1,t))*(.80 if tall else 1); z=lerp(4.6,2.5,ss(0,1,t)); q=Vector((0,0,.80)); look((d*math.cos(a),d*math.sin(a),z),q,40 if not tall else 34,f=11,shift=(-.17,.0) if not tall else (0,-.20))
    cs.default_value=14+3*math.sin(t*20); cl.data.energy=60
    for k,j in enumerate(ORDER):
        x=(t-T0[k])/FLY; o,sp,b,ring,sk=TAIL[j]; on=0<x<1.25; o.hide_render=not on; b.data.energy=0; e=x*x*(3-2*x) if x<1 else 1
        if on:
            h0=clamp(x); t0=clamp(x-.30); 
            for m in range(TR): u=lerp(t0,h0,m/(TR-1)); p=curve(j,u); sp.points[m].co=(*p,1); sp.points[m].radius=(m/(TR-1))**1.6+.02
            b.location=curve(j,h0); b.data.energy=9
        f=(x-1)/.9; ring.hide_render=not(0<f<1); 
        if 0<f<1: s=.86+.14*(1-(1-f)**3); ring.scale=(.33*s,.33*s,.66*s); sk.default_value=3.2*(1-f)**1.4; b.location=curve(j,.97); b.data.energy=46*(1-f)**2
        g=ss(1.0,1.5,x); s_,s2,li=LAMP[j]; s_.default_value=.02+30*g; s2.default_value=.05+11*g; li.data.energy=7*g
run(setf,.55,volume=0)
