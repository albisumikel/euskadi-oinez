import json,re,os,time,urllib.request,urllib.parse
os.makedirs('out',exist_ok=True); UA={'User-Agent':'EuskadiOinez/1.0 (https://euskadioinez.com; rutas@euskadioinez.com)'}
def get(u,n=4):
    for i in range(n):
        try: return urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=90).read()
        except Exception as e: print(u[:90],repr(e)[:60]); time.sleep(8*(i+1))
    return b''
def J(u):
    try: return json.loads(get(u))
    except Exception: return {}
print('== f')
A='https://commons.wikimedia.org/w/api.php?'
Q={'leungane':(['Leungana','Mugarrikolanda','Legarmendi','Artaun Dima','Urkiola Leungane Mugarra','Oba Dima'],(43.1453,-2.6961)),'jorrios':(['Los Jorrios','Armañongo parke naturala','Armañón encinar'],(43.279,-3.29)),'intxur':(['Intxurre','Aldaba Tolosa baserri','Aldabako eliza','Burdin Aroko herrixka Intxur'],(43.113,-2.14)),'munain':(['Okariz haritza','robles centenarios Álava Entzia','roble trasmocho Álava','Zadorra iturburua','Bikuña Munain San Millán'],(42.838,-2.345)),'antonana':(['Antoñana','Antoñana Vasco-Navarro','Atauri puente','Atauri tren'],(42.703,-2.415)),'baltzola':(['Jentilzubi','Jentil zubi Dima','Baltzola arco'],(43.1196,-2.722)),'hernio-alkiza':(['Alkiza herria','Hernio gurutzeak gailurra'],(43.17,-2.15))}
C={}
for k,(qs,(la,lo)) in Q.items():
    L=[];seen=set()
    U=[dict(generator='geosearch',ggscoord=f'{la}|{lo}',ggsradius=3500,ggslimit=40,ggsnamespace=6)]+[dict(generator='search',gsrsearch=s+' filetype:bitmap',gsrnamespace=6,gsrlimit=14) for s in qs]
    for u in U:
        j=J(A+urllib.parse.urlencode(dict(action='query',format='json',prop='imageinfo',iiprop='url|extmetadata|size',iiurlwidth=640,**u))); time.sleep(1.2)
        for p in j.get('query',{}).get('pages',{}).values():
            ii=(p.get('imageinfo') or [{}])[0]
            if p['title'] in seen or ii.get('width',0)<1200 or not re.search(r'\.jpe?g$',p['title'],re.I): continue
            seen.add(p['title']); m=ii['extmetadata']; L.append(dict(t=p['title'],th=ii['thumburl'],page=ii['descriptionurl'],art=re.sub('<[^>]+>','',m.get('Artist',{}).get('value','')).strip()[:80],lic=m.get('LicenseShortName',{}).get('value',''),f=f'{k}__b{len(L)}.jpg'))
    C[k]=L[:32]
    for p in C[k]: open('out/'+p['f'],'wb').write(get(p['th'],3)); time.sleep(.5)
    print('FOTOS',k,len(C[k]))
json.dump(C,open('out/fotos2.json','w'),ensure_ascii=False)
