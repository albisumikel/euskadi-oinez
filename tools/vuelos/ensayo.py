"""python3 ensayo.py carpeta rutas…: a strip of stills per route with our own relief only, to judge the camera before spending machine hours"""
import sys;from ruta import *
import time
O=sys.argv[1];os.makedirs(O,exist_ok=True)
for rid in sys.argv[2:]:
  a0=time.time();load(rid);e,t,pr,C,r=vuelo(rid);N=len(e);Z=np.array([R.hh(x,y)+8 for x,y in C]);X=np.column_stack([C,Z]);ims=[];i=LUZ['i']
  for k in np.linspace(0,N-1,10).astype(int):
    p=cam(e[k],t[k],400,225,1);im=tone(render(p));al=im[...,3:]/255.;im=(im[...,:3]*al+sky(p)*(1-al)).astype(np.uint8)[...,::-1].copy();q=proj(p,X[:int(pr[k])+2]);q=q[~np.isnan(q[:,0])]
    cv2.polylines(im,[np.clip(np.round(q[:,:2]*8),-30000,30000).astype(np.int32)],False,(0,206,255),2,cv2.LINE_AA,3)
    if len(q):cv2.circle(im,tuple(int(v) for v in np.clip(q[-1,:2],-999,2000)),4,(255,255,255),-1,cv2.LINE_AA)
    ims.append(im)
  v=np.linalg.norm(np.diff(e,axis=0),axis=1)*FPS;h=np.unwrap(np.arctan2(t[:,0]-e[:,0],t[:,1]-e[:,1]));w=np.degrees(np.abs(np.diff(h)))*FPS
  tx=f"{rid} {len(C)/100:.1f}km {i} vmax {v.max():.0f} giro max {w.max():.0f} gr/s";print(tx,f'{time.time()-a0:.1f}s',flush=True)
  b=np.vstack([np.hstack(ims[:5]),np.hstack(ims[5:])]);cv2.putText(b,tx,(6,14),0,.45,(0,0,0),3,cv2.LINE_AA);cv2.putText(b,tx,(6,14),0,.45,(255,255,255),1,cv2.LINE_AA);cv2.imwrite(f'{O}/{rid}.jpg',b,[1,85])
