import json,re,io,zipfile,urllib.request,html
import xml.etree.ElementTree as ET
H={'User-Agent':'Mozilla/5.0 (euskadioinez.com)'}
def g(u,t=60):
    try:
        with urllib.request.urlopen(urllib.request.Request(u.replace(' ','%20'),headers=H),timeout=t) as r: return r.read(60_000_000)
    except Exception as e: print('  FALLO',u[:160],repr(e)[:120]); return b''
OUT=[]
def add(src,name,coords):
    c=[[round(float(a),5),round(float(b),5)] for a,b in coords]
    if len(c)>1: OUT.append([src,name,c])
def gpx(src,name,b):
    try: r=ET.fromstring(b)
    except Exception as e: print('  xml',name,repr(e)[:80],b[:60]); return
    for s in r.iter():
        if s.tag.split('}')[-1] in('trkseg','rte'): add(src,name,[(p.get('lon'),p.get('lat')) for p in s if p.tag.split('}')[-1] in('trkpt','rtept')])
def kml(src,name,b):
    try: r=ET.fromstring(b)
    except Exception as e: print('  kml',name,repr(e)[:80]); return
    for pm in r.iter():
        if pm.tag.split('}')[-1]!='Placemark': continue
        n=next((x.text for x in pm if x.tag.split('}')[-1]=='name'),'') or ''
        for x in pm.iter():
            if x.tag.split('}')[-1]=='coordinates' and x.text and len(x.text.split())>1: add(src,(name+' '+n).strip(),[q.split(',')[:2] for q in x.text.split()])
def zipp(src,name,b):
    try: z=zipfile.ZipFile(io.BytesIO(b))
    except Exception as e: print('  zip',name,repr(e)[:80],b[:60]); return
    N=z.namelist(); print('  ZIP',name,len(N),N[:6])
    for n in N:
        if n.lower().endswith('.gpx'): gpx(src,n.split('/')[-1],z.read(n))
    if not any(n.lower().endswith('.gpx') for n in N):
        for n in N:
            if n.lower().endswith('.kml'): kml(src,n.split('/')[-1],z.read(n))
def geoj(src,b):
    try: d=json.loads(b)
    except Exception as e: print('  gj',src,repr(e)[:80],b[:100]); return
    F=d.get('features',[]); print('  GJ',src,len(F),list((F[0].get('properties') or {}).items())[:12] if F else '')
    for f in F:
        q=f.get('geometry') or {}; p=f.get('properties') or {}
        n=' '.join(str(v) for k,v in p.items() if re.search('nom|name|iden|cod|izen|deno|ruta|matr',k,re.I) and v)[:120]
        L=[q['coordinates']] if q.get('type')=='LineString' else q.get('coordinates',[]) if q.get('type')=='MultiLineString' else []
        for l in L: add(src,n,[c[:2] for c in l])
P0='https://opendata.euskadi.eus/catalogo/-/'
pages={'gip-largo':P0+'rutas-senderismo-largo-recorrido/','gip-corto':P0+'rutas-senderismo-recorridos-cortos/','gip-urb':P0+'rutas-senderismo-rutas-urbanas/','gip-acc':P0+'rutas-senderismo-paseos-accesibles/','biz-pr':P0+'senderos-pr/','biz-gr123':P0+'senderos/',
'urdaibai':'https://www.euskadi.eus/red-senderos-urdaibai/web01-a2lurral/es/','valderejo':'https://www.euskadi.eus/itinerarios-naturaleza-valderejo/web01-a2lurral/es/','penas':'https://www.euskadi.eus/itinerarios-ekoetxea-meatzaldea-penas-negras/web01-a2lurral/es/','cimas':'https://www.euskadi.eus/mapa-cimas-catalogadas-federacion-vasca-montana/web01-a2lurral/es/'}
for k,u in pages.items():
    t=g(u).decode('utf8','replace'); print('==',k,len(t),re.findall(r'Fecha de (?:actualizaci[^<]*|creaci[^<]*)</?[^>]*>\s*(?:<[^>]+>\s*)*([\d/]+)',t)[:3], re.findall(r'licen[cs][^"<]{0,20}"?[^<]{0,10}href="([^"]+)',t,re.I)[:2])
    L=[(html.unescape(a),re.sub(r'<[^>]+>|\s+',' ',b).strip()) for a,b in re.findall(r'<a[^>]+href="([^"]+)"[^>]*>(.*?)</a>',t,re.S)]
    seen=set()
    for a,n in L:
        if a in seen: continue
        if 'api.gipuzkoairekia' in a: seen.add(a); gpx(k,re.sub('^Descargar | en formato.*','',n),g(a))
        elif re.search(r'\.zip|opengis\.bizkaia|geo\.bizkaia|geo\.euskadi.*(zip|kml|ftp|json)|\.kmz|\.kml|WFS|MapServer|FeatureServer',a,re.I): seen.add(a); print('  LINK',n[:80],a[:260])
        if re.search(r'\.zip($|\?|/)',a,re.I): zipp(k,n,g(a,120))
Q='http://geo.araba.eus/geoaraba/rest/services/OGC_ARABA/WMS_Ingurumena/MapServer/7/query?where=1%3D1&outFields=*&returnGeometry=true&outSR=4326&f=geojson'
geoj('alava',g(Q))
for s in ['Gizartea_Sociedad/PRIbilbideak_SenderosPR','Gizartea_Sociedad/GR123Ibilbidea_SenderoGR123']:
    for i in range(3): geoj('biz-'+s[-7:],g('https://geo.bizkaia.eus/arcgisserverinspire/rest/services/'+s+'/MapServer/%d/query?where=1%%3D1&outFields=*&outSR=4326&f=geojson'%i,40))
g2=g('https://geo.bizkaia.eus/arcgisserverinspire/rest/services/Gizartea_Sociedad?f=json',40); print(g2[:900])
json.dump(OUT,open('of.json','w'),separators=(',',':'),ensure_ascii=False)
from collections import Counter; print('TOTAL',len(OUT),Counter(o[0] for o in OUT))
