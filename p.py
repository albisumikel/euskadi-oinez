import json,re,os,time,urllib.request,urllib.parse,subprocess
os.makedirs('out',exist_ok=True); UA={'User-Agent':'EuskadiOinez/1.0 (https://euskadioinez.com; rutas@euskadioinez.com)'}
def get(u,d=None,n=4):
    for i in range(n):
        try: return urllib.request.urlopen(urllib.request.Request(u,data=d,headers=UA),timeout=120).read()
        except Exception as e: print(u[:110],repr(e)[:80]); time.sleep(8*(i+1))
    return b''
def J(u,d=None):
    try: return json.loads(get(u,d))
    except Exception: return {}
T=json.load(open('tr.json')); R={}
print('== x')
for k,c in T.items():
    la=[p[1] for p in c]; lo=[p[0] for p in c]; st=c[0]
    pts=c[::max(1,len(c)//45)]; ar=','.join(f'{p[1]},{p[0]}' for p in pts)
    q=f'[out:json][timeout:90];nwr["amenity"="parking"](around:900,{st[1]},{st[0]});out center tags;'
    park=J('https://overpass-api.de/api/interpreter',urllib.parse.urlencode({'data':q}).encode()); time.sleep(3)
    q=f'[out:json][timeout:90];(nwr["name"]["natural"~"peak|cave_entrance|saddle|spring|rock|arch|cliff"](around:220,{ar});nwr["name"]["historic"](around:220,{ar});nwr["name"]["amenity"~"place_of_worship|restaurant|bar|shelter|drinking_water"](around:150,{ar});nwr["name"]["tourism"](around:200,{ar});node["name"]["place"](around:500,{ar});nwr["name"]["man_made"](around:150,{ar}););out center tags;'
    poi=J('https://overpass-api.de/api/interpreter',urllib.parse.urlencode({'data':q}).encode()); time.sleep(3)
    rev=J(f'https://nominatim.openstreetmap.org/reverse?format=json&zoom=16&lat={st[1]}&lon={st[0]}'); time.sleep(1.5)
    R[k]=dict(park=park.get('elements',[]),poi=poi.get('elements',[]),rev=rev.get('display_name'))
    print('##',k,R[k]['rev'],'| parking',len(R[k]['park']))
    print('  ',sorted({(e['tags'].get('natural') or e['tags'].get('historic') or e['tags'].get('place') or e['tags'].get('amenity') or e['tags'].get('tourism') or e['tags'].get('man_made'))+':'+e['tags']['name']+(' '+e['tags']['ele'] if 'ele' in e['tags'] else '') for e in R[k]['poi']}))
    w=[]
    m=((min(la)+max(la))/2,(min(lo)+max(lo))/2)
    for l in ('es','eu'):
        j=J(f'https://{l}.wikipedia.org/w/api.php?'+urllib.parse.urlencode(dict(action='query',format='json',generator='geosearch',ggscoord=f'{m[0]}|{m[1]}',ggsradius=7000,ggslimit=50,prop='coordinates|pageimages|langlinks|description',pithumbsize=330,colimit=50,pilimit=50,lllimit=500)))
        for p in j.get('query',{}).get('pages',{}).values(): w.append(dict(l=l,t=p['title'],ll=[(p.get('coordinates') or [{}])[0].get('lat'),(p.get('coordinates') or [{}])[0].get('lon')],i=(p.get('thumbnail') or {}).get('source'),d=p.get('description'),x={q['lang']:q['*'] for q in p.get('langlinks',[]) if q['lang'] in('es','eu','en')}))
    R[k]['wiki']=w
for s,i in (('PRIbilbideak_SenderosPR',1),('PRIbilbideak_SenderosPR',2)):
    j=J('https://geo.bizkaia.eus/arcgisserverinspire/rest/services/Gizartea_Sociedad/'+s+f'/MapServer/{i}/query?where=1%3D1&outFields=*&returnGeometry=false&f=json')
    for f in j.get('features',[]):
        a=f['attributes']
        if re.search(r'PR-BI (41|82|120)$',str(a.get('Identificador'))): print('BIZ',json.dumps(a,ensure_ascii=False)[:3000])
def txt(u):
    t=subprocess.run(['curl','-sSL','-m','60','-A','Mozilla/5.0 Chrome/130',u],capture_output=True).stdout.decode('utf8','replace'); t=re.sub(r'(?s)<(script|style|nav|header|footer).*?</\1>',' ',t); return re.sub(r'\s+',' ',re.sub('<[^>]+>',' ',t))
for u in ('https://rutasverdes.araba.eus/es/-/ruta-asfaltos-naturales','https://rutasverdes.araba.eus/es/web/rutasverdes/-/robles-centenarios-y-fuente-del-zadorra'): x=txt(u); print('WEB',u,x[:3500])
for n in ('restaurantes','alojamientos'):
    p={'restaurantes':'restaurantes_sidrerias_bodegas/opendata/restaurantes.json','alojamientos':'alojamientos_rurales_euskadi/opendata/alojamientos.json'}[n]
    open('out/'+n+'.json','wb').write(get('https://opendata.euskadi.eus/contenidos/ds_recursos_turisticos/'+p))
Q={'baltzola':['Baltzola','Baltzola kobak','Jentilzubi Dima'],'carboneros':['Mañaria mendiak','Lamindao Dima','Eskubaratz','Urkiola Ezkubaratz','Leungane'],'jorrios':['Los Jorrios Armañon','Turtzioz','Trucíos','Armañón parque natural'],'murugain':['Murugain','Mondragon Murugain','Arrasate Murugain'],'intxur':['Intxur','Intxur herrixka','Albiztur','Aldaba Tolosa'],'alkiza':['Alkiza','Hernio Alkiza','Zelatun','Ernio gurutzeak'],'aiako-cimas':['Aiako Harria','Peñas de Aya','Erroilbide','Txurrumurru'],'ioar':['Yoar Codés','Ioar','Sierra de Codés','Santa Cruz de Campezo'],'robles':['Munain robles','Okariz','Munain','Robles centenarios Munain'],'asfaltos':['Atauri','Maestu asfalto','Atauri Arraia-Maeztu','Ruta del asfalto Atauri','Korres Álava']}
A='https://commons.wikimedia.org/w/api.php?'; C={}
for k,qs in Q.items():
    L=[];seen=set()
    for s in qs:
        j=J(A+urllib.parse.urlencode(dict(action='query',format='json',generator='search',gsrsearch=s+' filetype:bitmap',gsrnamespace=6,gsrlimit=18,prop='imageinfo',iiprop='url|extmetadata|size',iiurlwidth=640))); time.sleep(1.2)
        for p in sorted(j.get('query',{}).get('pages',{}).values(),key=lambda p:p['index']):
            ii=p['imageinfo'][0]
            if p['title'] in seen or ii['width']<1200 or not re.search(r'\.jpe?g$',p['title'],re.I): continue
            seen.add(p['title']); m=ii['extmetadata']; L.append(dict(t=p['title'],w=ii['width'],h=ii['height'],th=ii['thumburl'],page=ii['descriptionurl'],art=re.sub('<[^>]+>','',m.get('Artist',{}).get('value','')).strip()[:80],lic=m.get('LicenseShortName',{}).get('value',''),f=f'{k}__{len(L)}.jpg'))
    C[k]=L[:40]
    for p in C[k]: open('out/'+p['f'],'wb').write(get(p['th'],None,3)); time.sleep(.5)
    print('FOTOS',k,len(C[k]))
json.dump(R,open('out/info.json','w'),ensure_ascii=False); json.dump(C,open('out/fotos.json','w'),ensure_ascii=False)
