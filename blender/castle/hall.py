# PAIOS: the observatory hall inside a castle. Bronze doors open on a planetarium the size of a house: one lamp in the middle for the coordinator, nine worlds
# for the other scheduled agents, 601 lamps in the vault for the runs so far with 47 of them bright (7.8% finished). Then one lever stops all ten.
# Sizes are metres. usage: python hall.py W H samples outdir frames...|all
from kit import *
R=random.Random(11); pi=math.pi; RUNS,DONE=601,47; MAPS=os.path.join(HERE,'maps'); T_=lambda x,y,z:A(Matrix.Translation((x,y,z))); Rz=lambda a:A(Matrix.Rotation(a,4,'Z')); Ry=lambda a:A(Matrix.Rotation(a,4,'Y')); Rx=lambda a:A(Matrix.Rotation(a,4,'X'))
def glow(name,col,e): m=mat(name,col,emit=e); return m,bsdf(m).inputs['Emission Strength']
RI=10.6; NB=12; BW=2*RI*math.tan(pi/NB); ZS=11.4; ZT=20.2; RO=2.7
bay=lambda k: frame((RI*math.cos(k*tau/NB-pi/2),RI*math.sin(k*tau/NB-pi/2),0),k*tau/NB-pi)          # -Y looks into the room; bay 0 holds the doors
# ---------- walls: books below, a gallery, then tall windows on the night
def strip(M,a,b,z0,z1,bw=.78,bh=.39,back=True,keep=None):
    if b-a<.05 or z1-z0<.05: return
    g=M@T_(a,0,0); blocks('stone',flat(g),b-a,z1,bw,bh,v0=z0,out=(.02,.055),gap=.007,keep=None if keep is None else (lambda u,v:keep(u+a,v)))
    if back: sheet('mortar',flat(g),b-a,z1,1,1,0,z0)
WW,WH_,WZ=2.75,6.9,4.5
def spandrel(M,c,sp,w,top,m='mortar',pw=1.):
    us=np.linspace(-w/2,w/2,41); z=sp+np.sqrt(np.maximum(0,(w)**2-(np.abs(us)+w/2)**2)); n=len(us); pile(m).add(tf(M,np.concatenate([np.stack([c+us,0*us+.01,z],1),np.stack([c+us,0*us+.01,0*us+top],1)])),[(i,i+1,n+i+1,n+i) for i in range(n-1)],.8)
def opening(M,c,z,w,h,top,shut=False):
    sp=z+h-w*.866; strip(M,-BW/2,c-w/2,3.9 if not shut else 0,top); strip(M,c+w/2,BW/2,3.9 if not shut else 0,top)
    if not shut: strip(M,c-w/2,c+w/2,3.9,z)
    spandrel(M,c,sp,w,top); strip(M,c-w/2,c+w/2,sp,top,.40,.26,False,lambda u,v:np.hypot(np.abs(u-c)+w/2,v-sp)>w*1.06)
def moulded(M,w,h,rings_,m='trim'):
    """Nested mouldings round a pointed opening: (outwards, towards the room, half width of the bead)."""
    o=A(lancet(w,h,22)); c=o.mean(0); n=len(o); nn=np.roll(o,-1,0)-np.roll(o,1,0); nn=np.stack([-nn[:,1],nn[:,0]],1); nn[0]=(-1,0); nn[-1]=(1,0); nn/=np.linalg.norm(nn,axis=1)[:,None]; nn*=np.sign((nn*(o-c)).sum(1))[:,None]
    for k,y,r in rings_:
        a=np.linspace(0,tau,11)[:-1]; v=np.concatenate([tf(M,np.stack([(o+nn*(k+r*math.cos(q)))[:,0],np.full(n,-y+r*math.sin(q)),(o+nn*(k+r*math.cos(q)))[:,1]],1)) for q in a]); f=[(q*n+i,q*n+i+1,((q+1)%10)*n+i+1,((q+1)%10)*n+i) for q in range(10) for i in range(n-1)]; pile(m).add(v,f,1.05)
def tracery(M,w,h):
    """Two lights under a wheel, all in stone bars, and leaded glass."""
    sp=h-w*.866; hw=w/2; s2=sp-.35
    for s in(-1,1): moulded(M@T_(s*w*.25,0,0),w*.5-.06,s2+w*.25,((0,-.04,.055),))
    cz=sp+w*.30; r=w*.235; a=np.arange(49)*tau/48
    for r_,b in((r,.06),(r*.30,.03)):
        for i in range(48): p=(r_*math.cos(a[i]+tau/96),r_*math.sin(a[i]+tau/96)); bx('trim',M@T_(p[0],.04,cz+p[1])@Ry(-a[i]-tau/96),(0,0,0),(b*1.7,.13,tau*r_/48*1.12),1.05)
    for i in range(8): q=i*tau/8; bx('trim',M@T_(r*.65*math.cos(q),.04,cz+r*.65*math.sin(q))@Ry(-q),(0,0,0),(r*.70,.08,.045),1.05)
    for i in range(1,int(sp/.42)): bx('lead',M,(0,.05,i*.42),(w,.018,.022),1.)
    for i in range(1,14): bx('lead',M,(-hw+i*w/14,.05,sp*.5),(.012,.014,sp),1.)
    o=lancet(w,h,22); m=len(o); pile('glass').add(tf(M,[(x,.06,z) for x,z in o]+[(0,.06,h*.45)]),[(i,i+1,m,m) for i in range(m-1)]+[(m-1,0,m,m)],1.)
SHELF=[]
for k in range(NB):
    M=bay(k)
    if k==0: opening(M,0,0,3.1,5.4,ZS+.6,True); moulded(M,3.1,5.4,((.10,.10,.13),(.36,.05,.10),(.58,.10,.12)))
    else: opening(M,0,WZ,WW,WH_,ZS+.6); moulded(M@T_(0,0,WZ),WW,WH_,((.02,.0,.09),(.19,.07,.10),(.40,.12,.09))); tracery(M@T_(0,.12,WZ),WW,WH_); bx('trim',M,(0,-.12,WZ-.12),(WW+1.1,.40,.22)); bx('trim',M,(0,.2,WZ-.02),(WW,.5,.06))
    if k: # books
        D=.42; x0,x1=-BW/2+.62,BW/2-.62; bx('oak',M,(0,.02,1.85),(x1-x0,.05,3.7),.5); nz=8; dz=3.35/nz
        for x in np.linspace(x0,x1,4): bx('oak',M,(x,-D/2,1.8),(.07,D+.05,3.6)); bx('oak',M,(x,-D-.03,1.8),(.13,.06,3.6)); 
        for z in range(nz+1): bx('oak',M,(0,-D/2,.12+z*dz),(x1-x0,D+.02,.045))
        bx('oak',M,(0,-D/2,.06),(x1-x0+.16,D+.12,.14)); bx('oak',M,(0,-D/2-.03,3.62),(x1-x0+.24,D+.22,.16)); bx('gold',M,(0,-D-.10,3.56),(x1-x0+.2,.02,.03))
        for z in range(nz):
            x=x0+.05
            while x<x1-.08:
                if R.random()<.05: x+=R.uniform(.05,.35); continue
                w=R.uniform(.024,.075); h=min(dz-.07,R.uniform(.23,.36)); d=R.uniform(.20,.29); 
                if any(abs(x+w/2-q)<.07 for q in np.linspace(x0,x1,4)): x+=.05; continue
                lean=R.uniform(.05,.16) if R.random()<.07 else 0; Q=M@T_(x+w/2,-d/2-.10-R.uniform(0,.03),.145+z*dz+h/2)@Ry(lean); m='book%d'%R.randrange(6); bx(m,Q,(0,0,0),(w*.94,d,h),R.uniform(.6,1.3))
                if R.random()<.75: [bx('gold',Q,(0,-d/2-.001,h*q),(w*.95,.002,.006)) for q in((-.36,.30,.36) if R.random()<.5 else (-.32,.32))]
                x+=w+.002+(lean*h*.8)
        # gallery over the shelves
    z=3.86 if k else 6.55
    if k:
        bx('oak',M,(0,-.55,z-.05),(BW*1.02,1.20,.10)); bx('trim',M,(0,-1.12,z-.06),(BW*.90,.10,.20))
        for i in range(6): x=(i+.5)*BW*.86/6-BW*.43; bx('trim',M,(x,-.62,z-.22),(.14,.95,.22),taper=1.)
        n=24; W_=BW*.86
        for i in range(n+1): x=-W_/2+i*W_/n; turned('iron',M@T_(x,-1.08,z),[(.011,0),(.011,.36),(.030,.42),(.011,.48),(.011,.94)] if i%4 else [(.035,0),(.030,.9),(.045,.94),(.05,1.0),(.0,1.1)],8)
        for zz,b in((.10,.018),(.95,.030)): bx('gold' if zz>.5 else 'iron',M,(0,-1.08,z+zz),(W_,b*1.6,b),1.)
        for i in range(n): x=-W_/2+(i+.5)*W_/n; Q=M@T_(x,-1.08,z+.70); [bx('iron',Q@Ry(q*tau/10),(.052,0,0),(.012,.010,.034),1.) for q in range(10)]
    for z_,hh,pp in((ZS+.55,.20,.30),(ZS+.40,.14,.18)): bx('trim',M,(0,-pp/2,z_),(BW,pp,hh))
# ---------- piers: bundled shafts on moulded bases, leaf capitals, and ribs that carry the vault
def shaft(M,x,y,r,z0,z1):
    Q=M@T_(x,y,z0); H_=z1-z0; turned('trim',Q,[(r*2.1,0),(r*2.1,.16),(r*1.75,.20),(r*1.9,.27),(r*1.85,.33),(r*1.35,.37),(r*1.5,.43),(r*1.02,.48),(r,.6),(r,H_*.46),(r*1.35,H_*.46+.03),(r*1.35,H_*.46+.10),(r,H_*.46+.13),(r,H_-.75),(r*1.25,H_-.72),(r*1.25,H_-.67),(r*1.02,H_-.64),(r*1.18,H_-.35),(r*1.8,H_-.12),(r*1.95,H_-.10),(r*1.95,H_)],20)
    for q in range(9):
        a=q*tau/9; [bx('trim',Q@Rz(a+o_)@T_(r*g_,0,H_-zz)@Ry(.55),(0,0,0),(.035,r*.62,.26),1.12,taper=.45) for o_,g_,zz in((0,1.30,.46),(.35,1.55,.26))]
pv=lambda t:(RO+(RI-.25-RO)*np.cos(t*pi/2)**.86, ZS+.6+(ZT-ZS-.6)*np.sin(t*pi/2)**.92)
for k in range(NB):
    a=(k+.5)*tau/NB-pi/2; rr=RI/math.cos(pi/NB); M=frame((rr*math.cos(a),rr*math.sin(a),0),a-pi/2)
    bx('trim',M,(0,-.30,.22),(1.35,1.0,.44)); bx('stone',M,(0,-.10,(ZS+.5)/2),(.95,.55,ZS+.5))
    for x,y,r in((0,-.62,.150),(-.27,-.47,.095),(.27,-.47,.095),(-.43,-.30,.070),(.43,-.30,.070)): shaft(M,x,y,r,.44,ZS+.45)
    bx('trim',M,(0,-.42,ZS+.52),(1.3,.95,.16)); t=np.linspace(0,1,47)
    for i in range(46):
        r0,z0=pv(t[i]); r1,z1=pv(t[i+1]); c=((r0+r1)/2,(z0+z1)/2); an=math.atan2(z1-z0,r0-r1); L_=math.hypot(r1-r0,z1-z0); Q=frame((c[0]*math.cos(a),c[0]*math.sin(a),c[1]),a-pi/2)@Rx(-an+0)
        s=1-.25*t[i]; bx('trim',Q,(0,0,.02),(.52*s,L_*1.04,.26*s)); bx('trim',Q,(0,0,-.17*s),(.26*s,L_*1.04,.20*s)); bx('gold' if i%1==0 else 'trim',Q,(0,0,-.285*s),(.07*s,L_*1.04,.05*s),1.)
nu=26
for k in range(NB):
    a0=(k-.5)*tau/NB-pi/2; ZL=11.; 
    def web(u,v,d,a0=a0):
        t=np.clip(v/ZL,0,1); r,z=pv(t); th=a0+tau/NB*u/5.6; b=.38*np.sin(pi*u/5.6)*np.cos(t*pi/2)**.6; e=t*pi/2; return np.stack([(r+b-d*np.cos(e))*np.cos(th),(r+b-d*np.cos(e))*np.sin(th),z+b*.5-d*np.sin(e)],1)
    blocks('vault',web,5.6,ZL,.46,.27,out=(.012,.035),gap=.006); sheet('mortar',web,5.6,ZL,16,30,-.01)
turned('trim',frame(),[(RO+.05,ZT-.45),(RO+.05,ZT+.1),(RO-.35,ZT+.1),(RO-.42,ZT-.12),(RO-.30,ZT-.35),(RO-.12,ZT-.42),(RO+.05,ZT-.45)],96); turned('gold',frame(),[(RO-.44,ZT-.02),(RO-.50,ZT+.03),(RO-.44,ZT+.08)],96)
for i in range(12): bx('iron',frame()@T_(0,0,ZT+.15)@Rz(i*pi/12),(0,0,0),(2*RO-.6,.045,.06),1.)
for r in(.6,1.4,2.05): turned('iron',frame(),[(r-.03,ZT+.12),(r+.03,ZT+.12),(r+.03,ZT+.18),(r-.03,ZT+.18),(r-.03,ZT+.12)],72)
# 601 lamps in the vault, 47 of them bright
LP=[]; ga=pi*(3-math.sqrt(5)); q=0
while len(LP)<RUNS:
    t=.10+.86*((q+.5)/760)**.80; th=q*ga; q+=1; f=((th+pi/2)/(tau/NB)+.5)%1
    if min(f,1-f)<.085+.05*t: th+=(.12 if f<.5 else -.12)*(1+t)
    r,z=pv(t); e=t*pi/2; f=((th+pi/2)/(tau/NB)+.5)%1; b=.38*math.sin(pi*f)*math.cos(e)**.6; rr=r+b-.10*math.cos(e); LP.append((Vector((rr*math.cos(th),rr*math.sin(th),z+b*.5-.10*math.sin(e))),th,e))
idx=list(range(RUNS)); R.shuffle(idx); BR=set(idx[:DONE]); assert len(LP)==601 and len(BR)==47
for i,(p,th,e) in enumerate(LP):
    Q=frame(tuple(p),th)@Ry(math.atan2(-math.cos(e),-math.sin(e))); s=1.5 if i in BR else 1; turned('gold',Q,[(.0,-.05),(.055*s,-.045),(.070*s,.0),(.062*s,.02),(.045*s,.005)],12); turned('lit' if i in BR else 'dimlamp',Q,[(.045*s,.0),(.040*s,.03*s),(.022*s,.05*s),(0,.056*s)],10)
# ---------- the floor: a day of marble, twenty-four hours round, inlaid with brass
def slab(m,r0,r1,a0,a1,z=0,t=None,g=.004):
    n=max(2,int((a1-a0)*r1/.18)); a=np.linspace(a0+g/r1,a1-g/r1,n); c,s=np.cos(a),np.sin(a); v=np.concatenate([np.stack([(r0+g)*c,(r0+g)*s,0*c+z],1),np.stack([(r1-g)*c,(r1-g)*s,0*c+z],1)]); pile(m).add(v,[(i,n+i,n+i+1,i+1) for i in range(n-1)],tone(1,.18)[0] if t is None else t)
for j,(r0,r1,n,ms) in enumerate(((2.0,2.9,24,('mblack','mwhite')),(2.9,3.15,96,('mred','mgreen')),(3.15,4.6,24,('mwhite','mblack')),(4.6,5.0,48,('mred','mred')),(5.0,6.7,48,('mblack','mwhite')),(6.7,7.0,144,('mgreen','mblack')),(7.0,8.3,24,('mwhite','mwhite')),(8.3,9.4,36,('mblack','mblack')),(9.4,11.4,48,('mred','mblack')))):
    for i in range(n): slab(ms[i%2],r0,r1,i*tau/n,(i+1)*tau/n)
for r in(2.9,3.15,4.6,5.0,6.7,7.0,8.3,9.4): turned('gold',frame(),[(r-.018,.0025),(r+.018,.0025)],192)
for i in range(24):
    Q=Rz(i*tau/24); pile('gold').add(tf(Q,[(7.12,-.03,.003),(7.62,-.10,.003),(8.18,0,.003),(7.62,.10,.003)]),[(0,1,2,3)],1.)
    if i%6==0: pile('mred').add(tf(Q,[(7.25,-.02,.004),(7.62,-.065,.004),(8.02,0,.004),(7.62,.065,.004)]),[(0,1,2,3)],1.)
for i in range(288): Q=Rz(i*tau/288); L_=.16 if i%12==0 else .09; pile('gold').add(tf(Q,[(6.68-L_,-.006,.003),(6.68,-.006,.003),(6.68,.006,.003),(6.68-L_,.006,.003)]),[(0,1,2,3)],1.)
pile('mortar').add([(-13,-24,-.012),(13,-24,-.012),(13,13,-.012),(-13,13,-.012)],[(0,1,2,3)],.4)
# ---------- the passage and its bronze doors
PM=bay(0); PL=7.5; PW=3.1
for s in(-1,1):
    M=PM@T_(s*PW/2,0,0)@Rz(-s*pi/2)@T_(-PL if s>0 else 0,0,0); blocks('stone',flat(M),PL,3.0,.8,.4,out=(.02,.06),gap=.008); sheet('mortar',flat(M),PL,3.0,4,4)
sp=5.4-PW*.866
for s in(-1,1):
    def side(u,v,d,s=s):
        a=v/PW; return tf(PM,np.stack([s*(-PW/2+(PW-d)*np.cos(a)),u,sp+(PW-d)*np.sin(a)],1))
    blocks('stone',side,PL,PW*pi/3,.7,.35,out=(.02,.05),gap=.008); sheet('mortar',side,PL,PW*pi/3,4,14)
for y in(1.2,3.2,5.2,7.2): moulded(PM@T_(0,y,0),PW,5.4,((-.10,0,.16),(-.02,.16,.08),(-.02,-.16,.08)))
for i in range(28): bx('trim',PM,(R.uniform(-.02,.02),.35+i*.27,-.02),(PW,.262,.04),tone(1,.25)[0]*.55)
DOOR=[]
def door(s):
    e=empty(tuple(tf(PM,(s*1.50,.30,0))[0]),(0,0,-pi)); w=1.47; o=[(x,z) for x,z in lancet(2.98,5.32,26) if x*s>=-1e-6]; loc=lambda x,z,y=0:(x-s*1.50,y,z); pts=sorted(set((round(x,4),round(z,4)) for x,z in o),key=lambda p:(p[1],-abs(p[0]))); col=[(abs(x),z) for x,z in pts]; me=bpy.data.meshes.new('door'); vs=[];n=len(col)
    for y in(-.05,.05): vs+=[loc(s*x,z,y) for x,z in col]+[loc(0,z,y) for x,z in col]
    fs=[(i,i+1,n+i+1,n+i) for i in range(n-1)]+[(2*n+i,2*n+i+1,3*n+i+1,3*n+i) for i in range(n-1)]+[(i,i+1,2*n+i+1,2*n+i) for i in range(n-1)]+[(n+i,n+i+1,3*n+i+1,3*n+i) for i in range(n-1)]+[(0,n,3*n,2*n)]; me.from_pydata(vs,[],fs); me.materials.append(BRZ); put(me,parent=e)
    hw=lambda z: 1.49 if z<sp else math.sqrt(max(0,2.98**2-(z-sp)**2))-1.49
    for z0,z1 in((.18,1.05),(1.20,2.55),(2.70,3.75),(3.88,4.62)):
        x1=min(hw(z1),hw(z0))-.12
        if x1<.3: continue
        for y in(-.065,.065):
            sg=1 if y>0 else -1; put(cube((x1-.12,.03,z1-z0),BRZ,.012,2),loc(s*(x1+.12)/2,(z0+z1)/2,y),parent=e); put(cube((x1-.30,.03,z1-z0-.18),BRD,.02,2),loc(s*(x1+.12)/2,(z0+z1)/2,y+.012*sg),parent=e); rr=min(x1-.12,z1-z0)*.30; [put(lathe([(rr*q,0),(rr*q+.016,.018),(rr*q+.032,0)],GLD,48),loc(s*(x1+.12)/2,(z0+z1)/2,y+.026*sg),(-pi/2*sg,0,0),e) for q in(1,.62)]; put(lathe([(0,.07),(.05,.055),(.08,.02),(.085,0)],GLD,32),loc(s*(x1+.12)/2,(z0+z1)/2,y+.02*sg),(-pi/2*sg,0,0),e); [put(cube((.018,.012,rr*1.9),GLD),loc(s*(x1+.12)/2,(z0+z1)/2,y+.03*sg),(0,q*pi/4,0),e) for q in range(4)]
    for z in(.09,1.125,2.625,3.815):
        for i in range(12):
            x=.07+i*.125
            if x<hw(z)-.05: [put(STUD,loc(s*x,z,y),(-pi/2*(1 if y>0 else -1),0,0),e) for y in(-.052,.052)]
    [put(lathe([(.10+.018*math.cos(q*tau/10),.018*math.sin(q*tau/10)) for q in range(11)],GLD,40),loc(s*.24,1.95-.62*0-.95+.12,y),(pi/2,0,0),e) for y in(-.12,.12)]; DOOR.append((e,s))
BRZ=mat('bronze',(.13,.075,.035),.36,1,bump=14,depth=.004,vary=.5); BRD=mat('bronzed',(.07,.040,.020),.42,1,bump=20,depth=.004,vary=.5); GLD=mat('gilt',(.83,.52,.19),.20,1,bump=9,depth=.00012); STUD=lathe([(0,.030),(.020,.024),(.030,.010),(.032,0)],GLD,16); door(-1); door(1)
# ---------- marble, oak, leather, glass
def marble(name,a,b,vein,rough=.10,sc=1.1):
    m=mat(name,a,rough,coat=.35); n=m.node_tree.nodes; l=m.node_tree.links; p=bsdf(m).inputs; g=n.new('ShaderNodeNewGeometry'); at=n.new('ShaderNodeAttribute'); at.attribute_name='tone'; o=n.new('ShaderNodeVectorMath'); o.operation='MULTIPLY_ADD'; cb=n.new('ShaderNodeCombineXYZ'); [l.new(at.outputs['Fac'],cb.inputs[i]) for i in range(3)]; l.new(cb.outputs[0],o.inputs[0]); o.inputs[1].default_value=(37,59,71); l.new(g.outputs['Position'],o.inputs[2]); t=n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=sc; t.inputs['Detail'].default_value=11; t.inputs['Roughness'].default_value=.6; t.inputs['Distortion'].default_value=1.7; l.new(o.outputs[0],t.inputs['Vector'])
    r=n.new('ShaderNodeValToRGB'); e=r.color_ramp.elements; e[0].position=.3; e[0].color=(*a,1); e[1].position=.75; e[1].color=(*b,1)
    for q,c in((.47,a),(.50,vein),(.53,b)): z=e.new(q); z.color=(*c,1)
    l.new(t.outputs[0],r.inputs[0]); x=n.new('ShaderNodeMix'); x.data_type='RGBA'; x.blend_type='MULTIPLY'; x.inputs[0].default_value=1; l.new(r.outputs[0],x.inputs[6]); l.new(cb.outputs[0],x.inputs[7]); l.new(x.outputs[2],p['Base Color']); f=n.new('ShaderNodeMapRange'); f.inputs['From Min'].default_value=.3; f.inputs['From Max'].default_value=.7; f.inputs['To Min'].default_value=rough*.6; f.inputs['To Max'].default_value=rough*2; l.new(t.outputs[0],f.inputs['Value']); l.new(f.outputs[0],p['Roughness']); return m
def pane_():
    m=bpy.data.materials.new('glass'); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links; n.clear(); t=n.new('ShaderNodeBsdfTransparent'); t.inputs[0].default_value=(.82,.88,.95,1); g=n.new('ShaderNodeBsdfGlossy'); g.inputs['Roughness'].default_value=.08; x=n.new('ShaderNodeMixShader'); x.inputs[0].default_value=.06; o=n.new('ShaderNodeOutputMaterial'); l.new(t.outputs[0],x.inputs[1]); l.new(g.outputs[0],x.inputs[2]); l.new(x.outputs[0],o.inputs[0]); return m
IRON=mat('iron',(.035,.033,.032),.42,.9,bump=30,depth=.002); LEAD=mat('lead',(.03,.03,.034),.5,.7); OAK=wood('oak',(.045,.020,.009),(.13,.062,.028),(9,9,1.2),.34)
MATS=dict(stone=scan('stone','-',1.5,(1.35,1.18,.96),.95,.018,.8,vary=.25),trim=scan('trim','-',1.1,(1.75,1.55,1.28),.85,.010,.7,vary=.18),vault=scan('vault','-',1.2,(1.45,1.28,1.06),.95,.014,.8,vary=.25),mortar=scan('mortar','-',1.5,(.98,.86,.71),1,.01,.7),glass=pane_(),lead=LEAD,oak=OAK,gold=GLD,iron=IRON,lit=glow('lit',(1,.62,.24),24)[0],dimlamp=glow('dimlamp',(.35,.52,1),.55)[0],mblack=marble('mblack',(.012,.013,.016),(.022,.022,.026),(.30,.25,.18)),mwhite=marble('mwhite',(.19,.165,.14),(.25,.22,.185),(.075,.055,.040)),mred=marble('mred',(.13,.026,.018),(.20,.045,.030),(.42,.28,.20)),mgreen=marble('mgreen',(.012,.050,.034),(.020,.080,.054),(.24,.34,.26)))
for i,c in enumerate(((.10,.022,.014),(.030,.050,.032),(.022,.032,.070),(.12,.060,.022),(.050,.026,.015),(.20,.15,.095))): MATS['book%d'%i]=mat('book%d'%i,c,.5,bump=40,depth=.0012,vary=.35)
flush(MATS)
# ---------- the machine: a stepped plinth, a train of wheels, a column and the lamp of the coordinator
CZ=4.55
for r,z0,z1,m in((2.0,0,.20,'mblack'),(1.80,.20,.40,'mblack'),(1.55,.40,1.02,'mwhite'),(1.70,1.02,1.14,'mblack')): me=lathe([(0,z0),(r-.02,z0),(r,z0+.02),(r,z1-.025),(r-.025,z1),(0,z1)],MATS[m],8 if r!=1.55 else 8); me.polygons.foreach_set('use_smooth',[False]*len(me.polygons)); put(me,(0,0,0),(0,0,pi/8))
for i in range(8): a=i*tau/8+pi/4; put(lathe([(0,.03),(.18,.02),(.21,0),(.24,.018),(.27,0)],GLD,48),(1.44*math.cos(a),1.44*math.sin(a),.71),(pi/2,0,a+pi/2)); [put(cube((.022,.36,.014),GLD),(1.435*math.cos(a),1.435*math.sin(a),.71),(0,q*pi/4,a-pi/2+pi/2*0) if False else (q*pi/4,0,a)) for q in range(4)]
STEEL=mat('steel',(.36,.38,.41),.20,1,bump=9,depth=.00012,obj=True); COP=mat('copper',(.62,.24,.12),.22,1,bump=9,depth=.00012,obj=True); BRA=mat('brassy',(.74,.46,.17),.19,1,bump=8,depth=.00012,obj=True); ENA=mat('enam',(.008,.012,.024),.14,coat=.8)
def gear(r,teeth,h,m,hole,spokes=5,loc=(0,0,0),parent=None):
    d=tau*r/teeth*.52; prof=[]
    for i in range(teeth):
        a=i*tau/teeth
        for q,rr in((-.25,r-d),(-.13,r+d*.55),(.13,r+d*.55),(.25,r-d)): prof.append((rr*math.cos(a+q*tau/teeth),rr*math.sin(a+q*tau/teeth)))
    ri=r-d*2.6; rh=hole*2.0; loops=[prof]
    for i in range(spokes): a0,a1=i*tau/spokes,(i+1)*tau/spokes; g0=.022/ri; g1=.022/rh; loops.append([(ri*math.cos(a0+g0+(a1-a0-2*g0)*j/15),ri*math.sin(a0+g0+(a1-a0-2*g0)*j/15)) for j in range(16)]+[(rh*math.cos(a1-g1-(a1-a0-2*g1)*j/7),rh*math.sin(a1-g1-(a1-a0-2*g1)*j/7)) for j in range(8)])
    loops.append([(hole*math.cos(i*tau/24),hole*math.sin(i*tau/24)) for i in range(24)]); cu=bpy.data.curves.new('gear','CURVE'); cu.dimensions='2D'; cu.fill_mode='BOTH'; cu.extrude=h/2; cu.bevel_depth=.005; cu.offset=-.005
    for pts in loops:
        q=cu.splines.new('POLY'); q.points.add(len(pts)-1); q.use_cyclic_u=True
        for p,(x,y) in zip(q.points,pts): p.co=(x,y,0,1)
    cu.materials.append(m); o=bpy.data.objects.new('gear',cu); o.location=loc; C.objects.link(o); o.parent=parent; return o
def rod(a,b,r,m,parent=None,v=16):
    a,b=Vector(a),Vector(b); o=put(cyl(r,(b-a).length,m,v=v),(a+b)/2,(b-a).to_track_quat('Z','Y').to_euler(),parent); [setattr(f,'use_smooth',len(f.vertices)==4) for f in o.data.polygons]; return o
def ring(r,t,m,loc=(0,0,0),rot=(0,0,0),parent=None,v=128): return put(lathe([(r+t*math.cos(i*tau/12),t*math.sin(i*tau/12)) for i in range(13)],m,v),loc,rot,parent)
def ball(r,m,loc=(0,0,0),parent=None,v=48): return put(lathe([(r*math.sin(i*pi/(v//2)),-r*math.cos(i*pi/(v//2))) for i in range(v//2+1)],m,v),loc,(0,0,0),parent)
TURN=[]                                                                              # (thing, turns during the story, start angle, teeth passed while the rest stands still)
TURN.append((gear(1.28,96,.07,BRA,.16,8,(0,0,1.23)),.5,0,96)); TURN.append((gear(.92,72,.06,STEEL,.16,6,(0,0,1.34)),-.8,0,72)); TURN.append((gear(.62,48,.06,COP,.16,5,(0,0,1.44)),1.3,0,48))
for i,(r,n,m) in enumerate(((.24,18,STEEL),(.30,23,BRA),(.21,16,COP),(.27,20,STEEL))): a=i*tau/4+.4; d=1.28+r-.02 if i%2 else .92+r; TURN.append((gear(r,n,.08,m,.05,4,(d*math.cos(a),d*math.sin(a),1.23 if i%2 else 1.34)),-2.2,0,n)); rod((d*math.cos(a),d*math.sin(a),1.1),(d*math.cos(a),d*math.sin(a),1.52),.045,STEEL); put(lathe([(0,.05),(.05,.03),(.06,0)],BRA,20),(d*math.cos(a),d*math.sin(a),1.52))
put(lathe([(.40,1.12),(.40,1.18),(.30,1.22),(.24,1.30),(.18,1.44),(.155,1.7),(.155,2.05),(.22,2.10),(.24,2.16),(.22,2.22),(.13,2.28),(.12,3.55),(.17,3.6),(.19,3.66),(.17,3.72),(.11,3.78),(.10,3.86),(.24,3.93),(.36,4.02),(.40,4.10),(.385,4.13),(.2,4.13)],BRA,96)); [put(cyl(.012,1.2,STEEL,v=10),(.135*math.cos(i*tau/10),.135*math.sin(i*tau/10),2.9)) for i in range(10)]
bulb=bpy.data.materials.new('bulb'); bulb.use_nodes=True; n=bulb.node_tree.nodes; l=bulb.node_tree.links; n.clear(); g=n.new('ShaderNodeTexCoord'); t=n.new('ShaderNodeTexNoise'); t.noise_dimensions='4D'; t.inputs['Scale'].default_value=4.2; t.inputs['Detail'].default_value=9; t.inputs['Roughness'].default_value=.62; t.inputs['Distortion'].default_value=1.1; l.new(g.outputs['Object'],t.inputs['Vector']); rp=n.new('ShaderNodeValToRGB'); e=rp.color_ramp.elements; e[0].position=.34; e[0].color=(.55,.10,.012,1); e[1].position=.66; e[1].color=(1,.78,.38,1); z=e.new(.5); z.color=(1,.34,.055,1); l.new(t.outputs[0],rp.inputs[0]); em=n.new('ShaderNodeEmission'); l.new(rp.outputs[0],em.inputs[0]); em.inputs[1].default_value=2.1; o=n.new('ShaderNodeOutputMaterial'); l.new(em.outputs[0],o.inputs[0]); SUNW=t.inputs['W']
sun=ball(.52,bulb,(0,0,CZ+.10),v=96); sun.visible_diffuse=False; sun.visible_shadow=False; pl=light('POINT',(0,0,CZ+.10),(0,0,0),1500,(1,.66,.34),.5)
for i in range(4): ring(.60,.013,BRA,(0,0,CZ+.10),(pi/2,0,i*pi/4))
ring(.60,.018,BRA,(0,0,CZ+.10)); [ring(.60*math.cos(q),.010,BRA,(0,0,CZ+.10+.60*math.sin(q))) for q in(-.6,.6)]; put(lathe([(0,.30),(.02,.26),(.028,.20),(.02,.12),(.06,.08),(.075,.03),(.05,0)],BRA,40),(0,0,CZ+.68))
# great hoops with degree marks
def hoop(r,rot,w=.10):
    e=empty((0,0,CZ+.10),rot); put(lathe([(r,-w/2),(r+.022,-w/2),(r+.022,w/2),(r,w/2),(r,-w/2)],BRA,256),parent=e); me=bpy.data.meshes.new('tk'); v=[];f=[]
    for i in range(360): a=i*tau/360; L_=w*(.40 if i%10==0 else .24 if i%5==0 else .14); b=len(v); da=.0016; rr=r+.0235; v+=[(rr*math.cos(a+q),rr*math.sin(a+q),z) for q,z in((-da,-w/2),(da,-w/2),(da,-w/2+L_),(-da,-w/2+L_))]; f.append((b,b+1,b+2,b+3))
    me.from_pydata(v,[],f); me.materials.append(ENA); put(me,parent=e); return e
hoop(1.02,(.41,0,0)); HP=hoop(1.13,(pi/2,0,.3),.08); hoop(1.24,(pi/2-.41,0,1.2),.07)
def globe(name,rough=.42,coat=.5,k=1.):
    m=bpy.data.materials.new(name); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links; p=bsdf(m).inputs; t=n.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(f'{MAPS}/{name}-2k-v1.webp',check_existing=True); t.interpolation='Cubic'; c=n.new('ShaderNodeTexCoord'); s_=n.new('ShaderNodeSeparateXYZ'); l.new(c.outputs['Object'],s_.inputs[0])
    def mt(op,a,b=None):
        x=n.new('ShaderNodeMath'); x.operation=op
        for j,v in enumerate((a,b)):
            if v is not None: (l.new(v,x.inputs[j]) if hasattr(v,'node') else setattr(x.inputs[j],'default_value',v))
        return x.outputs[0]
    nl=n.new('ShaderNodeVectorMath'); nl.operation='NORMALIZE'; l.new(c.outputs['Object'],nl.inputs[0]); l.new(nl.outputs[0],s_.inputs[0]); cb=n.new('ShaderNodeCombineXYZ'); l.new(mt('ADD',mt('DIVIDE',mt('ARCTAN2',s_.outputs[1],s_.outputs[0]),tau),.5),cb.inputs[0]); l.new(mt('ADD',mt('DIVIDE',mt('ARCSINE',s_.outputs[2]),pi),.5),cb.inputs[1]); l.new(cb.outputs[0],t.inputs[0])
    h=n.new('ShaderNodeHueSaturation'); h.inputs['Saturation'].default_value=1.12; h.inputs['Value'].default_value=k; l.new(t.outputs[0],h.inputs['Color']); l.new(h.outputs[0],p['Base Color']); p['Roughness'].default_value=rough; p['Coat Weight'].default_value=coat; p['Coat Roughness'].default_value=.12; b=n.new('ShaderNodeBump'); b.inputs['Strength'].default_value=.5; b.inputs['Distance'].default_value=.012; l.new(t.outputs[0],b.inputs['Height']); l.new(b.outputs[0],p['Normal']); return m
VEN=mat('opal',(.74,.50,.25),.30,coat=.8,bump=2.2,depth=.004,vary=.28,obj=True); URA=mat('ice',(.20,.46,.50),.26,coat=.9,bump=1.2,depth=.002,vary=.14,obj=True)
#      radius height size  stuff                 start  turns extra tilt
SET=[(1.75,.10,.17,globe('mercury'),3.687,1.9,'',0),(2.35,-.22,.24,VEN,-1.013,1.45,'',.05),(3.05,.16,.29,globe('earth',.30,.6,1.35),-0.063,1.15,'moon',.41),(3.72,-.12,.21,globe('mars',.5,.3,1.2),2.737,.92,'',.44),
     (4.65,.10,.62,globe('jupiter',.34),1.907,.62,'moons',.05),(5.75,-.05,.50,globe('saturn',.34),0.567,.44,'rings',.46),(6.62,.22,.33,URA,2.407,.34,'moon',1.5),(7.30,-.10,.34,globe('neptune',.30,.6,1.2),0.167,.27,'moon',.49),(8.0,.25,.13,globe('moon'),1.307,.21,'',.2)]
ARMS=[];SWAY=[];GL=[]
for i,(r,z,s,m,a,laps,x,tilt) in enumerate(SET):
    zc=3.42-.135*i; e=empty((0,0,0)); ARMS.append((e,a,laps)); put(lathe([(.125,zc-.05),(.20,zc-.05),(.215,zc-.04),(.215,zc+.04),(.20,zc+.05),(.125,zc+.05)],BRA if i%2 else STEEL,64),parent=e); k=.020+.0022*i; dp=.10+.02*i
    rod((.2,0,zc),(r,0,zc+.02),k,BRA,e); rod((.2,0,zc-dp),(r*.86,0,zc-.01),k*.62,BRA,e); nb=max(3,int(r/.42)); [rod((.2+(r*.86-.2)*q/nb,0,zc-dp*(1-q/nb)),(.2+(r*.86-.2)*(q+.5)/nb,0,zc),k*.35,STEEL,e,8) for q in range(nb)]; [rod((.2+(r*.86-.2)*(q+.5)/nb,0,zc),(.2+(r*.86-.2)*(q+1)/nb,0,zc-dp*(1-(q+1)/nb)),k*.35,STEEL,e,8) for q in range(nb-1)]
    c_=.55+.14*i; rod((-.2,0,zc),(-c_,0,zc),k,BRA,e); put(lathe([(0,-.09),(.05,-.09),(.062+.008*i,-.07),(.062+.008*i,.07),(.05,.09),(0,.09)],STEEL,40),(-c_-.08,0,zc),(0,pi/2,0),e)
    j=empty((r,0,zc+.02),(0,0,0),e); SWAY.append((j,i)); ball(k*1.7,BRA,(0,0,0),j,24); zz=CZ+z-zc-.02; rod((0,0,0),(0,0,zz-s*1.02),.014+.001*i,STEEL,j); put(lathe([(.014,-s-.16),(.035,-s-.15),(.045,-s-.10),(.03,-s-.06),(s*.34,-s*.97),(s*.36,-s*.93),(s*.30,-s*.94)],BRA,48),(0,0,zz),parent=j); b=empty((0,0,zz),(tilt,0,a),j); g=ball(s,m,(0,0,0),b,96); GL.append((g,)); TURN.append((g,3.5-.25*i,0,0)); ring(s*1.10,.007+.004*s,BRA,(0,0,0),(pi/2,0,0),b); [put(lathe([(0,.05),(.012,.04),(.02,0)],BRA,16),(0,0,q*s*1.08),(0 if q>0 else pi,0,0),b) for q in(-1,1)]
    if x in('moon','moons'):
        for q in range(1 if x=='moon' else 4): me=empty((0,0,0),(.1*q,0,0),b); TURN.append((me,2.8-.4*q,1.3*q+i,0)); d=s*(1.55+.34*q); rod((s*1.11,0,0),(d,0,0),.005,STEEL,me,10); ball(s*.16*(1 if q%2 else .8)+.008,[MATS['mwhite'],COP,STEEL,VEN][q],(d,0,0),me,32); ring(s*1.13,.005,BRA,(0,0,0),(0,0,0),me,64) if q==0 else None
    if x=='rings':
        rm=bpy.data.materials.new('rings'); rm.use_nodes=True; n=rm.node_tree.nodes; l=rm.node_tree.links; p=bsdf(rm).inputs; co_=n.new('ShaderNodeTexCoord'); ln=n.new('ShaderNodeVectorMath'); ln.operation='LENGTH'; l.new(co_.outputs['Object'],ln.inputs[0]); q=n.new('ShaderNodeMapRange'); q.inputs['From Min'].default_value=s*1.24; q.inputs['From Max'].default_value=s*2.25; l.new(ln.outputs['Value'],q.inputs['Value']); cb=n.new('ShaderNodeCombineXYZ'); l.new(q.outputs[0],cb.inputs[0]); cb.inputs[1].default_value=.5; t=n.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(f'{MAPS}/rings-v1.webp'); t.extension='EXTEND'; l.new(cb.outputs[0],t.inputs[0]); l.new(t.outputs[0],p['Base Color']); p['Metallic'].default_value=.55; p['Roughness'].default_value=.32; put(lathe([(s*1.24,-.004),(s*1.24,.004),(s*2.25,.004),(s*2.25,-.004),(s*1.24,-.004)],rm,192),parent=b); [ring(s*q,.009,BRA,parent=b,v=192) for q in(1.24,1.86,2.25)]; [rod((s*1.0*math.cos(v),s*1.0*math.sin(v),0),(s*1.26*math.cos(v),s*1.26*math.sin(v),0),.008,STEEL,b,10) for v in(0,tau/3,2*tau/3)]
# ---------- the lever that stops it all: a brass quadrant at the edge of the plinth
LA=-2.72 if not tall else -2.30; LV=empty((3.0*math.cos(LA),3.0*math.sin(LA),0),(0,0,-1.955+pi/2)); LV.scale=(1.25,)*3; put(cube((.62,.50,.16),MATS['mblack'],.02),(0,0,.08),parent=LV); put(cube((.50,.38,.62),BRZ,.03),(0,0,.46),parent=LV); [put(cube((.40,.02,.46),BRD,.01),(0,q*.19,.46),parent=LV) for q in(-1,1)]; put(cube((.56,.44,.05),GLD,.012),(0,0,.79),parent=LV)
for q in(-1,1): put(lathe([(.30,-.012),(.40,-.012),(.40,.012),(.30,.012),(.30,-.012)],BRA,96),(0,q*.075,.80),(pi/2,0,0),LV)
for i in range(13): a=pi*(.12+.76*i/12); [put(cube((.045 if i%3 else .075,.006,.006),ENA),(.35*math.cos(a),q*.090,.80+.35*math.sin(a)),(0,-a,0),LV) for q in(-1,1)]
RED=mat('red',(.42,.012,.008),.12,coat=1); LEV=empty((0,0,.80),(0,0,0),LV); rod((0,0,-.05),(0,0,1.02),.022,STEEL,LEV); ball(.052,BRA,(0,0,0),LEV,32); put(lathe([(0,.0),(.03,.0),(.045,.02),(.05,.08),(.042,.16),(.050,.22),(.044,.28),(0,.31)],RED,40),(0,0,.98),parent=LEV); put(lathe([(.022,.93),(.05,.94),(.05,.975),(.022,.985)],BRA,32),parent=LEV); rod((.045,0,.30),(.045,0,.86),.008,BRA,LEV); put(cube((.06,.03,.03),BRA,.005),(.03,0,.30),parent=LEV)
# ---------- a study in one corner: telescope, desk, charts, a ladder on its rail
def scope(x,y,rz,el):
    e=empty((x,y,0),(0,0,rz)); [rod((.08*math.cos(q),.08*math.sin(q),1.45),(.62*math.cos(q),.62*math.sin(q),.02),.026,OAK,e) for q in(0,tau/3,2*tau/3)]; put(lathe([(0,1.38),(.10,1.38),(.12,1.42),(.12,1.50),(.06,1.54),(.05,1.66),(0,1.66)],BRA,40),parent=e); t=empty((0,0,1.72),(0,-el,0),e); put(lathe([(.0,-.95),(.030,-.95),(.036,-.90),(.030,-.86),(.030,-.62),(.048,-.60),(.048,-.20),(.066,-.18),(.066,1.05),(.082,1.06),(.086,1.12),(.082,1.30),(.074,1.31),(.070,1.24),(0,1.22)],BRA,56),(0,0,0),(0,pi/2,0),t); [put(lathe([(r_,-.02),(r_+.012,-.012),(r_+.012,.012),(r_,.02)],GLD,48),(x_,0,0),(0,pi/2,0),t) for x_,r_ in((-.55,.048),(0,.066),(.5,.066),(.95,.066))]; rod((-.35,0,.10),(.12,0,.10),.014,BRA,t); return e
scope(5.4 if not tall else 3.2,-5.6 if not tall else -5.2,.9,.75)
for x,y,rz in((-6.7,-4.6,.95),(6.9,-3.1,-1.1)):
    e=empty((x,y,0),(0,0,rz)); put(cube((2.0,.95,.07),OAK,.015),(0,0,.80),parent=e); put(cube((1.8,.78,.12),OAK),(0,0,.71),parent=e); [put(lathe([(.03,0),(.045,.03),(.03,.10),(.045,.20),(.035,.45),(.05,.60),(.05,.72)],OAK,20),(sx*.88,sy*.36,0),parent=e) for sx in(-1,1) for sy in(-1,1)]; pap=mat('paper',(.58,.47,.31),.8,bump=9,depth=.001,vary=.2)
    for q in range(5): put(cube((R.uniform(.3,.5),R.uniform(.22,.36),.004),pap),(R.uniform(-.6,.6),R.uniform(-.2,.2),.838+q*.004),(0,0,R.uniform(-.6,.6)),e)
    [put(cube((.24+R.uniform(0,.06),.18,.05),MATS['book%d'%R.randrange(6)],.004),(-.62,.15,.865+q*.052),(0,0,R.uniform(-.3,.3)),e) for q in range(4)]; ball(.20,globe('earth',.4,.4) if x<0 else globe('moon',.4,.4),(.55,.12,1.16),e,64); ring(.225,.010,BRA,(.55,.12,1.16),(pi/2,0,.4),e); put(lathe([(.13,.836),(.13,.86),(.03,.88),(.022,.94),(0,.95)],BRA,32),(.55,.12,0),parent=e)
for k,x in((2,.7),(10,-.6)): e=empty(tuple(tf(bay(k),(x,-1.02,0))[0]),(0,0,k*tau/NB-pi)); [rod((q*.24,-.18,0),(q*.21,.45,3.5),.028,OAK,e) for q in(-1,1)]; [rod((-.23,-.18+.63*z/3.5,z),(.23,-.18+.63*z/3.5,z),.018,OAK,e,10) for z in np.arange(.3,3.4,.31)]
# ---------- candles
FL=[]; wax=mat('wax',(.80,.66,.44),.45); fl=glow('flamec',(1,.52,.14),30)[0]; FM=lathe([(0,-.012),(.011,-.004),(.014,.010),(.009,.032),(.003,.052),(0,.062)],fl,14); WM={h:lathe([(0,0),(.024,0),(.024,h-.01),(.018,h),(0,h-.004)],wax,14) for h in(.14,.20,.27)}
def candle(p,parent=None,h=.20): put(WM[h],p,parent=parent); o=put(FM,(p[0],p[1],p[2]+h+.022),parent=parent); o.visible_diffuse=o.visible_shadow=False; FL.append((o,R.uniform(0,6.3),R.choice([2,3,4]),R.choice([5,7,8])))
CL=[]
def warm(p,e,r=.10): q=light('POINT',p,(0,0,0),e,(1,.56,.22),r); CL.append((q,e,R.uniform(0,6.3),R.choice([3,4,5])))
for k in range(NB):                                                                 # sconces on the piers
    a=(k+.5)*tau/NB-pi/2; rr=RI/math.cos(pi/NB)-1.02; e=empty((rr*math.cos(a),rr*math.sin(a),2.75),(0,0,a-pi/2)); put(lathe([(0,.02),(.10,.015),(.12,0)],IRON,32),(0,.25,0),(pi/2,0,0),e); rod((0,.24,0),(0,-.12,-.08),.014,IRON,e); ring(.19,.012,IRON,(0,-.12,0),parent=e,v=48)
    for j in range(5): q=j*tau/5; put(lathe([(0,.0),(.035,.004),(.045,.02)],IRON,20),(.19*math.cos(q),-.12+.19*math.sin(q),.01),parent=e); candle((.19*math.cos(q),-.12+.19*math.sin(q),.015),e,R.choice([.14,.20]))
    warm(tuple(e.matrix_basis@Vector((0,-.15,.42))),38)
for i in range(10):                                                                 # tall stands round the dial
    a=(i+.5)*tau/10+.1; e=empty((8.95*math.cos(a),8.95*math.sin(a),0),(0,0,a)); 
    if abs(((a+pi/2+pi)%tau)-pi)<.30: continue
    put(lathe([(.20,0),(.20,.03),(.06,.07),(.022,.12),(.018,.8),(.035,.84),(.018,.88),(.016,1.36),(.05,1.40)],IRON,24),parent=e); [ring(r_,.011,IRON,(0,0,z_),parent=e,v=48) for r_,z_ in((.24,1.36),(.13,1.52))]; [rod((-r_*math.cos(q),-r_*math.sin(q),z_),(r_*math.cos(q),r_*math.sin(q),z_),.008,IRON,e,8) for r_,z_ in((.24,1.36),(.13,1.52)) for q in(0,pi/3,2*pi/3)]; rod((0,0,1.36),(0,0,1.62),.012,IRON,e); [candle((r_*math.cos(q*tau/n_),r_*math.sin(q*tau/n_),z_+.01),e,R.choice([.14,.20,.27])) for r_,z_,n_ in((.24,1.36,6),(.13,1.52,3)) for q in range(n_)]; candle((0,0,1.62),e,.20); warm((8.95*math.cos(a),8.95*math.sin(a),1.95),46)
for y in(2.2,5.8):                                                                  # torches in the passage
    for s in(-1,1): p=tf(PM,(s*1.30,y,2.1))[0]; put(lathe([(.015,-.5),(.03,-.1),(.07,0),(.08,.05)],IRON,20),p); o=put(FM,Vector(p)+Vector((0,0,.09))); o.scale=(4.5,4.5,4.5); o.visible_diffuse=o.visible_shadow=False; FL.append((o,R.uniform(0,6),3,7)); warm(tuple(Vector(p)+Vector((0,0,.25))),20)
# ---------- moonlight through the tall windows, and dust in the air
MD=Vector((-.62,-.52,-.80)).normalized()
dm=glow('mote',(1,.80,.55),1.6)[0]; motes(420,((-7,7),(-8.5,7),(.4,9)),dm,5,(.0028,.0075))
# ---------- the sky: the site's own galaxy
wd=world((.05,.09,.20),.03); g=wd.node_tree; bgd=next(x for x in g.nodes if x.type=='BACKGROUND'); tc=g.nodes.new('ShaderNodeTexCoord'); mp=g.nodes.new('ShaderNodeMapping'); mp.inputs['Rotation'].default_value=(.5,.35,.4); g.links.new(tc.outputs['Generated'],mp.inputs[0])
def ma(op,a,b=None):
    x=g.nodes.new('ShaderNodeMath'); x.operation=op
    for j,v in enumerate((a,b)):
        if v is not None: (g.links.new(v,x.inputs[j]) if hasattr(v,'node') else setattr(x.inputs[j],'default_value',v))
    return x.outputs[0]
def nz_(s,d,r_=.6,dist=0): x=g.nodes.new('ShaderNodeTexNoise'); x.inputs['Scale'].default_value=s; x.inputs['Detail'].default_value=d; x.inputs['Roughness'].default_value=r_; x.inputs['Distortion'].default_value=dist; g.links.new(mp.outputs[0],x.inputs['Vector']); return x.outputs[0]
n1,n2,n3=nz_(2.6,12,.66,.5),nz_(6,14,.70,.35),nz_(420,1); rp=g.nodes.new('ShaderNodeValToRGB'); e_=rp.color_ramp.elements; e_[0].color=(.008,.026,.13,1); e_[0].position=.36; e_[1].color=(1.0,.56,.32,1); e_[1].position=.70; k_=e_.new(.50); k_.color=(.20,.09,.46,1); k_=e_.new(.60); k_.color=(.85,.30,.42,1); g.links.new(n1,rp.inputs[0]); lane=ma('MINIMUM',ma('MULTIPLY',ma('MAXIMUM',ma('SUBTRACT',n2,.36),0),4),1); stars=ma('MULTIPLY',ma('POWER',ma('MAXIMUM',ma('SUBTRACT',n3,.68),0),1.4),110); mx=g.nodes.new('ShaderNodeVectorMath'); mx.operation='SCALE'; g.links.new(rp.outputs[0],mx.inputs[0]); g.links.new(ma('ADD',ma('MULTIPLY',ma('POWER',lane,1.5),.95),stars),mx.inputs['Scale']); g.links.new(mx.outputs[0],bgd.inputs[0]); bgd.inputs[1].default_value=1.0
light('SUN',-MD*20,(0,0,0),5.5,(.50,.66,1),.010)
for k in range(1,NB): M=bay(k); p=tf(M,(0,.35,WZ+3.3))[0]; q=tf(M,(0,-6,2.5))[0]; light('AREA',tuple(p),tuple(q),60,(.46,.56,1),2.4,5.5)
light('AREA',(0,-2,ZS+1),(0,-2,0),170,(1,.74,.50),6,6); light('AREA',(-6.5,-6,7.5),(0,0,3.6),330,(1,.90,.78),1.6,1.6); light('AREA',(6.5,-5,8),(0,0,3.8),200,(.62,.74,1),1.4,1.4)
for k in range(NB): a=k*tau/NB-pi/2; light('AREA',(8.6*math.cos(a),8.6*math.sin(a),4.6),(4.5*math.cos(a),4.5*math.sin(a),ZT),75,(1,.70,.42),1.6,.4)
cam.dof.aperture_blades=9; cam.clip_end=400
# ---------- the shot: through the doors, up under the vault, down beside the lever
EYE=[(0,(0,-17.2,1.75)),(.20,(0,-14.2,1.75)),(.40,(-.35,-9.6,1.95)),(.60,(-2.6,-8.3,3.4)),(.80,(-3.5,-7.6,2.35)),(1,(-3.05,-7.55,1.72))]
SEE=[(0,(0,0,2.4)),(.25,(0,0,3.6)),(.42,(0,0,6.2)),(.60,(.2,0,5.6)),(.80,(-.1,0,3.7)),(1,(.05,0,3.95))]
LENS=[(0,(30,)),(.30,(23,)),(.55,(18,)),(1,(21.5,))] if not tall else [(0,(30,)),(.30,(22,)),(.55,(20,)),(.8,(28,)),(1,(31,))]
if tall: EYE=[(t,(x*.8,y*(1.0 if t<.5 else 1.10),z)) for t,(x,y,z) in EYE]
def path(keys,t):
    i=min(max(j for j in range(len(keys)) if keys[j][0]<=t+1e-9),len(keys)-2); t0,p1=keys[i]; t1,p2=keys[i+1]; k=(t-t0)/(t1-t0); p0=keys[i-1] if i else (t0-(t1-t0),tuple(2*a-b for a,b in zip(p1,p2))); p3=keys[i+2] if i+2<len(keys) else (t1+(t1-t0),p2); o=[]
    for a in range(len(p1)): m1=(p2[a]-p0[1][a])/(t1-p0[0])*(t1-t0); m2=(p3[1][a]-p1[a])/(p3[0]-t0)*(t1-t0); k2=k*k;k3=k2*k; o.append((2*k3-3*k2+1)*p1[a]+(k3-2*k2+k)*m1+(-2*k3+3*k2)*p2[a]+(k3-k2)*m2)
    return o
PULL=.76
def spun(t): d=.16; return t if t<PULL else PULL+d*(1-(1-clamp((t-PULL)/(2*d)))**2)          # runs evenly, then coasts to a stop once the lever is over
END=spun(1)
def setf(i,t):
    motestep(i); e=ss(0,1,t)*.35+t*.65; p=Vector(path(EYE,e)); s=Vector(path(SEE,e)); look(p,s,path(LENS,e)[0],focus=max(2.2,(Vector((0,0,CZ))-p).length-1.5),f=5.6,shift=(-.15*ss(.45,1,t),0) if not tall else (0,-.10*ss(.45,1,t)))
    th=math.radians(104)*ss(.02,.36,t); [setattr(d,'rotation_euler',(0,0,-pi+s_*th)) for d,s_ in DOOR]; w=(i-STORY)/LOOP if i>=STORY else 0; q=spun(t)-END
    for o,a,laps in ARMS: o.rotation_euler.z=a+laps*tau*q*.55
    for o,laps,a,teeth in TURN: o.rotation_euler.z=a+laps*tau*q*.6+(tau/teeth*2*w*(1 if laps>0 else -1) if teeth else 0)
    for o,k in SWAY: z=ss(PULL,PULL+.1,t); o.rotation_euler=(.012*z*beat(i,1,k),.016*z*beat(i,1+k%2,k*2),0)
    LEV.rotation_euler=(0,lerp(-.62,.62,ss(PULL-.05,PULL+.02,t)),0); SUNW.default_value=1.2*math.sin(tau*(i-STORY)/LOOP)*.18; pl.data.energy=1500*(1+.03*beat(i,2))
    for o,f,a,b in FL: k=1+.10*beat(i,a,f)+.07*beat(i,b,f*2); g_=o.get('s0') or o.scale[0]; o['s0']=g_; o.scale=(g_*(2-k),g_*(2-k),g_*k); o.rotation_euler=(.07*beat(i,a,f+1),.07*beat(i,b,f),0)
    for q_,e0,f,a in CL: q_.data.energy=e0*(1+.07*beat(i,a,f)+.04*beat(i,8,f*2))
if FR==['path']:                                                                    # nothing may touch the lens
    for i in range(0,150,2): setf(i,i/149); bpy.context.view_layer.update(); d=min(((g.matrix_world.translation-co.location).length-SET[q][2],q) for q,(g,*_) in enumerate(GL)); f=co.matrix_world.to_3x3()@Vector((0,0,-1)); print(i,[round(v,2) for v in co.location],round(d[0],2),d[1])
    sys.exit()
run(setf,.28,bounces=6)
