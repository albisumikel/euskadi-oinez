"""python3 registro.py: writes data/vuelos.json (weight and version of every complete flight) from the GitHub release "vuelos" """
import json,subprocess,re,os
ROOT=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))));R='repos/albisumikel/euskadi-oinez'
g=lambda u:json.loads(subprocess.run(['gh','api',f'{R}/{u}'],capture_output=True,check=True).stdout)
i=g('releases/tags/vuelos')['id'];A=[];p=1
while True:
  q=g(f'releases/{i}/assets?per_page=100&page={p}');A+=q;p+=1
  if len(q)<100:break
D={}
for a in A:
  m=re.fullmatch(r'([a-z0-9-]+)-([hv])(0?)\.(?:(av1|h264)\.mp4|jpg)',a['name'])
  if m and a['state']=='uploaded':
    d=D.setdefault(m[1],{'h':{},'v':{},'n':0,'t':''});d['n']+=1;d['t']=max(d['t'],a['updated_at'])
    if m[4]:d[m[2]][m[4]]=a['size']
O={k:{'h':v['h'],'v':v['v'],'d':v['t'][:10],'k':re.sub(r'\D','',v['t'])[2:12]} for k,v in sorted(D.items()) if v['n']==8}
print(len(O),'vuelos completos',sum(sum(v['h'].values())+sum(v['v'].values()) for v in O.values())//10**6,'MB')
# the first film (Anboto) was made by hand: it is in R2 and in assets/vuelo, not in the release
V=json.load(open(f'{ROOT}/data/vuelos.json')) if os.path.exists(f'{ROOT}/data/vuelos.json') else {}
for k in ('anboto',):
  if k not in O and k in V:O[k]=V[k]
json.dump(O,open(f'{ROOT}/data/vuelos.json','w'),separators=(',',':'))
