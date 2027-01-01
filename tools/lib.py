import ctypes as C,numpy as np,cv2,json,math,os
D=os.path.dirname(os.path.abspath(__file__));R=C.CDLL(D+'/'+os.environ.get('RSO','r.so'));M=55.94797422992093
ROOT=os.environ.get('EO_ROOT','/home/claude/eo');HD=os.environ.get('EO_HD','/home/claude/site/hd').rstrip('/')+'/';IX=json.load(open(HD+'index.json'));META=json.load(open(ROOT+'/web/meta.json'))
class P(C.Structure):_fields_=[(n,C.c_double) for n in 'cx cy cz yaw pitch fov sunaz sunalt mistz misth mist hazed shift'.split()]+[(n,C.c_int) for n in ('W','Hh','spp')]+[('snow',C.c_double),('maxd',C.c_double)]
R.hh.restype=C.c_float;R.hh.argtypes=[C.c_double]*2
def g(f,w,h,x0,y0,cs,a):f.argtypes=[C.c_int,C.c_int,C.c_double,C.c_double,C.c_double,C.c_void_p];f(w,h,x0,y0,cs,a.ctypes.data)
def rd(b):return b[...,2].astype(np.float32)*256+b[...,1]
# overall relief: metres x 10 in 16 bits, already cut to the map (from the Terrarium DEM)
DEM=cv2.imread(D+'/dem.png',cv2.IMREAD_UNCHANGED).astype(np.float32)/10;DEM=cv2.GaussianBlur(DEM,(0,0),1.15)
cx,cy=META['cx'],META.get('cy',0)
KEEP={}
g(R.set_far,DEM.shape[1],DEM.shape[0],0,0,M,DEM);KEEP['F']=DEM
gl=IX['global'];GT=[]
for j in range(2):
  GT.append(np.hstack([cv2.imread(HD+f'g_{i}_{j}.jpg') for i in range(2)]))
GT=np.vstack(GT)[...,::-1].copy();GS=M*META['w']/GT.shape[1]
_hc={}
def merc(lon,lat,z=11):
  n=2**z*256;s=math.sin(math.radians(lat));return (lon+180)/360*n,(.5-math.log((1+s)/(1-s))/(4*math.pi))*n
def XY(lon,lat):
  x,y=merc(lon,lat);return (x-META['x0']*256-cx)*M,(y-META['y0']*256-cy)*M
def load(pk):
  """near heights (8 m, smooth) and photo textures around a route"""
  if pk not in IX['pack']:pk=json.load(open(os.environ.get('RUTAS','/home/claude/eo/data/rutas')+f'/{pk}.json'))['of']
  L=IX['pack'][pk];hf=L['hf']
  if hf not in _hc:_hc.clear();_hc[hf]=rd(cv2.imread(HD+hf+'.png'))-1000
  Hs=_hc[hf];J=cv2.imread(HD+f'p_{pk}.jpg')[...,::-1];lay=[]
  for k,nm in(('o','ortho'),('w','wide')):
    b=IX[nm][pk];ty,tw,th=L[k]['t'];hy,hw,hh=L[k]['h'];h=np.maximum(Hs[hy:hy+hh,:hw]-140,0);lay.append((b,J[ty:ty+th,:tw].copy(),h))
  wb=lay[1][0];cxm=(wb['x']+wb['w']/2)*M;cym=(wb['y']+wb['h']/2)*M;cs=8.;n=int(max(26000,max(wb['w'],wb['h'])*M+9000)/cs);x0=cxm-n*cs/2;y0=cym-n*cs/2
  xs=(x0+np.arange(n)*cs)/M;ys=(y0+np.arange(n)*cs)/M
  mx,my=np.meshgrid(xs.astype(np.float32),ys.astype(np.float32))
  Z=cv2.remap(DEM,mx-.5,my-.5,cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
  for b,_,h in lay[::-1]:
    st=b['w']/(h.shape[1]-1);h=cv2.GaussianBlur(h,(0,0),.75)
    u=(mx-b['x'])/st;v=(my-b['y'])/st;q=cv2.remap(h,u,v,cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
    e=np.minimum(np.minimum(u/(h.shape[1]-1),1-u/(h.shape[1]-1)),np.minimum(v/(h.shape[0]-1),1-v/(h.shape[0]-1)));w=np.clip((e-.01)/.08,0,1);w=w*w*(3-2*w);Z=Z*(1-w)+q*w
  Z=np.maximum(Z,0).astype(np.float32).copy();KEEP['N']=Z;g(R.set_near,n,n,x0,y0,cs,Z)
  m=n//5;A=np.zeros((m,m),np.float32);g(R.ao_grid,m,m,x0,y0,cs*5,A);A=cv2.GaussianBlur(A,(0,0),.8).copy();KEEP['A']=A;g(R.set_ao,m,m,x0,y0,cs*5,A)
  R.clear_tex();KEEP['T']=[]
  for b,t,_ in lay:
    KEEP['T'].append(t);g(R.add_tex,t.shape[1],t.shape[0],b['x']*M,b['y']*M,b['w']*M/t.shape[1],t)
  KEEP['T'].append(GT);g(R.add_tex,GT.shape[1],GT.shape[0],0,0,GS,GT)
def depth(p):o=np.zeros((p.Hh,p.W),np.float32);R.depth(C.byref(p),o.ctypes.data_as(C.c_void_p));return o
def render(p):o=np.zeros((p.Hh,p.W,4),np.float32);R.render(C.byref(p),o.ctypes.data_as(C.c_void_p));return o
def project(p,pts):a=np.array(pts,np.float64);o=np.zeros((len(a),3),np.float32);R.project(C.byref(p),len(a),a.ctypes.data_as(C.c_void_p),o.ctypes.data_as(C.c_void_p));return o
def tone(o,ex=.62):
  a=np.clip(o[...,3:],1e-4,1);c=np.maximum(o[...,:3]/a,0)*ex
  c=c@np.array([[.90,.03,.02],[.07,.92,.08],[.03,.05,.90]],np.float32)
  c=np.clip((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0,1)**(1/2.2)
  l=(c*[.3,.55,.15]).sum(-1,keepdims=True);c=np.clip(l+(c-l)*1.08,0,1)
  return np.dstack([(c*255+.5).astype(np.uint8),(np.clip(o[...,3],0,1)*255+.5).astype(np.uint8)])
