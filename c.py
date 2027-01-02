import json,urllib.request,urllib.parse,time,os,re
os.makedirs('out',exist_ok=True);UA={'User-Agent':'EuskadiOinez/1.0 (https://euskadioinez.com; rutas@euskadioinez.com)'}
def get(u,n=6):
    for i in range(n):
        try:
            b=urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=60).read()
            if b[:1]==b'{' and b'"error"' in b[:200]:print(b[:200]);raise Exception('api')
            return b
        except Exception as e:print(u[:160],e);time.sleep(7*(i+1))
    return b''
A='https://commons.wikimedia.org/w/api.php?'
def q(**k):
    time.sleep(1.5);return json.loads(get(A+urllib.parse.urlencode(dict(action='query',format='json',prop='imageinfo',iiprop='url|extmetadata|size',iiurlwidth=640,**k))) or '{}').get('query',{}).get('pages',{}).values()
Q={'jata':['Jata mountain Bakio','Bakio beach hondartza view','Zumetzagako Done Mikel','San Miguel de Zumetzaga ermita','Bakio desde Jata'],'izazpi':['Izazpi mendia','Ermita de La Antigua Zumarraga','Santa Maria Antigua Zumarraga exterior','Izazpitik'],'argalario':['Argalario','Argalario mendia','La Arboleda lago Trapaga','Zugaztieta La Arboleda pozo','Larreineta funicular'],'urdaburu':['Listorreta']}
C={'jata':['Jata','Jata (mountain)','Zumetzagako Done Mikel ermita','Bakio','Beaches of Bakio'],'izazpi':['Izazpi','Ermita de Santa María la Antigua (Zumarraga)','Antigua ermita, Zumarraga'],'argalario':['Argalario','La Arboleda','Zugaztieta','Funicular de La Reineta','Larreineta Funicular','La Arboleda (Bizkaia)'],'saibi':['Saibigain']}
R={}
for k in sorted(set(Q)|set(C)):
    L=[];seen=set()
    for kind,arr in(('s',Q.get(k,[])),('c',C.get(k,[]))):
        for s in arr:
            ps=q(generator='search',gsrsearch=s,gsrnamespace=6,gsrlimit=15) if kind=='s' else q(generator='categorymembers',gcmtitle='Category:'+s,gcmtype='file',gcmlimit=40)
            print(k,kind,s,len(ps))
            for p in ps:
                ii=p['imageinfo'][0]
                if p['title'] in seen or ii['width']<1200 or not re.search(r'\.jpe?g$',p['title'],re.I):continue
                seen.add(p['title']);m=ii['extmetadata'];n=f'{k}_n{len(L)}.jpg'
                L.append(dict(t=p['title'],w=ii['width'],h=ii['height'],th=ii['thumburl'],page=ii['descriptionurl'],art=re.sub('<[^>]+>','',m.get('Artist',{}).get('value','')).strip()[:80],lic=m.get('LicenseShortName',{}).get('value',''),f=n))
    R[k]=L[:45]
    for p in R[k]:open('out/'+p['f'],'wb').write(get(p['th'],3));time.sleep(.8)
json.dump(R,open('out/r2.json','w'),ensure_ascii=False)
