# Original forest textures, drawn from code (no outside images). Output: apps/web-prototype/assets/road/*.webp
# Run: python3 tools/textures/forest_textures.py apps/web-prototype/assets/road
import numpy as np, math, random, sys, os
from PIL import Image, ImageDraw, ImageFilter
out=sys.argv[1]; os.makedirs(out,exist_ok=True)
rng=np.random.default_rng(7); random.seed(7)
def noise(w,h,fx,fy,oct=5,seed=0,pers=.55):
    """tileable value noise"""
    r=np.random.default_rng(seed); a=np.zeros((h,w)); amp=1; tot=0
    for o in range(oct):
        nx,ny=fx*2**o,fy*2**o
        if nx>w or ny>h: break
        g=r.random((ny,nx)); x=np.arange(w)*nx/w; y=np.arange(h)*ny/h
        x0=x.astype(int)%nx; y0=y.astype(int)%ny; tx=x%1; ty=y%1; tx=tx*tx*(3-2*tx); ty=ty*ty*(3-2*ty)
        x1=(x0+1)%nx; y1=(y0+1)%ny
        A=g[np.ix_(y0,x0)]*(1-tx)+g[np.ix_(y0,x1)]*tx; B=g[np.ix_(y1,x0)]*(1-tx)+g[np.ix_(y1,x1)]*tx
        a+=amp*(A*(1-ty)[:,None]+B*ty[:,None]); tot+=amp; amp*=pers
    return a/tot
def mix(a,b,t): t=t[...,None]; return np.array(a)*(1-t)+np.array(b)*t
def save(a,n,q=82): Image.fromarray(np.clip(a,0,255).astype('uint8')).save(f'{out}/{n}.webp',quality=q,method=6)
def normal(h,s,n,q=80):
    dx=(np.roll(h,-1,1)-np.roll(h,1,1))*s; dy=(np.roll(h,-1,0)-np.roll(h,1,0))*s
    v=np.dstack([-dx,dy,np.ones_like(h)]); v/=np.linalg.norm(v,axis=2,keepdims=True); save(v*127.5+127.5,n,q)
def leafpoly(cx,cy,L,W,a,k=0):
    pts=[]
    for i in range(13):
        t=i/12; w=math.sin(math.pi*t**.8)*W*(1+.12*math.sin(t*40+k)); pts.append((t*L-L/2,w))
    for i in range(12,-1,-1):
        t=i/12; w=math.sin(math.pi*t**.8)*W*(1+.12*math.sin(t*37+k)); pts.append((t*L-L/2,-w))
    c,s=math.cos(a),math.sin(a); return [(cx+x*c-y*s,cy+x*s+y*c) for x,y in pts]
# ---------- forest floor ----------
N=1024; n1=noise(N,N,6,6,6,1); n2=noise(N,N,24,24,5,2); moss=np.clip((noise(N,N,4,4,5,3)-.5)*6+.35,0,1)
base=mix((46,34,25),(92,70,48),n1*.6+n2*.4); base=mix((0,0,0),(1,1,1),np.ones_like(n1))*base
base=base*(1-(moss*.75)[...,None])+mix((38,52,22),(88,108,44),n2)*(moss*.75)[...,None]
img=Image.fromarray(np.clip(base,0,255).astype('uint8')).convert('RGB'); hm=Image.fromarray((n1*70+n2*60).astype('uint8'))
d=ImageDraw.Draw(img,'RGBA'); dh=ImageDraw.Draw(hm)
cols=[(120,78,38),(148,96,44),(96,62,36),(168,120,56),(84,70,38),(110,104,48),(132,60,34),(70,52,34)]
for i in range(1500):
    x,y=random.random()*N,random.random()*N; L=random.uniform(16,38); W=L*random.uniform(.16,.27); a=random.random()*6.28; c=random.choice(cols); f=random.uniform(.6,1.12)*(.55+.45*i/1500)
    c=tuple(int(min(255,v*f)) for v in c); hv=int(120+110*i/1500)
    for ox in(-N,0,N):
        for oy in(-N,0,N):
            if -50<x+ox<N+50 and -50<y+oy<N+50:
                d.polygon(leafpoly(x+ox+2,y+oy+3,L,W,a,i),fill=(12,8,6,110)); d.polygon(leafpoly(x+ox,y+oy,L,W,a,i),fill=c+(245,))
                e=(math.cos(a)*L/2,math.sin(a)*L/2); d.line([(x+ox-e[0],y+oy-e[1]),(x+ox+e[0],y+oy+e[1])],fill=tuple(int(v*.6) for v in c)+(200,),width=1)
                dh.polygon(leafpoly(x+ox,y+oy,L,W,a,i),fill=hv)
g=np.asarray(img).astype(float)*(.82+.36*noise(N,N,3,3,4,9))[...,None]; save(g,'floor',74)
normal(np.asarray(hm.filter(ImageFilter.GaussianBlur(1.1))).astype(float)/255,3.2,'floor_n',68)
# ---------- bark ----------
W_,H_=512,1024; warp=noise(W_,H_,3,4,4,11); xx=np.arange(W_)[None,:]/W_; 
def ridg(fx,fy,s): v=noise(W_,H_,fx,fy,4,s); return 1-np.abs(v-.5)*2
u=(np.arange(W_)[None,:]+ (warp-.5)*90).astype(int)%W_; yy=np.arange(H_)[:,None]
r1=ridg(12,4,12)[yy,u]; r2=ridg(26,9,13)[yy,u]; fine=noise(W_,H_,64,40,3,14)
h=np.clip((1-r1**7)*.7+(1-r2**6)*.3,0,1); h=h*.85+fine*.15
b=mix((26,20,17),(112,92,74),h**1.3)*(.8+.4*fine)[...,None]; ms=np.clip((noise(W_,H_,4,4,5,15)-.55)*7,0,1)*h
b=b*(1-ms[...,None]*.65)+np.array((74,92,40))*ms[...,None]*.65; save(b,'bark',76); normal(h,4.5,'bark_n',70)
# ---------- rock ----------
r=noise(512,512,4,4,7,21,.62); cr=1-np.abs(noise(512,512,5,5,5,22)-.5)*2; h=r*.7+(1-cr**14)*.3
b=mix((58,60,62),(150,148,140),h); ms=np.clip((noise(512,512,3,3,6,23)-.52)*7,0,1); b=b*(1-ms[...,None]*.6)+np.array((82,98,50))*ms[...,None]*.6
save(b*(.8+.4*noise(512,512,40,40,3,24))[...,None],'rock',76); normal(h,5,'rock_n',70)
# ---------- leaf cluster card (alpha) ----------
def cluster(name,S,leaves,pal,ll,ww):
    K=2; im=Image.new('RGBA',(S*K,S*K),(0,0,0,0)); d=ImageDraw.Draw(im); R=S*K/2
    twigs=[]
    for i in range(11):
        a=i/11*6.28+random.uniform(-.2,.2); l=R*random.uniform(.55,.8); twigs.append((a,l)); d.line([(R,R),(R+math.cos(a)*l,R+math.sin(a)*l)],fill=(58,44,32,255),width=5)
    items=[]
    for i in range(leaves):
        a,l=random.choice(twigs); t=random.random()**.6; px=R+math.cos(a)*l*t; py=R+math.sin(a)*l*t; la=a+random.choice((-1,1))*random.uniform(.3,1.2)
        items.append((px+math.cos(la)*ll*K*.5,py+math.sin(la)*ll*K*.5,la,i/leaves))
    for x,y,a,z in items:
        L=ll*K*random.uniform(.75,1.2); W=L*ww*random.uniform(.8,1.15); c=random.choice(pal); f=(.42+.75*z)*random.uniform(.85,1.12); c=tuple(int(min(255,v*f)) for v in c)
        d.polygon(leafpoly(x,y,L,W,a,x),fill=c+(255,)); e=(math.cos(a)*L/2,math.sin(a)*L/2); d.line([(x-e[0],y-e[1]),(x+e[0],y+e[1])],fill=tuple(int(min(255,v*1.35)) for v in c)+(255,),width=2)
    im=im.resize((S,S),Image.LANCZOS); a=np.asarray(im).astype(float); al=a[...,3:]/255; blur=np.asarray(im.filter(ImageFilter.GaussianBlur(9))).astype(float); fill=blur[...,:3]/np.maximum(blur[...,3:]/255,.02)
    rgb=np.where(al>.02,a[...,:3]/np.maximum(al,.02),np.clip(fill,0,255)); rgb=np.clip(rgb,0,255)
    o=np.dstack([rgb,a[...,3]]).astype('uint8'); Image.fromarray(o,'RGBA').save(f'{out}/{name}.webp',quality=80,method=6,exact=True)
cluster('leaves',512,430,[(92,128,48),(74,112,44),(112,142,58),(60,96,46),(134,148,64)],44,.27)
# ---------- fern + grass card ----------
S=512;K=2;im=Image.new('RGBA',(S*K,S*K),(0,0,0,0));d=ImageDraw.Draw(im)
for f in range(9):
    a0=-math.pi/2+(f-4)*.27+random.uniform(-.06,.06); L=S*K*random.uniform(.68,.92)*(1-.11*abs(f-4)); x,y=S*K/2,S*K*.995; a=a0; n=46; sh=random.uniform(.6,1.1)
    for i in range(n):
        t=i/n; a+=(1 if f>4 else -1 if f<4 else .3)*.016; x+=math.cos(a)*L/n; y+=math.sin(a)*L/n
        l=S*K*.115*math.sin(math.pi*min(1,.12+t*.9))**.8*(1-t*.55)
        for s in(-1,1):
            la=a+s*(1.25-t*.35); c=(int((62+60*t)*sh),int((104+58*t)*sh),int(44*sh)); d.polygon(leafpoly(x+math.cos(la)*l/2,y+math.sin(la)*l/2,l,l*.13,la),fill=c+(255,))
        d.ellipse([x-3,y-3,x+3,y+3],fill=(70,72,36,255))
im=im.resize((S,S),Image.LANCZOS);a=np.asarray(im).astype(float);rgb=np.where(a[...,3:]>8,a[...,:3]/np.maximum(a[...,3:]/255,.05),np.array((70,104,42)));Image.fromarray(np.dstack([np.clip(rgb,0,255),a[...,3]]).astype('uint8'),'RGBA').save(f'{out}/fern.webp',quality=80,method=6,exact=True)
im=Image.new('RGBA',(S*K,S*K),(0,0,0,0));d=ImageDraw.Draw(im)
for i in range(80):
    x=S*K*(.5+random.gauss(0,.2)); h=S*K*random.uniform(.35,.95); b=(x-S*K/2)*.45+random.uniform(-70,70); w=random.uniform(6,12); p=[];q=[]
    for k in range(11):
        t=k/10; cx=x+b*t*t; cy=S*K-h*t; p.append((cx-w*(1-t),cy)); q.append((cx+w*(1-t),cy))
    f=random.uniform(.55,1.15); d.polygon(p+q[::-1],fill=(int(96*f),int(124*f),int(48*f),255))
im=im.resize((S//2,S//2),Image.LANCZOS);a=np.asarray(im).astype(float);rgb=np.where(a[...,3:]>8,a[...,:3]/np.maximum(a[...,3:]/255,.05),np.array((80,104,42)));Image.fromarray(np.dstack([np.clip(rgb,0,255),a[...,3]]).astype('uint8'),'RGBA').save(f'{out}/grass.webp',quality=80,method=6,exact=True)
