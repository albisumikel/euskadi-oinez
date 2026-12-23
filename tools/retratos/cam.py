from lib import *
import time
def trk(r):
  t=r['track'];o=[];acc=0
  for i,(a,b,e,*_) in enumerate(t):
    x,y=XY(a,b);o.append((x,y,R.hh(x,y)+6))
  return o
def dens(pts,st=60):
  o=[pts[0]]
  for a,b in zip(pts,pts[1:]):
    d=math.hypot(b[0]-a[0],b[1]-a[1]);n=max(1,int(d//st))
    for k in range(1,n+1):
      x=a[0]+(b[0]-a[0])*k/n;y=a[1]+(b[1]-a[1])*k/n;o.append((x,y,R.hh(x,y)+6))
  return o
def half(r,t):
  """the way there only, for there-and-back routes"""
  if r.get('type') in('oab',):
    i=max(range(len(t)),key=lambda i:math.hypot(t[i][0]-t[0][0],t[i][1]-t[0][1]));return t[:i+1]
  return t
def mk(tx,ty,tz,az,dist,el,fov,W,Hh,shift,spp=1,**k):
  a=math.radians(az);cx=tx-math.sin(a)*dist;cy=ty+math.cos(a)*dist;cz=max(tz+dist*math.tan(math.radians(el)),R.hh(cx,cy)+55)
  d=dict(cx=cx,cy=cy,cz=cz,yaw=a,pitch=math.atan2(tz-cz,dist),fov=math.radians(fov),sunaz=0,sunalt=.26,mistz=0,misth=60,mist=0,hazed=42000,shift=shift,W=W,Hh=Hh,spp=spp,snow=0,maxd=90000);d.update(k);return P(**d)
FIX=dict(gaztelugatxe=1500)
def drama(p,dq,jj,ii,j0,D):
  if len(jj)<30:return 0
  s=np.linspace(0,len(jj)-1,70).astype(int);k=math.tan(p.fov/2);z=[]
  for q in s:
    j,i=jj[q]+j0,ii[q]*4;b=-((j+.5-p.shift*p.Hh)-p.Hh/2)/(p.Hh/2)*k;a=(i+.5-p.W/2)/(p.Hh/2)*k;t=dq[jj[q],ii[q]]/math.sqrt(1+a*a+b*b)
    dx=math.sin(p.yaw)+math.cos(p.yaw)*a;dy=-math.cos(p.yaw)+math.sin(p.yaw)*a;x,y=p.cx+dx*t,p.cy+dy*t;h=R.hh(x,y);z.append(math.hypot(R.hh(x+20,y)-R.hh(x-20,y),R.hh(x,y+20)-R.hh(x,y-20))/40)
  return min(1,float(np.mean(np.minimum(z,1.4)))*1.7)
def choose(r,fast=False):
  pts=trk(r);h=half(r,pts);H_=dens(h,90);xs=[p[0] for p in pts];ys=[p[1] for p in pts];zs=[p[2] for p in pts]
  i=max(range(len(pts)),key=lambda i:zs[i]);rng=max(zs)-min(zs);ext=max(max(xs)-min(xs),max(ys)-min(ys))
  summit='summit' in r['tags'] and rng>120
  if summit:
    tx,ty,tz=pts[i];x0,y0=XY(r['ll'][1],r['ll'][0])
    if math.hypot(x0-tx,y0-ty)<900:tx,ty,tz=x0,y0,R.hh(x0,y0)
  else:
    tx,ty=XY(r['ll'][1],r['ll'][0]);bx,by=(max(xs)+min(xs))/2,(max(ys)+min(ys))/2
    if ext<2500 or math.hypot(tx-bx,ty-by)>ext:tx=(tx*2+bx)/3;ty=(ty*2+by)/3
    tz=max(R.hh(tx,ty),2)
  best=None
  W,Hh=176,99
  dists=[2900,3900,5000,6400] if summit else [1300,2100,3200,4600]
  els=[-7,-4,-1.5,.5] if summit else [1.5,4.5,8.5]
  if r['id'] in FIX:dists=[FIX[r['id']]]
  for az in range(0,360,15):
    for D in dists:
      for el in els:
        p=mk(tx,ty,tz,az,D,el,25,W,Hh,-.02 if summit else -.05)
        d=depth(p);dq=d[Hh//3:,::4];jj,ii=np.nonzero((dq>0)&(dq<D*2.2));sky=d<0;rid=np.where(sky.all(0),Hh,np.argmax(~sky,0)).astype(float)
        c=rid[W//2-7:W//2+7].min();side=np.r_[rid[:W//4],rid[-W//4:]]
        prom=(side.mean()-c)/Hh;hi=(rid.min()-c)/Hh
        q=project(p,H_[::2]);inside=(q[:,0]>W*.04)&(q[:,0]<W*.96)&(q[:,1]<Hh*.97)&(q[:,1]>0);vis=(inside&(q[:,2]>0)).mean()
        mid=((q[:,0]>W*.30)&(q[:,0]<W*.70)&(q[:,2]>0)).mean()
        near=((d>0)&(d<D*.28)).mean()
        rough=np.abs(np.diff(rid)).mean()/Hh*40
        span=(q[inside,0].max()-q[inside,0].min())/W if inside.any() else 0
        sc=vis*1.5+mid*.6-near*2.2+(min(prom,.28)*3.2+hi*3+min(rough,1)*.35 if summit else min(span,.6)*.5+min(rough,1)*.6+min(max(prom,0),.2)*2+drama(p,dq,jj,ii,Hh//3,D)*1.6)
        if summit and c>Hh*.62:sc-=1
        sk=sky.mean();sc-=max(0,.30-sk)*2.5+max(0,sk-.62)*3
        seaf=0
        if not summit:
          # water in the frame makes the coast
          pass
        if best is None or sc>best[0]:best=(sc,az,D,el,vis,prom,near)
  _,az,D,el,*_r=best
  # light: the sun from the side, from where it can really be
  bl=None;zmin=min(zs)
  for sa in (95,115,140,165,195,220,245,265):
    for alt in (11,18):
      p=mk(tx,ty,tz,az,D,el,25,240,135,-.02,sunaz=math.radians(sa),sunalt=math.radians(alt));o=render(p);m=o[...,3]>.7;m[:20]&=True
      im=tone(o)[...,:3].astype(np.float32).mean(-1)[m]
      if len(im)<100:continue
      lit=(im>95).mean();sc=im.std()/60-abs(lit-.55)*1.6
      rel=abs((sa-az+180)%360-180)
      sc+=.25 if 45<rel<125 else -.3 if rel<30 else 0
      if bl is None or sc>bl[0]:bl=(sc,sa,alt)
  return dict(id=r['id'],t=(tx,ty,tz),az=az,D=D,el=el,sun=bl[1:],summit=summit,zmin=zmin,rng=rng,dbg=[round(float(x),2) for x in best[4:]])
def cams(c,scale=1.):
  tx,ty,tz=c['t'];S=dict(sunaz=math.radians(c['sun'][0]),sunalt=math.radians(c['sun'][1]))
  g0=max(0,min(c['zmin'],tz-250));lay=np.percentile(KEEP['N'][::8,::8],22);mz=max(12,min(g0*.55+lay*.45+20,tz-320))
  m=dict(mistz=mz,misth=55+min(60,c['rng']*.08),mist=.0016 if c['summit'] else .0007)
  if tz<260:m['mist']=.00025
  sh=-.02 if c['summit'] else -.05
  w=mk(tx,ty,tz,c['az'],c['D'],c['el'],25,int(2240*scale),int(1260*scale),sh,2,**S,**m)
  t=mk(tx,ty,tz,c['az'],c['D'],c['el'],37,int(1080*scale),int(1920*scale),-.09 if c['summit'] else -.12,2,**S,**m)
  if not c['summit']:
    # leave sky for the name: lower the picture until the skyline sits at the wanted height
    for p,want in (((w,.29),(t,.27)) if c.get('id')=='gaztelugatxe' else ((w,.37),(t,.33))):
      q=P.from_buffer_copy(p);q.W,q.Hh=p.W//10,p.Hh//10;d=depth(q);s=(d<0);r=np.where(s.all(0),q.Hh,np.argmax(~s,0))/q.Hh;p.shift=min(.26,max(-.12,p.shift+want-float(np.percentile(r,12))))
  return w,t
