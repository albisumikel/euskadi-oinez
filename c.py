import json,urllib.request,urllib.parse,time,os
os.makedirs('out',exist_ok=True)
UA={'User-Agent':'EuskadiOinez/1.0 (https://euskadioinez.com; rutas@euskadioinez.com)'}
def get(u,d=None):
    for i in range(6):
        try:return urllib.request.urlopen(urllib.request.Request(u,data=d,headers=UA),timeout=240).read()
        except Exception as e:print(u[:90],e,flush=True);time.sleep(12*(i+1))
    return b''
B='https://opendata.euskadi.eus/contenidos/ds_recursos_turisticos/'
for n,u in {'rest':B+'restaurantes_sidrerias_bodegas/opendata/restaurantes.json','restg':B+'restaurantes_sidrerias_bodegas/opendata/restaurantes.geojson','aloj':B+'alojamientos_rurales_euskadi/opendata/alojamientos.json','alojg':B+'alojamientos_rurales_euskadi/opendata/alojamientos.geojson'}.items():
    b=get(u);open(f'out/{n}.json','wb').write(b);print(n,len(b))
def ov(q):return json.loads(get('https://overpass-api.de/api/interpreter',urllib.parse.urlencode({'data':q}).encode()) or '{"elements":[]}')
L=json.load(open('l.json'));P=[tuple(x) for v in L.values() for x in v]
E=[]
for i in range(0,len(P),15):
    q='[out:json][timeout:200];('+''.join(f'nwr["amenity"="parking"](around:900,{a:.5f},{b:.5f});' for a,b in P[i:i+15])+');out center tags;'
    e=ov(q)['elements'];print(i,len(e),flush=True);E+=e;time.sleep(4)
json.dump(E,open('out/park.json','w'))
bb='(42.45,-3.45,43.5,-1.7)'
q=f'[out:json][timeout:200];(node["natural"="peak"]["name"~"^(Jata|Jatatxiki|Saibi|Saibigain|Ungino|Izazpi|Izaspi|Argalario|Urdaburu|Untzillaitz|Mandoegi|Lekanda|Beloki)",i]{bb};nwr["name"~"Zumetzaga|Zumetxaga|La Antigua|Antigua|Larreineta|Listorreta|Toki Alai|Santa Apolonia|Ojo de Ungino|Atatxa|Menerdiga|Santuario de Urkiola|Ereñotzu",i]{bb};nwr["place"]["name"~"^(Bakio|Agiñiga|Aginaga|Madaria|Urkiola|Ereñotzu|La Arboleda|Zugaztieta|Zumarraga|Trapagaran|Barakaldo)",i]{bb};);out center tags;'
json.dump(ov(q)['elements'],open('out/sitios.json','w'))
S={'bakio':(43.428,-2.81),'urkiola':(43.1,-2.648),'aginiga':(43.0,-3.08),'antigua':(43.09,-2.33),'arboleda':(43.3,-3.06),'argalario':(43.28,-3.03),'listorreta':(43.26,-1.9),'erenotzu':(43.23,-1.92)}
q='[out:json][timeout:200];('+''.join(f'nwr["amenity"="parking"](around:2500,{a},{b});' for a,b in S.values())+');out center tags;'
json.dump(ov(q)['elements'],open('out/park2.json','w'))
