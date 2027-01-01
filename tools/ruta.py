"""The flight over a route: one smooth camera path, the same for every machine that paints a part of it."""
from lib import *
FPS=30
def gs1(a,s):
  n=int(s*3)+1;k=np.exp(-.5*(np.arange(-n,n+1)/s)**2);k/=k.sum();return np.stack([np.convolve(np.pad(a[:,i],n,mode='edge'),k,'valid') for i in range(a.shape[1])],1)
def camino(rid):
  """the way out, a point every 10 m"""
  r=json.load(open(os.environ.get('RUTAS','/home/claude/eo/data/rutas')+f'/{rid}.json'));t=np.array([[*XY(a[0],a[1])] for a in r['track']])
  if r['type']=='oab':i=int(np.argmax(np.hypot(*(t-t[0]).T)));t=t[:i+1]
  d=np.r_[0,np.cumsum(np.hypot(*np.diff(t,axis=0).T))];s=np.arange(0,d[-1],10.);return np.stack([np.interp(s,d,t[:,0]),np.interp(s,d,t[:,1])],1),r
ease=lambda u:u*u*(3-2*u)
def vuelo(rid,T1=3.5,T2=19.,T3=8.5,back=900.,up=330.,orb=1150.,oup=230.):
  """T1 s looking from afar, T2 s along the path, T3 s around the top. Returns eye, target and how much of the path is drawn, per frame"""
  C,r=camino(rid);n=len(C);Z=np.array([R.hh(x,y) for x,y in C]);top=np.array([*C[-1],Z[-1]])
  ext=np.vstack([C[:1]+(C[0]-C[min(60,n-1)])/max(1,np.hypot(*(C[0]-C[min(60,n-1)])))*10*np.arange(200,0,-1)[:,None],C]);S=gs1(ext,55);Zs=gs1(np.r_[np.full(200,Z[0]),Z][:,None],60)[:,0]
  N=int(FPS*(T1+T2+T3));eye=np.zeros((N,3));tar=np.zeros((N,3));pr=np.zeros(N);n1,n2=int(FPS*T1),int(FPS*(T1+T2))
  f=np.arange(N)/FPS
  # the walker leaves softly and slows down on arrival
  v=np.interp(f,[0,T1*.6,T1+2.5,T1+T2-3,T1+T2+.6,f[-1]],[0,0,1,1,0,0]);q=np.cumsum(v);q/=q[-1];pr=q*(n-1)
  for k in range(N):
    i=200+pr[k];a=max(0,i-back/10);P0=np.array([np.interp(a,np.arange(len(S)),S[:,c]) for c in (0,1)]);b=min(len(S)-1,i+25);P1=np.array([np.interp(b,np.arange(len(S)),S[:,c]) for c in (0,1)])
    z0=np.interp(i,np.arange(len(Zs)),Zs);z1=np.interp(b,np.arange(len(Zs)),Zs);d=P1-P0;L=np.hypot(*d)+1e-6;e=P1-d/L*(back+250)
    eye[k]=[*e,z0+up];tar[k]=[*P1,z1+20]
  # around the top
  w=ease(np.clip((f-(T1+T2-4.5))/5.,0,1))[:,None];k0=n2-int(FPS*4.5);d=eye[k0,:2]-top[:2];a0=math.atan2(d[1],d[0]);ang=a0+np.clip(f-(T1+T2-4.5),0,None)*math.radians(float(os.environ.get('GIRO','-13')))
  oe=np.stack([top[0]+np.cos(ang)*orb,top[1]+np.sin(ang)*orb,np.full(N,top[2]+oup)],1);eye=eye*(1-w)+oe*w;tar=tar*(1-w)+(top-[0,0,45])*w
  # the opening: further back and higher, coming down
  w=(1-ease(np.clip(f/(T1+2.5),0,1)))[:,None];d=eye[0]-tar[0];eye=eye+w*np.array([d[0]*1.5,d[1]*1.5,420.]);tar=tar+w*(top-tar)*np.array([.45,.45,.45])
  eye=gs1(eye,14);tar=gs1(tar,14)
  # never closer than 150 m to the ground
  g=np.array([max(R.hh(x+a,y+b) for a in(-150,0,150) for b in(-150,0,150)) for x,y,_ in eye])+150;lift=np.maximum(0,g-eye[:,2]);
  if lift.max()>0:lift=np.array([lift[max(0,i-20):i+21].max() for i in range(N)]);eye[:,2]+=gs1(lift[:,None],12)[:,0]
  return eye,tar,pr,C,r
def cam(e,t,W,Hh,spp,fov=40,**k):
  d=t-e;h=math.hypot(d[0],d[1]);q=dict(cx=e[0],cy=e[1],cz=e[2],yaw=math.atan2(d[0],-d[1]),pitch=math.atan2(d[2],h),fov=math.radians(fov),sunaz=math.radians(205),sunalt=math.radians(25),mistz=330,misth=80,mist=.0005,hazed=33000,shift=0,W=W,Hh=Hh,spp=spp,snow=0,maxd=90000);q.update(k);return P(**q)
def proj(p,X):
  """pixels and distance"""
  sy,cy_,sp,cp=math.sin(p.yaw),math.cos(p.yaw),math.sin(p.pitch),math.cos(p.pitch);x,y,z=(X-[p.cx,p.cy,p.cz]).T;z=z-(x*x+y*y)/(2*6371000*1.15);a=x*sy*cp-y*cy_*cp+z*sp;b=x*cy_+y*sy;c=-x*sy*sp+y*cy_*sp+z*cp;k=p.Hh/2/math.tan(p.fov/2);a=np.where(a>1,a,np.nan);return np.stack([p.W/2+b/a*k,p.Hh/2-c/a*k+p.shift*p.Hh,np.sqrt(x*x+y*y+z*z)],1)
def sky(p):
  j,i=np.mgrid[0:p.Hh,0:p.W].astype(np.float32);k=math.tan(p.fov/2);b=-((j+.5)-p.Hh/2)/(p.Hh/2)*k;a=(i+.5-p.W/2)/(p.Hh/2)*k;el=np.degrees(np.arctan2(math.sin(p.pitch)+math.cos(p.pitch)*b,np.sqrt((math.cos(p.pitch)-math.sin(p.pitch)*b)**2+a*a)))
  X=[-3,0,2.5,7,16,35];K=np.array([[226,222,212],[224,222,214],[196,211,219],[150,186,212],[98,149,194],[52,104,160]],np.float32);return np.stack([np.interp(el,X,K[:,c]) for c in range(3)],-1).astype(np.float32)

def camf(e,t,F,W,H,spp):
  """the same flight on a wide screen and on a phone held upright"""
  return cam(e,t,W,H,spp) if F=='h' else cam(e,t,W,H,spp,fov=58,shift=-.06)
