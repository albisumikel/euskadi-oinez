import json,re,subprocess
def c(u):
    r=subprocess.run(['curl','-sSL','-m','80','--retry','4','--retry-all-errors','--retry-delay','5','-A','Mozilla/5.0 (X11; Linux x86_64) Chrome/130',u],capture_output=True); return r.stdout or r.stderr
print('== a')
for B in ('https://geo.araba.eus/geoaraba/rest/services/','http://geo.araba.eus/geoaraba/rest/services/'):
    q=c(B+'OGC_ARABA/WMS_Ingurumena/MapServer?f=pjson'); print(B,len(q),q[:150])
    if q[:1]==b'{': break
try:
    m=json.loads(q); L=m.get('layers',[]); print([(l['id'],l['name']) for l in L])
except Exception as e: L=[dict(id=i,name='?') for i in range(0,14)]
for l in L:
    q=c(B+'OGC_ARABA/WMS_Ingurumena/MapServer/%d/query?where=1%%3D1&outFields=*&returnGeometry=false&f=json'%l['id'])
    try:
        j=json.loads(q); F=j.get('features',[]); print('LAYER',l['id'],l['name'],len(F),j.get('exceededTransferLimit'),list(F[0]['attributes'])[:9] if F else j)
        if re.search('tiner|ibilb|sender|ruta|\?',l['name'],re.I) or (F and 'TipoItiner' in F[0]['attributes']):
            for f in F[:150]: a=f['attributes']; print('  ·',a.get('TipoItiner'),'|',a.get('Nombre'),'|',a.get('Etapa'))
    except Exception as e: print('LAYER',l['id'],l['name'],q[:120])
for u in ('OGC_ARABA?f=pjson','?f=pjson'): print(c(B+u)[:1800].decode('utf8','replace'))
for u in ('https://rutasverdes.araba.eus/es/pequeno-recorrido','https://rutasverdes.araba.eus/es/'):
    t=c(u).decode('utf8','replace'); print(u,len(t)); print(sorted(set(re.findall(r'href="([^"]+(?:gpx|kml|kmz|documents/)[^"]*)"',t)))[:30]); print(sorted(set(re.findall(r'href="(https://rutasverdes[^"]+|/es/[^"]+)"',t)))[:80])
