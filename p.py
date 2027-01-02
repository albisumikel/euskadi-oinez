import json,re,io,zipfile,urllib.request,time
def g(u,n=3):
    for i in range(n):
        try: return urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0','Accept':'*/*'}),timeout=90).read()
        except Exception as e: err=repr(e)[:120]; time.sleep(4)
    return ('ERR '+err).encode()
print('== kmz')
b=g('https://irekia.araba.eus/es/catalogo-de-datos-abiertos/-/openDataSearcher/download/downloadResource/de3a62c8-d2b7-4256-ace2-be2d34e752f4'); print(len(b),b[:80])
try:
    z=zipfile.ZipFile(io.BytesIO(b)); print(z.namelist()); t=z.read([n for n in z.namelist() if n.endswith('.kml')][0]).decode('utf8','replace'); print(re.findall('<name>(.*?)</name>',t)[:120]); print(t[:1500])
except Exception as e: print(repr(e)); print(re.findall('<name>(.*?)</name>',b.decode('utf8','replace'))[:120])
B='http://geo.araba.eus/geoaraba/rest/services/'
m=json.loads(g(B+'OGC_ARABA/WMS_Ingurumena/MapServer?f=json') or b'{}'); print('CAPAS',[(l['id'],l['name'],l.get('type')) for l in m.get('layers',[])])
for l in m.get('layers',[]):
    if re.search('itiner|ibilb|sender|ruta|bide|camin|GR|PR|verde',l['name'],re.I):
        q=g(B+'OGC_ARABA/WMS_Ingurumena/MapServer/%d/query?where=1%%3D1&outFields=*&returnGeometry=false&f=json'%l['id'])
        try:
            j=json.loads(q); print('LAYER',l['id'],l['name'],len(j.get('features',[])),j.get('exceededTransferLimit'))
            for f in j.get('features',[])[:80]: print('   ',{k:str(v)[:60] for k,v in f['attributes'].items() if v and re.search('tipo|nom|etap|cod|matr|long',k,re.I)})
        except Exception as e: print('LAYER',l['id'],l['name'],q[:120])
print(g(B+'?f=json')[:1500]); print(g(B+'OGC_ARABA?f=json')[:1500])
