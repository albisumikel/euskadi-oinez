import json,glob,os,shutil,numpy as np
from PIL import Image
O='/home/claude/foto/out/';D='/home/claude/eo/web/mt/';os.makedirs(D,exist_ok=True);M={}
for f in sorted(glob.glob(O+'*.json')):
  i=os.path.basename(f)[:-5];j=json.load(open(f))
  if not all(os.path.exists(O+i+s) for s in('.avif','.t.avif','.s.avif')):continue
  for k,s in(('w','.avif'),('t','.t.avif')):
    a=np.asarray(Image.open(O+i+s))[...,3];h,w=a.shape;m=a>90;rd=np.where(m.any(0),m.argmax(0),h);j[k]['r']=[round(float(rd[max(0,x-3):x+4].min())/h*1000) for x in np.linspace(0,w-1,97).astype(int)]
  M[i]={'sun':j['sun'],**{k:{x:j[k][x] for x in('r','h','top')} for k in 'wt'}}
  json.dump({k:{'tr':j[k]['tr']} for k in 'wt'},open(D+i+'.json','w'),separators=(',',':'))
  for s in('.avif','.t.avif','.s.avif'):shutil.copyfile(O+i+s,D+i+s)
json.dump(M,open('/home/claude/eo/web/mt.json','w'),separators=(',',':'));print(len(M),os.path.getsize('/home/claude/eo/web/mt.json')//1024,'KB')
