# Draws the carved star ceiling: height and paint maps. Signs come from Noto Sans Egyptian Hieroglyphs (SIL OFL 1.1).
# usage: python ceiling_map.py SIZE out.npz
import numpy as np, math, sys, os
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage as nd
HERE=os.path.dirname(os.path.abspath(__file__)); EXT=2.1                 # the slab spans -EXT..EXT, the disc has radius 1
ORBITS=[('saturn',.755,118,0x131FC),('mars',.60,20,0x133E0),('earth',.445,236,0x13250),('mercury',.30,318,0x131F3)]   # radius, angle in degrees, sign
def noise(n,cell,seed,octs=5):
    g=np.random.default_rng(seed); out=np.zeros((n,n),np.float32); a=1.;t=0
    for o in range(octs):
        m=max(4,int(n/cell*2**o))+3
        if m>n: break
        out+=a*nd.zoom(g.random((m,m),dtype=np.float32),n/(m-3)*1.0,order=3 if m<900 else 1)[:n,:n] if False else a*np.asarray(Image.fromarray(g.random((m,m),dtype=np.float32)).resize((n,n),Image.BICUBIC)); t+=a; a*=.55
    return out/t
def star(cx,cy,r,rot,k=.23): return [(cx+math.sin(rot+i*math.pi/5)*(r if i%2==0 else r*k),cy-math.cos(rot+i*math.pi/5)*(r if i%2==0 else r*k)) for i in range(10)]
def sign(ch,px):                                                # filled shape and its inner details
    F=ImageFont.truetype(f'{HERE}/hiero.ttf',int(px)); x0,y0,x1,y1=F.getbbox(chr(ch)); im=Image.new('L',(x1-x0+40,y1-y0+40),0); ImageDraw.Draw(im).text((20-x0,20-y0),chr(ch),font=F,fill=255); l=np.asarray(im)>110; full=nd.binary_fill_holes(l); return full,l
def build(n):
    s=n/(2*EXT); c=n/2; P=lambda x,y:(c+x*s,c-y*s)
    ra=Image.new('L',(n,n),0); d=ImageDraw.Draw(ra); cut=Image.new('L',(n,n),0); e=ImageDraw.Draw(cut); red=Image.new('L',(n,n),0); q=ImageDraw.Draw(red)
    def ring(dr,r,w,v=255): dr.ellipse([c-(r+w/2)*s,c-(r+w/2)*s,c+(r+w/2)*s,c+(r+w/2)*s],outline=v,width=max(1,int(w*s)))
    g=np.random.default_rng(11); st=.137; row=0; y=-EXT-.02
    while y<EXT+.1:                                             # rows of hand-cut stars round the disc
        x=-EXT-.05+(st/2 if row%2 else 0)
        while x<EXT+.1:
            if math.hypot(x,y)>1.105: X,Y=P(x+g.normal(0,.0035),y+g.normal(0,.0035)); d.polygon(star(X,Y,(.056+g.normal(0,.0022))*s,g.normal(0,.09)),fill=255); e.ellipse([X-.008*s,Y-.008*s,X+.008*s,Y+.008*s],fill=255)
            x+=st
        y+=st*.86; row+=1
    for r,w in((1.035,.022),(.862,.012)): ring(d,r,w); ring(q,r,w)
    for i in range(36):                                         # one star for each of the 36 decans
        a=i*math.tau/36; X,Y=P(.948*math.sin(a),.948*math.cos(a)); d.polygon(star(X,Y,.047*s,a),fill=255); e.ellipse([X-.0065*s,Y-.0065*s,X+.0065*s,Y+.0065*s],fill=255)
    for _,r,_,_ in ORBITS: ring(d,r,.0075); ring(q,r,.0075)
    for r in(.205,.150): ring(d,r,.007); ring(q,r,.007)
    for i in range(24):                                         # 24 hours round the opening
        a=(i+.5)*math.tau/24; d.line([P(.150*math.sin(a),.150*math.cos(a)),P(.205*math.sin(a),.205*math.cos(a))],fill=255,width=int(.005*s)); q.line([P(.150*math.sin(a),.150*math.cos(a)),P(.205*math.sin(a),.205*math.cos(a))],fill=255,width=int(.005*s))
    R=np.array(ra)>127; C=np.array(cut)>127; Q=np.array(red)>127; deep=np.zeros((n,n),bool); inner=np.zeros((n,n),bool)
    for name,r,a,ch in ORBITS:                                  # each project's sign, carved into a raised plate on its orbit
        X,Y=P(r*math.cos(math.radians(a)),r*math.sin(math.radians(a))); yy,xx=np.ogrid[:n,:n]; D=np.hypot(xx-X,yy-Y)/s; pl=D<.102; R|=pl; Q&=~pl; Q|=(D<.102)&(D>.094); C&=~pl
        F,l=sign(ch,.13*s); k=.142*s/max(F.shape); F=np.asarray(Image.fromarray((F*255).astype('uint8')).resize((int(F.shape[1]*k),int(F.shape[0]*k)),Image.LANCZOS))>127; l=np.asarray(Image.fromarray((l*255).astype('uint8')).resize((F.shape[1],F.shape[0]),Image.LANCZOS))>100
        i0,j0=int(Y-F.shape[0]/2),int(X-F.shape[1]/2); deep[i0:i0+F.shape[0],j0:j0+F.shape[1]]|=F; inner[i0:i0+F.shape[0],j0:j0+F.shape[1]]|=l&nd.binary_erosion(F,iterations=max(1,int(.0035*s)))
    safe=np.ones((n,n),np.float32)
    for _,r,a,_ in ORBITS:
        X,Y=P(r*math.cos(math.radians(a)),r*math.sin(math.radians(a))); yy,xx=np.ogrid[:n,:n]; safe=np.minimum(safe,np.clip((np.hypot(xx-X,yy-Y)/s-.09)/.03,.12,1))
    ed=.0105*s; up=nd.distance_transform_edt(R); up=np.clip(up/ed,0,1); up=np.sqrt(np.clip(1-(1-up)**2,0,1)); dn=np.clip(nd.distance_transform_edt(deep)/(ed*.8),0,1); ch=np.clip(nd.distance_transform_edt(C)/(ed*.5),0,1); inn=np.clip(nd.distance_transform_edt(inner)/(ed*.35),0,1)
    big=noise(n,n/5,1); mid=noise(n,n/28,2); fine=noise(n,14,3,3); grit=noise(n,5,23,2); grain=noise(n,44,24,4); wear=np.clip((noise(n,n/9,4,7)-.575)*11+(grain-.5)*2.6+(fine-.5)*1.1,0,1); wear=wear*wear*(3-2*wear); chips=np.clip((noise(n,n/52,5,6)-.655)*20+(fine-.5)*.9,0,1)
    wear*=safe; chips*=safe
    v=noise(n,n/3.2,6,7); v2=noise(n,n/4.1,16,7); crack=safe*np.maximum(np.clip(1-np.abs(v-.5)/.0026,0,1),np.clip(1-np.abs(v2-.47)/.0018,0,1)*.8)
    h=up*(1-.55*wear)*.0125-dn*.0105+inn*.006-ch*.004+(big-.5)*.012+(mid-.5)*.0055+(fine-.5)*.0021-chips*.0065-crack*.011
    h=nd.gaussian_filter(h,.0013*s); pits=np.clip((noise(n,11,25,3)-.70)*9,0,1); h+=(grit-.5)*.0011+(fine-.5)*.0012+(grain-.5)*.0022-pits*.0022; X=(np.arange(n)+.5-c)/s; rr=np.hypot(X[None],X[:,None]); hole=np.clip((.108-rr)/.006,0,1); rim=np.exp(-((rr-.122)/.012)**2)*.010
    h+=rim
    blue=np.array([.010,.042,.150]); gold=np.array([.62,.36,.085]); ochre=np.array([.36,.085,.035]); stone=np.array([.33,.25,.17]); ink=np.array([.02,.02,.022])
    def mix(a,b,m): return a*(1-m[...,None])+b*m[...,None]
    col=np.broadcast_to(blue,(n,n,3)).astype(np.float32)*(.55+.9*mid+.3*(fine-.5))[...,None]; col=mix(col,gold*(.75+.5*fine)[...,None],(up>.02).astype(np.float32)); col=mix(col,ochre*(.7+.6*fine)[...,None],Q.astype(np.float32)); col=mix(col,ochre*.9,(ch>0).astype(np.float32)); col=mix(col,blue*1.1,(dn>0).astype(np.float32)); col=mix(col,gold*.9,(inn>0).astype(np.float32))
    bare=np.clip(np.maximum(wear,chips)+crack*.7+np.clip((grit-.70)*5,0,.8)+np.clip((grain-.66)*9,0,.9),0,1); col=mix(col,stone*(.62+.7*big)[...,None],bare); col*=(1-.65*crack)[...,None]; col*=(.70+.60*grit*(.6+.8*fine))[...,None]; col*=(1-.5*pits)[...,None]; col*=(.62+.38*np.clip(rr/.4,0,1))[...,None]
    return h.astype(np.float32),np.clip(col,0,1).astype(np.float32),hole.astype(np.float32)
if __name__=='__main__':
    h,c,o=build(int(sys.argv[1])); np.savez(sys.argv[2],h=h,c=c,o=o); g=np.gradient(h*len(h)/(2*EXT)); l=np.clip(.55+(-g[1]*.8-g[0]*.5),0,1.6)*(1-o); Image.fromarray((np.clip(c*l[...,None]*1.7,0,1)**(1/2.2)*255).astype('uint8')).resize((1600,1600),Image.LANCZOS).save(sys.argv[2]+'.jpg',quality=92)
