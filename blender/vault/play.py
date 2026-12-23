# PlayVault: through the keyhole of its own logo, into the shop. One camera move, rendered with Cycles.
# usage: python scene.py W H samples outdir frames...|all     Every cover is drawn by covers.py: no real games.
import bpy, sys, math, random, os, time
from mathutils import Vector
W,H,SPP,OUT=int(sys.argv[1]),int(sys.argv[2]),int(sys.argv[3]),sys.argv[4]; FR=sys.argv[5:]
N=int(os.environ.get('N','240')); STORY=150; LOOP=N-STORY; R=random.Random(7)
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene; C=S.collection
def ss(a,b,x): x=min(1,max(0,(x-a)/(b-a))); return x*x*(3-2*x)
def mat(name,col,rough=.5,metal=0,emit=0,coat=0,spec=.5,bump=0):
    m=bpy.data.materials.new(name); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links; p=next(x for x in n if x.type=='BSDF_PRINCIPLED')
    p.inputs['Base Color'].default_value=(*col,1); p.inputs['Roughness'].default_value=rough; p.inputs['Metallic'].default_value=metal; p.inputs['Coat Weight'].default_value=coat; p.inputs['Coat Roughness'].default_value=.08; p.inputs['Specular IOR Level'].default_value=spec
    if emit: p.inputs['Emission Color'].default_value=(*col,1); p.inputs['Emission Strength'].default_value=emit
    if bump:
        t=n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=bump; t.inputs['Detail'].default_value=8; g=n.new('ShaderNodeNewGeometry'); l.new(g.outputs['Position'],t.inputs['Vector'])
        r=n.new('ShaderNodeMapRange'); r.inputs['To Min'].default_value=rough*.7; r.inputs['To Max'].default_value=min(1,rough*1.5); l.new(t.outputs[0],r.inputs['Value']); l.new(r.outputs[0],p.inputs['Roughness'])
        b=n.new('ShaderNodeBump'); b.inputs['Strength'].default_value=.12; b.inputs['Distance'].default_value=.004; l.new(t.outputs[0],b.inputs['Height']); l.new(b.outputs[0],p.inputs['Normal'])
    return m
ORANGE=(.79,.105,.026)
M=dict(tile=mat('tile',(.006,.006,.006),.16,coat=1),rim=mat('rim',(1,.20,.04),.4,emit=5),wall=mat('wall',(.022,.025,.029),.55,bump=6),floor=mat('floor',(.012,.014,.017),.16,bump=3,coat=.4),
 shelf=mat('shelf',(.030,.033,.037),.35,metal=.7),strip=mat('strip',(.74,.86,1),emit=7),metal=mat('metal',(.30,.31,.33),.26,metal=1,bump=40),steel=mat('steel',(.10,.105,.115),.32,metal=1,bump=20),ped=mat('ped',(.016,.017,.019),.22,coat=.6),
 inner=mat('inner',(.050,.056,.064),.35,coat=.5),tick=mat('tick',(.62,.65,.68),.5),star=mat('star',(.86,.93,1),emit=7),ember=mat('ember',(1,.42,.14),emit=7),logo=mat('logo',ORANGE,.35,emit=.25))
SP=[mat('case%d'%i,c,.28,coat=.7) for i,c in enumerate([(.010,.011,.012),(.010,.011,.012),(.045,.055,.066),(.12,.14,.16),(.55,.53,.49),ORANGE,(.018,.075,.085),(.21,.035,.030),(.30,.20,.075)])]
def obj(me,loc=(0,0,0),rot=(0,0,0)):
    o=bpy.data.objects.new(me.name,me); o.location=loc; o.rotation_euler=rot; C.objects.link(o); return o
BV=[(-.5,-.5,-.5),(.5,-.5,-.5),(.5,.5,-.5),(-.5,.5,-.5),(-.5,-.5,.5),(.5,-.5,.5),(.5,.5,.5),(-.5,.5,.5)]; BF=[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
def bmesh_(name,d,m,bev=0):
    me=bpy.data.meshes.new(name); me.from_pydata([(a*d[0],b*d[1],c*d[2]) for a,b,c in BV],[],BF); me.materials.append(m)
    if bev:
        import bmesh; bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.bevel(bm,geom=bm.edges[:],offset=bev,segments=2,affect='EDGES',profile=.7); bm.to_mesh(me); bm.free()
    return me
def box(x0,x1,y0,y1,z0,z1,m,bev=0): return obj(bmesh_('b',(x1-x0,y1-y0,z1-z0),M[m],bev),((x0+x1)/2,(y0+y1)/2,(z0+z1)/2))
# ---------- the logo tile, with a real keyhole cut through it
def rounded(s,r,n=16): return [(sx*(s-r)+r*math.cos((q+j/(n-1))*math.pi/2),sy*(s-r)+r*math.sin((q+j/(n-1))*math.pi/2)) for q,(sx,sy) in enumerate([(1,1),(-1,1),(-1,-1),(1,-1)]) for j in range(n)]
KC,KR=.34,.648
def keyhole(k=1):
    a0=math.atan2(-.26,.28)*1.0; a=math.asin(-.28/ KR*1.0*1.86) if False else -math.radians(64)
    arc=[(k*KR*math.cos(t),k*KR*math.sin(t)+KC) for t in [a+(math.pi-2*a)*i/48 for i in range(49)]]
    return arc+[(-.56*k,-1.14*k+KC*(1-k)),(.56*k,-1.14*k+KC*(1-k))]
def plate(name,loops,ext,bev,m,loc):
    cu=bpy.data.curves.new(name,'CURVE'); cu.dimensions='2D'; cu.fill_mode='BOTH'; cu.extrude=ext; cu.bevel_depth=bev; cu.bevel_resolution=4; cu.offset=-bev
    for pts in loops:
        s=cu.splines.new('POLY'); s.points.add(len(pts)-1); s.use_cyclic_u=True
        for p,(x,y) in zip(s.points,pts): p.co=(x,y,0,1)
    cu.materials.append(m); o=bpy.data.objects.new(name,cu); o.location=loc; o.rotation_euler=(math.pi/2,0,0); C.objects.link(o); return o
plate('tile',[rounded(2,.5),keyhole()],.17,.055,M['tile'],(0,.2,0))
plate('rim',[keyhole(1.06),keyhole(1.012)],.05,.004,M['rim'],(0,.30,0))
# The keyhole reads as the solid orange mark from far away, then clears as the camera reaches it.
veil=bpy.data.materials.new('veil'); veil.use_nodes=True; n=veil.node_tree.nodes; n.clear(); e=n.new('ShaderNodeEmission'); e.inputs[0].default_value=(.80,.085,.012,1); e.inputs[1].default_value=1.0; tr=n.new('ShaderNodeBsdfTransparent'); mx=n.new('ShaderNodeMixShader'); o_=n.new('ShaderNodeOutputMaterial'); L=veil.node_tree.links; L.new(tr.outputs[0],mx.inputs[1]); L.new(e.outputs[0],mx.inputs[2]); L.new(mx.outputs[0],o_.inputs[0])
vo=plate('veil',[keyhole(1.03)],.001,0,veil,(0,.40,0))
# ---------- the shop, in metres: shelves down both walls, two tables of cases to flick through, a glass counter at the end
import bmesh, numpy as np
HERE=os.path.dirname(os.path.abspath(__file__)); X,Z0,Z1,Y0,Y1=2.45,-1.42,1.75,.42,8.3; CY=5.7; CT=Z0+1.0
def wood(name,a,b,sc,rough,planks=0):
    m=mat(name,a,rough,coat=.25); n=m.node_tree.nodes; l=m.node_tree.links; p=next(x for x in n if x.type=='BSDF_PRINCIPLED'); g=n.new('ShaderNodeNewGeometry'); mp=n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=sc; t=n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=1; t.inputs['Detail'].default_value=9; t.inputs['Distortion'].default_value=.6; r=n.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.3; r.color_ramp.elements[1].position=.7; r.color_ramp.elements[0].color=(*a,1); r.color_ramp.elements[1].color=(*b,1)
    l.new(g.outputs['Position'],mp.inputs[0]); l.new(mp.outputs[0],t.inputs[0]); l.new(t.outputs[0],r.inputs[0]); out=r.outputs[0]; bh=t.outputs[0]
    if planks:
        q=n.new('ShaderNodeTexBrick'); mq=n.new('ShaderNodeMapping'); mq.inputs['Rotation'].default_value=(0,0,math.pi/2); l.new(g.outputs['Position'],mq.inputs[0]); l.new(mq.outputs[0],q.inputs[0]); q.inputs['Scale'].default_value=1; q.inputs['Brick Width'].default_value=1.5; q.inputs['Row Height'].default_value=.16; q.inputs['Mortar Size'].default_value=.0018; q.inputs['Color1'].default_value=(.55,.55,.55,1); q.inputs['Color2'].default_value=(1.25,1.25,1.25,1); q.inputs['Mortar'].default_value=(.02,.02,.02,1)
        x=n.new('ShaderNodeMix'); x.data_type='RGBA'; x.blend_type='MULTIPLY'; x.inputs[0].default_value=1; l.new(out,x.inputs[6]); l.new(q.outputs[0],x.inputs[7]); out=x.outputs[2]
    l.new(out,p.inputs['Base Color']); b_=n.new('ShaderNodeBump'); b_.inputs['Strength'].default_value=.10; b_.inputs['Distance'].default_value=.003; l.new(bh,b_.inputs['Height']); l.new(b_.outputs[0],p.inputs['Normal']); rr=n.new('ShaderNodeMapRange'); rr.inputs['To Min'].default_value=rough*.75; rr.inputs['To Max'].default_value=rough*1.35; l.new(t.outputs[0],rr.inputs[0]); l.new(rr.outputs[0],p.inputs['Roughness']); return m
M.update(oak=wood('oak',(.060,.030,.014),(.150,.078,.036),(46,3.2,46),.38),oakx=wood('oakx',(.050,.024,.011),(.150,.078,.036),(3.2,46,46),.34),boards=wood('boards',(.020,.013,.009),(.050,.031,.020),(40,2.6,1),.24,1),
 plaster=mat('plaster',(.030,.032,.036),.8,bump=14),frame=mat('frame',(.012,.012,.013),.38,metal=.6,bump=30),plastic=mat('plastic',(.010,.010,.012),.22,coat=.6),bluep=mat('bluep',(.010,.045,.16),.22,coat=.6),whitep=mat('whitep',(.40,.40,.39),.32,coat=.4),tag=mat('tag',(.80,.78,.70),.6),ink=mat('ink',(.02,.02,.02),.6),lit=mat('lit',(1,.86,.66),emit=9),signw=mat('signw',(1,.95,.88),emit=6),signo=mat('signo',(1,.20,.04),emit=7),kraft=mat('kraft',(.36,.22,.11),.75,bump=60),rubber=mat('rubber',(.016,.016,.017),.6),dotg=mat('dotg',(.05,.42,.20),.3,coat=.6),dotr=mat('dotr',(.55,.04,.03),.3,coat=.6),dotb=mat('dotb',(.03,.12,.55),.3,coat=.6),doty=mat('doty',(.60,.38,.03),.3,coat=.6),led=mat('led',(.45,.75,1),emit=6))
glass=mat('glass',(1,1,1),.0); gp=next(x for x in glass.node_tree.nodes if x.type=='BSDF_PRINCIPLED'); gp.inputs['Transmission Weight'].default_value=1; gp.inputs['IOR'].default_value=1.45
# glass that costs nothing to look through: clear, with a reflection at grazing angles
g_=glass.node_tree; g_.nodes.clear(); a_=g_.nodes.new('ShaderNodeBsdfTransparent'); a_.inputs[0].default_value=(.93,.96,.95,1); b_=g_.nodes.new('ShaderNodeBsdfGlossy'); b_.inputs['Roughness'].default_value=.02; f_=g_.nodes.new('ShaderNodeFresnel'); f_.inputs[0].default_value=1.4; x_=g_.nodes.new('ShaderNodeMixShader'); o_=g_.nodes.new('ShaderNodeOutputMaterial'); g_.links.new(f_.outputs[0],x_.inputs[0]); g_.links.new(a_.outputs[0],x_.inputs[1]); g_.links.new(b_.outputs[0],x_.inputs[2]); g_.links.new(x_.outputs[0],o_.inputs[0]); M['glass']=glass
im=bpy.data.images.load(HERE+'/covers.jpg')
def printed(name,emit=0,rough=.34):
    m=mat(name,(1,1,1),rough,coat=.55); n=m.node_tree.nodes; p=next(x for x in n if x.type=='BSDF_PRINCIPLED'); t=n.new('ShaderNodeTexImage'); t.image=im; t.interpolation='Cubic'; m.node_tree.links.new(t.outputs[0],p.inputs['Base Color']); p.inputs['Coat Roughness'].default_value=.12
    if emit: m.node_tree.links.new(t.outputs[0],p.inputs['Emission Color']); p.inputs['Emission Strength'].default_value=emit
    return m
M['paper']=printed('paper'); M['screen']=printed('screen',2.6,.6); q_=next(x for x in M['screen'].node_tree.nodes if x.type=='BSDF_PRINCIPLED').inputs; q_['Coat Weight'].default_value=0; q_['Specular IOR Level'].default_value=.05
CW,CD,CH=.135,.0145,.171
def cell(k): return (k%10)/10,1-(k//10+1)/6
def uvquad(vs,fs,uvs,mi,pts,box,k): b=len(vs); vs.extend(pts); fs.append((b,b+1,b+2,b+3)); u0,v0,u1,v1=box; uvs.append([(u0,v0),(u1,v0),(u1,v1),(u0,v1)]); mi.append(k)
def case_(k,pl):
    base=bmesh_('c',(CW,CD,CH),M[pl],.0022); vs=[tuple(v.co) for v in base.vertices]; fs=[tuple(f.vertices) for f in base.polygons]; uvs=[[(0,0)]*len(f) for f in fs]; mi=[0]*len(fs); u,v=cell(k); a,b,e=CW/2-.0035,CH/2-.0035,CD/2+.0003
    uvquad(vs,fs,uvs,mi,[(-a+.004,-e,-b),(a,-e,-b),(a,-e,b-.010),(-a+.004,-e,b-.010)],(u+.002,v+.002,u+.098,v+1/6-.002),1)
    s=.012+.05*((k*37)%11)/11; x=-CW/2-.0003; w=CD/2-.0022; uvquad(vs,fs,uvs,mi,[(x,w,-b),(x,-w,-b),(x,-w,b-.010),(x,w,b-.010)],(u+s,v+.004,u+s+.012,v+1/6-.004),1)                          # a slice of the same art down the spine
    me=bpy.data.meshes.new('case'); me.from_pydata(vs,[],fs); me.materials.append(M[pl]); me.materials.append(M['paper']); me.polygons.foreach_set('material_index',mi); l=me.uv_layers.new(); l.data.foreach_set('uv',[c for f in uvs for q in f for c in q]); return me
SHELL=['plastic','plastic','bluep','plastic','plastic','whitep']; CASES=[case_(k,SHELL[(k*5+k//10)%6]) for k in range(60)]
def put(k,loc,rot): return obj(CASES[k%60],loc,rot)
inst=lambda me,loc,rot=(0,0,0): obj(me,loc,rot)
for a in((-X-.1,-X,Y0,Y1,Z0,Z1,'plaster'),(X,X+.1,Y0,Y1,Z0,Z1,'plaster'),(-X,X,Y0,Y1,Z1,Z1+.1,'plaster'),(-X,X,Y0,Y1,Z0-.1,Z0,'boards')): box(*a)
for x0,x1 in((-X,-.72),(.72,X)): box(x0,x1,Y0-.02,Y0,Z0,Z1,'plaster')
# the two long walls. Each bay is a metre: two rows facing out at eye level, the rest by their spines.
D,ROW=.21,.262; rows=[Z0+.16+i*ROW for i in range(9)]; bays=[Y0+.5+i*1.0 for i in range(7)]
tagm=bmesh_('tag',(.036,.0012,.020),M['tag']); inkm=bmesh_('ink',(.022,.0014,.004),M['ink'])
for sd in(-1,1):
    rz=-sd*math.pi/2; xf=sd*(X-D)                                                           # xf: the front edge of the shelves
    box(sd*(X-.02),sd*X,Y0+.4,bays[-1]+1.02,Z0,rows[-1]+.25,'oak') if sd>0 else box(-X,-X+.02,Y0+.4,bays[-1]+1.02,Z0,rows[-1]+.25,'oak')
    for y in bays+[bays[-1]+1.0]: a=sorted((sd*X,xf)); box(a[0],a[1],y-.012,y+.012,Z0,rows[-1]+.25,'frame',.002)
    a=sorted((sd*X,xf-sd*.03)); box(a[0],a[1],bays[0]-.012,bays[-1]+1.012,rows[-1]+.25,rows[-1]+.29,'oak',.003); box(*sorted((xf-sd*.012,xf-sd*.030)),bays[0],bays[-1]+1.0,rows[-1]+.243,rows[-1]+.249,'lit')
    for bi,y in enumerate(bays):
        for r,z in enumerate(rows):
            a=sorted((sd*X,xf)); box(a[0],a[1],y+.012,y+.988,z-.018,z,'oak',.002)
            if r in(4,5,6) or (r==2 and bi%3==1):
                n=6; first=R.randrange(60)
                for i in range(n):
                    if R.random()<.04: continue
                    yy=y+.10+i*.160; k=R.randrange(60)
                    for dd in range(R.randint(1,3)): put(k,(xf+sd*(.034+dd*.0162),yy,z+.001+CH/2),(-.10,0,rz+R.uniform(-.02,.02)))
                    if i%2==0: inst(tagm,(xf-sd*.0012,yy,z-.009),(0,0,rz)); inst(inkm,(xf-sd*.0016,yy-.002,z-.009),(0,0,rz))
            else:
                yy=y+.024; run=0; k=0
                while yy<y+.972:
                    if run<=0: run=R.randint(1,4); k=R.randrange(60)
                    if R.random()<.012: yy+=R.uniform(.02,.09)
                    put(k,(xf+sd*(CW/2+.012+R.uniform(0,.006)),yy,z+.001+CH/2),(R.choice([0,0,0,0,0,.03]),0,math.pi if sd<0 else 0)); yy+=CD+.0010; run-=1
# two browsing tables with rows of cases to flick through
for sd in(-1,1):
    for y0 in(1.55,3.05):
        xc=sd*1.12; w,l=.62,1.15; h=Z0+.80; box(xc-w/2,xc+w/2,y0,y0+l,h-.05,h-.028,'oak',.003)
        for a,b in((-1,0),(1,0),(-1,1),(1,1)): q=xc+a*(w/2-.03),y0+.03+b*(l-.06); box(q[0]-.018,q[0]+.018,q[1]-.018,q[1]+.018,Z0,h-.05,'frame',.002)
        for a in(-1,1): box(xc+a*w/2-.009,xc+a*w/2+.009,y0,y0+l,h-.05,h+.085,'oak',.002)
        for b in(0,1): box(xc-w/2,xc+w/2,y0+b*l-.009,y0+b*l+.009,h-.05,h+.085,'oakx',.002)
        for c in range(4):
            x=xc-w/2+.080+c*.153; y=y0+.05
            if c: box(x-.0785,x-.0745,y0,y0+l,h-.028,h+.07,'oak')
            while y<y0+l-.06: k=R.randrange(60); put(k,(x,y,h-.026+CH/2),(-.30+R.uniform(-.05,.05),0,R.uniform(-.02,.02))); y+=R.choice([.021,.021,.023,.028])
        box(xc-w/2,xc+w/2,y0+.05,y0+l-.05,Z0+.14,Z0+.165,'oak',.003)
        for c in range(3): 
            for q in range(R.randint(4,9)): put(R.randrange(60),(xc-.19+c*.19,y0+.35+R.uniform(-.01,.01),Z0+.173+q*.0150),(-math.pi/2,0,R.uniform(-.06,.06))); put(R.randrange(60),(xc-.19+c*.19,y0+.75+R.uniform(-.01,.01),Z0+.173+q*.0150),(-math.pi/2,0,R.uniform(-.06,.06)))
# ---------- a game pad, a console and a television of nobody's brand
def merged(parts,vox,smooth):
    bm=bmesh.new()
    for (c,s,rt) in parts:
        t=bmesh.new(); bmesh.ops.create_uvsphere(t,u_segments=32,v_segments=20,radius=1); bmesh.ops.scale(t,vec=s,verts=t.verts); bmesh.ops.rotate(t,cent=(0,0,0),matrix=__import__('mathutils').Euler(rt).to_matrix(),verts=t.verts); bmesh.ops.translate(t,vec=c,verts=t.verts); me=bpy.data.meshes.new('t'); t.to_mesh(me); t.free(); bm.from_mesh(me)
    me=bpy.data.meshes.new('pad'); bm.to_mesh(me); bm.free(); o=bpy.data.objects.new('t',me); C.objects.link(o); m=o.modifiers.new('r','REMESH'); m.mode='VOXEL'; m.voxel_size=vox; s=o.modifiers.new('s','SMOOTH'); s.iterations=smooth; s.factor=.6; dg=bpy.context.evaluated_depsgraph_get(); r=bpy.data.meshes.new_from_object(o.evaluated_get(dg)); bpy.data.objects.remove(o); r.polygons.foreach_set('use_smooth',[True]*len(r.polygons)); return r
PAD=merged([((-.042,0,0),(.034,.030,.016),(0,0,.2)),((.042,0,0),(.034,.030,.016),(0,0,-.2)),((0,.006,0),(.050,.024,.014),(0,0,0)),((-.062,-.036,-.004),(.017,.040,.015),(0,0,-.35)),((.062,-.036,-.004),(.017,.040,.015),(0,0,.35))],.0016,9)
def small(me,p,loc,rot=(0,0,0)): o=obj(me,loc,rot); o.parent=p; return o
def cy(r,d,m,v=40,bev=.0008):
    bm=bmesh.new(); bmesh.ops.create_cone(bm,cap_ends=True,segments=v,radius1=r,radius2=r,depth=d); bmesh.ops.bevel(bm,geom=[e for e in bm.edges if abs(e.verts[0].co.z-e.verts[1].co.z)<1e-6],offset=bev,segments=3,affect='EDGES'); me=bpy.data.meshes.new('cy'); bm.to_mesh(me); bm.free(); me.materials.append(M[m]); return me
stick,cap_,well,dots_=cy(.0035,.012,'rubber'),cy(.0092,.0045,'rubber',48,.0014),cy(.0115,.002,'plastic'),[cy(.0044,.005,d) for d in('dotg','dotr','dotb','doty')]; cr1,cr2=bmesh_('d',(.021,.0068,.005),M['rubber'],.001),bmesh_('d',(.0068,.021,.005),M['rubber'],.001)
def pad(loc,rot,m,s=1.):
    e=bpy.data.objects.new('pad',None); C.objects.link(e); e.location=loc; e.rotation_euler=rot; e.scale=(s,)*3; b=PAD.copy(); b.materials.clear(); b.materials.append(M[m]); small(b,e,(0,0,0))
    for x,y in((-.050,.008),(.026,-.012)): small(well,e,(x,y,.0148)); small(stick,e,(x,y,.019)); small(cap_,e,(x,y,.0255))
    small(cr1,e,(-.026,-.012,.0155)); small(cr2,e,(-.026,-.012,.0155)); [small(d,e,(.050+.0105*a,.008+.0105*b,.0165)) for d,(a,b) in zip(dots_,((0,-1),(1,0),(-1,0),(0,1)))]; [small(bmesh_('s',(.008,.004,.003),M['rubber'],.0008),e,(a*.012,.014,.0145)) for a in(-1,1)]; return e
def console(x,y,z,rot,m,up=False):
    e=bpy.data.objects.new('con',None); C.objects.link(e); e.location=(x,y,z); e.rotation_euler=rot; small(bmesh_('b',(.30,.24,.030),M[m],.007),e,(0,0,.015)); small(bmesh_('b',(.296,.236,.012),M['plastic'],.001),e,(0,0,.034)); small(bmesh_('b',(.30,.24,.024),M[m],.007),e,(0,0,.050)); small(bmesh_('l',(.11,.002,.0022),M['led']),e,(-.06,-.1185,.034)); small(bmesh_('l',(.13,.002,.004),M['ink']),e,(.05,-.121,.052)); return e
# ---------- the counter: oak, a glass front with consoles inside, a glass top
CX=1.35; box(-CX,CX,CY-.33,CY+.33,Z0,Z0+.38,'oakx',.004); box(-CX,CX,CY+.29,CY+.33,Z0+.38,CT-.02,'oakx'); box(-CX,CX,CY-.325,CY+.29,Z0+.38,Z0+.392,'oakx'); gm=bpy.data.meshes.new('pane'); gm.from_pydata([(-CX,CY-.324,Z0+.392),(CX,CY-.324,Z0+.392),(CX,CY-.324,CT-.020),(-CX,CY-.324,CT-.020)],[],[(0,1,2,3)]); gm.materials.append(M['glass']); obj(gm)  # one sheet: a solid pane turns black at steep angles
for x in(-CX,-CX/3,CX/3,CX): box(x-.009,x+.009,CY-.335,CY-.317,Z0+.38,CT-.02,'frame')
for x in(-CX,CX): box(x-.012,x+.012,CY-.33,CY+.33,Z0+.38,CT-.02,'oak')
box(-CX-.02,CX+.02,CY-.35,CY+.35,CT-.022,CT,'oakx',.004); box(-CX,CX,CY-.312,CY-.300,CT-.030,CT-.024,'lit')
zb=Z0+.392
console(-.92,CY-.08,zb,(0,0,.25),'whitep'); pad((-.62,CY-.17,zb+.016),(0,0,-.3),'whitep'); console(.02,CY-.05,zb,(0,0,-.15),'plastic'); pad((.30,CY-.17,zb+.016),(0,0,.4),'bluep'); pad((-.24,CY-.18,zb+.016),(0,0,.1),'dotr'); console(.92,CY-.08,zb,(0,0,-.2),'plastic'); pad((.62,CY-.18,zb+.016),(0,0,.2),'plastic')
# on it: the open case and its disc, a stack, a till, a paper bag
def stack(x,y,n,s): 
    for q in range(n): put(s+q*7,(x+R.uniform(-.004,.004),y+R.uniform(-.004,.004),CT+.0078+q*.0151),(-math.pi/2,0,R.uniform(-.08,.08)+.25))
stack(-.40,CY+.06,7,3); stack(-.62,CY+.10,4,24); pad((.40,CY-.02,CT+.017),(0,0,-.35),'plastic'); 
for i,k in enumerate((13,45,28)): put(k,(-.98+i*.155,CY+.02+.02*i,CT+.086),(-.16,0,.12))
e=bpy.data.objects.new('till',None); C.objects.link(e); e.location=(.86,CY+.05,CT); e.rotation_euler=(0,0,-.35); small(bmesh_('b',(.20,.16,.012),M['frame'],.003),e,(0,0,.006)); small(bmesh_('b',(.03,.03,.14),M['frame'],.003),e,(0,.03,.08)); small(bmesh_('b',(.30,.012,.20),M['plastic'],.004),e,(0,-.005,.20),(-.30,0,0))
scr=bpy.data.meshes.new('q'); scr.from_pydata([(-.138,-.0066,-.088),(.138,-.0066,-.088),(.138,-.0066,.088),(-.138,-.0066,.088)],[],[(0,1,2,3)]); scr.materials.append(mat('till',(.10,.14,.19),.1,emit=1.2)); small(scr,e,(0,-.005,.20),(-.30,0,0))
for j in range(4):
    for i in range(3): small(bmesh_('k',(.080,.001,.034),mat('key',((.75,.30,.10) if (i,j)==(2,0) else (.30,.36,.42)),.3,emit=1.4),0),e,(-.090+i*.090,-.0050-.0060+(-.063+j*.042)*math.sin(.30)*-1*-1-.0025,.20+(-.063+j*.042)*math.cos(.30)),(-.30,0,0))
box(1.02,1.20,CY-.20,CY-.09,CT,CT+.25,'kraft',.004)
def markon(loc,rot,s,m,d=.0006): 
    cu=bpy.data.curves.new('mk','CURVE'); cu.dimensions='2D'; cu.fill_mode='BOTH'; cu.extrude=d; q=cu.splines.new('POLY'); kp=[(x*s,(y-.2)*s) for x,y in keyhole()]; q.points.add(len(kp)-1); q.use_cyclic_u=True; [setattr(p,'co',(x,y,0,1)) for p,(x,y) in zip(q.points,kp)]; cu.materials.append(M[m]); o=bpy.data.objects.new('mk',cu); o.location=loc; o.rotation_euler=rot; C.objects.link(o); return o
markon((1.11,CY-.2012,CT+.13),(math.pi/2,0,0),.040,'logo')
# ---------- behind the counter: the vault itself. A round steel door stands open on a long gallery of games.
VZ,VR=-.20,1.24; YB=Y1-.02; YE=19.6; tau=math.tau
def M3(o=(0,0,0),r=(0,0,0)):
    from mathutils import Euler,Matrix
    return Matrix.Translation(o)@Euler(r).to_matrix().to_4x4()
def lathe(pts,m,v=160,smooth=True):
    """Turned round the Y axis. pts: (radius, y)."""
    vs=[(r*math.cos(i*tau/v),y,r*math.sin(i*tau/v)) for r,y in pts for i in range(v)]; me=bpy.data.meshes.new('l'); me.from_pydata(vs,[],[(j*v+i,j*v+(i+1)%v,(j+1)*v+(i+1)%v,(j+1)*v+i) for j in range(len(pts)-1) for i in range(v)]); me.materials.append(M[m] if isinstance(m,str) else m); me.polygons.foreach_set('use_smooth',[smooth]*len(me.polygons))
    if smooth: me.set_sharp_from_angle(angle=math.radians(32))
    return me
M.update(chrome=mat('chrome',(.62,.63,.65),.13,metal=1,bump=9),brush=mat('brush',(.24,.25,.27),.25,metal=1,bump=5),gun=mat('gun',(.040,.043,.050),.34,metal=1,bump=8),brass=mat('brass',(.78,.49,.18),.20,metal=1,bump=9),velvet=mat('velvet',(.030,.006,.010),.95),walnut=wood('walnut',(.040,.018,.009),(.120,.058,.027),(3.2,30,30),.30),gloss=mat('gloss',(.008,.009,.012),.07,coat=1),amber=mat('amber',(1,.50,.15),emit=5),ice=mat('ice',(.30,.55,1),emit=5),rose=mat('rose',(1,.20,.42),emit=4.5))
def anneal(m):                                                                      # rings left by the lathe on the big steel faces
    n=m.node_tree.nodes; l=m.node_tree.links; p=next(x for x in n if x.type=='BSDF_PRINCIPLED'); p.inputs['Anisotropic'].default_value=.75; t=n.new('ShaderNodeTangent'); t.direction_type='RADIAL'; t.axis='Y'; l.new(t.outputs[0],p.inputs['Tangent'])
anneal(M['brush'])
# the wall: walnut panels in brass, with the round opening cut through
def cut(name,x0,x1,z0,z1,y,ext,m,hole=None):
    lp=[[(x0,z0),(x1,z0),(x1,z1),(x0,z1)]]; 
    if hole: lp.append([(hole*math.cos(i*tau/160),VZ+hole*math.sin(i*tau/160)) for i in range(160)])
    return plate(name,lp,ext,.002,m,(0,y,0))
Z0B=VZ-VR-.26; cut('wall',-X,X,min(Z0,Z0B)-.05,Z1,Y1+.09,.07,M['walnut'],VR+.22)
for sd in(-1,1):
    for x0,x1 in((1.70,2.05),(2.08,2.43)):
        for z0,z1 in((Z0+.12,-.52),(-.49,.55),(.58,Z1-.10)): cx=sd*(x0+x1)/2; cz=(z0+z1)/2; plate('fr',[[(cx-(x1-x0)/2,z0),(cx+(x1-x0)/2,z0),(cx+(x1-x0)/2,z1),(cx-(x1-x0)/2,z1)],[(cx-(x1-x0)/2+.010,z0+.010),(cx+(x1-x0)/2-.010,z0+.010),(cx+(x1-x0)/2-.010,z1-.010),(cx-(x1-x0)/2+.010,z1-.010)]],.006,.002,M['brass'],(0,Y1+.016,0))
# the frame: stepped steel, a bright bevel, forty-eight bolts, a line of light
obj(lathe([(VR+.36,Y1+.03),(VR+.36,Y1-.06),(VR+.33,Y1-.09),(VR+.20,Y1-.09),(VR+.185,Y1-.075),(VR+.17,Y1-.075),(VR+.155,Y1-.11),(VR+.03,Y1-.11),(VR,Y1-.08),(VR,Y1+.10),(VR-.05,Y1+.13),(VR-.05,Y1+.26),(VR-.10,Y1+.29),(VR-.10,Y1+.50)],'brush',256),(0,0,VZ)); obj(lathe([(VR+.178,Y1-.076),(VR+.178,Y1-.080),(VR+.171,Y1-.080),(VR+.171,Y1-.076)],'amber',256),(0,0,VZ))
bolt=lathe([(0,-.022),(.017,-.022),(.021,-.017),(.021,0),(.030,.001),(.030,.006)],'chrome',6,False)
for i in range(48): a=(i+.5)*tau/48; obj(bolt,((VR+.265)*math.cos(a),Y1-.092,VZ+(VR+.265)*math.sin(a)),(0,-a,0))
for i in range(120):
    a=i*tau/120; L_=.05 if i%10==0 else .026; o=bmesh_('tk',(L_,.002,.004),M['brass']); obj(o,((VR+.145-L_/2)*math.cos(a),Y1-.111,VZ+(VR+.145-L_/2)*math.sin(a)),(0,-a,0))
# the door: swung wide on its hinge at the left, inner face to the room, every bolt and wheel showing
hinge=bpy.data.objects.new('hinge',None); C.objects.link(hinge); hinge.location=(-(VR+.30),Y1-.16,VZ); hinge.rotation_euler=(0,0,math.radians(-103)); DR=VR+.10
def on(me,loc,rot=(0,0,0)): o=obj(me,(loc[0]+VR+.30,loc[1],loc[2]),rot); o.parent=hinge; return o
on(lathe([(0,-.05),(DR-.04,-.05),(DR,-.02),(DR,.10),(DR-.03,.13),(DR-.03,.20),(DR-.07,.23),(DR-.07,.30),(DR-.10,.325),(DR-.22,.325),(DR-.235,.31),(DR-.25,.31),(DR-.265,.29),(0,.29)],'brush',256),(0,0,0)); on(lathe([(DR-.241,.312),(DR-.241,.316),(DR-.249,.316),(DR-.249,.312)],'amber',200),(0,0,0)); on(lathe([(.86,.292),(.86,.300),(.84,.304),(.0,.304)],'gun',200),(0,0,0))
WH=[]
def toothed(r,n,h,m,hole,sp=5):
    d=tau*r/n*.5; pr=[]
    for i in range(n):
        a=i*tau/n
        for q,rr in((-.25,r-d),(-.13,r+d*.5),(.13,r+d*.5),(.25,r-d)): pr.append((rr*math.cos(a+q*tau/n),rr*math.sin(a+q*tau/n)))
    lp=[pr,[(hole*math.cos(i*tau/32),hole*math.sin(i*tau/32)) for i in range(32)]]; ri=r-d*3; rh=hole*2.1
    if ri-rh>.03:
        for i in range(sp): lp.append([((ri+rh)/2*math.cos((i+.5)*tau/sp)+(ri-rh)*.40*math.cos(q*tau/24),(ri+rh)/2*math.sin((i+.5)*tau/sp)+(ri-rh)*.40*math.sin(q*tau/24)) for q in range(24)])
    o=plate('g',lp,h/2,.0015,M[m],(0,0,0)); return o
for x,z,r,n,m,k in((0,0,.30,60,'brass',0),(.405,.0,.105,21,'chrome',1),(-.405,0,.105,21,'chrome',1),(0,.405,.105,21,'chrome',1),(0,-.405,.105,21,'chrome',1),(.33,.33,.16,32,'gun',1),(-.33,-.33,.16,32,'gun',1)): o=toothed(r,n,.034,m,.022 if r<.2 else .05,6); o.location=(x+VR+.30,.330,z); o.parent=hinge; WH.append((o,n,-1 if k else 1)); on(lathe([(0,.375),(.018,.372),(.022,.36),(.022,.30)],'chrome',24),(x,0,z))
for i in range(24):                                                                 # the bars that hold it shut
    a=(i+.5)*tau/24; c,s=math.cos(a),math.sin(a); b=bmesh.new(); bmesh.ops.create_cone(b,cap_ends=True,segments=24,radius1=.030,radius2=.030,depth=.40); me=bpy.data.meshes.new('bar'); b.to_mesh(me); b.free(); me.materials.append(M['chrome']); me.shade_smooth(); me.set_sharp_from_angle(angle=.6); on(me,((DR-.17)*c,.345,(DR-.17)*s),(0,math.pi/2-a,0)); on(bmesh_('cl',(.07,.05,.10),M['brass'],.006),((DR-.30)*c,.335,(DR-.30)*s),(0,-a,0)); on(bmesh_('rod',(DR-.30-.52,.014,.018),M['chrome'],.003),(((DR-.30)+.52)/2*c,.322,((DR-.30)+.52)/2*s),(0,-a,0))
for r in(.52,.545): on(lathe([(r-.006,.304),(r-.006,.318),(r+.006,.318),(r+.006,.304)],'brass',160),(0,0,0))
for z in(-.62,.62): obj(bmesh_('hg',(.17,.20,.30),M['gun'],.02),(-(VR+.33),Y1-.14,VZ+z)); b=bmesh.new(); bmesh.ops.create_cone(b,cap_ends=True,segments=40,radius1=.055,radius2=.055,depth=.44); me=bpy.data.meshes.new('pin'); b.to_mesh(me); b.free(); me.materials.append(M['chrome']); me.shade_smooth(); me.set_sharp_from_angle(angle=.6); obj(me,(-(VR+.30),Y1-.20,VZ+z))
# the gallery: steel ribs with light behind them, and games standing in lit niches down both sides
GX=1.52; ZF,ZC=VZ-VR+.13,1.55; box(-GX-.5,GX+.5,Y1+.3,YE+.6,ZF-.05,ZF,'gloss'); box(-GX-.5,GX+.5,Y1+.3,YE+.6,ZC,ZC+.05,'gun')
for sd in(-1,1): box(*sorted((sd*(GX+.36),sd*(GX+.40))),Y1+.2,YE+.6,ZF,ZC,'walnut'); box(*sorted((sd*.40,sd*.412)),Y1+.35,YE,ZF,ZF+.004,'brass'); box(*sorted((sd*(GX-.012),sd*(GX+.02))),Y1+.4,YE,ZF+.02,ZF+.034,'amber')
box(-.40,.40,Y1+.35,YE,ZF,ZF+.012,'velvet')
PITCH=1.30; RIB=[Y1+.62+i*PITCH for i in range(9)]; PUL=[]
def arch(y,w,m,g=0,t=.12):
    """A rib that follows the walls and bends over into the roof."""
    pr=lambda k:[(-GX+k,ZF),(-GX+k,.80)]+[(-(GX-k)*math.cos(a),.80+(.66-k)*math.sin(a)) for a in [i*math.pi/40 for i in range(1,40)]]+[(GX-k,.80),(GX-k,ZF)]
    a,b=pr(0),pr(t); return plate('rib',[a+b[::-1]],w/2,.006 if not g else 0,M[m] if isinstance(m,str) else m,(0,y,0))
for i,y in enumerate(RIB):
    arch(y,.16,'gun'); arch(y-.083,.010,'brass',t=.13)
    m=mat('pul%d'%i,(1,.52,.18) if i%2 else (.36,.58,1),emit=5); arch(y+.095,.018,m,1,.135); PUL.append(next(x for x in m.node_tree.nodes if x.type=='BSDF_PRINCIPLED').inputs['Emission Strength'])
    for sd in(-1,1): [obj(bolt,(sd*(GX-.06),y-.088,ZF+.2+j*.26),(0,0,0)) for j in range(7)]
AC=[]
def arcade(x,y,rz,k,trim,g):
    """An upright cabinet nobody has made: screen, marquee, stick, buttons, coin door."""
    e=bpy.data.objects.new('arc',None); C.objects.link(e); e.location=(x,y,ZF); e.rotation_euler=(0,0,rz); W_=.62; side=[(-.36,0),(.30,0),(.30,.10),(.34,.86),(.44,.94),(.42,1.02),(.20,1.10),(.10,1.62),(.30,1.68),(.30,1.86),(-.10,1.92),(-.36,1.70)]
    for s_ in(-1,1):
        o=plate('sd',[[(-a,b) for a,b in side]],.012,.004,M['gloss'],(s_*W_/2,0,0)); o.rotation_euler=(math.pi/2,0,math.pi/2); o.parent=e; o=plate('tr',[[(-a*1.012,b*1.004) for a,b in side],[(-a*.965,b*.985+.012) for a,b in side]],.0135,0,M[trim],(s_*W_/2,0,0)); o.rotation_euler=(math.pi/2,0,math.pi/2); o.parent=e
    small(bmesh_('bd',(W_-.03,.62,.88),M['gun'],.004),e,(0,.03,.45)); small(bmesh_('bk',(W_-.03,.30,1.75),M['gun']),e,(0,.21,.92)); small(bmesh_('cp',(W_-.03,.30,.03),M['gloss'],.006),e,(0,-.28,1.0),(math.radians(16),0,0)); small(cy(.010,.09,'chrome' if False else 'metal'),e,(-.14,-.30,1.05),(.28,0,0)); small(cy(.020,.036,'dotr',32,.012),e,(-.14,-.315,1.10)); [small(cy(.013,.02,d,24),e,(.03+.05*j+(.0),-.27-.035*(j%2),1.03),(.28,0,0)) for j,d in enumerate(('doty','dotg','dotb','dotr'))]
    scr=bpy.data.meshes.new('as'); w,h=.235,.20; t=.19; scr.from_pydata([(-w,-.182,1.12),(w,-.182,1.12),(w,-.182+t*.55,1.12+2*h),(-w,-.182+t*.55,1.12+2*h)],[],[(0,1,2,3)]); u,v=cell(k); l_=scr.uv_layers.new(); l_.data.foreach_set('uv',[u+.004,v+.030,u+.096,v+.030,u+.096,v+.030+.075,u+.004,v+.030+.075]); sm=printed('ac%d'%k,2.4,.4); scr.materials.append(sm); small(scr,e,(0,0,0)); small(bmesh_('bz',(W_-.03,.02,.60),M['gloss']),e,(0,-.115,1.33),(math.radians(-15),0,0))
    mq=bpy.data.meshes.new('mq'); mq.from_pydata([(-W_/2+.02,-.306,1.69),(W_/2-.02,-.306,1.69),(W_/2-.02,-.306,1.85),(-W_/2+.02,-.306,1.85)],[],[(0,1,2,3)]); l_=mq.uv_layers.new(); l_.data.foreach_set('uv',[u+.006,v+.055,u+.094,v+.055,u+.094,v+.055+.0137,u+.006,v+.055+.0137]); mq.materials.append(sm); small(mq,e,(0,0,0)); small(bmesh_('mt',(W_-.02,.02,.012),M[g]),e,(0,-.30,1.675)); small(bmesh_('cd',(.24,.012,.28),M['metal'],.004),e,(0,-.285,.42)); [small(bmesh_('sl',(.05,.006,.07),M['amber']),e,(a,-.293,.46)) for a in(-.05,.05)]; AC.append((next(x for x in sm.node_tree.nodes if x.type=='BSDF_PRINCIPLED').inputs['Emission Strength'],k))
for b in range(8):
    y0,y1=RIB[b]+.10,RIB[b+1]-.08; ym=(y0+y1)/2
    for sd in(-1,1):
        cab=(b in(1,3,5)) if sd>0 else (b in(2,4,6)); rz=-sd*math.pi/2
        if cab: arcade(sd*(GX-.16),ym-.02,rz+sd*.62,(7,17,37,8,38,3)[b-1],'brass' if b%2 else 'chrome',('rose','ice','amber')[b%3]); area_=None; continue
        for r in range(6):
            z=ZF+.16+r*.335; xw=sd*(GX+.20); box(*sorted((sd*(GX-.02),sd*(GX+.36))),y0,y1,z-.020,z,'walnut',.003); box(*sorted((sd*(GX-.022),sd*(GX-.012))),y0,y1,z-.016,z-.006,'brass'); box(*sorted((sd*(GX+.02),sd*(GX+.03))),y0+.02,y1-.02,z+.300,z+.306,'lit')
            nn=6; big=(r+b)%3==0
            if r==2 and b%2==0: console(sd*(GX+.16),ym+.18,z,(0,0,rz+.3),'whitep' if b%4 else 'plastic'); pad((sd*(GX+.09),ym-.22,z+.016),(0,0,rz-.4),('bluep','dotr','whitep')[b%3]); continue
            for i in range(nn):
                if R.random()<.05: continue
                k=(b*17+r*23+i*7+(sd>0)*31)%60; yy=y0+.10+i*(y1-y0-.2)/(nn-1)
                for d in range(R.randint(1,3)): put(k,(sd*(GX+.12+d*.0162),yy,z+.001+CH/2),(-.10,0,rz+R.uniform(-.05,.05)))
# at the far end, the mark itself, open on the galaxy
kh=lambda k,s=.92: [(x*s*k,(y-.2)*s*k+.02) for x,y in keyhole()]
plate('end',[[(-2.2,-1.8),(2.2,-1.8),(2.2,2.0),(-2.2,2.0)],kh(1)],.10,.004,M['walnut'],(0,YE,0)); plate('er',[kh(1.10),kh(1.0)],.13,.006,M['brass'],(0,YE,0)); plate('el',[kh(1.135),kh(1.115)],.105,0,M['amber'],(0,YE-.002,0))
gx=bpy.data.materials.new('gx'); gx.use_nodes=True; n=gx.node_tree.nodes; l=gx.node_tree.links; n.clear(); t=n.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(HERE+'/galaxy.webp'); e=n.new('ShaderNodeEmission'); e.inputs[1].default_value=1.9; o=n.new('ShaderNodeOutputMaterial'); l.new(t.outputs[0],e.inputs[0]); l.new(e.outputs[0],o.inputs[0]); me=bpy.data.meshes.new('gx'); me.from_pydata([(-2.6,YE+2,-2.6),(2.6,YE+2,-2.6),(2.6,YE+2,2.6),(-2.6,YE+2,2.6)],[],[(0,1,2,3)]); q=me.uv_layers.new(); q.data.foreach_set('uv',[0,0,1,0,1,1,0,1]); me.materials.append(gx); obj(me)
fn=bpy.data.fonts.load(os.path.join(HERE,'sign.ttf')); tx=bpy.data.curves.new('sign','FONT'); tx.body='PlayVault'; tx.font=fn; tx.size=.25; tx.extrude=.012; tx.bevel_depth=.0015; tx.materials.append(M['signw']); o=bpy.data.objects.new('sign',tx); o.location=(-.42,Y1-.02,1.455); o.rotation_euler=(math.pi/2,0,0); C.objects.link(o); markon((-.56,Y1-.02,1.545),(math.pi/2,0,0),.072,'signo',.012)
# ---------- light: black track, small heads, one warm pendant row over the counter
for x in(-1.35,1.35):
    box(x-.016,x+.016,Y0+.3,Y1-.8,Z1-.06,Z1-.035,'frame')
    for i in range(6):
        y=Y0+.95+i*1.05; tgt=Vector(((X-.12)*(1 if x>0 else -1),y+.1,-.25)); p0=Vector((x,y,Z1-.17)); d=(tgt-p0).normalized(); rq=d.to_track_quat('-Z','Y'); h=obj(cy(.038,.12,'frame',40,.004),p0); h.rotation_mode='QUATERNION'; h.rotation_quaternion=rq; f=obj(cy(.030,.002,'lit',32,.0004),p0+d*.0605); f.rotation_mode='QUATERNION'; f.rotation_quaternion=rq; box(x-.006,x+.006,y-.006,y+.006,Z1-.12,Z1-.05,'frame')
        q=bpy.data.lights.new('sp','SPOT'); q.energy=80; q.color=(1,.88,.73); q.spot_size=math.radians(96); q.spot_blend=.9; q.shadow_soft_size=.03; o=bpy.data.objects.new('sp',q); o.location=p0+d*.07; o.rotation_mode='QUATERNION'; o.rotation_quaternion=rq; C.objects.link(o)
for x in(-1.02,1.02):
    z=.50; box(x-.002,x+.002,CY-.002,CY+.002,z+.10,Z1,'rubber'); bm=bmesh.new(); bmesh.ops.create_cone(bm,cap_ends=False,segments=64,radius1=.13,radius2=.028,depth=.12); me=bpy.data.meshes.new('sh'); bm.to_mesh(me); bm.free(); me.materials.append(M['frame']); [setattr(f,'use_smooth',True) for f in me.polygons]; obj(me,(x,CY,z+.05)); obj(cy(.034,.03,'lit',32,.012),(x,CY,z+.015)); q=bpy.data.lights.new('pe','SPOT'); q.energy=34; q.color=(1,.80,.56); q.spot_size=math.radians(120); q.spot_blend=.6; q.shadow_soft_size=.035; o=bpy.data.objects.new('pe',q); o.location=(x,CY,z-.01); C.objects.link(o)
# ---------- the disc over its open case
disc=bpy.data.materials.new('disc'); disc.use_nodes=True; n=disc.node_tree.nodes; l=disc.node_tree.links; p=next(x for x in n if x.type=='BSDF_PRINCIPLED'); tc=n.new('ShaderNodeTexCoord'); sx=n.new('ShaderNodeSeparateXYZ'); l.new(tc.outputs['Object'],sx.inputs[0]); at=n.new('ShaderNodeMath'); at.operation='ARCTAN2'; l.new(sx.outputs[1],at.inputs[0]); l.new(sx.outputs[0],at.inputs[1])
lw=n.new('ShaderNodeLayerWeight'); lw.inputs[0].default_value=.5; ml=n.new('ShaderNodeMath'); ml.operation='MULTIPLY_ADD'; ml.inputs[1].default_value=2/math.pi/2; l.new(at.outputs[0],ml.inputs[0]); l.new(lw.outputs[1],ml.inputs[2]); fr=n.new('ShaderNodeMath'); fr.operation='PINGPONG'; fr.inputs[1].default_value=.5; l.new(ml.outputs[0],fr.inputs[0])
rp=n.new('ShaderNodeValToRGB'); el=rp.color_ramp.elements; el[0].color=(.42,.46,.52,1); el[1].position=.5; el[1].color=(.75,.36,.16,1)
for q,c in((.12,(.20,.42,.75)),(.24,(.22,.66,.58)),(.36,(.72,.68,.30))): z=el.new(q); z.color=(*c,1)
l.new(fr.outputs[0],rp.inputs[0]); l.new(rp.outputs[0],p.inputs['Base Color']); p.inputs['Metallic'].default_value=1; p.inputs['Roughness'].default_value=.17; p.inputs['Anisotropic'].default_value=.8
ln=n.new('ShaderNodeVectorMath'); ln.operation='LENGTH'; l.new(tc.outputs['Object'],ln.inputs[0])
def rings(f,amp):
    a=n.new('ShaderNodeMath'); a.operation='MULTIPLY'; a.inputs[1].default_value=f; l.new(ln.outputs['Value'],a.inputs[0]); t=n.new('ShaderNodeTexNoise'); t.noise_dimensions='1D'; t.inputs['Scale'].default_value=1; t.inputs['Detail'].default_value=3; l.new(a.outputs[0],t.inputs['W']); r=n.new('ShaderNodeMapRange'); r.inputs['From Min'].default_value=.3; r.inputs['From Max'].default_value=.7; r.inputs['To Min'].default_value=1-amp; r.inputs['To Max'].default_value=1+amp; l.new(t.outputs[0],r.inputs['Value']); return r.outputs[0]
mm=n.new('ShaderNodeMath'); mm.operation='MULTIPLY'; l.new(rings(420,.07),mm.inputs[0]); l.new(rings(46,.035),mm.inputs[1])
vm=n.new('ShaderNodeVectorMath'); vm.operation='SCALE'; l.new(rp.outputs[0],vm.inputs[0]); l.new(mm.outputs[0],vm.inputs['Scale']); l.new(vm.outputs[0],p.inputs['Base Color'])
rr=n.new('ShaderNodeMath'); rr.operation='MULTIPLY'; rr.inputs[1].default_value=.17; l.new(mm.outputs[0],rr.inputs[0]); l.new(rr.outputs[0],p.inputs['Roughness']); tg=n.new('ShaderNodeTangent'); tg.direction_type='RADIAL'; tg.axis='Z'; l.new(tg.outputs[0],p.inputs['Tangent'])
def circ(r,n=128): return [(r*math.cos(i*math.tau/n),r*math.sin(i*math.tau/n)) for i in range(n)]
DX,DY,DZ=0,CY-.10,CT+.092
spin=bpy.data.objects.new('spin',None); C.objects.link(spin); dc=plate('disc',[circ(.50),circ(.062)],.004,.002,disc,(0,0,0)); dc.rotation_euler=(0,0,0); dc.parent=spin; spin.scale=(.12,)*3
hub=plate('hub',[circ(.17),circ(.063)],.0055,.001,M['inner'],(0,0,0)); hub.rotation_euler=(0,0,0); hub.parent=spin
for r0,r1,m_ in((.492,.496,M['steel']),(.176,.182,M['steel']),(.148,.160,M['logo'])): q_=plate('band',[circ(r1),circ(r0)],.0062 if r1<.17 else .0048,.0004,m_,(0,0,0)); q_.rotation_euler=(0,0,0); q_.parent=spin
for i in range(40):
    if i%10<7: a=i*math.tau/40; o=obj(bmesh_('tick',(.004 if i%3 else .009,.012,.0136),SP[0],0),(.125*math.cos(a),.125*math.sin(a),0),(0,0,a+math.pi/2)); o.parent=spin
# the open case behind it, the disc in a small clear stand
for x,a in((-.071,.05),(.071,-.05)): obj(bmesh_('half',(.135,.171,.008),M['plastic'],.002),(x+.0,CY+.075,CT+.008),(0,a,0)); obj(bmesh_('in',(.124,.160,.002),M['inner'],.0006),(x,CY+.075,CT+.0125),(0,a,0))
obj(cy(.030,.006,'inner',64,.001),(DX,DY+.004,CT+.003)); obj(bmesh_('st',(.012,.010,.030),M['inner'],.001),(DX,DY+.012,CT+.018)); obj(bmesh_('st',(.030,.008,.010),M['inner'],.001),(DX,DY+.004,CT+.031))
def area(loc,rot,sx_,sy_,e,col):
    q=bpy.data.lights.new('a','AREA'); q.shape='RECTANGLE'; q.size=sx_; q.size_y=sy_; q.energy=e; q.color=col; o=bpy.data.objects.new('a',q); o.location=loc; o.rotation_euler=rot; C.objects.link(o); o.visible_camera=False; return q
[area((sd*1.12,2.85,Z1-.12),(0,0,0),.22,2.4,30,(1,.93,.84)) for sd in(-1,1)]; area((0,2.6,Z1-.05),(0,0,0),.6,4.5,14,(.80,.89,1)); area((0,CY-.05,CT-.035),(0,0,0),2.5,.30,9,(1,.92,.82)); area((0,CY-2.6,.9),(math.radians(62),0,0),2.6,.25,20,(.86,.92,1))
area((.30,CY-.42,CT+.34),(math.radians(52),0,math.radians(34)),.16,.05,1.1,(1,.93,.84))
area((0,Y1-.9,Z1-.1),(.55,0,0),3.4,.2,22,(1,.88,.72)); area((1.2,Y1-1.6,1.3),(math.radians(68),0,math.radians(50)),.9,.5,34,(.80,.88,1))
for i,y in enumerate(RIB[:-1]): area((0,y+PITCH/2,ZC-.06),(0,0,0),1.1,.35,15,(1,.80,.58) if i%2 else (.62,.76,1)); [area((sd*(GX-.35),y+PITCH/2,1.25),(0,sd*math.radians(58),0),.25,1.0,9,(1,.86,.68)) for sd in(-1,1)]
area((-.55,CY-.75,CT+.55),(math.radians(48),0,math.radians(-36)),.30,.10,9,(.90,.94,1))
# ---------- space outside: the logo hangs in the same stars as the galaxy, and they stream in through the keyhole
import numpy as np
w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; nt=w.node_tree; bg=next(x for x in nt.nodes if x.type=='BACKGROUND'); bg.inputs[0].default_value=(.55,.70,1,1); lp=nt.nodes.new('ShaderNodeLightPath'); mr=nt.nodes.new('ShaderNodeMapRange'); mr.inputs['To Min'].default_value=.05; mr.inputs['To Max'].default_value=0; nt.links.new(lp.outputs['Is Camera Ray'],mr.inputs['Value']); nt.links.new(mr.outputs[0],bg.inputs[1])
rng=np.random.default_rng(5); OV=np.array([(1,0,0),(-1,0,0),(0,1,0),(0,-1,0),(0,0,1),(0,0,-1)],float); OF=np.array([(0,2,4),(2,1,4),(1,3,4),(3,0,4),(2,0,5),(1,2,5),(3,1,5),(0,3,5)])
def dots(name,P,r,m):
    n=len(P); me=bpy.data.meshes.new(name); me.vertices.add(n*6); me.vertices.foreach_set('co',(P[:,None]+OV[None]*r[:,None,None]).ravel()); me.loops.add(n*24); me.loops.foreach_set('vertex_index',(OF[None]+np.arange(n)[:,None,None]*6).ravel()); me.polygons.add(n*8); me.polygons.foreach_set('loop_start',np.arange(n*8)*3); me.update(); me.materials.append(M[m]); o=obj(me); o.visible_diffuse=o.visible_shadow=False; return o
n_=2600; v=rng.normal(size=(n_,3)); v/=np.linalg.norm(v,axis=1)[:,None]; v[:,1]=np.abs(v[:,1]); far=dots('far',v*60,.018+.06*rng.random(n_)**9,'star')
# two arms round the tile, thinning outwards, each star at its own depth
n_=42000; r=2.5+5.2*rng.random(n_)**1.7; a=np.floor(rng.random(n_)*2)*math.pi-np.log(r)*2.3+rng.normal(0,.40,n_); P=np.stack([r*np.cos(a),rng.normal(0,.10,n_)*r**.7,r*np.sin(a)],1); sz=.0017+.0095*rng.random(n_)**9
hot=rng.random(n_)<.16*np.exp(-(r-2.5)*.8)+.03; arms=[dots('arm',P[~hot],sz[~hot],'star'),dots('arm2',P[hot],sz[hot],'ember')]
for o in arms: o.location=(0,.25,0)
def rim_(loc,a,b,e,col):
    q=bpy.data.lights.new('rim','AREA'); q.shape='RECTANGLE'; q.size=a; q.size_y=b; q.energy=e; q.color=col; o=bpy.data.objects.new('rim',q); o.location=loc; o.rotation_euler=(-Vector(loc)).to_track_quat('-Z','Y').to_euler(); o.visible_camera=False; C.objects.link(o)
rim_((-6,-1.2,4.5),.8,6,1100,(.72,.86,1)); rim_((6,-.6,1.5),.6,6,700,(.72,.86,1)); rim_((-2.5,-7,6),5,.7,160,(.86,.93,1))
cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); C.objects.link(co); S.camera=co; cam.clip_start=.01; cam.dof.use_dof=True; cam.sensor_fit='HORIZONTAL'
def path(keys,t):
    i=min(max(j for j in range(len(keys)) if keys[j][0]<=t+1e-9),len(keys)-2); t0,p1=keys[i]; t1,p2=keys[i+1]; k=(t-t0)/(t1-t0); p0=keys[i-1] if i else (t0-(t1-t0),tuple(2*a-b for a,b in zip(p1,p2))); p3=keys[i+2] if i+2<len(keys) else (t1+(t1-t0),p2); o=[]
    for a in range(len(p1)):
        m1=(p2[a]-p0[1][a])/(t1-p0[0])*(t1-t0); m2=(p3[1][a]-p1[a])/(p3[0]-t0)*(t1-t0); k2=k*k;k3=k2*k; o.append((2*k3-3*k2+1)*p1[a]+(k3-2*k2+k)*m1+(-2*k3+3*k2)*p2[a]+(k3-k2)*m2)
    return Vector(o)
tall=W<H; D0=-9.2 if not tall else -8.6
CAM=[(0,(1.7,D0,.9)),(.22,(.7,-4.0,.55)),(.40,(.03,-.55,.35)),(.50,(0,.75,.30)),(.74,(-.10,3.15,.12)),(1,(.20,CY-(.80 if not tall else .78),CT+(.300 if not tall else .26)))]
TGT=[(0,(0,0,0)),(.22,(0,.2,.2)),(.40,(0,2,.34)),(.50,(0,4,.26)),(.74,(.02,CY,-.02)),(1,(.075,CY-.06,CT+(.205 if not tall else .235)))]
def setf(i):
    t=min(1,i/(STORY-1)); w=(i-STORY)/LOOP; on_=max(0,w); p=path(CAM,t); q=path(TGT,t); co.location=p; co.rotation_euler=(q-p).to_track_quat('-Z','Y').to_euler(); cam.lens=(30-6*ss(.2,.5,t)+4*ss(.55,1,t))*(1.3 if tall else 1)
    cam.dof.focus_distance=max(.3,((Vector((0,.2,0)) if t<.38 else Vector((DX,DY,DZ)))-p).length); cam.dof.aperture_fstop=11+13*ss(.5,.8,t)
    for o in arms: o.rotation_euler=(math.radians(-9),0,0); o.rotation_euler.rotate_axis('Y',1.5*t); o.scale=(k_:=1-.45*ss(.0,.36,t),1,k_); o.hide_render=t>.46
    far.hide_render=t>.46; a=1-ss(.18,.37,t); mx.inputs[0].default_value=a; vo.hide_render=a<=0; S.view_settings.exposure=.45*ss(.35,.6,t)-.40*ss(.62,.95,t)
    spin.location=(DX,DY,DZ); spin.rotation_euler=(math.radians(80),math.radians(14-30*t),0); spin.rotation_euler.rotate_axis('Z',t*5+on_*math.pi)
    for k,p_ in enumerate(PUL): p_.default_value=3.2+5.5*max(0,math.cos(math.tau*(w-k/9)))**6
    for p_,k in AC: p_.default_value=2.3+.25*math.sin(math.tau*(3*w+k*.37))+.12*math.sin(math.tau*(11*w+k*.11))
    for o,n_,d_ in WH: o.rotation_euler=(math.pi/2,math.tau/n_*(5 if n_==60 else 5)*w*d_,0)
S.render.engine='CYCLES'; c=S.cycles; c.samples=SPP; c.use_adaptive_sampling=True; c.adaptive_threshold=.02; c.use_denoising=True; c.denoising_input_passes='RGB_ALBEDO_NORMAL'; c.denoising_prefilter='ACCURATE'; c.denoiser='OPENIMAGEDENOISE'; c.max_bounces=5; c.diffuse_bounces=3; c.glossy_bounces=3; c.sample_clamp_indirect=3; c.caustics_reflective=False; c.caustics_refractive=False; c.use_light_tree=True
S.render.use_persistent_data=True
if os.environ.get('CROP'): x0,x1,y0,y1=map(float,os.environ['CROP'].split(',')); S.render.use_border=S.render.use_crop_to_border=True; S.render.border_min_x,S.render.border_max_x,S.render.border_min_y,S.render.border_max_y=x0,x1,y0,y1
S.render.resolution_x=W; S.render.resolution_y=H; S.view_settings.view_transform='AgX'; S.view_settings.look='AgX - Medium High Contrast'; S.render.image_settings.file_format='PNG'
print('objects',len(bpy.data.objects),flush=True)
for i in (range(N) if FR==['all'] else map(int,FR)):
    setf(i); S.render.filepath=f'{OUT}/{i:04d}.png'; t0=time.time(); bpy.ops.render.render(write_still=True); print('FRAME',i,round(time.time()-t0,1),flush=True)
