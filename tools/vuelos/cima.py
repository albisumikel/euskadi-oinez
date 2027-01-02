"""python3 cima.py ruta salida [altura…]: the whole view from a summit, all the way round, painted like the flights from geoEuskadi's mesh.
Equirectangular from +TOP to -BOT degrees, north at the left edge, cut in four: ruta-0…3.webp (3072 px), ruta-0…3m.webp (2048 px, phones),
ruta-s.webp (the whole circle, tiny, shown at once), ruta-p.webp (the picture on the page) and ruta.json (what can be seen and where).
With heights, or with MEDIA=1, it is only a trial."""
import sys,glob,re;from malla import *;from malla import _S,_C;from ruta import *
rid,O=sys.argv[1],sys.argv[2];ALT=[float(x) for x in sys.argv[3:]] or [float(os.environ.get('ALTO','70'))];MED=bool(os.environ.get('MEDIA'))
TOP,BOT=22.,68.;PW=6144 if MED else 12288;PPD=PW/360;PH=int((TOP+BOT)*PPD);Q=float(os.environ.get('Q','6'));FAR=48000;BIG=4200;os.makedirs(O,exist_ok=True)
t0=time.time();say=lambda *a:print(*a,round(time.time()-t0),'s',flush=True)
load(rid);r=ruta(rid);ll=np.array(XY(r['ll'][1],r['ll'][0]))
g=[(R.hh(ll[0]+a,ll[1]+b),ll[0]+a,ll[1]+b) for a in range(-60,61,10) for b in range(-60,61,10)];z0,X0,Y0=max(g)

m=re.sub(r'[^0-9]','',str(r.get('top') or ''));z0=max(z0,min(float(m or 0),z0+60)) # the smoothed relief falls short on sharp tops
eye=np.array([X0,Y0,z0+min(ALT)]);hv=2*PPD*180/math.pi
def rec(s,i,out):
  q=s.node(i);b=q['obb'];c=np.array([mx(b['center'][0]),my(b['center'][1]),b['center'][2]]);rr=math.sqrt(sum(v*v for v in b['halfSize']))*max(S,.8);L=float(np.linalg.norm(c-eye))
  if L-rr>FAR:return
  A=1e18 if L<rr else math.pi*(rr/L*hv)**2;k=q.get('children') or []
  if k and (A>q.get('lodThreshold',0)*Q or 'mesh' not in q or rr>BIG):
    for j in k:rec(s,j,out)
    return
  if 'mesh' in q and rr<=BIG:out.append((s,q))
out=[]
if not os.environ.get('SINMALLA'):
  for i,b in SHEETS.items():
    x0,x1,y0,y1=mx(b[0]),mx(b[2]),my(b[3]),my(b[1])
    if math.hypot(min(max(eye[0],x0),x1)-eye[0],min(max(eye[1],y0),y1)-eye[1])<FAR:rec(_S.setdefault(i,Sheet(i)),0,out)
say('piezas',len(out))
def one(a):
  x=piece(a);me=a[1]['mesh']
  for u in (f"nodes/{me['geometry']['resource']}/geometries/1",f"nodes/{me['material']['resource']}/textures/0"):_C.pop(a[0].u+u,None)
  return x
alto=-1e9
with ThreadPoolExecutor(4) as ex:
  for i in range(0,len(out),48):
    for xyz,nr,uv,ix,tx in ex.map(one,out[i:i+48]):
      # the highest thing the mesh has round the top: a cross, a mast, a tree
      d=np.hypot(xyz[:,0]-X0,xyz[:,1]-Y0);n=d<45
      if n.any():alto=max(alto,float(xyz[n,2].max()))
      R.add_piece(len(xyz),vp(xyz),vp(nr),vp(uv),len(ix),vp(ix),tx.shape[1],tx.shape[0],vp(tx))
say('malla',f'{BY[0]/1e6:.0f} MB','cima',round(z0),'lo mas alto cerca',round(alto))
# high sun, from the south: the whole circle is seen, so nothing may stay in the dark
AZ,EL=math.radians(float(os.environ.get('SOLAZ','200'))),math.radians(float(os.environ.get('SOL','48')))
rs=np.random.RandomState(3);x=rs.uniform(-9000,9000,(2,1500));z=HH(X0+x[0],Y0+x[1]);mz=float(np.percentile(z,16))+50;ok=float((z<2).mean())<.04 and z0-mz>250
KW=dict(sunaz=AZ,sunalt=EL,mistz=mz if ok else -500.,misth=70,mist=.00028 if ok else 0.,hazed=42000)
sh=np.zeros_like(KEEP['N']);R.shade_near.argtypes=[C.c_double,C.c_double,C.c_void_p,C.c_float];R.shade_near(AZ,EL,vp(sh),40.);say('sombras')
W=H=int(2*math.tan(math.radians(27))*PPD*180/math.pi/2)*2;FV=54.
T=np.zeros((H*2,W*2),np.float32);Cc=np.zeros((H*2,W*2,3),np.uint8);Nn=np.zeros((H*2,W*2,3),np.int8);R.gbuf(W*2,H*2,vp(T),vp(Cc),vp(Nn))
def pano(e):
  im=np.zeros((PH,PW,3),np.float32);ws=np.zeros((PH,PW),np.float32);dp=np.zeros((PH//4,PW//4),np.float32)
  el=TOP-(np.arange(PH)+.5)/PPD
  for pit,n in ((0,8),(-44,8)):
    for a in range(n):
      yaw=a*360/n;p=cam(e,e+[math.sin(math.radians(yaw)),-math.cos(math.radians(yaw)),math.tan(math.radians(pit))],W,H,4,fov=FV,**KW)
      R.raster_all(C.byref(p));o=tone(render(p),.50);al=o[...,3:]/255.;f=roca(o[...,:3]*al+sky(p)*(1-al),T)
      # dry grass under a high sun comes out too orange
      l=(f@np.array([.3,.59,.11],np.float32))[...,None];sa=(f.max(2)-f.min(2))/np.maximum(f.max(2),1);f=l+(f-l)*(1-.38*np.clip((sa-.3)/.3,0,1)*(f[...,0]>f[...,1])*(l[...,0]>95))[...,None]
      half=33 if pit==0 else 62;x0=int((yaw-half)*PPD);x1=int((yaw+half)*PPD);az=np.radians((np.arange(x0,x1)+.5)/PPD-yaw);r0,r1=(0,int((TOP+26)*PPD)) if pit==0 else (int((TOP+17)*PPD),PH)
      E_=np.radians(el[r0:r1])[:,None];ca=np.cos(E_)*np.cos(az)[None];b=np.cos(E_)*np.sin(az)[None];c=np.sin(E_)*np.ones_like(az)[None];pr=math.radians(pit);d=ca*math.cos(pr)+c*math.sin(pr);u=-ca*math.sin(pr)+c*math.cos(pr)
      k=H/2/math.tan(math.radians(FV/2));d=np.maximum(d,1e-3);mxx=(W/2+b/d*k).astype(np.float32);myy=(H/2-u/d*k).astype(np.float32)
      w=np.clip(np.minimum(np.minimum(mxx,W-mxx),np.minimum(myy,H-myy))/(H*.07),0,1).astype(np.float32);w[d<.2]=0
      q=cv2.remap(f.astype(np.float32),mxx-.5,myy-.5,cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE);ix=np.arange(x0,x1)%PW
      im[r0:r1,ix]+=q*w[...,None];ws[r0:r1,ix]+=w
      if pit==0:
        t=cv2.remap(T,mxx[::4,::4]*2-.5,myy[::4,::4]*2-.5,cv2.INTER_NEAREST);iy=(np.arange(r0,r1)[::4]//4);jx=ix[::4]//4;B=dp[np.ix_(iy,jx)];dp[np.ix_(iy,jx)]=np.where(w[::4,::4]>.3,t,B)
    say('vuelta',pit)
  print('huecos',int((ws<=0).sum()));return np.clip(im/np.maximum(ws,1e-3)[...,None]+.5,0,255).astype(np.uint8),dp
def vistas(e,dp):
  P=[]
  for f in sorted(glob.glob(os.environ.get('RUTAS','/home/claude/eo/data/rutas')+'/*.json')):
    q=json.load(open(f))
    if q.get('of') or 'summit' not in q['tags'] or q['id']==rid:continue
    x=np.array(XY(q['ll'][1],q['ll'][0]));v=max((R.hh(x[0]+a,x[1]+b),x[0]+a,x[1]+b) for a in range(-120,121,20) for b in range(-120,121,20));P.append((q['id'],np.array([v[1],v[2],v[0]])))
  for i,c_ in enumerate(json.load(open(os.environ.get('MAPA','/home/claude/eo/data/mapa.json')))['CITIES']):
    x=np.array(XY(c_[4],c_[3]));P.append((i,np.array([*x,R.hh(*x)+25])))
  o=[]
  for k,X in P:
    dx,dy,dz=X-e;D=math.hypot(dx,dy)
    if not 900<D<62000:continue
    dz-=D*D/(2*6371000*1.15);el=math.degrees(math.atan2(dz,D));az=math.degrees(math.atan2(dx,-dy))%360
    # free line over the relief
    n=int(min(900,D/60));ok=True
    for s in np.linspace(.01,.985,n):
      t=s*D
      if R.hh(e[0]+dx*s,e[1]+dy*s)-t*t/(2*6371000*1.15)>e[2]+dz*s+(8 if t<D*.9 else 16):ok=False;break
    # and nothing of the mesh (trees, sharper ridges) in front of the top: just over it there has to be sky or something as far
    if ok:
      q=PPD/4;iy=np.arange(int((TOP-el-.30)*q),int((TOP-el-.06)*q)+1).clip(0,dp.shape[0]-1);jx=np.arange(int((az-.25)*q),int((az+.25)*q)+1)%dp.shape[1];w=dp[np.ix_(iy,jx)];ok=bool(((w<=0)|(w>D*.9)).mean()>.3)
    if ok:o.append([k,round(D/1000,1),round(az,2),round(el,2)])
  return o
def encuadre(im,az,w,h,fov,pit):
  """an ordinary picture taken out of the circle"""
  k=h/2/math.tan(math.radians(fov/2));j,i=np.mgrid[0:h,0:w].astype(np.float32);a=(i+.5-w/2)/k;b=-(j+.5-h/2)/k;p=math.radians(pit);f=math.cos(p)-b*math.sin(p);u=math.sin(p)+b*math.cos(p)
  A=np.degrees(np.arctan2(a,f))+az;E=np.degrees(np.arctan2(u,np.hypot(a,f)));x=((A%360)*PPD-.5).astype(np.float32);y=((TOP-E)*PPD-.5).astype(np.float32)
  big=np.hstack([im,im[:,:PW//8]]);s=max(1,PPD/(k*math.pi/180));big=cv2.GaussianBlur(big,(0,0),s*.4) if s>1.3 else big
  # remap takes pictures up to 32767 wide
  return cv2.remap(big,np.where(x<0,0,x),y,cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
for a in ALT:
  # above whatever stands on the top, never below the height asked for
  e=np.array([X0,Y0,z0+a if len(ALT)>1 else max(z0+a,min(alto+15,z0+110))]);im,dp=pano(e);v=vistas(e,dp);sv=lambda n,i,q:cv2.imwrite(f'{O}/{n}.webp',i[...,::-1],[cv2.IMWRITE_WEBP_QUALITY,q])
  if MED:cv2.imwrite(f'{O}/{rid}-c{a:.0f}.jpg',im[...,::-1],[1,88]);continue
  # where to look first: the most outstanding neighbour
  P=[x for x in v if isinstance(x[0],str)];L=max(P,key=lambda x:max(x[3],-3)+14/math.sqrt(max(x[1],1.5)))[2] if P else 180.
  T4=PW//4
  for t in range(4):
    c=im[:,t*T4:(t+1)*T4];sv(f'{rid}-{t}',c,int(os.environ.get('Q1','74')));sv(f'{rid}-{t}m',cv2.resize(c,(2048,2048),interpolation=cv2.INTER_AREA),int(os.environ.get('Q2','74')))
  sv(f'{rid}-s',cv2.resize(im,(1024,256),interpolation=cv2.INTER_AREA),60);sv(f'{rid}-p',encuadre(im,L,1920,1080,52,-7),80)
  json.dump(dict(top=TOP,bot=BOT,h=round(float(e[2]-z0)),az=round(L),v=v),open(f'{O}/{rid}.json','w'),separators=(',',':'));say(rid,im.shape,round(float(e[2]-z0)),'m;',len(v),'a la vista')
