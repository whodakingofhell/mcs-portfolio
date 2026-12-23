# Two species that are nobody's animal: the harvester at the Moon and the crucible at Mercury. Original designs.
# usage: python kin_B.py outdir [moth shell]    Nose +x, up +y, sides z. They keep the names of the places they fill, as edition v3.
import numpy as np, sys, os, math, tempfile, shutil
import craft
from PIL import Image
from craft import Craft, Skin
from build import SKIN, VEIL, ss, P
from kin import rgb, lay, dots
from scipy.ndimage import gaussian_filter as blur
def keep(M,name,less=0):
    """Writes the files as edition v3 and leaves v2 alone. less: how much lower the pictures' quality may be."""
    home=craft.OUT; craft.OUT=tempfile.mkdtemp(); own=Image.Image.save; Image.Image.save=lambda im,to,quality=80,**k:own(im,to,quality=quality-(less if im.width>1024 else 2*less),**k); M.save(name); Image.Image.save=own
    for f in os.listdir(craft.OUT): shutil.move(os.path.join(craft.OUT,f),os.path.join(home,f.replace('-v2','-v3')))
    craft.OUT=home
line=lambda x,w:ss(w,w*.25,np.abs((x%1)-.5))                                                     # thin lines at every half of x

def moth():
    """The harvester. It hangs over the Moon and lives on thrown-back light: a mast, and round it tall pointed veils of smoked glass, each held open by a bow of bone, like the windows of a dark cathedral folded round one pillar. What the panes catch runs inwards to the mast."""
    M=Craft(4096); r=np.random.default_rng(41)
    BAYS=np.array([0,.10,.235,.40,.56,.72,.86,1.0]); LEAN=.10
    # ---- the panes: tall pointed windows between bone bars, some thick with dust, some torn out
    def pane(seed,torn):
        c=Skin(2044,636,1500,seed); n=c.noise(9,5,5); q=c.noise(5,4,3); v=np.clip(c.y+.05*(n-.5)*np.sin(c.y*P),0,.9999); u=c.x; bay=np.interp(u-LEAN*c.y**1.3,BAYS,np.arange(len(BAYS)))
        cols=3; a=v*cols; ia=np.floor(a); f=np.abs(a-ia-.5)*2; ib=np.floor(bay); g=bay-ib                       # f: 0 in the middle of a window, 1 on its bars; g: from the head of the window to its foot
        long=np.diff(BAYS,append=1.2)[np.clip(ib,0,len(BAYS)-1).astype(int)]*2044; tall=.24*np.minimum(1,150/long); head=tall*f**2.1; bar=np.maximum(ss(.88,.93,f),ss(.05,.03,np.abs(f-.0))*ss(tall*1.5,tall*1.6,g)*(c.r.random((3,9))[ia.astype(int),np.clip(ib,0,8).astype(int)]<.6)); arch=np.maximum(ss(9,5,np.abs(g-head-.02)*long),ss(8,5,np.minimum(g,1-g)*long)); inner=ss(4,2,np.abs(g-head-.02-.10*np.minimum(1,150/long))*long)*.8
        lead=np.maximum(np.maximum(bar,arch),inner); num=c.r.random((9,20))[ia.astype(int),(ib+3).astype(int)]; stone=(g<head+.02); lost=num<torn
        s1=u*34+v*13; s2=u*34-v*13; quarry=np.maximum(ss(.09,.03,np.abs(s1%1-.5)),ss(.09,.03,np.abs(s2%1-.5)))*ss(.35,.6,c.noise(6,5,3)); one=c.r.random((60,60))[(np.floor(s1-.5)%60).astype(int),(np.floor(s2-.5)%60).astype(int)]
        web,_=c.cells(700,1.5); web=np.maximum(ss(.07,.015,web),quarry*.5); num=np.clip(num*.7+.45*(one-.35)*ss(.3,.6,c.noise(6,5,3)),0,1)
        edge=ss(.0,.03,v)*ss(0,.008,u)*ss(1.,.992,u); hem=1-edge; dust=ss(.42,.72,c.noise(7,9,5)); grit=c.noise(160,40,2)
        glass=rgb(.010,.016,.030)*(1-num[...,None])+rgb(.066,.078,.104)*num[...,None]; c.C=(glass*(.55+.9*n[...,None])).astype(np.float32); lay(c,ss(.66,.72,num),rgb(.070,.026,.050),.75); lay(c,dust,rgb(.125,.12,.118),.45); lay(c,web,rgb(.10,.11,.13),.4)
        bone=rgb(.145,.14,.135)*(.55+.6*grit[...,None]); m=np.maximum(lead,hem)[...,None]; c.C=(c.C*(1-m)+bone*m).astype(np.float32)
        t=np.clip(.46+.24*num+.16*dust+.10*web+.08*(n-.5),0,1); t=np.maximum(t,.40*stone); t=np.maximum(t,.74*lead); t=np.maximum(t,.9*hem)
        # what is gone: whole panes, then a ragged end
        gone=lost*(1-lead)*ss(.28,.33,c.noise(26,10,3)+.22*web); rag=1.05-.22*ss(.35,.8,c.noise(11,3,4)); end=ss(rag+.006,rag-.006,v+.05*(1-lead)*ss(.8,1,v)); t=t*(1-gone)*end; c.H=(.0005+.0285*t).astype(np.float32); c.H*=(t>.12)
        flow=c.noise(5,40,3); c.E=(lead*(np.exp(-v*6)*.8+.5*ss(.60,.72,flow)*(1-v)**2)+np.exp(-v*30)*.45+(1-lead)*np.exp(-v*4.6)*(.14+.52*num)+web*np.exp(-v*7)*.25).astype(np.float32)*end; return c
    pics=[M.put(pane(50+k,(.10,.22,.34,.05,.18,.45)[k]),(k%2)*2050,(k//2)*640,rough=.0003) for k in range(6)]
    # ---- mast: long bony segments, with light in the joints
    c=Skin(4096,860,2048,9); n=c.noise(40,6,5); str_=c.noise(16,190,3); cuts=np.cumsum(.016+.030*c.r.random(60)**1.5); cuts=cuts[cuts<.985]; j=np.min(np.abs((c.x+.004*np.sin(c.y*4*P+c.x*30)+.003*(n-.5))[...,None]-cuts),-1); seg=np.searchsorted(cuts,c.x[0]); tone=c.r.random(80)[seg][None,:]
    big,kb=c.cells(1400,2.2); small,_=c.cells(14000,1.6); pore=ss(.66,.74,c.noise(260,60,2)); c.H+=(.0075*ss(.0,.0045,j)+.0035*ss(0,.4,big)*kb+.0011*ss(0,.4,small)+.0012*str_-.0025*pore).astype(np.float32)
    for q in range(26):                                                                                   # long cables that lie over the joints
        y0=c.r.random(); x0=c.r.random()*.8; L=.08+.25*c.r.random(); d=np.abs(((c.y-y0-.05*np.sin(c.x*18+q)+.5)%1)-.5)*860; k=ss(6,2,d)*ss(x0,x0+.01,c.x)*ss(x0+L,x0+L-.01,c.x); c.H+=(.0055*k).astype(np.float32)
    c.C=(rgb(.035,.038,.048)*(1-tone[...,None])+rgb(.13,.13,.138)*tone[...,None])*(.55+.55*n[...,None]+.3*str_[...,None]); lay(c,ss(.50,.75,c.noise(12,5,4)),rgb(.030,.034,.044),.75); lay(c,ss(.62,.72,c.noise(60,20,3)),rgb(.42,.41,.40),.45); lay(c,ss(.006,.0,j),rgb(.02,.024,.032),.9)
    c.E=(ss(.0022,.0,j)*ss(.44,.58,c.noise(50,9,2))*(tone>.35)+ss(.0060,.0,j)*.16*(tone>.5)+ss(.05,.0,np.abs(c.noise(7,9,3)-.5))*ss(.45,.65,n)*np.exp(-((c.x-.42)/.22)**2)*.75).astype(np.float32); dots(c,[(c.r.random()*4090,c.r.random()*850,1.6+1.6*c.r.random()**3,.8) for _ in range(150)],False); ma=M.put(c,0,1930)
    # ---- ribs: old bone, split along the grain
    def ribs(seed):
        c=Skin(4096,250,2048,seed); g=c.noise(9,60,4); n=c.noise(60,5,4); kn=np.min(np.abs(c.x[...,None]-np.array([.07,.17,.30,.45,.62,.80])),-1); c.H+=(.006*g+.0025*n+.006*np.exp(-(kn/.010)**2)-.004*np.exp(-(kn/.0022)**2)).astype(np.float32); c.C=(rgb(.155,.147,.137)*(1-c.x[...,None])+rgb(.075,.077,.088)*c.x[...,None])*(.25+1.15*g[...,None]*np.clip(n[...,None],0,1)**.5); lay(c,ss(.55,.75,n)*ss(.9,.2,c.x),rgb(.05,.05,.06),.7); crack=ss(.03,0,np.abs(g-.45)); lay(c,crack,rgb(.03,.03,.035),.7)
        c.E=(np.exp(-(kn/.0020)**2)*ss(.5,.05,c.x)*ss(.45,.6,n)*.8+np.exp(-c.x*30)*.5+ss(.012,.0,np.abs(g-.45))*np.exp(-c.x*6)*.6).astype(np.float32); return c
    rb=[M.put(ribs(61+k),0,2800+k*254) for k in range(2)]; th=(0,3320,2000,60); c=Skin(2000,64,900,3); bead=ss(.80,.95,np.sin(c.x*2*P*23+5*np.sin(c.x*9))); c.C=(rgb(.20,.20,.21)*np.ones((64,2000,1))).astype(np.float32); c.H+=.004*bead; c.E=(bead*.55*ss(.35,.6,np.sin(c.x*31)*.5+.5)).astype(np.float32); M.put(c,0,3320)
    mid=lambda x:(.050*np.sin(x*2.3+.5),.040*np.sin(x*1.9-.8))
    hump=lambda x,a,w,h:h*np.exp(-((x-a)/w)**2)
    rad=lambda x:.006+.013*np.clip((1-x)/.5,0,1)*np.clip((x+1)/.9,0,1)**.7+hump(x,.62,.14,.020)+hump(x,.16,.13,.022)+hump(x,-.24,.10,.014)
    def mast(u,v):
        x=1-2*u; w=v*2*P; q=rad(x)*np.sqrt(np.clip(u/.004,0,1)*np.clip((1-u)/.004,0,1))*(1+.10*np.cos(3*w+x*9)+.05*np.cos(5*w-x*14)); a,b=mid(x); return x,a+q*np.cos(w),b+q*np.sin(w)
    M.sheet(mast,150,23,ma,mat=SKIN,flip=True)
    # ---- the veils: each has its own place on the mast, length, depth and direction, and winds a little
    tips=[]; veils=[(.98,-.50,.56,2.35,.8,.45),(.62,-.80,.40,5.0,1.0,.50),(.86,-.05,.38,.75,.7,.45),(.34,-.93,.30,1.45,1.1,.6),(.52,-.30,.30,3.75,.9,.5)]  # top, foot, depth, direction, winding, curl
    for k,(x0,x1,D,an,wind,curl) in enumerate(veils):
        top=.62+.12*r.random(); pow_=.80+.25*r.random()
        def V(u,v,bag=0.,D=D,x0=x0,x1=x1,an=an,wind=wind,curl=curl,top=top,pow_=pow_,k=k):
            u=np.asarray(u,float); v=np.asarray(v,float); x=x0+(x1-x0)*u; a,b=mid(x); d=D*np.clip(np.sin(np.clip(u,0,1)**top*P),0,1)**pow_*(1-.30*ss(.4,1,u)); s_=np.interp(u-LEAN*v**1.3,BAYS,np.arange(len(BAYS))); g=np.clip(s_-np.floor(s_),0,1)
            w=an+wind*(u-.4)+curl*v**1.6*np.sin(np.clip(u,0,1)*P)**.5+(bag*np.sin(g*P)*np.sin(np.clip(v,0,1)*P*.75)+bag*.35*np.sin(v*9+u*20+k))/(.35+v); o=rad(x)*.6*np.minimum(1,u*20)+d*v*(1-.17*np.sin(g*P)**.8*np.clip(v,0,1)**3*np.sin(np.clip(u,0,1)*P)**.5); return x+.05*D*np.sin(v*P)*0,a+o*np.cos(w),b+o*np.sin(w)
        M.sheet(lambda u,v:V(u,v,.16),62,15,pics[k],mat=VEIL,bend=lambda u,v:np.sin(v*P*.8)*.9)
        M.tube(lambda t:V(t,1.),lambda t,D=D:(.0022+.0070*D)*np.sin(np.clip(t*.97+.02,0,1)*P)**.45*(1+.75*sum(np.exp(-((t-z-LEAN)/.012)**2) for z in BAYS)),73,7,rb[k%2])
        for j,z in enumerate(BAYS[1:-1]):
            far=1.16+.30*((j*3+k*2)%5)/4
            if z+LEAN<1: M.tube(lambda t,z=z,far=far:V(z+LEAN*(t*far)**1.3,t*far),lambda t,D=D:(.0020+.0105*D)*(1-t)**.55*(1+1.2*np.exp(-t*14))+.0007,20,6,rb[(k+1)%2])
        tips.append([V(z+LEAN,1.) for z in BAYS[2:6]])
    # ---- threads: from the foot of the mast and from the tips of the ribs
    def thread(o,L,h,s,w0=.0):
        M.tube(lambda t:(o[0]-L*t,o[1]+s*t*(np.sin(t*3+h))+.03*np.sin(t*9+h)*t,o[2]+s*t*np.cos(t*2.6+h)+.03*np.cos(t*8+h)*t),lambda t:.0024*(1-t)+.0009+w0*np.exp(-((t-.97)/.02)**2),20,3,th,bend=lambda u,v:u)
    for k in range(9): x=-.40-.58*k/8; a,b=mid(x); w=k*2.4; thread((x,a+rad(x)*.8*math.cos(w),b+rad(x)*.8*math.sin(w)),.22+.45*r.random()**2,k*1.3,.06,.004)
    for k,row in enumerate(tips):
        for j,o in enumerate(row):
            if (j+k)%2==0: thread([float(q) for q in o],.15+.45*r.random()**2,k*2.1+j,.025,.003)
    keep(M,'moth',14)
def shell():
    """The crucible. It stands in the glare of Mercury and keeps a melt alive: slabs of basalt and metal that slide over each other, fire in the gaps, and behind it a broken sheaf of basalt blades that carry the heat out and lose it to the dark."""
    M=Craft(4096); r=np.random.default_rng(77)
    def outward(ref):
        """The normals of the last piece must look away from ref."""
        if np.einsum('ij,ij->i',M.n[-1],M.p[-1]-ref).sum()<0: M.n[-1]*=-1; M.f[-1]=M.f[-1][:,::-1]
    # ---- slabs: eight pictures. The outer rim of each picture is the side of the slab, where the heat comes up
    def slab(seed):
        c=Skin(1022,762,1700,seed); n=c.noise(5,4,5); fine=c.noise(60,45,3); sc=c.noise(5,110,3); warp=c.x*1.; e=np.minimum(np.minimum(c.x,1-c.x)/.088,np.minimum(c.y,1-c.y)/.115); top=ss(.97,1.03,e)
        d,k=c.cells(26,1.2); d2,k2=c.cells(260,1.); d3,k3=c.cells(3000,1.); gap=ss(.035,.0,d+.03*(fine-.5)); gap2=ss(.05,.0,d2)*ss(.42,.6,n)
        c.H+=((.0110*k+.0035*k2*ss(.42,.6,n)+.0012*ss(0,.4,d3)*k3+.0018*fine-.0070*gap-.0030*gap2)*top).astype(np.float32); c.H+=(.0016*np.sin(e*22+n*9)*fine*2*(1-top)).astype(np.float32)
        for q in range(7):                                                                                # blows from outside
            R=8+34*c.r.random()**3; x,y=(.15+.7*c.r.random())*c.w,(.15+.7*c.r.random())*c.h; b=c.blob(x,y,R); c.H+=(R/42*(.009*np.exp(-((b-1)/.22)**2)-.010*ss(1.,.2,b))*top).astype(np.float32)
        c.C=(rgb(.005,.005,.008)*(1-k[...,None])+rgb(.024,.021,.023)*k[...,None])*(.55+.8*n[...,None])*(.8+.4*k3[...,None]); metal=ss(.50,.66,c.noise(6,5,4))*top; lay(c,metal,rgb(.080,.065,.057),.5); c.C*=(1-.45*metal*ss(.45,.6,sc))[...,None]; lay(c,ss(.62,.75,sc)*top,rgb(.13,.12,.115),.2); lay(c,ss(1.35,1.02,e)*top*ss(.35,.6,fine),rgb(.21,.165,.135),.5); lay(c,np.maximum(gap,gap2)*top,rgb(.012,.010,.012),.85); lay(c,ss(.6,.8,c.noise(4,3,4)),rgb(.060,.022,.014),.45)
        low=np.clip(1-e,0,1); hot=ss(.45,.65,c.noise(7,5,3)); c.E=((1-top)*(.015+.95*low**3.2*ss(.30,.75,n+.4*(fine-.5)))+gap*hot*ss(2.8,1.,e)*top*.60+gap2*hot*ss(1.8,1.,e)*top*.22).astype(np.float32); lay(c,(1-top)*ss(1.05,.8,e),rgb(.016,.010,.010),.85); return c
    pics=[M.put(slab(100+k),(k%4)*1024,(k//4)*766,rough=.0006) for k in range(8)]
    # ---- the melt: dark skin that keeps tearing
    c=Skin(2600,1100,1400,5); n=c.noise(12,6,5); m=c.noise(24,12,4); d,k=c.cells(420,1.6); d2,k2=c.cells(5200,1.2); ridge=c.noise(9,5,5,ridge=True); tear=ss(.20,.0,d+.5*(m-.42)); vein=ss(.14,.0,d2)*ss(.40,.70,n); river=ss(.76,.88,ridge); c.H+=(.012*ss(0,.5,d)*k+.004*ss(0,.4,d2)+.004*m).astype(np.float32); c.C=(rgb(.016,.009,.009)*(.4+1.2*m[...,None])).astype(np.float32)
    c.E=np.clip(.025+.10*ss(.45,.8,n)+.80*tear*ss(.4,.65,n)+.10*tear+.16*vein*ss(.45,.7,n)+1.*river,0,1).astype(np.float32); c.H-=(.008*river).astype(np.float32); me=M.put(c,0,1536)
    # ---- blades: six-sided, as basalt breaks when it cools; worn on the corners, still hot where they leave the body
    def blade(seed):
        c=Skin(4096,380,2048,seed); n=c.noise(30,4,5); g=c.noise(36,34,4); a=np.abs(((c.y*6+.5)%1)-.5)*2; edge=ss(.22,.05,a); step=np.cumsum(.010+.034*c.r.random(260)**1.5); i=np.searchsorted(step,c.x[0]+0); tone=c.r.random((300,7))[np.clip(i,0,299)[None,:],np.floor(c.y*6+.5).astype(int)%6]; j=np.min(np.abs(c.x[0][:,None]-step),-1)[None,:]+0*c.y
        c.H+=(.0030*tone+.006*n+.0022*g+.0035*ss(0,.006,j)-.003*ss(.0014,.0,j)-.004*ss(.60,.70,n)*edge).astype(np.float32); c.C=(rgb(.013,.013,.017)*(1-tone[...,None])+rgb(.030,.028,.030)*tone[...,None])*(.5+.9*n[...,None]); lay(c,edge*ss(.40,.6,g),rgb(.13,.105,.090),.55); lay(c,ss(.58,.75,c.noise(16,5,4)),rgb(.060,.052,.048),.5); lay(c,ss(.6,.8,c.noise(9,4,4))*ss(.6,.1,c.x),rgb(.060,.020,.013),.6)
        hot=ss(.38,.62,c.noise(14,5,4)); c.E=(np.exp(-c.x*9.)*(.10+.80*hot*(.25+.75*ss(.2,.8,g)))+ss(.0014,.0,j)*np.exp(-c.x*7)*.30*hot*ss(.5,.62,g)+ss(.10,.0,np.abs(a-.93))*0+ss(.025,.0,np.abs(g-.5))*np.exp(-c.x*3.2)*.42*hot).astype(np.float32); return c
    bl=[M.put(blade(200+k),0,2640+k*384) for k in range(3)]
    # ---- the body
    X=np.array([.80,.70,.50,.24,.02,-.18,-.36,-.54]); Q=np.array([.08,.20,.34,.41,.40,.34,.28,.20]); xs=np.linspace(-.54,.80,200); qs=blur(np.interp(xs,X[::-1],Q[::-1]),7)
    def body(x,w,k=1.): q=np.interp(x,xs,qs)*k*(1+.07*np.cos(2*w+1)+.05*np.cos(3*w-x*4)); return np.stack(np.broadcast_arrays(x*1.,.06*np.sin(x*2+1)-.03+q*np.cos(w),.86*q*np.sin(w)),-1)
    M.sheet(lambda u,v:tuple(np.moveaxis(body(.74-1.24*u,v*2*P,.86),-1,0)),64,33,me,c,rise=1.2,mat=SKIN); outward(np.array([.15,0,0]))
    def plate(x,w,lx,la,lift,tilt,pic,n=11,thick=.05,flat=.55,yaw=0.):
        o=body(x,w); ex=body(x-.02,w)-body(x+.02,w); ex/=np.linalg.norm(ex); ew=body(x,w+.02)-body(x,w-.02); ew/=np.linalg.norm(ew); nn=np.cross(ew,ex); nn*=np.sign(nn@(o-np.array([x,0,0]))) or 1; e1=ex*np.cos(yaw)+ew*np.sin(yaw); e2=ew*np.cos(yaw)-ex*np.sin(yaw)
        side=[np.interp(np.linspace(0,1,40),np.sort(np.r_[0,1,r.random(4)]),r.normal(size=6)*.13) for _ in range(4)]; jog=lambda q,t:np.interp((t+1)/2,np.linspace(0,1,40),side[q]); cut=.12+.22*r.random(4); place=np.r_[-1,-1,-.93,np.linspace(-.93,.93,n-4)[1:-1],.93,1,1]; at=np.linspace(0,1,len(place)); down=np.r_[1,np.zeros(len(place)-2),1]
        def f(u,v):
            U,V=np.interp(u,at,place),np.interp(v,at,place); dp=np.maximum(np.interp(u,at,down),np.interp(v,at,down)); a=U*(1+np.where(U>0,jog(0,V),jog(1,V))); b=V*(1+np.where(V>0,jog(2,U),jog(3,U))); q=np.where(U>0,np.where(V>0,cut[0],cut[1]),np.where(V>0,cut[2],cut[3])); m=1-q*np.clip(np.abs(U)+np.abs(V)-1.15,0,1); a,b=a*m,b*m
            rad_=.45; sag=(1-flat)*(b*la)**2/(2*rad_)+(1-flat)*(a*lx)**2/(2*rad_*2); p=o+e1*(a*lx)[...,None]*(1-.10*dp)[...,None]+e2*(b*la)[...,None]*(1-.10*dp)[...,None]+nn*(lift+tilt*(a+.4)*lx-sag-thick*dp)[...,None]; return p[...,0],p[...,1],p[...,2]
        free=.05+.9*r.random(); M.sheet(f,len(place),len(place),pics[pic],mat=SKIN,bend=lambda u,v:np.full(u.shape,free)); q=M.p[-1]; outward(o-nn*.25)
    rift=lambda x:.9+1.5*x+.25*np.sin(x*9)
    k=0
    for x,N,lx,la,lift in((.60,5,.19,.20,.00),(.40,7,.20,.23,.030),(.17,8,.19,.21,.012),(-.05,7,.18,.20,.035),(-.26,6,.17,.17,.020)):
        w0=r.random()*6
        for j in range(N):
            w=w0+(j+.35*(r.random()-.5))*2*P/N; off=abs((w-rift(x)+P)%(2*P)-P); big=.80+.55*r.random()**1.5
            if off<.46: continue
            plate(x+.05*r.normal(),w,lx*big,la*(.8+.4*r.random()),lift+.03*r.random(),.10+.30*r.random()**1.5,k%8,thick=.045+.03*r.random(),flat=.45+.5*r.random(),yaw=.22*r.normal()); k+=1
    for x,w,lx,la,lift,tilt,yaw in((.62,2.7,.36,.10,.05,-.10,.15),(.58,4.6,.30,.085,.04,-.12,-.2),(.10,3.6,.34,.13,.09,.22,.2),(.22,5.6,.30,.12,.08,.30,-.25),(.0,.1,.30,.10,.07,.34,.1),(.38,3.1,.27,.17,.13,-.42,.3),(.30,.0,.22,.15,.11,.50,-.4),(.55,5.4,.26,.13,.10,-.55,.5),(.12,2.2,.33,.09,.15,.12,.7),(.70,1.2,.24,.07,.03,.10,.1),(.72,3.9,.27,.08,.02,.05,-.2)): plate(x,w,lx,la,lift,tilt,k%8,thick=.05,flat=.9,yaw=yaw); k+=1    # great splinters
    for q in range(26):                                                                                   # small pieces that it holds without touching them
        x=-.45+1.15*r.random(); w=rift(x)+r.normal()*.5 if q%3 else r.random()*6; z=.015+.045*r.random()**2; plate(x,w,z*1.5,z,.07+.11*r.random(),r.normal()*.8,q%8,n=8,thick=z*.8,flat=1.,yaw=r.random()*3)
    # ---- the sheaf: blades packed side by side, each broken off at its own length
    q=0
    for q in range(34):
        ro=.335*math.sqrt((q+.5)/34); w=q*2.39996+.25*r.normal(); side=.5+.5*math.cos(w-2.2); L=(.36+.46*r.random()+.50*side*r.random()**.6)*(1.12-.9*ro)*(1.25 if q in(5,12,20) else 1); n=14; t=np.linspace(0,1,n); wide=.042+.046*r.random(); thin=wide*(.22+.30*r.random()); turn=w+.5*r.normal(); x0=-.04-.1*r.random(); spread=.05+.62*ro
        dd=np.array([-1,spread*math.cos(w)-.20*ro*math.sin(w),spread*math.sin(w)+.20*ro*math.cos(w)]); dd/=np.linalg.norm(dd); e1=np.array([0,math.cos(turn),math.sin(turn)]); e1-=dd*(e1@dd); e1/=np.linalg.norm(e1); e2=np.cross(dd,e1); o=np.array([x0,-.02+ro*math.cos(w),.9*ro*math.sin(w)]); cs=np.array([(math.cos(a*P/3)*(1+.16*r.normal()),math.sin(a*P/3)*(1+.16*r.normal())) for a in range(6)]); cs=np.vstack([cs,cs[:1]])
        vv=np.array([0]+[z for a in range(6) for z in((a+.10)/6,(a+.90)/6)]+[1.]); ring=np.stack([np.interp(vv*6,np.arange(7),cs[:,m]) for m in(0,1)],-1); pos=np.r_[np.linspace(0,.985,n-2),1.,1.]; size=np.r_[(1-.45*np.linspace(0,1,n-2)**1.7)*(1+.055*r.normal(size=n-2)),.90*.70,.0]; cutx,cuty=.05*r.normal(),.05*r.normal(); bow=.05*r.normal(size=2)
        def f(u,v,o=o,dd=dd,e1=e1,e2=e2,ring=ring,pos=pos,size=size,L=L):
            i=np.round(u*(len(pos)-1)).astype(int); j=np.round(v*(len(vv)-1)).astype(int); a=ring[j,0]*size[i]*wide; b=ring[j,1]*size[i]*thin; z=pos[i]*L*(1+0*a)+(cutx*a/wide+cuty*b/thin)*(pos[i]>.95); return tuple(o[m]+dd[m]*z+e1[m]*(a+bow[0]*L*pos[i]**2)+e2[m]*(b+bow[1]*L*pos[i]**2) for m in range(3))
        free=.05+.9*r.random(); at=bl[q%3]; M.sheet(f,len(pos),len(vv),at,mat=SKIN,bend=lambda u,v:np.full(u.shape,free)); M.t[-1][:,1]=((at[1]+2+vv*(at[3]-4))/M.S)[None,:].repeat(len(pos),0).ravel(); i=len(M.p)-1; mid_=(o+np.outer(np.repeat(pos,len(vv))*L*.98,dd))
        if np.einsum('ij,ij->i',M.n[i],M.p[i]-mid_).sum()<0: M.n[i]*=-1; M.f[i]=M.f[i][:,::-1]
    keep(M,'shell',14)
if __name__=='__main__':
    for f in(moth,shell):
        if len(sys.argv)<3 or f.__name__ in sys.argv[2:]: f()
