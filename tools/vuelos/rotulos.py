"""python3 rotulos.py ruta salida.json: where each name sits in every moment of the flight, on both screens, and how far the walker is"""
import sys;from ruta import *
import glob
STEP=6
rid,O=sys.argv[1],sys.argv[2];load(rid);e,t,pr,K,r=vuelo(rid);N=len(e);fr=list(range(0,N,STEP));u=(pr/pr[-1])
def see(a,b):
  """nothing of the relief between the eye and the place"""
  d=b-a;L=np.hypot(d[0],d[1]);n=int(min(260,max(20,L/40)))
  for s in np.linspace(.03,.985,n):
    x,y,z=a+d*s
    if z<4000 and R.hh(x,y)-(1-s)*6>z+ (6 if L<3000 else 14):return False
  return True
P=[('s',K[0])];[P.append((f'w{i}',np.array(XY(w[2],w[1])))) for i,w in enumerate(r.get('way') or [])];top=np.array(XY(r['ll'][1],r['ll'][0]));P.append(('top',top))
for f in sorted(glob.glob(os.environ.get('RUTAS','/home/claude/eo/data/rutas')+'/*.json')):
  q=json.load(open(f))
  if q.get('of') or 'summit' not in q['tags'] or q['id']==rid:continue
  x=np.array(XY(q['ll'][1],q['ll'][0]))
  if 1200<np.hypot(*(x-top))<26000:P.append(('p:'+q['id'],x))
out=[]
for k,x in P:
  # the relief may have its highest point a few metres away
  if k=='top' or k[0]=='p':
    g=[(R.hh(x[0]+a,x[1]+b),x[0]+a,x[1]+b) for a in range(-120,121,20) for b in range(-120,121,20)];z,a,b=max(g);X=np.array([a,b,z+6])
  else:X=np.array([x[0],x[1],R.hh(*x)+6])
  o={'k':k};vis=[see(e[f],X) if 250<np.linalg.norm(e[f]-X)<30000 else False for f in fr]
  for F,W,H in (('h',1920,1080),('v',1080,1920)):
    q=[proj(camf(e[f],t[f],F,W,H,1),X[None])[0] for f in fr];on=[v and np.isfinite(a[0]) and -200<a[0]<W+200 and 0<a[1]<H+100 for v,a in zip(vis,q)]
    # short gaps are only a tree line or a shoulder crossing
    for i in range(1,len(on)-1):
      if not on[i] and on[i-1] and any(on[i+1:i+5]) and np.isfinite(q[i][0]):on[i]=True
    segs=[];i=0
    while i<len(on):
      if on[i]:
        j=i
        while j+1<len(on) and on[j+1]:j+=1
        if j-i>=7:segs.append([i,[round(float(c),1) for a in q[i:j+1] for c in a[:2]]])
        i=j
      i+=1
    if segs:o[F]=segs
  if 'h' in o or 'v' in o:out.append(o)
# first the stops, then the nearest hills: when two names clash the first one stays
far={k:float(np.hypot(*(x-top))) for k,x in P};out.sort(key=lambda o:(0 if o['k'][0]!='p' else 1,far[o['k']]))
json.dump(dict(fps=FPS,n=N,step=STEP,u=[round(float(u[f]),4) for f in fr]+[1.0],pts=out),open(O,'w'),separators=(',',':'))
print(len(out),[(o['k'],[len(o.get(F,[])) for F in 'hv']) for o in out],os.path.getsize(O))
