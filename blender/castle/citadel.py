# Citadel: a sea fortress that throws bolts of light at its own walls. Fourteen towers, one for each check. A tower's lamp lights when its wall has held.
# Sizes are metres. usage: python citadel.py W H samples outdir frames...|all
from kit import *
from kit import _h
R=random.Random(11); pi=math.pi
def glow(name,col,e): m=mat(name,col,emit=e); return m,bsdf(m).inputs['Emission Strength']
# ---------- the ground: a sea stack that climbs towards the back
def G(x,y): return 25+(np.asarray(y)+38)*.20
TW=[(-15,-39,4.3,17,11),(1,-41,4.3,17,11),(19,-36,5.0,23,14),(35,-24,4.2,19,12),(45,-5,5.4,29,16),(43,16,4.3,22,12),(31,33,5.0,27,14),(12,41,4.4,23,12),(-9,42,4.8,29,15),(-27,34,4.2,22,12),(-39,17,4.8,26,14),(-45,-2,5.6,33,17),(-39,-20,4.2,20,12),(-29,-33,4.8,24,14)]; T=len(TW)
def tower(x,y,z0,r,h,rf,yaw,style=0,lit=(),flag=True):
    """Battered drum, string courses, a gallery on corbels, battlements, and a slate spire on a set-back lantern storey."""
    M=frame((x,y,z0),yaw); b=drum(M,r,1.1,h*.5); U=tau*r; blocks('stone',b,U,h,.92,.45,v0=-7); sheet('mortar',b,U,h,48,14,-.01,-7)
    rng=lambda z,rr,hh,p: turned('trim',M,[(rr-.3,z),(rr+p,z+.05),(rr+p*1.15,z+hh*.5),(rr+p*.6,z+hh),(rr-.3,z+hh)],72,1.08)
    rng(h*.52,r,.42,.24); rng(h*.80,r,.30,.16); n=int(U/1.15); ov=.95; q=h-1.9
    for i in range(n):
        N_=frame((x,y,z0),yaw+i*tau/n)
        for k,(dx,hh) in enumerate(((.30,.5),(.62,.5),(ov+.10,.55))): bx('trim',N_,(r+dx/2-.05,0,q+.25+k*.5),(dx+.1,.44,hh))
    turned('stone',M,[(r-.2,h-.45),(r+ov,h-.45),(r+ov,h-.05),(r-.4,h-.05)],72,.9); rr=r+ov
    if style==0:
        p=drum(M,rr); blocks('stone',p,tau*rr,h+1.15,.80,.40,v0=h-.05); pi_=drum(M,rr-.5); sheet('stone',pi_,tau*rr,h+1.15,48,1,0,h-.05,.8); turned('trim',M,[(rr-.55,h+1.13),(rr+.16,h+1.13),(rr+.16,h+1.32),(rr-.55,h+1.32)],72); m=max(8,int(tau*rr/2.1))
        for i in range(m): N_=frame((x,y,z0),yaw+(i+.5)*tau/m); w=tau*rr/m*.58; bx('stone',N_,(rr-.24,0,h+1.95),(.62,w,1.35)); bx('trim',N_,(rr-.24,0,h+2.70),(.80,w+.16,.20),1.1); bx('dark',N_,(rr+.08,0,h+1.95),(.02,.13,.8),1.)
        s=r-.55; top=h+3.6; d=drum(M,s); blocks('stone',d,tau*s,top,.8,.42,v0=h); sheet('mortar',d,tau*s,top,40,4,-.01,h)
    else: s=rr; top=h+3.1; d=drum(M,s); blocks('stone',d,tau*s,top,.8,.42,v0=h-.05); sheet('mortar',d,tau*s,top,48,4,-.01,h-.05)
    k=9 if style else 7
    for i in range(k): N_=frame((x,y,z0),yaw+(i+.5)*tau/k); light_window(N_,s,top-2.25 if style else top-1.6,.62 if style else .5,1.45 if style else 1.0,lit and R.random()<.8)
    turned('trim',M,[(s-.2,top-.1),(s+.42,top-.02),(s+.46,top+.2),(s-.2,top+.25)],64); cone('slate',M,s+.05,rf,.40,.46,.75,top+.15)
    turned('gold',M,[(.0,top+rf+1.7),(.05,top+rf+.75),(.20,top+rf+.55),(.24,top+rf+.36),(.10,top+rf+.12),(.20,top+rf-.05),(.30,top+rf-.35)],20)
    if rf>10:
        for i in range(4):                                                          # dormers half way up the spire
            a=yaw+i*pi/2+pi/4; zt=.28; rd=(s+.05)*(1-zt)*.93; N_=frame((x+rd*math.cos(a),y+rd*math.sin(a),z0+top+zt*rf),a+pi/2); bx('trim',N_,(0,.25,.15),(1.0,1.6,1.6)); window(frame(tuple(tf(N_,(0,-.56,-.45))[0]),a+pi/2),.5,1.1,'pane' if R.random()<.7 else 'dim',bars=0,rows=2,fr=.12,out=.1)
            for sg in(-1,1): Q=N_@A(Matrix.Translation((sg*.36,.35,1.32))@Matrix.Rotation(sg*.95,4,'Y')); bx('slate',Q,(0,0,0),(1.05,1.9,.09))
    for a,z in((0,.30),(0,.66),(1.15,.45),(-1.15,.45),(.62,.66),(-.62,.66),(pi*.8,.55),(-pi*.8,.55)):
        N_=frame((x,y,z0),yaw+a); (light_window(N_,r+.55*clamp(1-z*2),h*z,.44,1.55,True) if (z>.6 or R.random()<.35) and lit!=() else arrow(N_,r+1.1*max(0,1-z*2)**2,h*z))
    return Vector((x,y,z0+top+rf+1.6))
def light_window(N_,r,z,w,h,on=True):
    m='pane' if on else 'dim'; t=RNG.uniform(.35,1.25); bx(m,N_,(r+.14,0,z+h/2),(.02,w,h),t); [bx('trim',N_,(r+.12,s*(w/2+.12),z+h/2),(.36,.22,h+.2)) for s in(-1,1)]; bx('trim',N_,(r+.14,0,z+h+.14),(.42,w+.62,.30)); bx('trim',N_,(r+.16,0,z-.10),(.50,w+.66,.20)); bx('lead',N_,(r+.16,0,z+h/2),(.03,.05,h)); bx('lead',N_,(r+.16,0,z+h*.62),(.03,w,.05))
def arrow(N_,r,z): bx('dark',N_,(r+.13,0,z+.9),(.03,.14,1.8),1.); bx('dark',N_,(r+.13,0,z+1.05),(.03,.55,.13),1.); [bx('trim',N_,(r+.06,s*.42,z+.9),(.22,.26,2.2)) for s in(-1,1)]; bx('trim',N_,(r+.07,0,z+2.05),(.24,1.1,.26))
def facade(M,U,V,wins,v0=0.,pane=.75,stone='stone',bars=1):
    """A dressed wall with tall windows let into it. wins: (middle, sill, width, height)."""
    f=flat(M); sheet('mortar',f,U,V,max(2,int(U/3)),max(2,int(V/3)),0,v0); cols={}
    for w in wins: cols.setdefault((round(w[0],2),w[2]),[]).append(w)
    x=0
    def strip(a,b,z0,z1,keep=None,s=1.):
        if b-a>.12 and z1-z0>.12: g=M@A(Matrix.Translation((a,0,0))); blocks(stone,flat(g),b-a,z1,.95*s,.46*s,v0=z0,keep=None if keep is None else (lambda u,v:keep(u+a,v)))
    for (c,w),ws in sorted(cols.items()):
        strip(x,c-w/2-.12,v0,V); z=v0
        for _,s,_,h in sorted(ws,key=lambda q:q[1]):
            strip(c-w/2-.12,c+w/2+.12,z,s-.05); sp=s+h-w*.86; strip(c-w/2-.12,c+w/2+.12,sp,s+h+.45,lambda u,v,c=c,sp=sp,w=w:np.hypot(np.abs(u-c)+w/2,v-sp)>w*1.10,.42); z=s+h+.45; window(M@A(Matrix.Translation((c,0,s))),w,h,'pane' if R.random()<pane else 'dim',bars=bars if w>1.2 else 0,rows=max(2,int(h/1.1)),fr=.20*w**.5+.06,out=.30)
        strip(c-w/2-.12,c+w/2+.12,z,V); x=c+w/2+.12
    strip(x,U,v0,V)
def battlement(M,U,z,both=False):
    """Corbels, wall walk, merlons with stone caps."""
    n=max(2,int(U/1.25))
    for i in range(n): x=(i+.5)*U/n; bx('trim',M,(x,-.22,z-.85),(.42,.55,.45)); bx('trim',M,(x,-.40,z-.45),(.42,.90,.42))
    bx('trim',M,(U/2,-.15,z-.13),(U,1.5,.26)); W2=M@A(Matrix.Translation((0,-.80,z))); blocks('stone',flat(W2),U,1.05,.85,.40); bx('mortar',W2,(U/2,.25,.52),(U,.46,1.05),.8); bx('trim',W2,(U/2,.2,1.10),(U,.72,.14)); m=max(1,int(U/2.15))
    for i in range(m): x=(i+.5)*U/m; w=U/m*.60; bx('stone',W2,(x,.2,1.80),(w,.58,1.30)); bx('trim',W2,(x,.2,2.52),(w+.16,.78,.20),1.1); bx('dark',W2,(x,-.095,1.8),(.13,.02,.8),1.)
def curtain(A_,B_,ha,hb):
    a=Vector((A_[0],A_[1])); b=Vector((B_[0],B_[1])); d=(b-a); L=d.length; d/=L; a=a+d*(A_[2]-.4); U=L-A_[2]-B_[2]+.8; base=min(ha,hb); top=max(ha,hb)+9.5-base; M=frame((a.x,a.y,base),math.atan2(d.y,d.x)); blocks('stone',flat(M),U,top,.98,.47,v0=-8); sheet('mortar',flat(M),U,top,6,6,0,-8); battlement(M,U,top)
    M2=frame((a.x+d.x*U-d.y*2.2,a.y+d.y*U+d.x*2.2,base),math.atan2(d.y,d.x)+pi); blocks('stone',flat(M2),U,top,1.3,.6); sheet('mortar',flat(M2),U,top,4,4); bx('trim',M,(U/2,1.1,top),(U,2.3,.2))
    n=int(U/7.5)
    for i in range(1,n+1): x=i*U/(n+1); bx('stone',M,(x,-.5,top*.30-4),(1.5,1.2,top*.6+8)); [bx('trim',M,(x,-.42+k*.18,top*.60+.2+k*.28),(1.6,1.2-.36*k,.32)) for k in range(3)]
    for i in range(int(U/4)): x=(i+.5)*U/int(U/4); arrow(frame(tuple(tf(M,(x,0,0))[0]),math.atan2(d.y,d.x)-pi/2),0,top*.62)
    return M,U,top
TIP=[];BASE=[]
for i,(x,y,r,h,rf) in enumerate(TW): z=float(G(x,y)); a=math.atan2(y,x*1.05); TIP.append(tower(x,y,z,r,h,rf,a,1 if i in(2,4,8,11,13) else 0,lit=(1,))); BASE.append(z)
WALL=[curtain(TW[i],TW[(i+1)%T],BASE[i],BASE[(i+1)%T]) for i in range(T)]
# ---------- the gate between the first two towers: a deep pointed arch, a portcullis, a wooden door behind it
gM,gU,gT=WALL[0]; gc=gU/2
for k in range(3): 
    o=A(lancet(4.2-.45*k,6.6-.35*k,14)); n=len(o)
    for j in range(n-1):
        p,q=o[j],o[j+1]; c_=(p+q)/2; L_=np.linalg.norm(q-p); m_=max(1,int(L_/.7))
        for s_ in range(m_): e=p+(q-p)*(s_+.5)/m_; Q=gM@A(Matrix.Translation((gc+e[0],-1.15+k*.3,e[1]-1))@Matrix.Rotation(-math.atan2(q[1]-p[1],q[0]-p[0]),4,'Y')); bx('trim',Q,(0,0,0),(L_/m_*.94,.55,.62))
bx('ember',gM,(gc,-.16,1.8),(3.2,.05,5.4),1.); [bx('iron',gM,(gc-1.5+j*.43,-.55,1.9),(.11,.11,5.6)) for j in range(8)]; [bx('iron',gM,(gc,-.55,-.6+j*.62),(3.3,.10,.10)) for j in range(9)]
# ---------- keep, great hall, chapel, houses
def boxhouse(cx,cy,z,w,d,h,yaw,win,rf,hip=False,butt=0,row=None):
    """Four dressed walls and a steep slate roof. win(w): windows for a wall that wide."""
    C0=frame((cx,cy,z),yaw)
    for k in range(4):
        ww,dd=(w,d) if k%2==0 else (d,w); M=C0@A(Matrix.Rotation(k*pi/2,4,'Z')@Matrix.Translation((-ww/2,-dd/2,0))); facade(M,ww,h,win(ww,k),v0=-5); bx('trim',M,(ww/2,-.15,h-.15),(ww+.8,.7,.42)); bx('trim',M,(ww/2,-.1,.5),(ww+.4,.5,.4))
        if butt and k in(0,2):
            n=butt
            for j in range(n+1):
                x=j*ww/n; bx('stone',M,(x,-.75,h*.36-2),(1.1,1.7,h*.72+4)); [bx('trim',M,(x,-.65+.25*s,h*.72+.2+.4*s),(1.2,1.6-.5*s,.42)) for s in range(3)]; bx('stone',M,(x,-.15,h*.86),(.95,.8,h*.28)); bx('trim',M,(x,-.3,h+1.1),(.7,.7,2.0)); turned('trim',M@A(Matrix.Translation((x,-.3,h+2.1))),[(.55,0),(.38,.35),(.05,2.0),(0,2.1)],4)
    hs=math.hypot(d/2+.7,rf); an=math.atan2(rf,d/2+.7)
    for k in(0,2): M=C0@A(Matrix.Rotation(k*pi/2,4,'Z')@Matrix.Translation((0,-d/2-.7,h))@Matrix.Rotation(-(pi/2-an),4,'X')); slope('slate',M,w+1.0,hs,.42,.48,inset=d/2*.8 if hip else 0)
    if hip:
        for k in(1,3): r2=d/2*.8; M=C0@A(Matrix.Rotation(k*pi/2,4,'Z')@Matrix.Translation((0,-w/2-.5,h))@Matrix.Rotation(-math.atan2(r2,rf),4,'X')); slope('slate',M,d+1.4,math.hypot(r2,rf),.42,.48,inset=(d+1.4)/2-.05)
    else:
        for k in(1,3):
            M=C0@A(Matrix.Rotation(k*pi/2,4,'Z')@Matrix.Translation((-d/2,-w/2,h))); blocks('stone',flat(M),d,rf,.9,.45,keep=lambda u,v:v<rf*(1-np.abs(u-d/2)/(d/2))-.1); pile('mortar').add(tf(M,[(0,0,0),(d,0,0),(d/2,0,rf)]),[(0,1,2,2)],.8)
            for s in(-1,1):
                n=int(hs/.9)
                for j in range(n): t=(j+.5)/n; bx('trim',M,(d/2+s*(d/2+.4)*(1-t),-.12,rf*t+.25),(.75,.8,.55))
            if d>8: window(M@A(Matrix.Translation((d/2,0,rf*.18))),d*.18,rf*.42,'pane',bars=1,rows=3)
    bx('gold' if butt else 'trim',C0,(0,0,h+rf+.05),(w*(.2 if hip else 1)+.6,.3,.3)); return C0
def rows(*z,step=4.2,w=1.2,h=3.2): return lambda W_,k: [((j+.5)*W_/max(1,int(W_/step)),s,w,h) for s in z for j in range(max(1,int(W_/step)))]
KX,KY=6,9; KZ=float(G(KX,KY)); KH=37; kc=boxhouse(KX,KY,KZ,21,17,KH,.0,rows(6,14.5,23,31,step=4.6,w=1.3,h=3.6),15,hip=True)
for k in range(4): ww,dd=(21,17) if k%2==0 else (17,21); battlement(kc@A(Matrix.Rotation(k*pi/2,4,'Z')@Matrix.Translation((-ww/2,-dd/2,0))),ww,KH+.6)
for j,(sx,sy) in enumerate(((-1,-1),(1,-1),(-1,1),(1,1))): tower(KX+sx*10.8,KY+sy*8.8,KZ,2.7,KH+(4,8,9,5)[j],(10,12,12,10)[j],math.atan2(sy,sx),1,lit=(1,),flag=False)
BX,BY=-9,15; BZ0=float(G(BX,BY)); BH=61; Mb=frame((BX,BY,BZ0)); 
def beacon():
    r=4.7; d=drum(Mb,r,1.6,BH*.4); blocks('stone',d,tau*r,BH,.92,.46,v0=-4); sheet('mortar',d,tau*r,BH,48,20,-.01,-4)
    for z in(.22,.42,.62,.80): turned('trim',Mb,[(r-.3,BH*z),(r+.3,BH*z+.05),(r+.34,BH*z+.3),(r-.3,BH*z+.5)],72)
    for q in range(7):
        for j in range(6): light_window(frame((BX,BY,BZ0),j*tau/6+q*.42-pi/2),r+.9*max(0,1-(7+q*7.6)/(BH*.4))**2,7+q*7.6,.62,2.1,R.random()<.85)
    for i in range(26):
        N_=frame((BX,BY,BZ0),i*tau/26); [bx('trim',N_,(r+dx/2,0,BH-1.7+k*.55),(dx+.1,.5,.55)) for k,dx in enumerate((.5,1.0,1.5))]
    turned('trim',Mb,[(r-.5,BH),(r+1.7,BH),(r+1.75,BH+.4),(r-.5,BH+.4)],72); [bx('trim',frame((BX,BY,BZ0),i*tau/40),(r+1.5,0,BH+.95),(.2,.22,1.1)) for i in range(40)]; turned('trim',Mb,[(r+1.3,BH+1.5),(r+1.7,BH+1.5),(r+1.7,BH+1.72),(r+1.3,BH+1.72)],72)
    for i in range(8): Q=frame((BX,BY,BZ0),i*tau/8+.2)@A(Matrix.Translation((3.5,0,BH+.4))); turned('trim',Q,[(.55,0),(.55,.4),(.34,.6),(.30,6.0),(.5,6.4),(.6,6.9)],16); 
    turned('trim',Mb,[(2.6,BH+7.2),(4.3,BH+7.1),(4.5,BH+7.5),(4.4,BH+8.0),(2.6,BH+8.0)],64); cone('slate',Mb,4.2,14,.4,.46,.8,BH+7.9); turned('gold',Mb,[(0,BH+26),(.08,BH+23.6),(.34,BH+23),(.42,BH+22.5),(.16,BH+22),(.4,BH+21.2)],24)
beacon(); CORE=Vector((BX,BY,BZ0+BH+3.8)); TIPB=Vector((BX,BY,BZ0+BH+25.5))
hallw=lambda W_,k: [((j+.5)*W_/6,4.2,2.7,10.6) for j in range(6)] if k%2==0 else [(W_/2,5,3.4,10)]
HX,HY=-15,-13; HZ=float(G(HX,HY)); boxhouse(HX,HY,HZ,33,13,17.5,-.10,hallw,12.5,butt=6)
CXh,CYh=23,-7; CZ=float(G(CXh,CYh)); boxhouse(CXh,CYh,CZ,12,19,14,-.35,lambda W_,k:[((j+.5)*W_/4,3.5,1.9,8) for j in range(4)] if W_>15 else [(W_/2,3,4.4,10)],12)
for x,y,w,d,h,a,rf in((-31,-6,10,8,9,.5,8),(31,14,11,8,10,-.8,8),(-24,20,12,9,11,.4,9),(22,26,12,8,10,.2,8),(4,-27,9,7,6,.05,7),(-31,8,8,7,12,1.2,8),(33,0,8,7,9,1.4,7),(14,-22,8,7,7,.5,7)): boxhouse(x,y,float(G(x,y)),w,d,h,a,rows(2.5,*( [6.5] if h>8 else []),step=2.8,w=.8,h=1.7),rf)
for x,y,z in((-24,-13,34),(-6,-14,34),(27,-6,30),(-31,-5,20),(33,14,21),(-23,21,24),(5,-27,16),(15,-21,17)):
    M=frame((x,y,float(G(x,y)))); bx('stone',M,(0,0,z/2),(1.4,1.4,z)); bx('trim',M,(0,0,z),(1.8,1.8,.4)); [turned('trim',M@A(Matrix.Translation((s*.35,0,z+.2))),[(.25,0),(.2,.9),(.27,1.0)],10) for s in(-1,1)]
# ---------- the viaduct: tall arches over the water, out to the headland
va=Vector((gM[0,3]+gM[0,0]*gc,gM[1,3]+gM[1,0]*gc,0)); VD=Vector((-.80,-.60,0)).normalized(); VY=math.atan2(-VD.y,-VD.x); VZ=float(BASE[0])-1.0; SP,NA=13.5,10; VL=SP*NA; Mv=frame((va.x+VD.x*(VL+1),va.y+VD.y*(VL+1),0),VY)
def archh(u): x=np.abs((np.asarray(u)%SP)-SP/2); r=4.9; s=VZ-9.5; return np.where(x<r,s+np.sqrt(np.maximum(0,(r*1.25)**2-(x+r*.25)**2))*1.0,-6)
for sd in(0,1):
    Ms=Mv@A(Matrix.Translation((0 if not sd else VL,-3.1 if not sd else 3.1,0))@Matrix.Rotation(sd*pi,4,'Z')); blocks('stone',flat(Ms),VL,VZ+1.0,.9,.48,v0=VZ-9.5,keep=lambda u,v:(v>archh(u)+.3)&(v>archh(u-.4)+.1)&(v>archh(u+.4)+.1)); [blocks('stone',flat(Ms@A(Matrix.Translation((max(0,a*SP-1.85),0,0)))),1.85 if a in(0,NA) else 3.7,VZ-9.5,.95,.48,v0=-3) for a in range(NA+1)]; us=np.linspace(0,VL,NA*48+1); lo=archh(us); n=len(us); pile('mortar').add(tf(Ms,np.concatenate([np.stack([us,0*us,lo],1),np.stack([us,0*us,0*us+VZ+1],1)])),[(i,i+1,n+i+1,n+i) for i in range(n-1)],.8); bx('trim',Ms,(VL/2,-.12,VZ-.1),(VL,.6,.35)); bx('trim',Ms,(VL/2,.2,VZ+1.05),(VL,.7,.2))
    for a in range(NA):
        for j in range(25):
            x=-4.9+9.8*(j+.5)/25; z=float(archh(SP/2+x)); dz=float(archh(SP/2+x+.05)-archh(SP/2+x-.05))/.1; Q=Ms@A(Matrix.Translation((a*SP+SP/2+x,-.12,z+.12))@Matrix.Rotation(-math.atan(max(-6,min(6,dz))),4,'Y')); bx('trim',Q,(0,0,.1),(.42*math.hypot(1,min(3,abs(dz))),.42,.75))
        bx('stone',Ms,(a*SP,-.7,VZ/2-3),(1.7,1.4,VZ+1),taper=.75); bx('trim',Ms,(a*SP,-.35,VZ+1.5),(1.1,1.1,1.1))
us=np.linspace(0,VL,NA*48+1); lo=archh(us); n=len(us); pile('stone').add(tf(Mv,np.concatenate([np.stack([us,0*us-3.1,lo],1),np.stack([us,0*us+3.1,lo],1)])),[(i,n+i,n+i+1,i+1) for i in range(n-1)],.7); bx('trim',Mv,(VL/2,0,VZ-.1),(VL,6.2,.3),.8)
# ---------- rock. A cliff wrapped round the outline of the walls, split by weather and stepped by its own beds
def cliff(cx,cy,out,top,nu,nv,seed,flare=16,cap=True,low=-8.):
    a=np.linspace(0,tau,nu,endpoint=False); v=np.linspace(0,1,nv); AA,VV=np.meshgrid(a,v); r0=out(AA); zt=top(cx+r0*np.cos(AA),cy+r0*np.sin(AA)); z=low+(zt-low)*VV; prof=flare*(1-VV)**1.7+1.5*(1-VV); p=np.stack([cx+(r0+prof)*np.cos(AA),cy+(r0+prof)*np.sin(AA),z],-1)
    q=p*np.array([1,1,.45]); d=5.5*ridge(q/21,5,seed)+2.6*ridge(p*np.array([1,1,.25])/7,5,seed+3)+.9*fbm(p/2.1,4,seed+7); bed=np.floor(p[...,2]/2.7+1.2*field(p/19,seed+9)); d=d+1.1*(_h(bed.astype(np.int64),bed.astype(np.int64)*0,bed.astype(np.int64)*0,seed)-.5); fade=np.clip((1-VV)*7,0.0,1); d=(d-1.5)*fade; p[...,0]+=d*np.cos(AA); p[...,1]+=d*np.sin(AA); p[...,2]+=.5*fbm(p/5,3,seed+5)*fade
    P_=p.reshape(-1,3); i=(np.arange(nu)[None]+np.arange(nv-1)[:,None]*nu).ravel(); j=((np.arange(nu)+1)%nu)[None]+np.arange(nv-1)[:,None]*nu; j=j.ravel(); pile('rock').add(P_,np.stack([i,j,j+nu,i+nu],1),1.)
    if cap:
        k=np.linspace(1,0,40); rr=(p[-1,:,:2]-(cx,cy)); xy=(cx,cy)+k[:,None,None]*rr[None]; zz=top(xy[...,0],xy[...,1])+.35*fbm(np.concatenate([xy/4,0*xy[...,:1]],-1),4,seed+11)*np.minimum(1,(1-k)*9)[:,None]; pile('rock').add(np.concatenate([xy,zz[...,None]],-1),np.stack([(np.arange(nu)[None]+np.arange(39)[:,None]*nu).ravel(),(((np.arange(nu)+1)%nu)[None]+np.arange(39)[:,None]*nu).ravel(),(((np.arange(nu)+1)%nu)[None]+np.arange(1,40)[:,None]*nu).ravel(),(np.arange(nu)[None]+np.arange(1,40)[:,None]*nu).ravel()],1),1.)
    return p
ta=np.array([math.atan2(y,x) for x,y,*_ in TW]); tr=np.array([math.hypot(x,y)+r+2.2 for x,y,r,*_ in TW]); o_=np.argsort(ta); ring=lambda a: np.interp((a+pi)%tau-pi,np.concatenate([ta[o_]-tau,ta[o_],ta[o_]+tau]),np.concatenate([tr[o_]]*3))+1.2*np.sin(a*5+1)
ISLE=cliff(0,0,ring,lambda x,y:G(x,y)-.4,1100,230,3)
hx,hy=va.x+VD.x*(VL+30),va.y+VD.y*(VL+30); cliff(hx,hy,lambda a:30+5*np.sin(a*2+1)+3*np.sin(a*5),lambda x,y:VZ-.6+3*fbm(np.stack([x/30,y/30,0*x],-1),3,5)*np.clip(np.hypot(x-va.x,y-va.y)/60-1.9,0,1),700,130,21,12)
for k in range(26):                                                                 # skerries and fallen blocks in the surf
    a=R.uniform(-pi,.4); d=R.uniform(72,128); x,y=d*math.cos(a),d*math.sin(a); s=R.uniform(1.5,6)*(1.5 if k%6==0 else 1); cliff(x,y,lambda a_,s=s:s*(1+.25*np.sin(a_*3+k)),lambda x_,y_,s=s,x=x,y=y,t_=R.uniform(.35,.8):s*t_*np.exp(-((x_-x)**2+(y_-y)**2)/(s*s*.9))*(1+.5*field(np.stack([x_/s*1.7,y_/s*1.7,0*x_+k],-1),k))+.1,130,34,40+k,s*.9,low=-4.)
MATS=dict(stone=scan('stone','castle_wall_varriation',3.4,(.98,.92,.84),1.0,.05,.8,gain=.9,moss=.25),trim=scan('trim','defense_wall',3.0,(1.12,1.06,.98),.95,.03,.6,gain=1.15,moss=.15),mortar=scan('mortar','castle_wall_varriation',3.4,(.42,.40,.38),1.,.03,.6),slate=scan('slate','grey_roof_01',2.6,(.36,.44,.56),.62,.03,.8,gain=.75,moss=.12),rock=scan('rock','cliff_side',13.,(.80,.76,.74),1.,.35,.75,wet=7.,moss=.45,gain=.85),dark=mat('dark',(.006,.006,.007),.9),lead=mat('lead',(.02,.02,.022),.6,.5),iron=mat('iron',(.03,.03,.032),.45,.9),gold=mat('gold',(.85,.55,.20),.25,1),ember=glow('ember',(1,.40,.10),7)[0],pane=glow('pane',(1,.40,.09),6.5)[0],dim=mat('dim',(.012,.018,.030),.12,coat=1))
def panes(m,e):
    """Old glass with a room behind it: brighter low down, uneven from light to light."""
    n=m.node_tree.nodes; l=m.node_tree.links; g=n.new('ShaderNodeNewGeometry'); at=n.new('ShaderNodeAttribute'); at.attribute_name='tone'; t=n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=1.7; t.inputs['Detail'].default_value=4; l.new(g.outputs['Position'],t.inputs['Vector']); r=n.new('ShaderNodeMapRange'); r.inputs['From Min'].default_value=.3; r.inputs['From Max'].default_value=.7; r.inputs['To Min'].default_value=e*.35; r.inputs['To Max'].default_value=e*1.6; l.new(t.outputs[0],r.inputs['Value']); q=n.new('ShaderNodeMath'); q.operation='MULTIPLY'; l.new(r.outputs[0],q.inputs[0]); l.new(at.outputs['Fac'],q.inputs[1]); l.new(q.outputs[0],bsdf(m).inputs['Emission Strength'])
def crag(m):
    '''Splits, beds and grit cut into the rock, on top of its shape.'''
    n=m.node_tree.nodes; l=m.node_tree.links; p=bsdf(m).inputs; g=n.new('ShaderNodeNewGeometry'); h=None
    w=n.new('ShaderNodeTexNoise'); w.inputs['Scale'].default_value=.35; w.inputs['Detail'].default_value=6; l.new(g.outputs['Position'],w.inputs['Vector']); wv=n.new('ShaderNodeVectorMath'); wv.operation='MULTIPLY_ADD'; l.new(w.outputs[1],wv.inputs[0]); wv.inputs[1].default_value=(3.2,3.2,3.2); l.new(g.outputs['Position'],wv.inputs[2])
    def add(o,k):
        nonlocal h
        q=n.new('ShaderNodeMath'); q.operation='MULTIPLY_ADD'; l.new(o,q.inputs[0]); q.inputs[1].default_value=k
        if h is not None: l.new(h,q.inputs[2])
        else: q.inputs[2].default_value=0
        h=q.outputs[0]
    cr=None
    for sc,st,k in((.42,(1,1,.42),1.0),(1.25,(1,1,.55),.42),(3.6,(1,1,.8),.13)):
        mp=n.new('ShaderNodeVectorMath'); mp.operation='MULTIPLY'; l.new(wv.outputs[0],mp.inputs[0]); mp.inputs[1].default_value=st
        v=n.new('ShaderNodeTexVoronoi'); v.inputs['Scale'].default_value=sc; l.new(mp.outputs[0],v.inputs['Vector']); add(v.outputs['Color'],k*.55)
        e=n.new('ShaderNodeTexVoronoi'); e.feature='DISTANCE_TO_EDGE'; e.inputs['Scale'].default_value=sc; l.new(mp.outputs[0],e.inputs['Vector']); f=n.new('ShaderNodeMapRange'); f.inputs['From Max'].default_value=.07; l.new(e.outputs[0],f.inputs['Value']); add(f.outputs[0],k*.5); cr=cr or f.outputs[0]
    t=n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=2.4; t.inputs['Detail'].default_value=13; t.inputs['Roughness'].default_value=.72; l.new(g.outputs['Position'],t.inputs['Vector']); add(t.outputs[0],.55)
    b=n.new('ShaderNodeBump'); b.inputs['Strength'].default_value=1; b.inputs['Distance'].default_value=.55; l.new(h,b.inputs['Height']); l.new(b.outputs[0],p['Normal'])
    c=n.new('ShaderNodeMapRange'); c.inputs['To Min'].default_value=.42; l.new(cr,c.inputs['Value']); d=n.new('ShaderNodeCombineColor'); [l.new(c.outputs[0],d.inputs[k]) for k in range(3)]; x=n.new('ShaderNodeMix'); x.data_type='RGBA'; x.blend_type='MULTIPLY'; x.inputs[0].default_value=1; l.new(p['Base Color'].links[0].from_socket,x.inputs[6]); l.new(d.outputs[0],x.inputs[7]); l.new(x.outputs[2],p['Base Color'])
crag(MATS['rock']); panes(MATS['pane'],3.4); flush(MATS)
# ---------- pines on every ledge that would hold one
from mathutils import noise
pine=mat('pine',(.020,.036,.022),.85,bump=2.,depth=.05,vary=.5); PN=[]
for v_ in range(5):
    bm=bmesh.new(); z_=random.Random(v_); nl=30
    for l_ in range(nl):
        zz=.07+l_*.92/nl; rr=.20*(1-l_/(nl+.5))**.9*(.86+.2*z_.random())+.012; n_=11
        for b_ in range(n_):
            a=b_*tau/n_+z_.uniform(-.25,.25)+l_*.7; L_=rr*z_.uniform(.65,1.15); c,s=math.cos(a),math.sin(a); w=.012+.020*(1-l_/nl); dz=z_.uniform(0,.02); vs=[bm.verts.new(p) for p in((0,0,zz+.02),(c*L_*.5-s*w,s*L_*.5+c*w,zz-.010),(c*L_,s*L_,zz-.040-dz),(c*L_*.5+s*w,s*L_*.5-c*w,zz-.010),(c*L_*.55,s*L_*.55,zz+.012))]
            for t_ in((0,1,4),(1,2,4),(2,3,4),(3,0,4)): bm.faces.new([vs[k] for k in t_])
    bmesh.ops.create_cone(bm,segments=7,radius1=.012,radius2=.002,depth=1.0,matrix=Matrix.Translation((0,0,.48))); PN.append(finish(bm,pine))
bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get(); rq=random.Random(3); n_=0
for q in range(9000):
    x,y=(rq.uniform(-75,75),rq.uniform(-72,70)) if q%3 else (hx+rq.uniform(-44,44),hy+rq.uniform(-44,44)); ok,p,nn,_,o,_m=S.ray_cast(dg,Vector((x,y,300)),Vector((0,0,-1)))
    if not ok or o.name[:4]!='rock' or p.z<7 or nn.z<.50 or noise.noise(Vector((x*.06,y*.06,4)))<.10: continue
    s=rq.uniform(3.5,8.5)*(.8 if nn.z<.7 else 1); o=put(PN[rq.randrange(5)],p-Vector((0,0,.3)),(rq.uniform(-.05,.05),rq.uniform(-.05,.05),rq.uniform(0,6.3))); o.scale=(s,s,s*rq.uniform(.95,1.25)); n_+=1
print('pines',n_)
# ---------- fire and lamps
WARM=(1,.50,.18); flame=glow('flame',(1,.42,.10),11)[0]; FIRE=[]
def fire(p,e,s=1,mesh_=True,rad=.25):
    li=light('POINT',p,(0,0,0),e,WARM,rad); FIRE.append((li,e,R.uniform(0,6.3),R.choice([3,4,5]),R.choice([7,8,9])))
    if mesh_: put(lathe([(0,-.45*s),(.20*s,-.30*s),(.26*s,0),(.14*s,.40*s),(0,.75*s)],flame,12),p)
for i,(M,U,top) in enumerate(WALL): p=tf(M,(U/2,.9,top+2.0))[0]; fire(tuple(p),520); put(cyl(.35,.35,MATS['iron'],r2=.45,v=16),Vector(p)-Vector((0,0,.55))); 
for x,y in((-22,-18),(-2,-24),(14,-14),(30,6),(-30,8),(10,28),(-16,28),(26,18),(-3,-6)): fire((x,y,float(G(x,y))+6),5200,1,False,.8)
for s in(-1,1): p=tf(gM,(gc+s*3.3,-2.0,4.2))[0]; fire(tuple(p),900,.8)
for a in range(NA+1):
    for sd in(-1,1):
        p=tf(Mv,(a*SP,sd*3.3,VZ+3.6))[0]; put(cyl(.07,1.6,MATS['iron'],v=8),Vector(p)-Vector((0,0,1.0))); (fire(tuple(p),260,.55) if sd<0 or a%2==0 else put(lathe([(0,-.25),(.12,-.1),(.1,.2),(0,.4)],flame,10),p))
LAMP=[]
for i,(x,y,r,h,rf) in enumerate(TW):
    a=math.atan2(y,x*1.05); c,s=math.cos(a),math.sin(a); z=BASE[i]+h*.72; d=r+2.1; m,e=glow('lamp%d'%i,(1,.46,.12),1); put(lathe([(0,-.95),(.42,-.80),(.55,0),(.46,.75),(0,.85)],m,24),(x+d*c,y+d*s,z)); put(cube((2.4,.16,.16),MATS['iron']),(x+(r+.9)*c,y+(r+.9)*s,z+1.35),(0,0,a)); put(cyl(.62,.16,MATS['iron'],v=20),(x+d*c,y+d*s,z+.92)); put(cyl(.50,.14,MATS['iron'],v=20),(x+d*c,y+d*s,z-.95)); [put(cyl(.035,1.8,MATS['iron'],v=6),(x+d*c+.54*math.cos(k*tau/6),y+d*s+.54*math.sin(k*tau/6),z)) for k in range(6)]; put(cyl(.04,.5,MATS['iron'],v=6),(x+d*c,y+d*s,z+1.15))
    LAMP.append((e,light('POINT',(x+(d+.9)*c,y+(d+.9)*s,z),(0,0,0),0,WARM,.4)))
core,cs=glow('core',(1,.52,.16),9); put(lathe([(0,-2.2),(1.2,-1.8),(1.9,0),(1.2,1.8),(0,2.2)],core,48),CORE); cl=light('POINT',CORE,(0,0,0),30000,(1,.60,.26),1.6)
# ---------- bolts and the shields that stop them
bolt,bs=glow('bolt',(.10,.36,1),5)
def shield(i):
    m=bpy.data.materials.new('sh%d'%i); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links; n.clear(); w=n.new('ShaderNodeLayerWeight'); w.inputs[0].default_value=.22; t=n.new('ShaderNodeBsdfTransparent'); e=n.new('ShaderNodeEmission'); e.inputs[0].default_value=(.10,.36,1,1); a=n.new('ShaderNodeAddShader'); o=n.new('ShaderNodeOutputMaterial'); k=n.new('ShaderNodeMath'); k.operation='MULTIPLY'; k.inputs[1].default_value=0; l.new(w.outputs[1],k.inputs[0]); l.new(k.outputs[0],e.inputs[1]); l.new(t.outputs[0],a.inputs[0]); l.new(e.outputs[0],a.inputs[1]); l.new(a.outputs[0],o.inputs[0]); return m,k.inputs[1]
ORDER=[0,13,3,10,6,1,12,7,4,9,2,11,5,8]; T0=[.07+.050*k for k in range(T)]; FLY=.13; TR=40; TAIL=[]
def curve(i,k): x,y,r,h,_=TW[i]; b=Vector((x*.97,y*.97,BASE[i]+h*.8)); m=(CORE+b)/2+Vector((-(b-CORE).y,(b-CORE).x,0)).normalized()*(18 if i%2 else -18)+Vector((0,0,34)); return CORE*(1-k)**2+m*2*k*(1-k)+b*k*k
for i in range(T):
    cu=bpy.data.curves.new('tr','CURVE'); cu.dimensions='3D'; cu.bevel_depth=.26; cu.bevel_resolution=3; q=cu.splines.new('POLY'); q.points.add(TR-1); cu.materials.append(bolt); o=bpy.data.objects.new('tr',cu); C.objects.link(o); o.visible_shadow=False
    b=light('POINT',(0,0,0),(0,0,0),0,(.45,.72,1),.6); sm,sk=shield(i); ring_=put(lathe([(math.sin(u*pi/24),-math.cos(u*pi/24)) for u in range(25)],sm,64)); ring_.visible_shadow=False; ring_.location=(TW[i][0],TW[i][1],BASE[i]+TW[i][3]*.6); TAIL.append((o,q,b,ring_,sk))
# ---------- banners
cloth=[mat('cl%d'%k,c,.7,bump=8,depth=.01) for k,c in enumerate([(.20,.022,.016),(.24,.12,.030)])]; FL=[]
for k in(0,1):
    me=bpy.data.meshes.new('fl'); X_,Y_=20,6; me.from_pydata([(0,0,0)]*((X_+1)*(Y_+1)),[],[(b*(X_+1)+a,b*(X_+1)+a+1,(b+1)*(X_+1)+a+1,(b+1)*(X_+1)+a) for b in range(Y_) for a in range(X_)]); me.materials.append(cloth[k]); me.polygons.foreach_set('use_smooth',[True]*(X_*Y_)); FL.append((me,X_,Y_,[5.4,4.2][k],[1.5,1.3][k],k*1.7))
def wind(i):
    for me,X_,Y_,L_,h_,f in FL:
        co_=[]
        for b in range(Y_+1):
            for a in range(X_+1): u,v=a/X_,b/Y_-.5; w_=tau*3*(i-STORY)/LOOP; co_+=[L_*u*.96,.42*u**.7*math.sin(u*8.5-w_+f+v*1.1)+.14*u*math.sin(u*17-tau*5*(i-STORY)/LOOP+v*2),v*h_*(1-.62*u)-.7*u*u+.12*u*math.sin(u*6-w_)]
        me.vertices.foreach_set('co',co_); me.update()
for i in range(T): put(cyl(.06,3.4,MATS['iron'],v=8),TIP[i]+Vector((0,0,1.3))); put(FL[i%2][0],TIP[i]+Vector((0,0,2.2)),(0,0,.45))
put(cyl(.09,6,MATS['iron'],v=8),TIPB+Vector((0,0,2.6))); o_=put(FL[0][0],TIPB+Vector((0,0,4.2)),(0,0,.45)); o_.scale=(1.7,)*3
# ---------- the sea: real wave lengths for each period, so three seconds of it can repeat. Foam where it meets the rock.
AZ=-1.42; cx0,cy0=235*math.cos(AZ),235*math.sin(AZ); nr,na=520,620; rr=np.concatenate([np.geomspace(6,420,nr-40),np.geomspace(430,30000,40)]); aa=np.linspace(AZ+pi-1.15,AZ+pi+1.15,na); RRg,AAg=np.meshgrid(rr,aa,indexing='ij'); SX,SY=(cx0+RRg*np.cos(AAg)).ravel(),(cy0+RRg*np.sin(AAg)).ravel()
rw=np.random.default_rng(4); WV=[]
for n,cnt,amp in((1,7,.11),(2,9,.036),(3,10,.014)):
    k0=tau/(9.81*(3/n)**2/tau)
    for _ in range(cnt): th=1.1+rw.normal(0,.75); kk=k0*rw.uniform(.82,1.22); WV.append((n,kk*math.cos(th),kk*math.sin(th),amp*rw.uniform(.6,1.3),rw.uniform(0,tau)))
far=np.clip(1-(np.hypot(SX-cx0,SY-cy0)-250)/300,0,1); PH=[(n,kx*SX+ky*SY+f,a*far) for n,kx,ky,a,f in WV]; sm=bpy.data.meshes.new('sea'); i_=(np.arange(na-1)[None]+np.arange(nr-1)[:,None]*na).ravel(); fs=np.stack([i_,i_+na,i_+na+1,i_+1],1); sm.vertices.add(len(SX)); sm.loops.add(fs.size); sm.loops.foreach_set('vertex_index',fs.ravel().astype(np.int32)); sm.polygons.add(len(fs)); sm.polygons.foreach_set('loop_start',(np.arange(len(fs))*4).astype(np.int32)); sm.update(calc_edges=True); sm.polygons.foreach_set('use_smooth',[True]*len(fs))
wl=ISLE[int(230*8/33)]; wa=np.arctan2(wl[:,1],wl[:,0]); wr=np.hypot(wl[:,0],wl[:,1]); o_=np.argsort(wa); dist=np.hypot(SX,SY)-np.interp(np.arctan2(SY,SX),wa[o_],wr[o_],period=tau); dh=np.hypot(SX-hx,SY-hy)-46; dist=np.minimum(dist,dh); up=((SX-Mv[0,3])*Mv[0,0]+(SY-Mv[1,3])*Mv[1,0]); vp=np.abs(-(SX-Mv[0,3])*Mv[1,0]+(SY-Mv[1,3])*Mv[0,0]); dp=np.hypot((up+SP/2)%SP-SP/2,np.maximum(0,vp-3))-1.; dist=np.where((up>0)&(up<VL),np.minimum(dist,dp*2.2),dist)
at=sm.attributes.new('shore','FLOAT','POINT'); at.data.foreach_set('value',np.exp(-np.maximum(dist,0)/7.).astype(np.float32))
sea=mat('sea',(.006,.018,.030),.05); p_=bsdf(sea).inputs; n=sea.node_tree.nodes; l=sea.node_tree.links; p_['IOR'].default_value=1.33; g_=n.new('ShaderNodeNewGeometry'); wm=n.new('ShaderNodeMapping'); l.new(g_.outputs['Position'],wm.inputs[0]); wt_=n.new('ShaderNodeTexNoise'); wt_.noise_dimensions='4D'; wt_.inputs['Scale'].default_value=1.5; wt_.inputs['Detail'].default_value=6; l.new(wm.outputs[0],wt_.inputs['Vector']); b_=n.new('ShaderNodeBump'); b_.inputs['Strength'].default_value=.55; b_.inputs['Distance'].default_value=.10; l.new(wt_.outputs[0],b_.inputs['Height']); l.new(b_.outputs[0],p_['Normal'])
fa=n.new('ShaderNodeAttribute'); fa.attribute_name='shore'; fn=n.new('ShaderNodeTexNoise'); fn.noise_dimensions='4D'; fn.inputs['Scale'].default_value=.42; fn.inputs['Detail'].default_value=11; fn.inputs['Roughness'].default_value=.68; fn.inputs['Distortion'].default_value=1.2; l.new(wm.outputs[0],fn.inputs['Vector']); fm=n.new('ShaderNodeMath'); fm.operation='MULTIPLY_ADD'; fm.inputs[1].default_value=.46; l.new(fa.outputs['Fac'],fm.inputs[0]); l.new(fn.outputs[0],fm.inputs[2]); fr=n.new('ShaderNodeMapRange'); fr.interpolation_type='SMOOTHSTEP'; fr.inputs['From Min'].default_value=.70; fr.inputs['From Max'].default_value=.90; l.new(fm.outputs[0],fr.inputs['Value'])
fx=n.new('ShaderNodeMix'); fx.data_type='RGBA'; l.new(fr.outputs[0],fx.inputs[0]); fx.inputs[6].default_value=(.006,.018,.030,1); fx.inputs[7].default_value=(.55,.60,.64,1); l.new(fx.outputs[2],p_['Base Color']); fq=n.new('ShaderNodeMapRange'); fq.inputs['To Min'].default_value=.05; fq.inputs['To Max'].default_value=.85; l.new(fr.outputs[0],fq.inputs['Value']); l.new(fq.outputs[0],p_['Roughness']); sm.materials.append(sea); put(sm)
sco=np.stack([SX,SY,0*SX],1).astype(np.float32)
def swell(i): sco[:,2]=sum(a*np.sin(f-tau*n*(i-STORY)/LOOP) for n,f,a in PH); sm.vertices.foreach_set('co',sco.ravel()); sm.update()
# ---------- boats
plank=wood('plank',(.05,.028,.014),(.13,.075,.038),(.8,6,6),.6)
def boat(x,y,rz,s=1):
    e=empty((x,y,0),(0,0,rz)); vs=[];K=18
    for q in range(K+1): u=q/K*2-1; w=1.35*(1-abs(u)**2.6)**.7; z=.75+.7*u*u; vs+=[(u*4.4,-w,z),(u*4.1,-w*.75,.15),(u*3.9,-w*.2,-.35),(u*3.9,w*.2,-.35),(u*4.1,w*.75,.15),(u*4.4,w,z)]
    me=bpy.data.meshes.new('bt'); me.from_pydata(vs,[],[(q*6+j,q*6+j+1,q*6+j+7,q*6+j+6) for q in range(K) for j in range(5)]); me.materials.append(plank); o=put(me,parent=e,smooth=True); md=o.modifiers.new('s','SOLIDIFY'); md.thickness=.12; [put(cube((.4,2.2,.08),plank),(x_,0,.55),parent=e) for x_ in(-1.8,.2,2)]; put(cyl(.07,4.4,plank,v=8),(-3.1,0,2.6),parent=e); put(lathe([(0,-.32),(.2,-.26),(.24,0),(.2,.26),(0,.32)],flame,16),(-3.1,0,4.6),parent=e); e.scale=(s,)*3; li=light('POINT',(-2.6,0,4.4),(0,0,0),700,WARM,.2); li.parent=e; return e,rz
BO=[boat(20,-104,.35,1.1),boat(-42,-128,2.7,1.)] if not tall else [boat(12,-108,.35,1.1),boat(-14,-132,2.7,1.)]
# ---------- the sky: the site's own galaxy, a violet dusk still on the horizon
wd=world((.05,.09,.20),.03); g=wd.node_tree; N_=g.nodes.new; Lk=g.links.new; bgd=next(x for x in g.nodes if x.type=='BACKGROUND'); tc=N_('ShaderNodeTexCoord'); mp=N_('ShaderNodeMapping'); mp.inputs['Rotation'].default_value=(.62,.25,.55); Lk(tc.outputs['Generated'],mp.inputs[0]); sx_=N_('ShaderNodeVectorMath'); sx_.operation='DOT_PRODUCT'; Lk(tc.outputs['Generated'],sx_.inputs[0]); BN=Vector((.70,.30,-.64)).normalized(); sx_.inputs[1].default_value=tuple(BN); BZ=sx_.outputs['Value']; se=N_('ShaderNodeSeparateXYZ'); Lk(tc.outputs['Generated'],se.inputs[0])
def ma(op,a,b=None):
    x=N_('ShaderNodeMath'); x.operation=op
    for j,v in enumerate((a,b)):
        if v is not None: (Lk(v,x.inputs[j]) if hasattr(v,'node') else setattr(x.inputs[j],'default_value',v))
    return x.outputs[0]
def nz_(s,d,r_=.6,dist=0): x=N_('ShaderNodeTexNoise'); x.inputs['Scale'].default_value=s; x.inputs['Detail'].default_value=d; x.inputs['Roughness'].default_value=r_; x.inputs['Distortion'].default_value=dist; Lk(mp.outputs[0],x.inputs['Vector']); return x.outputs[0]
n1,n2,n3=nz_(3.2,12,.66,.5),nz_(7,14,.70,.35),nz_(620,1); band_=ma('POWER',2.718,ma('MULTIPLY',ma('POWER',ma('ADD',BZ,ma('MULTIPLY',ma('SUBTRACT',n1,.5),.28)),2),-42)); lane=ma('SUBTRACT',1,ma('MULTIPLY',ma('MULTIPLY',ma('POWER',2.718,ma('MULTIPLY',ma('POWER',BZ,2),-160)),ma('MINIMUM',ma('MULTIPLY',ma('MAXIMUM',ma('SUBTRACT',n2,.40),0),6),1)),.92)); glowb=ma('MULTIPLY',ma('MULTIPLY',band_,lane),ma('ADD',.25,ma('MULTIPLY',n2,1.2))); dots_=ma('MULTIPLY',ma('POWER',ma('MAXIMUM',ma('SUBTRACT',n3,.675),0),1.4),ma('ADD',.8,ma('MULTIPLY',band_,7)))
rp=N_('ShaderNodeValToRGB'); e_=rp.color_ramp.elements; e_[0].color=(.08,.13,.34,1); e_[0].position=.25; e_[1].color=(1.0,.52,.26,1); e_[1].position=.8; k_=e_.new(.52); k_.color=(.50,.24,.60,1); Lk(ma('ADD',ma('MULTIPLY',n1,.55),ma('MULTIPLY',glowb,.55)),rp.inputs[0]); mx=N_('ShaderNodeVectorMath'); mx.operation='SCALE'; Lk(rp.outputs[0],mx.inputs[0]); hz=ma('MAXIMUM',se.outputs[2],0); Lk(ma('MULTIPLY',ma('ADD',ma('MULTIPLY',glowb,.24),ma('ADD',.014,ma('MULTIPLY',dots_,2.8))),ma('MINIMUM',ma('ADD',.15,ma('MULTIPLY',hz,6)),1)),mx.inputs['Scale'])
HZ_=(.052,.040,.095); hc=N_('ShaderNodeVectorMath'); hc.operation='SCALE'; hc.inputs[0].default_value=HZ_; Lk(ma('POWER',2.718,ma('MULTIPLY',hz,-6.5)),hc.inputs['Scale']); ad=N_('ShaderNodeVectorMath'); Lk(mx.outputs[0],ad.inputs[0]); Lk(hc.outputs[0],ad.inputs[1]); Lk(ad.outputs[0],bgd.inputs[0]); bgd.inputs[1].default_value=1.25
light('SUN',(-7,.6,4.6),(0,0,0),3.4,(.52,.68,1),.012); light('SUN',(-2,-6,3.2),(0,0,0),.75,(.46,.52,1),.7)
air(tuple(c*1.25 for c in HZ_),.00085,46,skip=('mist','flame','core','bolt','pane')+tuple('lamp%d'%i for i in range(T))+tuple('sh%d'%i for i in range(T)))
BANK=[]
def bank(x,y,w,h,k,seed,rz=0,z=-1):
    m=bpy.data.materials.new('mist'); m.use_nodes=True; g=m.node_tree; g.nodes.clear(); n=g.nodes.new; l=g.links.new
    def mt(op,a,b=None):
        q=n('ShaderNodeMath'); q.operation=op
        for j,v in enumerate((a,b)):
            if v is not None: (l(v,q.inputs[j]) if hasattr(v,'node') else setattr(q.inputs[j],'default_value',v))
        return q.outputs[0]
    uv=n('ShaderNodeTexCoord'); sp=n('ShaderNodeSeparateXYZ'); l(uv.outputs['UV'],sp.inputs[0]); U_,V_=sp.outputs[0],sp.outputs[1]; tot=None; dr=[]
    for j in(0,1):
        up=n('ShaderNodeValue'); we=n('ShaderNodeValue'); dr.append((up.outputs[0],we.outputs[0])); cb=n('ShaderNodeCombineXYZ'); l(mt('ADD',mt('MULTIPLY',U_,w/h*.8),up.outputs[0]),cb.inputs[0]); l(mt('MULTIPLY',V_,1.5),cb.inputs[1]); cb.inputs[2].default_value=seed*3.7+j*9.1; t=n('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=1.1; t.inputs['Detail'].default_value=8; t.inputs['Roughness'].default_value=.55; t.inputs['Distortion'].default_value=.6; l(cb.outputs[0],t.inputs['Vector']); q=n('ShaderNodeMapRange'); q.interpolation_type='SMOOTHSTEP'; q.inputs['From Min'].default_value=.34; q.inputs['From Max'].default_value=.74; l(t.outputs[0],q.inputs['Value']); q=mt('MULTIPLY',q.outputs[0],we.outputs[0]); tot=q if tot is None else mt('ADD',tot,q)
    ed=mt('MINIMUM',mt('MULTIPLY',mt('MULTIPLY',U_,mt('SUBTRACT',1,U_)),6),1); f=mt('MULTIPLY',mt('POWER',mt('SUBTRACT',1,V_),1.6),mt('MINIMUM',mt('MULTIPLY',V_,7),1)); al=mt('MULTIPLY',mt('MULTIPLY',tot,ed),mt('MULTIPLY',f,k)); tr=n('ShaderNodeBsdfTransparent'); em=n('ShaderNodeEmission'); em.inputs[0].default_value=(.10,.105,.20,1); mx_=n('ShaderNodeMixShader'); l(al,mx_.inputs[0]); l(tr.outputs[0],mx_.inputs[1]); l(em.outputs[0],mx_.inputs[2]); o=n('ShaderNodeOutputMaterial'); l(mx_.outputs[0],o.inputs[0])
    q=quad(w,h,m,(x,y,z+h/2),(0,0,rz)); q.visible_shadow=q.visible_diffuse=q.visible_glossy=False; BANK.append(dr)
for q,(x,y,w,h,k) in enumerate(((-30,-150,200,16,.55),(40,-118,190,20,.7),(-70,-96,210,26,.75),(30,-78,170,24,.6),(-110,-40,260,34,.8),(120,30,300,40,.8),(-60,150,520,60,.85))): bank(x,y,w,h,k,q,.10*(q%3-1)+.12)
def mist(i):
    for dr in BANK:
        for j,(up,we) in enumerate(dr): f=((i-STORY)/LOOP+j*.5)%1; up.default_value=f*.16; we.default_value=1-abs(2*f-1)
co.location=(0,0,0); cam.clip_start=1; cam.clip_end=40000; cam.dof.use_dof=False
def setf(i,t):
    wind(i); swell(i); mist(i); c_=tau*(i-STORY)/LOOP; [setattr(x.inputs['W'],'default_value',.16*math.sin(c_)) for x in(wt_,fn)]; wm.inputs['Location'].default_value=(.35*math.cos(c_),.35*math.sin(c_),0)
    for q,(e,rz) in enumerate(BO): e.location.z=.10*beat(i,1,q*2); e.rotation_euler=(.06*beat(i,1,q+1),.03*beat(i,2,q),rz+.03*beat(i,1,q))
    for li,e,f,a,b in FIRE: li.data.energy=e*(1+.13*beat(i,a,f)+.08*beat(i,b,f*2))
    a=lerp(-1.86,-1.36,ss(-.15,1,t)); d=lerp(310,226,ss(0,1,t)); z=lerp(46,17,ss(0,1,t)); q=Vector((0,0,lerp(36,49,ss(.1,1,t)))); look((d*math.cos(a),d*math.sin(a),z),q,33 if not tall else 60,shift=(-.17,0) if not tall else (0,-.24))
    cs.default_value=8+1.6*beat(i,2); cl.data.energy=30000
    for k,j in enumerate(ORDER):
        x=(t-T0[k])/FLY; o,sp,b,rg,sk=TAIL[j]; on=0<x<1.25; o.hide_render=not on; b.data.energy=0
        if on:
            h0=clamp(x); t0=clamp(x-.30)
            for m in range(TR): u=lerp(t0,h0,m/(TR-1)); p=curve(j,u); sp.points[m].co=(*p,1); sp.points[m].radius=(m/(TR-1))**1.6+.02
            b.location=curve(j,h0); b.data.energy=9000
        f=(x-1)/.9; rg.hide_render=not(0<f<1)
        if 0<f<1: s=.86+.14*(1-(1-f)**3); r_,h_=TW[j][2],TW[j][3]; rg.scale=((r_+3.2)*s,(r_+3.2)*s,(h_*.5+9)*s); sk.default_value=3.2*(1-f)**1.4; b.location=curve(j,.97); b.data.energy=42000*(1-f)**2
        g=ss(1.0,1.5,x); s_,li=LAMP[j]; fl_=1+.05*beat(i,3+j%4,j)+.03*beat(i,8+j%3,j*2); s_.default_value=(.02+13*g)*fl_; li.data.energy=3600*g*fl_
run(setf,.75)
