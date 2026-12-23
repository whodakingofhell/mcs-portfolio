# The two spacecraft, built the way real ones are: a truss that carries tanks, cargo and radiators, a drum that spins for weight, engines at the far end.
# usage: python fleet.py outdir [names]    Nose +x, up +y, sides z. Same files as craft.py. Kinds of surface: HULL, LIGHT = engine throat, SKIN = signal lamp; bend 1 = turns with the drum.
import numpy as np, sys
from craft import Paint, Craft
from build import HULL, LIGHT, SKIN, FLAME, ss, P
WHITE=dict(dark=(.030,.031,.034),pale=(.330,.325,.312),sand=(.105,.080,.060),dust=.30); GREY=dict(dark=(.016,.017,.020),pale=(.120,.122,.128),sand=(.075,.055,.040),dust=.35)
FOIL=dict(dark=(.070,.030,.008),pale=(.430,.245,.075),sand=(.20,.10,.03),dust=.2); COAL=dict(dark=(.006,.006,.008),pale=(.040,.042,.050),sand=(.05,.03,.02),dust=.15)

class Ship(Craft):
    def face(s,f,nu,nv,at,out,**k):
        """A sheet whose front looks along `out` (a direction, or a function of the point)."""
        e=1e-3; q=lambda u,v:np.array([float(np.asarray(a).ravel()[0]) for a in f(np.array([[u]]),np.array([[v]]))]); c=q(.37,.43); n=np.cross(q(.37+e,.43)-c,q(.37,.43+e)-c); o=out(c) if callable(out) else out; g=lambda u,v:tuple(np.broadcast_to(a,u.shape) for a in f(u,v)); s.sheet(g,nu,nv,at,flip=float(np.dot(n,o))<0,**k)
    def lathe(s,prof,at,nu=40,c=(0,0),axis=0,inside=False,turn=0.,smooth=False,**k):
        """prof: (x, radius) pairs, a hard edge at each; at: picture, around then along."""
        L=np.r_[0,np.cumsum([np.hypot(b[0]-a[0],b[1]-a[1]) for a,b in zip(prof,prof[1:])])]; L=L/L[-1]; x,y,w,h=at; b=(lambda u,v:np.full(u.shape,1.)) if turn else None; sg=-1 if inside else 1
        def put(x_,r_,u): a=u*2*P; return x_,c[0]+r_*np.cos(a),c[1]+r_*np.sin(a)
        if smooth:
            X,R=np.array(prof).T; g=lambda u,v:put(np.interp(v,L,X),np.interp(v,L,R),u); mid=np.array([X.mean(),c[0],c[1]]); s.face(g,nu+1,len(prof),at,lambda p:(p-mid)*sg if not inside else -(p-np.array([p[0],c[0],c[1]])),bend=b,**k); return
        for (x0,r0),(x1,r1),l0,l1 in zip(prof,prof[1:],L,L[1:]):
            d=np.array([-(r1-r0),x1-x0]); d=d*np.sign(d[1]) if abs(d[1])>1e-9 else d
            def out(p,d=d): r=p-np.array([p[0],c[0],c[1]]); r=r/(np.linalg.norm(r)+1e-9); return (np.array([d[0],0,0])+r*d[1])*sg
            s.face(lambda u,v:put(x0+(x1-x0)*v,r0+(r1-r0)*v,u),nu+1,2,(x,y+int(h*l0),w,max(6,int(h*(l1-l0)))),out,bend=b,**k)
    def box(s,c,d,at,rot=0.,ends=True,**k):
        """A box: centre, half sizes; rot turns it around the ship's length."""
        c=np.array(c,float); cs,sn=np.cos(rot),np.sin(rot); T=lambda x,y,z:(x,cs*y-sn*z,sn*y+cs*z); d=np.array(d,float)
        for a in range(3):
            if a==0 and not ends: continue
            b,e=[(1,2),(0,2),(0,1)][a]; big=(b,e) if d[b]>=d[e] else (e,b); x,y,w,h=at; m=max(d); r=(x,y,max(6,int(w*min(1,d[big[0]]/m))),max(6,int(h*min(1,d[big[1]]/m*1.6))))
            for sg in(-1,1):
                def f(u,v): q=[c[0],c[1],c[2]]; q[a]=c[a]+sg*d[a]; q[big[0]]=c[big[0]]+(2*u-1)*d[big[0]]; q[big[1]]=c[big[1]]+(2*v-1)*d[big[1]]; return T(*q)
                o=[0,0,0]; o[a]=sg; s.face(f,2,2,r,np.array(T(*o),float),**k)
    def rod(s,a,b,r,at,n=5,**k):
        a,b=np.array(a,float),np.array(b,float); d=(b-a)/np.linalg.norm(b-a); p=np.cross(d,[.31,.9,.29]); p/=np.linalg.norm(p); q=np.cross(d,p); f=lambda u,v:tuple(a[i]+(b[i]-a[i])*u+r*(p[i]*np.cos(v*2*P)+q[i]*np.sin(v*2*P)) for i in range(3)); s.face(f,2,n+1,at,lambda c:(c-a)-d*np.dot(c-a,d),**k)
    def truss(s,x0,x1,w,bays,r,at):
        X=np.linspace(x0,x1,bays+1); C=[(w,w),(w,-w),(-w,-w),(-w,w)]
        for y,z in C: s.rod((x0,y,z),(x1,y,z),r*1.35,at,6)
        for i,x in enumerate(X):
            for k in range(4):
                a,b=C[k],C[(k+1)%4]; s.rod((x,*a),(x,*b),r,at,4)
                if i<bays: a,b=(a,b) if (i+k)%2 else (b,a); s.rod((x,*a),(X[i+1],*b),r*.8,at,4)
    def bell(s,x,r,l,c,out,inn,nu=28,throat=.30):
        """An engine: the throat, the bell opening backwards, and the fire deep inside."""
        t=np.linspace(0,1,9); R=r*(throat+(1-throat)*t**.55); pr=[(x-l*a,b) for a,b in zip(t,R)]; s.lathe(pr,out,nu,c,smooth=True); s.lathe([(a,b*.95) for a,b in pr],inn,nu,c,inside=True,smooth=True,mat=LIGHT); s.lathe([(x-l*1.0,r*.95),(x-l*1.004,r)],(out[0],out[1],out[2],8),nu,c)
        s.lathe([(x-l*.004,r*throat*.97),(x,r*throat*.45),(x+l*.01,.0002)],(inn[0],inn[1],inn[2],8),nu,c,inside=True,mat=LIGHT) # the fire itself closes the throat: seen from behind it is the brightest point, not a hole
        for a in(1.,.62): s.face(lambda u,v:(x-l*.55-r*(1+7*a*v),c[0]+a*r*(.62+1.5*v**.8)*np.cos(u*2*P),c[1]+a*r*(.62+1.5*v**.8)*np.sin(u*2*P)),17,8,inn,lambda p:p-np.array([p[0],c[0],c[1]]),mat=FLAME,glow=lambda u,v:1-v)

def hull(w,h,s,seed,small,amp,rows=(),busy=.09,lit=.0):
    c=Paint(w,h,s,seed); c.plates(3,3,w-3,h-3,small,amp,busy,lit,long=1.7,seam=1.4,deep=.0010)
    for y0,y1,st,p in rows: c.rect(0,y0*h-4,w,y1*h+4,-.0012,-.18); c.windows(0,y0*h,w,y1*h,step=st,p=p)
    c.H+=.010; return c
def bells(M,x,y,w,h,seed):
    c=Paint(w,h,1600,seed); [c.rect(0,k*h,w,k*h+5,.0035,.1) for k in np.linspace(.08,.94,9)]; [c.rect(k*w,0,k*w+3,h,.0012,.05) for k in np.linspace(0,1,60)]; c.T-=.35*c.y; c.H+=.008; a=M.put(c,x,y,dark=(.018,.014,.013),pale=(.17,.13,.115),sand=(.09,.055,.035),dust=.5)
    d=Paint(w,h,1600,seed+1); d.E[:]=np.clip(1.02-d.y*1.0,0,1)**1.5; d.H+=.004; return a,M.put(d,x,y+h,dark=(.02,.012,.01),pale=(.10,.06,.045),sand=(.05,.03,.02),dust=.1)

def carrier():
    """The long-haul carrier. Bow with docks, a drum that spins, a truss with tanks and cargo, radiators, and three engines behind a shield."""
    M=Ship(4096); r=np.random.default_rng(4); W=3400
    drum=M.put(hull(W,700,2600,1,120,.0011,((.13,.19,7,.55),(.30,.36,7,.5),(.47,.53,7,.6),(.64,.70,7,.5),(.81,.87,7,.45))),0,0,**WHITE)
    bow=M.put(hull(W,600,2600,2,90,.0014,((.28,.33,8,.35),(.60,.66,8,.45)),busy=.14),0,700,**WHITE)
    aft=M.put(hull(W,560,2600,3,70,.0026,busy=.34),0,1300,**GREY)
    q=Paint(1500,700,2200,5); f=q.noise(34,16,5,ridge=True); q.H+=.0075*f+.004*q.noise(110,60,3,ridge=True); [q.rect(0,k*700,1500,k*700+6,.004,.06) for k in(.08,.35,.65,.92)]; [q.rect(k*1500,0,k*1500+4,700,-.002,-.1) for k in np.linspace(0,1,9)]; foil=M.put(q,0,1860,**FOIL)
    tank=M.put(hull(1500,700,2200,6,210,.0007,busy=.02),1500,1860,**WHITE)
    c=Paint(1000,700,2400,7); [c.rect(k*1000,0,k*1000+9,700,.0032,.02) for k in np.linspace(0,.99,34)]; c.rect(0,0,1000,16,.004,.1); c.rect(0,684,1000,700,.004,.1); c.H+=.006; crate=M.put(c,3000,1860,**GREY)
    c=Paint(2300,800,2400,8); [c.rect(0,k*800,2300,k*800+4,.0020,.10) for k in np.linspace(0,.995,46)]; [c.rect(k*2300,0,k*2300+12,800,.0045,.35) for k in(0,.166,.333,.5,.666,.833,.994)]; c.E[:]=.10*np.clip(1-c.y*2.6,0,1)**2; c.H+=.006; fin=M.put(c,0,2560,**COAL)
    b1,b2=bells(M,2300,2560,1000,400,30)
    kit=M.put(hull(1700,640,2400,9,44,.0036,busy=.5,lit=.03),0,3360,**GREY); steel=M.put(hull(1200,200,2400,10,60,.0008,busy=.05),1700,3360,**WHITE); dark=M.put(hull(700,500,2400,12,90,.0010,busy=.08),1700,3560,**COAL)
    lamp=Paint(60,60,1000,11); lamp.E[:]=1.; lamp=M.put(lamp,2500,3600)
    # ---- bow: docks, bridge, a narrow collar
    M.lathe([(.985,.0),(.985,.030),(.965,.034),(.955,.034),(.955,.052),(.925,.075),(.80,.086),(.795,.080),(.775,.080),(.77,.090),(.66,.090),(.655,.060),(.60,.060)],bow,44)
    for a in range(4):
        w=a*P/2+P/4; y,z=np.cos(w),np.sin(w); 
        # side docks, each a short tube with a rim
        M.rod((.715,.080*y,.080*z),(.715,.120*y,.120*z),.024,steel,14); M.rod((.715,.118*y,.118*z),(.715,.128*y,.128*z),.029,dark,14); M.box((.845,.088,0),(.030,.008,.018),kit,rot=w-P/4+.5)
    for k in range(10): w=k*2*P/10; M.box((.728,.093,0),(.040,.0045,.010),kit,rot=w+.31)
    # ---- the drum
    R=.165; M.lathe([(.585,.062),(.578,R*.80),(.555,R),(.335,R),(.312,R*.80),(.305,.062)],drum,64,turn=1)
    for k in range(8): w=k*P/4; M.box((.445,R+.004,0),(.105,.0055,.0075),steel,rot=w,bend=lambda u,v:np.full(u.shape,1.))
    for k in range(4): w=k*P/2+.39; M.box((.445,R+.006,0),(.030,.010,.022),kit,rot=w,bend=lambda u,v:np.full(u.shape,1.))
    M.lathe([(.31,.058),(.27,.058),(.265,.074),(.235,.074),(.23,.05)],aft,36)
    # ---- the truss, and pipes that run through it
    M.truss(.235,-.66,.040,20,.0042,steel); M.rod((.24,.014,.012),(-.66,.014,.012),.011,foil,7); M.rod((.24,-.014,-.010),(-.66,-.014,-.010),.009,steel,7)
    # ---- six round tanks in two rings of three, wrapped in foil, and white ones behind them
    def tank_at(x,w,R,half,pic,off):
        a=np.linspace(0,P,13); xs=np.where(a<P/2,half,-half)+R*np.cos(a); pr=[(x+u,max(R*np.sin(v),.0004)) for u,v in zip(xs,a)]; pr.insert(7,(x-half,R)); c=(off*np.cos(w),off*np.sin(w)); M.lathe(pr,pic,26,c,smooth=True)
        for e in(-half*.6-R*.2,half*.6+R*.2): M.rod((x+e,.036*np.cos(w),.036*np.sin(w)),(x+e,off*np.cos(w),off*np.sin(w)),.0055,steel,5)
        M.lathe([(x+.004,R*1.012),(x-.004,R*1.012)],kit,26,c)
    for k in range(3):
        w=k*2*P/3+P/2; tank_at(.135,w,.064,.012,foil,.112); tank_at(-.035,w+P/3,.056,.055,tank,.102)
    # ---- cargo: crates clamped along the truss, not all places taken
    for i in range(6):
        for k in range(4):
            if r.random()<.20: continue
            x=-.165-.046*i; M.box((x,.063+.004*(i%2),0),(.0205,.020,.030),crate if (i+k)%3 else (foil[0],foil[1],700,400),rot=k*P/2)
    # ---- radiators: flat, black and edge to edge, like blinds. In space heat can only leave as light
    for k in range(4):
        w=k*P/2+P/4; cs,sn=np.cos(w),np.sin(w)
        for i in range(6):
            x0=-.150-.0815*i; x1=x0-.077; h0=h1=.232
            for sg in(-1,1): M.face(lambda u,v:(x0+(x1-x0)*u,cs*(.100+(h0+(h1-h0)*u-.100)*v)-sn*sg*.0022,sn*(.100+(h0+(h1-h0)*u-.100)*v)+cs*sg*.0022),2,3,(fin[0]+int(fin[2]*i/6),fin[1],fin[2]//6,fin[3]),(0,-sn*sg,cs*sg))
            M.rod((x0,.05*cs,.05*sn),(x0,h0*cs,h0*sn),.0035,steel,4)
        M.rod((-.150,.098*cs,.098*sn),(-.64,.098*cs,.098*sn),.0062,steel,6)
    # ---- the shield, the reactor and the engines
    M.lathe([(-.648,.03),(-.652,.150),(-.672,.158),(-.680,.150),(-.690,.070),(-.72,.092),(-.80,.092),(-.806,.108),(-.835,.108),(-.842,.05)],aft,44)
    for k in range(6): w=k*P/3; M.rod((-.685,.140*np.cos(w),.140*np.sin(w)),(-.82,.100*np.cos(w),.100*np.sin(w)),.0050,steel,5); M.box((-.76,.097,0),(.030,.012,.017),kit,rot=w+.5)
    for k in range(3): w=k*2*P/3+P/2; c=(.062*np.cos(w),.062*np.sin(w)); M.lathe([(-.835,.020),(-.865,.026),(-.880,.018)],kit,16,c); M.bell(-.878,.055,.115,c,b1,b2)
    # ---- masts, a dish that looks home, signal lamps
    M.rod((.61,.055,0),(.61,.235,-.05),.0030,steel,5); M.rod((.635,.05,.02),(.70,.215,.10),.0018,steel,4); M.rod((.90,.06,0),(1.0,.155,.02),.0016,steel,4); M.rod((.62,-.05,.02),(.55,-.225,.05),.0022,steel,4)
    a=np.linspace(0,1,7); D=np.array([.45,.80,-.38]); D/=np.linalg.norm(D); p1=np.cross(D,[0,0,1.]); p1/=np.linalg.norm(p1); p2=np.cross(D,p1); o=np.array([.61,.235,-.05])
    for sg in(-1,1): M.face(lambda u,v:tuple(o[i]+D[i]*(.022*v*v-.003*(sg<0))+.052*v*(p1[i]*np.cos(u*2*P)+p2[i]*np.sin(u*2*P)) for i in range(3)),25,6,(tank[0],tank[1],900,400),D*sg)
    M.rod(o,o+D*.045,.0016,steel,4)
    for p in((.61,.242,-.05),(-.665,.162,0),(-.665,-.162,0),(.93,0,.079),(.93,0,-.079)): M.box(p,(.0045,.0045,.0045),lamp,mat=SKIN)
    M.save('carrier')

def tug():
    """The small ship: a crew cabin on a bus of tanks with one engine. It turns with little jets, so it needs no wings."""
    M=Ship(2048); W=1700
    cab=M.put(hull(W,420,1100,1,90,.0016,busy=.06),0,0,**WHITE); bus=M.put(hull(W,420,1100,2,60,.0030,busy=.30),0,420,**GREY)
    q=Paint(900,420,1000,5); q.H+=.012*q.noise(22,11,5,ridge=True)+.004*q.noise(70,40,3,ridge=True); [q.rect(0,k*420,900,k*420+5,.005,.05) for k in(.1,.5,.9)]; foil=M.put(q,0,840,**FOIL)
    b1,b2=bells(M,900,840,800,300,30); kit=M.put(hull(800,360,1100,9,34,.0042,busy=.5),0,1440,**GREY); steel=M.put(hull(700,120,1100,10,50,.0010,busy=.05),800,1440,**WHITE)
    g=Paint(300,200,900,12); g.E[:]=.05+.16*np.clip(1-np.hypot(g.x-.35,(g.y-.7)*1.3)*1.6,0,1); [g.rect(40+k*37,150,52+k*37,155,0,0,.55) for k in range(5)]; g.H+=.004; glass=M.put(g,800,1560,dark=(.003,.004,.006),pale=(.012,.014,.020),sand=(.01,.01,.01),dust=0.)
    lamp=Paint(40,40,1000,11); lamp.E[:]=1.; lamp=M.put(lamp,1200,1600)
    # cabin: a blunt cone with a docking ring, then the crew deck
    M.lathe([(.80,.0),(.80,.13),(.76,.14),(.74,.14),(.735,.19),(.40,.40),(.16,.43),(.14,.41),(.10,.41)],cab,40)
    slope=np.arctan2(.21,.335); 
    for w in(-.62,0,.62):                                                                      # three windows in the slope, one more for landing
        cs,sn=np.cos(w),np.sin(w); 
        def pane(u,v,k=0.,g=1.):
            x=.575+(v-.5)*.15*g; r=.19+(.735-x)/.335*.21+.006+k; a=w+(u-.5)*.42*g*(.19/r+.35); return x,r*np.cos(a),r*np.sin(a)
        M.face(lambda u,v:pane(u,v,.003),5,3,glass,(.4,cs,sn)); 
        for e in((0,0,0,1),(1,0,1,1),(0,0,1,0),(0,1,1,1)): A=[float(np.asarray(t)) for t in pane(e[0],e[1],.006,1.06)]; B=[float(np.asarray(t)) for t in pane(e[2],e[3],.006,1.06)]; M.rod(A,B,.011,steel,5)
    M.box((.30,.425,0),(.075,.012,.09),kit,rot=P/2); M.box((.30,.425,0),(.075,.012,.09),kit,rot=-P/2); M.box((.28,.42,0),(.06,.014,.05),kit,rot=P)
    # bus: an open frame with four tanks in foil around the thrust tube
    M.lathe([(.10,.20),(-.52,.20)],bus,24); M.lathe([(-.50,.20),(-.50,.40),(-.55,.42),(-.58,.40),(-.60,.16)],bus,36)
    for k in range(4):
        w=k*P/2+P/4; c=(.255*np.cos(w),.255*np.sin(w)); a=np.linspace(0,P,13); xs=np.where(a<P/2,.12,-.12)+.150*np.cos(a); pr=[(-.20+u,max(.150*np.sin(v),.001)) for u,v in zip(xs,a)]; pr.insert(7,(-.32,.150)); M.lathe(pr,foil,24,c,smooth=True)
        v=k*P/2; cs,sn=np.cos(v),np.sin(v); M.rod((.10,.39*cs,.39*sn),(-.52,.39*cs,.39*sn),.016,steel,6); M.rod((.10,.39*cs,.39*sn),(-.52,.39*np.cos(v+P/2),.39*np.sin(v+P/2)),.009,steel,5)
        # jets in fours, on short arms
        M.box((-.02,.44,0),(.045,.045,.045),kit,rot=v)
        for dx,dz in((1,0),(-1,0),(0,1),(0,-1)):
            t=lambda x,y,z:(x,cs*y-sn*z,sn*y+cs*z); M.rod(t(-.02+dx*.04,.455,dz*.04),t(-.02+dx*.085,.455,dz*.085),.020,steel,8)
        # landing legs, folded along the hull
        e=v+P/4; ce,se=np.cos(e),np.sin(e); M.rod((-.50,.40*ce,.40*se),(-.02,.475*ce,.475*se),.018,steel,7); M.rod((-.10,.38*ce,.38*se),(-.02,.475*ce,.475*se),.011,steel,5); M.rod((-.02,.475*ce,.475*se),(.10,.450*ce,.450*se),.010,steel,5); M.lathe([(-.500,.050),(-.52,.055),(-.525,.0)],kit,12,(.43*ce,.43*se))
    M.lathe([(-.58,.10),(-.64,.12),(-.68,.08)],kit,20); M.bell(-.67,.235,.33,(0,0),b1,b2,34)
    M.rod((.20,.42,.06),(.42,.66,.10),.0065,steel,5); M.rod((.05,-.42,.04),(.16,-.60,.06),.0060,steel,5)
    for p in((.42,.665,.10),(-.53,0,.43),(-.53,0,-.43)): M.box(p,(.014,.014,.014),lamp,mat=SKIN)
    M.save('tug',out=1024)
if __name__=='__main__':
    for f in(carrier,tug):
        if len(sys.argv)<3 or f.__name__ in sys.argv[2:]: f()
