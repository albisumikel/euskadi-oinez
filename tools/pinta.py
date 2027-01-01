"""python3 pinta.py ruta salida [fotogramas sueltos…]: paints a whole flight, wide and upright, with geoEuskadi's mesh; the pieces are downloaded once"""
import sys;from malla import *;from malla import _S,_C;from ruta import *
import subprocess,gc
rid,O=sys.argv[1],sys.argv[2];solo=sys.argv[3:]
Q=float(os.environ.get('Q','6'));FAR=48000;BIG=4200;os.makedirs(O,exist_ok=True);SZ=dict(h=(1920,1080),v=(1080,1920));SPP=4
t0=time.time();load(rid);e,t,pr,K,r=vuelo(rid);N=len(e);print(rid,N,LUZ['i'],flush=True)
CAM=lambda k,F:camf(e[k],t[k],F,*SZ[F],SPP)
solo=[int(float(x)*(N-1)) for x in solo];fr=solo or list(range(N))
def geo(p):
  f=np.array([math.sin(p.yaw)*math.cos(p.pitch),-math.cos(p.yaw)*math.cos(p.pitch),math.sin(p.pitch)]);return np.array([p.cx,p.cy,p.cz]),f
ALL=[geo(CAM(k,'h')) for k in range(0,N,10)]+[geo(CAM(N-1,'h'))]
# the upright picture sees more sky and ground: both directions count
ALL+=[geo(CAM(k,'v')) for k in range(0,N,20)]
E_=np.array([a for a,_ in ALL]);F_=np.array([b for _,b in ALL]);ang=lambda F:CAM(0,F).fov/2
hv=max(SZ[F][1]/math.tan(ang(F)) for F in 'hv');hf=max(math.atan(math.tan(ang('h'))*math.hypot(1920/1080,1.2)),math.atan(math.tan(ang('v'))*math.hypot(1080/1920,1.2)))+.03
def area(c,r,E=E_,F=F_):
  d=c-E;L=np.linalg.norm(d,axis=1);near=L-r<FAR;a=np.arccos(np.clip((d*F).sum(1)/np.maximum(L,1e-6),-1,1));s=(L<r)|((a<hf+np.arcsin(np.minimum(1,r/np.maximum(L,1e-6))))&near)
  if not s.any():return 0
  return float(np.max(np.where(L[s]<r,1e18,math.pi*(r/np.maximum(L[s],1e-6)*hv/2)**2)))
Es,Fs=E_[::2],F_[::2];out=[]
def rec(s,i):
  q=s.node(i);b=q['obb'];c=np.array([mx(b['center'][0]),my(b['center'][1]),b['center'][2]]);rr=math.sqrt(sum(v*v for v in b['halfSize']))*max(S,.8)
  if not area(c,rr*1.05,Es,Fs):return
  A=area(c,rr);k=q.get('children') or []
  if k and (A>q.get('lodThreshold',0)*Q or 'mesh' not in q or rr>BIG):
    for j in k:rec(s,j)
    return
  if 'mesh' in q and rr<=BIG:out.append((s,q))
for i,b in SHEETS.items():
  x0,x1,y0,y1=mx(b[0]),mx(b[2]),my(b[3]),my(b[1]);X=np.clip(E_[:,0],x0,x1);Y=np.clip(E_[:,1],y0,y1)
  if np.hypot(X-E_[:,0],Y-E_[:,1]).min()<FAR:rec(_S.setdefault(i,Sheet(i)),0)
print('piezas',len(out),round(time.time()-t0),'s',flush=True);
def one(a):
  x=piece(a)
  me=a[1]['mesh']
  for u in (f"nodes/{me['geometry']['resource']}/geometries/1",f"nodes/{me['material']['resource']}/textures/0"):_C.pop(a[0].u+u,None)
  return x
tri=0
with ThreadPoolExecutor(4) as ex:
  for i in range(0,len(out),48):
    for xyz,nr,uv,ix,tx in ex.map(one,out[i:i+48]):R.add_piece(len(xyz),vp(xyz),vp(nr),vp(uv),len(ix),vp(ix),tx.shape[1],tx.shape[0],vp(tx));tri+=len(ix)
print('malla',tri,f'{BY[0]/1e6:.0f} MB',round(time.time()-t0),'s',flush=True)
p0=CAM(fr[0],'h');sh=np.zeros_like(KEEP['N'])
R.shade_near.argtypes=[C.c_double,C.c_double,C.c_void_p,C.c_float];R.shade_near(p0.sunaz,p0.sunalt,vp(sh),40.);print('sombras',round(time.time()-t0),'s',flush=True)
# a long path needs fewer points than one every 10 m
n2=min(len(K),max(300,min(len(K),620)));g=np.linspace(0,len(K)-1,n2);K=np.stack([np.interp(g,np.arange(len(K)),K[:,c]) for c in (0,1)],1);PU=pr/pr[-1]*(n2-1)
# the line goes on the ground the mesh shows, a little above
Zt=np.array([R.hh(x,y) for x,y in K]);X3=np.column_stack([K,Zt+4])
def roca(im,T):
  """gives the bare limestone nearby its texture back; woods, far hills and sky stay as they are"""
  im=im.astype(np.float32);L=im@np.array([.3,.59,.11],np.float32);mx=im.max(2);mn=im.min(2);sat=(mx-mn)/np.maximum(mx,1);B=cv2.GaussianBlur
  b=B(L,(0,0),10);s=B(L,(0,0),2.2);D=T[::2,::2];near=np.where(D>0,np.clip((9000-D)/5000,0,1),0).astype(np.float32)
  m=np.clip((b-120)/50,0,1)*np.clip((.42-B(sat,(0,0),4))/.16,0,1)*(im[...,0]>=im[...,2]-4)*near;m=B(m.astype(np.float32),(0,0),6)*.8
  d=(L-b)+(L-s)*.6-12;g=np.clip((L+d*m)/np.maximum(L,1),.35,1.5);o=im*g[...,None];l=L*g;k=(m*.38)[...,None];return o*(1-k)+l[...,None]*np.array([1.02,1.,.965],np.float32)*k
def linea(im,p,u,T,W,H):
  i=int(u);q=np.vstack([X3[:i+1],X3[min(i,len(X3)-1)]*(1-(u-i))+X3[min(i+1,len(X3)-1)]*(u-i)]);a=proj(p,q);x,y,d=a.T;ok=np.isfinite(x)&(x>-400)&(x<W+400)&(y>-400)&(y<H+400);v=np.zeros(len(a))
  for j in np.nonzero(ok)[0]:
    X_=int(np.clip(x[j]*2,0,W*2-1));Y_=int(np.clip(y[j]*2,0,H*2-1));w=T[max(0,Y_-6):Y_+7,max(0,X_-6):X_+7];w=np.where(w>0,w,1e9);v[j]=np.clip((w+18+.012*d[j]>d[j]).mean()*1.6-.2,0,1)
  v=np.convolve(np.pad(v,3,mode='edge'),np.ones(7)/7,'valid')
  big=np.zeros((H,W),np.float32);brd=big.copy()
  for lay,wd in ((brd,11),(big,6)):
    for j in range(len(a)-1):
      if ok[j] and ok[j+1]:
        al=.38+.62*min(v[j],v[j+1]);seg=(int(x[j]*16),int(y[j]*16)),(int(x[j+1]*16),int(y[j+1]*16));x0=max(0,min(seg[0][0],seg[1][0])//16-10);x1=min(W,max(seg[0][0],seg[1][0])//16+11);y0=max(0,min(seg[0][1],seg[1][1])//16-10);y1=min(H,max(seg[0][1],seg[1][1])//16+11)
        if x1<=x0 or y1<=y0:continue
        m=np.zeros((y1-y0,x1-x0),np.uint8);cv2.line(m,(seg[0][0]-x0*16,seg[0][1]-y0*16),(seg[1][0]-x0*16,seg[1][1]-y0*16),255,wd,cv2.LINE_AA,4);lay[y0:y1,x0:x1]=np.maximum(lay[y0:y1,x0:x1],m/255.*al)
  im=im*(1-brd[...,None]*.55)+np.array([12,32,40.])*brd[...,None]*.55;im=im*(1-big[...,None])+np.array([255,206,0.])*big[...,None]
  if np.isfinite(x[-1]) and u<len(X3)-2:
    for rad,cl in ((15,(12,32,40)),(13,(255,255,255)),(9,(255,206,0))):
      m=np.zeros((H,W),np.uint8);cv2.circle(m,(int(x[-1]*16),int(y[-1]*16)),rad*16,255,-1,cv2.LINE_AA,4);im=im*(1-m[...,None]/255.)+np.array(cl,float)*(m[...,None]/255.)
  return im
def acaba(o,p,k,T,W,H,F):
  o=tone(o,.50);al=o[...,3:]/255.;im=o[...,:3]*al+sky(p)*(1-al);return np.clip(linea(roca(im,T),p,PU[k],T,W,H)+.5,0,255).astype(np.uint8)
for F in 'hv':
  W,H=SZ[F];T=np.zeros((H*2,W*2),np.float32);Cc=np.zeros((H*2,W*2,3),np.uint8);Nn=np.zeros((H*2,W*2,3),np.int8);R.gbuf(W*2,H*2,vp(T),vp(Cc),vp(Nn));KEEP['g']=(T,Cc,Nn)
  ff=None if solo else subprocess.Popen(['ffmpeg','-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-c:v','libx264','-preset','veryfast','-crf','10','-pix_fmt','yuv420p',f'{O}/{rid}-{F}_00.mp4'],stdin=subprocess.PIPE)
  def sale(k,f):
    im=f.result()
    if ff:ff.stdin.write(im.tobytes())
    else:cv2.imwrite(f'{O}/{rid}-{F}_{k:04d}.jpg',im[...,::-1],[1,92])
  cola=[];a0=time.time()
  with ThreadPoolExecutor(2) as ex:
    for m,k in enumerate(fr):
      a=time.time();p=CAM(k,F);nd=R.raster_all(C.byref(p));b=time.time();o=render(p);c=time.time();cola.append((k,ex.submit(acaba,o,p,k,T.copy(),W,H,F)))
      while len(cola)>(0 if solo else 3):sale(*cola.pop(0))
      if solo or m%60==0:print(F,k,nd,f'malla {b-a:.1f} luz {c-b:.1f} resto {time.time()-c:.1f} media {(time.time()-a0)/(m+1):.2f}',round(float((T>0).mean()),2),round(time.time()-t0),'s',flush=True)
    while cola:sale(*cola.pop(0))
  if ff:
    ff.stdin.close()
    if ff.wait():sys.exit('ffmpeg')
