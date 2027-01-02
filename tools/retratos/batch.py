import sys,glob;from cam import *
from PIL import Image
O='/home/claude/foto/out/';os.makedirs(O,exist_ok=True)
rs={}
for f in glob.glob('/home/claude/eo/data/rutas/*.json'):r=json.load(open(f));rs[r['id']]=r
first='txindoki anboto gorbeia aizkorri flysch nervion gaztelugatxe serantes urkiola oiz ernio udalatx aiako toloño tolono jaizkibel zumaia itxina ogono'.split()
ids=[i for i in first if i in rs and not rs[i].get('of')]+[i for i in sorted(rs) if i not in first and not rs[i].get('of')]
if len(sys.argv)>1:ids=sys.argv[1:]
def rdp(p,e):
  if len(p)<3:return p
  a,b=np.array(p[0]),np.array(p[-1]);d=b-a;L=np.hypot(*d) or 1e-6;q=np.array(p)-a;h=np.abs(q[:,0]*d[1]-q[:,1]*d[0])/L if np.hypot(*d)>1e-6 else np.hypot(q[:,0],q[:,1]);i=int(h.argmax())
  return rdp(p[:i+1],e)[:-1]+rdp(p[i:],e) if h[i]>e else [p[0],p[-1]]
def segs(p,r):
  q=project(p,dens(half(r,trk(r)),35));o=[];cur=[];lv=None;W=p.W
  v=q[:,2].copy()
  for i in range(1,len(v)-1):
    if v[i-1]==v[i+1]:v[i]=v[i-1]
  for (x,y,_),vv in zip(q,v):
    pt=(float(x)/p.W*1000,float(y)/p.W*1000)
    if lv is None or vv==lv:cur.append(pt)
    else:cur.append(pt);o.append([int(lv),cur]);cur=[pt]
    lv=vv
  o.append([int(lv),cur]);return [[a,[round(c,1) for pt in rdp(b,.45) for c in pt]] for a,b in o if len(b)>1]
for rid in ids:
  if os.path.exists(O+rid+'.json') and len(sys.argv)<2:continue
  r=rs[rid];t0=time.time()
  try:
    load(rid);c=choose(r);J={'az':c['az'],'sun':c['sun'],'sum':c['summit'],'dbg':c['dbg']}
    grp=[x for x in rs.values() if x['id']==rid or x.get('of')==rid]
    for k,p in zip('wt',cams(c)):
      im=tone(render(p));a=im[...,3];Hh,W=a.shape
      if k=='w':Image.fromarray(im).save(O+rid+'.avif',quality=58,speed=6);Image.fromarray(im).resize((720,405),Image.LANCZOS).save(O+rid+'.s.avif',quality=50,speed=5)
      else:Image.fromarray(im).save(O+rid+'.t.avif',quality=56,speed=6)
      sol=a>150;rd=np.where(sol.any(0),sol.argmax(0),Hh);xs=np.linspace(0,W-1,97).astype(int);top=project(p,[c['t']])[0]
      J[k]={'r':[round(float(rd[max(0,x-3):x+4].min())/Hh*1000) for x in xs],'h':round(.5+p.shift+math.tan(p.pitch)/math.tan(p.fov/2)/2,4),'top':[round(float(top[0])/W,4),round(float(top[1])/Hh,4)],'tr':{g_['id']:segs(p,g_) for g_ in grp}}
    json.dump(J,open(O+rid+'.json','w'),separators=(',',':'));print(rid,round(time.time()-t0),[os.path.getsize(O+rid+s)//1024 for s in('.avif','.t.avif','.s.avif')],J['dbg'],flush=True)
  except Exception as e:print('ERR',rid,repr(e),flush=True)
