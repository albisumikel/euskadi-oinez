"""The flight over a route: one smooth camera path, the same for every machine that paints a part of it."""
from lib import *
FPS=30
def gs1(a,s):
  n=int(s*3)+1;k=np.exp(-.5*(np.arange(-n,n+1)/s)**2);k/=k.sum();return np.stack([np.convolve(np.pad(a[:,i],n,mode='edge'),k,'valid') for i in range(a.shape[1])],1)
_R={}
def ruta(rid):
  """the route; a variant takes what it lacks from the main one"""
  D_=os.environ.get('RUTAS','/home/claude/eo/data/rutas')
  if rid not in _R:
    r=json.load(open(f'{D_}/{rid}.json'))
    if r.get('of'):r={**{k:v for k,v in json.load(open(f"{D_}/{r['of']}.json")).items() if k!='way'},**r}
    _R[rid]=r
  return _R[rid]
def camino(rid):
  """the way out, a point every 10 m"""
  r=ruta(rid);t=np.array([[*XY(a[0],a[1])] for a in r['track']]);d=np.r_[0,np.cumsum(np.hypot(*np.diff(t,axis=0).T))]
  s=np.arange(0,d[-1]/2 if r['type']=='oab' else d[-1],10.);return np.stack([np.interp(s,d,t[:,0]),np.interp(s,d,t[:,1])],1),r
ease=lambda u:u*u*(3-2*u)
HH=lambda x,y:np.array([R.hh(a,b) for a,b in zip(np.ravel(x),np.ravel(y))]).reshape(np.shape(x))
LUZ={}
def vuelo(rid):
  """T1 s looking from afar, T2 s along the path, T3 s around the place. Returns eye, target and how much of the path is drawn, per frame; LUZ keeps the sun and the mist that suit it"""
  C,r=camino(rid);n=len(C);Z=HH(C[:,0],C[:,1]);ll=np.array(XY(r['ll'][1],r['ll'][0]));summit='summit' in r['tags'];ida=r['type']=='oab'
  T1=3.5;T2=float(np.clip(7+n*.0245,10,26));v=n*10/(T2-2);q=float(np.clip((v/250)**.5,.62,1.5));back=900*q;up=330*q
  dl=np.hypot(*(ll-C[-1]));F=ll if summit and dl<900 else C[-1]
  if summit:
    g=[(R.hh(F[0]+a,F[1]+b),F[0]+a,F[1]+b) for a in range(-120,121,20) for b in range(-120,121,20)];z,a,b=max(g);top=np.array([a,b,z])
  else:top=np.array([*F,R.hh(*F)])
  T3=8.5;orb,oup=(1150.,230.) if summit else (max(620.,800*q),max(230.,300*q));tz=-45
  if not ida:
    # a walk that ends somewhere else (or where it began) closes with the whole line in view
    lo,hi=C.min(0),C.max(0);top=np.array([*(lo+hi)/2,Z.mean()]);ext=float(np.hypot(*(hi-lo)));orb=float(np.clip(ext*.95,1100,9000));oup=orb*.52;T3=11.5;tz=0
  sg=float(np.clip(n*.14,14,55));back0=int(200)
  d0=C[0]-C[min(60,n-1)];ext_=np.vstack([C[:1]+d0/max(1,np.hypot(*d0))*10*np.arange(back0,0,-1)[:,None],C]);S=gs1(ext_,sg);Zs=gs1(np.r_[np.full(back0,Z[0]),Z][:,None],60)[:,0]
  N=int(FPS*(T1+T2+T3));eye=np.zeros((N,3));tar=np.zeros((N,3));f=np.arange(N)/FPS;B0=4.5 if ida else 5.5;tb=T1+T2-B0
  # the walker leaves softly and slows down on arrival
  vv=np.interp(f,[0,T1*.6,T1+2.5,T1+T2-3,T1+T2+.6,f[-1]],[0,0,1,1,0,0]);pr=np.cumsum(vv);pr=pr/pr[-1]*(n-1)
  js=np.arange(len(S));at=lambda i:np.stack([np.interp(i,js,S[:,0]),np.interp(i,js,S[:,1])],1);i=back0+pr;P0=at(np.maximum(0,i-back/10));b=np.minimum(len(S)-1,i+25);P1=at(b);d=P1-P0;L=np.hypot(*d.T)[:,None]
  # where the path turns back on itself the camera keeps the way it was looking
  h=d/np.maximum(L,1);h=gs1(h*np.clip(L/(back*.5),.05,1),20);th=np.unwrap(np.arctan2(h[:,1],h[:,0]));mr=math.radians(20)/FPS
  def sigue(x):
    o=x.copy();w=0.
    for j in range(1,len(x)):
      w=float(np.clip((x[j]-o[j-1])*.06,-mr,mr));o[j]=o[j-1]+w
    return o
  # swings round the walker at a pace the eye can follow, half a beat early so that it does not lag
  th=(sigue(th)+sigue(th[::-1])[::-1])/2;th=gs1(th[:,None],12)[:,0];h=np.stack([np.cos(th),np.sin(th)],1);e=P1-h*(back+250*q)
  eye=np.column_stack([e,np.interp(i,js,Zs)+up]);tar=np.column_stack([P1,np.interp(b,js,Zs)+20])
  def fin(sg_):
    w=ease(np.clip((f-tb)/(5. if ida else 8.5),0,1))[:,None];k0=min(N-1,int(FPS*tb));dd=eye[k0,:2]-top[:2];a0=math.atan2(dd[1],dd[0]) if ida else math.atan2(-h[k0,1],-h[k0,0]);ang=a0+np.clip(f-tb,0,None)*math.radians(sg_*(13 if ida else 9));oe=np.stack([top[0]+np.cos(ang)*orb,top[1]+np.sin(ang)*orb,np.full(N,top[2]+oup)],1)
    E=eye*(1-w)+oe*w;T=tar*(1-w)+(top+[0,0,tz])*w
    # the opening: further back and higher, coming down
    w=(1-ease(np.clip(f/(T1+2.5),0,1)))[:,None];d=E[0]-T[0];E=E+w*np.array([d[0]*1.5,d[1]*1.5,420.*q]);m=(top-T)*.45;m*=np.minimum(1,2500/np.maximum(1,np.hypot(m[:,0],m[:,1])))[:,None];T=T+w*m
    return gs1(E,14),gs1(T,14)
  # sun from the side and a little behind, in every part of the flight as far as it can be had
  best=None
  for s_ in (-1,1):
    E,T=fin(s_);hd=np.degrees(np.arctan2(T[:,0]-E[:,0],-(T[:,1]-E[:,1])));W_=np.where(f>tb,1.6,1.)
    for az in range(115,246,5):
      o=np.abs((az-hd+180)%360-180);c=float((W_*np.interp(o,[0,35,70,105,140,180],[3.2,2.2,.6,0,.15,.8])).mean())+abs(az-180)/65*.12
      if best is None or c<best[0]:best=(c,s_,az,E,T)
  _,gi,az,eye,tar=best
  # clear of the ground, and with nothing between the camera and the walker
  cl=max(105.,150*min(1,q));g=np.max([HH(eye[:,0]+a,eye[:,1]+b) for a in(-150,0,150) for b in(-150,0,150)],0)+cl;need=np.maximum(0,g-eye[:,2])
  p=np.minimum(n-1,pr).astype(int);wx=np.column_stack([C[p],Z[p]+12]);wx=np.where((f>tb)[:,None]&summit&ida,top,wx)
  for u in np.linspace(.22,.92,18):
    m=wx+(eye-wx)*u;need=np.maximum(need,np.minimum(520*max(1,q),(HH(m[:,0],m[:,1])+14-m[:,2])/u))
  if need.max()>0:need=np.array([need[max(0,j-28):j+29].max() for j in range(N)]);eye[:,2]+=gs1(need[:,None],16)[:,0]
  # mist only on valley floors clearly below the whole walk
  a=np.random.RandomState(3);x=a.uniform(-9000,9000,(2,1500));z=HH(C[n//2,0]+x[0],C[n//2,1]+x[1]);sea=float((z<2).mean());mz=min(float(np.percentile(z,20))+70,float(Z.min())-60)
  ok=sea<.04 and mz>float(np.percentile(z,6))
  # a finale that has to look towards the sun gets it higher, so that the near side is not all shade
  hd=np.degrees(np.arctan2(tar[:,0]-eye[:,0],-(tar[:,1]-eye[:,1])))[f>tb+3];alt=25+17*float(np.clip((85-np.percentile(np.abs((az-hd+180)%360-180),30))/50,0,1))
  LUZ[rid]=dict(sunaz=math.radians(az),sunalt=math.radians(alt),mistz=mz if ok else -500.,misth=80,mist=.0005 if ok else 0.);LUZ['*']=LUZ[rid];LUZ['i']=dict(az=az,alt=round(alt),giro=gi,mar=round(sea,2),niebla=round(mz) if ok else 0,T=round(N/FPS,1),q=round(q,2),sube=round(float(need.max())))
  return eye,tar,pr,C,r
def cam(e,t,W,Hh,spp,fov=40,**k):
  d=t-e;h=math.hypot(d[0],d[1]);q=dict(cx=e[0],cy=e[1],cz=e[2],yaw=math.atan2(d[0],-d[1]),pitch=math.atan2(d[2],h),fov=math.radians(fov),sunaz=math.radians(205),sunalt=math.radians(25),mistz=330,misth=80,mist=.0005,hazed=33000,shift=0,W=W,Hh=Hh,spp=spp,snow=0,maxd=90000);q.update(LUZ.get('*',{}));q.update(k);return P(**q)
def proj(p,X):
  """pixels and distance"""
  sy,cy_,sp,cp=math.sin(p.yaw),math.cos(p.yaw),math.sin(p.pitch),math.cos(p.pitch);x,y,z=(X-[p.cx,p.cy,p.cz]).T;z=z-(x*x+y*y)/(2*6371000*1.15);a=x*sy*cp-y*cy_*cp+z*sp;b=x*cy_+y*sy;c=-x*sy*sp+y*cy_*sp+z*cp;k=p.Hh/2/math.tan(p.fov/2);a=np.where(a>1,a,np.nan);return np.stack([p.W/2+b/a*k,p.Hh/2-c/a*k+p.shift*p.Hh,np.sqrt(x*x+y*y+z*z)],1)
def sky(p):
  j,i=np.mgrid[0:p.Hh,0:p.W].astype(np.float32);k=math.tan(p.fov/2);b=-((j+.5)-p.Hh/2)/(p.Hh/2)*k;a=(i+.5-p.W/2)/(p.Hh/2)*k;el=np.degrees(np.arctan2(math.sin(p.pitch)+math.cos(p.pitch)*b,np.sqrt((math.cos(p.pitch)-math.sin(p.pitch)*b)**2+a*a)))
  X=[-3,0,2.5,7,16,35];K=np.array([[226,222,212],[224,222,214],[196,211,219],[150,186,212],[98,149,194],[52,104,160]],np.float32);return np.stack([np.interp(el,X,K[:,c]) for c in range(3)],-1).astype(np.float32)

def camf(e,t,F,W,H,spp):
  """the same flight on a wide screen and on a phone held upright"""
  return cam(e,t,W,H,spp) if F=='h' else cam(e,t,W,H,spp,fov=58,shift=-.06)
