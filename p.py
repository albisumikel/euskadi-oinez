import json,re,urllib.request
def g(u):
    try: return json.loads(urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0'}),timeout=60).read())
    except Exception as e: return {'err':repr(e)[:100]}
print('== capas alava')
B='http://geo.araba.eus/geoaraba/rest/services/'
d=g(B+'OGC_ARABA?f=json'); print(d)
for s in ['OGC_ARABA/WMS_Ingurumena']+[x['name'] for x in d.get('services',[]) if re.search('ibil|bide|itiner|mend|kirol|turis|cicl|PTS',x['name'],re.I)]:
    m=g(B+s+'/MapServer?f=json')
    for l in m.get('layers',[]):
        n=g(B+s+'/MapServer/%d/query?where=1%%3D1&returnCountOnly=true&f=json'%l['id']).get('count') if re.search('itin|ibil|send|rut|bide|camin|GR|PR|verde',l['name']) else ''
        print(s,l['id'],l['name'],n)
m=g(B+'OGC_ARABA/WMS_Ingurumena/MapServer/7/query?where=1%3D1&outFields=*&returnGeometry=false&f=json')
for f in m.get('features',[]): a=f['attributes']; print(a.get('TipoItiner'),'|',a.get('Nombre'),'|',a.get('Etapa'))
print(m.get('exceededTransferLimit'))
