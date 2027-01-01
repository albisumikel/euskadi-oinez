"""geoEuskadi's photographic 3D mesh (I3S) for the portraits: picks the pieces a camera needs and paints them with r.c."""
from lib import *
import requests,threading,time
from concurrent.futures import ThreadPoolExecutor
import DracoPy
SRV='https://www.geo.euskadi.eus/server/rest/services/I3S_'
import re
SHEETS={k:[int(x) for x in v.split(',')] for k,v in re.findall(r"'(\d{3})':\[([-\d,]+)\]",open(ROOT+'/web/malla.js').read())}
M1=156543.03392804097/2048;OX=20037508.342789244;S=M/M1
mx=lambda x:((x+OX)/M1-META['x0']*256-cx)*M
my=lambda y:((OX-y)/M1-META['y0']*256-cy)*M
ses=requests.Session();ses.mount('https://',requests.adapters.HTTPAdapter(pool_maxsize=8,max_retries=requests.adapters.Retry(5,backoff_factor=1,status_forcelist=[429,500,502,503,504])))
ses.headers['User-Agent']='euskadioinez.com retratos (github.com/albisumikel/euskadi-oinez)'
BY=[0]
_C={}
def get(u):
  # the wide and the tall picture of a hill share camera and most pieces
  if u in _C:return _C[u]
  r=ses.get(u,timeout=60);r.raise_for_status();BY[0]+=len(r.content);_C[u]=r;return r
class Sheet:
  def __init__(s,i):s.u=SRV+i+'/SceneServer/layers/0/';s.pg={}
  def node(s,i):
    p=i>>6
    if p not in s.pg:s.pg[p]=get(s.u+f'nodepages/{p}').json()['nodes']
    return s.pg[p][i&63]
_S={}
def pick(p,far,Q):
  """pieces for this camera: sharp enough for twice the picture's resolution"""
  f=(math.sin(p.yaw)*math.cos(p.pitch),-math.cos(p.yaw)*math.cos(p.pitch),math.sin(p.pitch));hv=p.Hh*2/2/math.tan(p.fov/2);hf=math.atan(math.tan(p.fov/2)*math.hypot(p.W/p.Hh,1+2*abs(p.shift)));out=[]
  def rec(s,i):
    n=s.node(i);b=n['obb'];x,y,z=mx(b['center'][0]),my(b['center'][1]),b['center'][2];r=math.sqrt(sum(q*q for q in b['halfSize']))*max(S,.8);dx,dy,dz=x-p.cx,y-p.cy,z-p.cz;d=math.sqrt(dx*dx+dy*dy+dz*dz)
    if d-r>far:return
    if d>r:
      a=math.acos(max(-1,min(1,(dx*f[0]+dy*f[1]+dz*f[2])/d)))
      if a>hf+math.asin(min(1,r/d)):return
    A=1e18 if d<r else math.pi*(r/d*hv)**2;k=n.get('children') or []
    if k and (A>n.get('lodThreshold',0)*Q or 'mesh' not in n or r>1900):
      for c in k:rec(s,c)
      return
    if 'mesh' in n and r<=1900:out.append((s,n))
  for i,e in SHEETS.items():
    x0,x1,y0,y1=mx(e[0]),mx(e[2]),my(e[3]),my(e[1]);X=min(max(p.cx,x0),x1);Y=min(max(p.cy,y0),y1)
    if math.hypot(X-p.cx,Y-p.cy)<far:rec(_S.setdefault(i,Sheet(i)),0)
  return out
def piece(a):
  s,n=a;me=n['mesh'];g=DracoPy.decode(get(s.u+f"nodes/{me['geometry']['resource']}/geometries/1").content);t=cv2.imdecode(np.frombuffer(get(s.u+f"nodes/{me['material']['resource']}/textures/0").content,np.uint8),1)[...,::-1]
  c=n['obb']['center'];v=np.asarray(g.points,np.float64).reshape(-1,3);xyz=np.stack([mx(c[0]+v[:,0]),my(c[1]+v[:,1]),c[2]+v[:,2]],1).astype(np.float32);ix=np.asarray(g.faces,np.uint32).reshape(-1,3);uv=np.asarray(g.tex_coord,np.float32).reshape(-1,2)
  fn=np.cross(xyz[ix[:,1]]-xyz[ix[:,0]],xyz[ix[:,2]]-xyz[ix[:,0]]);
  # one normal per place, also across the seams of the photo
  _,inv=np.unique(np.round(xyz,2),axis=0,return_inverse=True);inv=inv.reshape(-1);N=np.zeros((inv.max()+1,3),np.float64)
  for k in range(3):np.add.at(N,inv[ix[:,k]],fn)
  N=N[inv];N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9;N*=np.where(N[:,2:]<0,-1,1) if (fn[:,2].mean()<0) else 1
  return xyz.copy(),N.astype(np.float32).copy(),uv.copy(),ix.copy(),np.ascontiguousarray(t)
vp=lambda a:a.ctypes.data_as(C.c_void_p)
def paint(p,far=14000,Q=7):
  W,H=p.W*2,p.Hh*2;T=np.zeros((H,W),np.float32);Cc=np.zeros((H,W,3),np.uint8);N=np.zeros((H,W,3),np.int8);KEEP['g']=(T,Cc,N);R.gbuf(W,H,vp(T),vp(Cc),vp(N));L=pick(p,far,Q);tri=0
  with ThreadPoolExecutor(6) as ex:
    for xyz,nr,uv,ix,t in ex.map(piece,L):
      R.raster(C.byref(p),len(xyz),vp(xyz),vp(nr),vp(uv),len(ix),vp(ix),t.shape[1],t.shape[0],vp(t));tri+=len(ix)
  return len(L),tri,float((T>0).mean())
def roca(im,T):
  """gives the bare limestone nearby its texture back; woods, far hills and sky stay as they are"""
  im=im.astype(np.float32);L=im@np.array([.3,.59,.11],np.float32);mx=im.max(2);mn=im.min(2);sat=(mx-mn)/np.maximum(mx,1);B=cv2.GaussianBlur
  b=B(L,(0,0),10);s=B(L,(0,0),2.2);D=T[::2,::2];near=np.where(D>0,np.clip((9000-D)/5000,0,1),0).astype(np.float32)
  m=np.clip((b-120)/50,0,1)*np.clip((.42-B(sat,(0,0),4))/.16,0,1)*(im[...,0]>=im[...,2]-4)*near;m=B(m.astype(np.float32),(0,0),6)*.8
  d=(L-b)+(L-s)*.6-12;g=np.clip((L+d*m)/np.maximum(L,1),.35,1.5);o=im*g[...,None];l=L*g;k=(m*.38)[...,None];return o*(1-k)+l[...,None]*np.array([1.02,1.,.965],np.float32)*k
