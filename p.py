import json,re,urllib.request,ssl
H={'User-Agent':'Mozilla/5.0 (euskadioinez.com)'}
def g(u,t=40,n=20_000_000):
    try:
        with urllib.request.urlopen(urllib.request.Request(u,headers=H),timeout=t) as r: return r.status,r.read(n).decode('utf8','replace')
    except Exception as e: return 0,repr(e)[:150]
s,t=g('https://opendata.euskadi.eus/contenidos/ds_general/catalogo_datos_opendata/opendata/datasets.json',120)
t=t[min(t.index(c) for c in '[{' if c in t):]; d=json.loads(t)
def rows(x):
    if isinstance(x,list) and x and isinstance(x[0],dict): return x
    if isinstance(x,dict):
        for v in x.values():
            r=rows(v)
            if r: return r
for r in rows(d):
    if re.search(r'^Rutas y paseos|senderos|^Itinerarios|Rutas de inter|Camino de Santiago|cimas cat',r['documentName'],re.I):
        print('##',r['documentName']); print('  DESC',re.sub('<[^>]+>|\s+',' ',str(r['documentDescription']))[:450]); print('  FMT',str(r['OpendataFormats'])[:700]); print('  LIC',r['OpendataLicense'],r['OpendataReleaseDate'],r['friendlyUrl'])
K=re.compile(r'sender|ibilbide|mendi|ruta|itinerar|bidegorri|v[ií]as? verde|camino|bidea|monta|GR[- ]?\d|parque nat',re.I)
P={'bizkaia':['https://www.opendatabizkaia.eus/api/3/action/package_list','https://www.opendatabizkaia.eus/api/3/action/package_search?q=senderos&rows=40','https://www.opendatabizkaia.eus/es/catalogo?q=senderos','https://www.opendatabizkaia.eus'],
'gipuzkoa':['https://www.gipuzkoairekia.eus/es/datu-irekien-katalogoa','https://www.gipuzkoairekia.eus/api/3/action/package_search?q=senderos'],
'araba':['https://irekia.araba.eus/es/open-data','https://irekia.araba.eus/es/open-data/catalogo'],
'geo':['https://geo.araba.eus/','https://b5m.gipuzkoa.eus/web5000/es/descargas','https://b5m.gipuzkoa.eus/geoserver/ows?service=WFS&request=GetCapabilities','https://b5m.gipuzkoa.eus/ogc/wfs2/gipuzkoa_wfs?service=WFS&request=GetCapabilities']}
for k,us in P.items():
    for u in us:
        s,t=g(u); print('==',k,s,len(t),u); 
        if not s: print(t); continue
        if t.lstrip()[:1] in '{[':
            try:
                j=json.loads(t)['result']
                if isinstance(j,list): print(len(j),[x for x in j if K.search(x)])
                else:
                    print(j['count']); [print(' -',p['title'],p['name'],[(z.get('format'),z.get('url')) for z in p['resources']][:3]) for p in j['results']]
                continue
            except Exception as e: print(e,t[:300])
        L=set()
        for m in re.finditer(r'<a[^>]+href="([^"]+)"[^>]*>(.*?)</a>',t,re.S):
            x=re.sub('<[^>]+>|\s+',' ',m[2]).strip()
            if K.search(x) or re.search('cat[aá]log|dataset|datos|geogr|turis|medio amb',x,re.I): L.add((x[:110],m[1][:170]))
        for x in sorted(L)[:45]: print('  ',x)
        for x in sorted(set(re.findall(r'<(?:\w+:)?(?:Name|Title)>([^<]*)<',t))):
            if K.search(x): print('  LAYER',x)
