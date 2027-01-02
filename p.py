import json,subprocess
def c(u):
    r=subprocess.run(['curl','-sSL','-m','120','--retry','4','--retry-all-errors','--retry-delay','5','-A','Mozilla/5.0 (X11; Linux x86_64) Chrome/130',u],capture_output=True); return r.stdout or r.stderr
print('== a'); O=[]
for l in (5,6,7,8):
    q=c('https://geo.araba.eus/geoaraba/rest/services/OGC_ARABA/WMS_Ingurumena/MapServer/%d/query?where=1%%3D1&outFields=*&outSR=4326&f=geojson'%l)
    try: F=json.loads(q)['features']
    except Exception as e: print(l,q[:200]); continue
    print(l,len(F))
    for f in F:
        g=f.get('geometry') or {}; L=[g['coordinates']] if g.get('type')=='LineString' else g.get('coordinates',[]); p=f['properties']
        O.append(dict(l=l,n=p.get('Nombre'),e=p.get('Etapa'),long=p.get('Long'),obs=p.get('Observ'),obe=p.get('Observ_eus'),link=p.get('Link'),L=[[[round(x[0],6),round(x[1],6)] for x in k] for k in L]))
json.dump(O,open('of.json','w'),ensure_ascii=False,separators=(',',':'))
for o in O:
    if o['l'] in(6,8): print(o['n'],'|',o['e'],'|',o['long'],'|',(o['obs'] or '')[:300],'|',o['link'],'| partes',len(o['L']))
