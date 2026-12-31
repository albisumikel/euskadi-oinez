import builtins,cam,glob;from cam import *
O='/home/claude/foto/out/';out={}
for f in sorted(glob.glob(O+'*.json')):
  i=os.path.basename(f)[:-5];J=json.load(open(f));r=json.load(open(f'/home/claude/eo/data/rutas/{i}.json'))
  cam.range=lambda *a,az=J['az']:[az] if a==(0,360,15) else builtins.range(*a)
  load(i);c=choose(r);c['sun']=J['sun'];w,t=cams(c);top=[project(p,[c['t']])[0] for p in(w,t)]
  e=max(abs(top[0][0]/w.W-J['w']['top'][0]),abs(top[0][1]/w.Hh-J['w']['top'][1]),abs(top[1][1]/t.Hh-J['t']['top'][1]))
  out[i]={k:{n:getattr(p,n) for n,_ in P._fields_} for k,p in(('w',w),('t',t))};out[i]['top']=list(c['t']);print(i,round(e,4),flush=True)
json.dump(out,open('cams.json','w'),separators=(',',':'))
