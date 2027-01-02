import json,urllib.request,urllib.parse,time,os
os.makedirs('out',exist_ok=True);UA={'User-Agent':'EuskadiOinez/1.0 (https://euskadioinez.com; rutas@euskadioinez.com)'}
def get(u):
    for i in range(5):
        try:return urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=60).read()
        except Exception as e:print(u[:140],e);time.sleep(5*(i+1))
    return b''
Q={'jata':['Jata mendia','Jata Bakio monte','Zumetzaga','Jata Maruri'],'ungino':['Ungino','Sierra Salvada Ungino','Gorobel mendilerroa','Sierra Salvada Ayala'],'izazpi':['Izazpi','Izaspi','Zumarraga Antigua ermita','Beloki Zumarraga'],'argalario':['Argalario','La Arboleda Trapagaran','Larreineta funicular'],'urdaburu':['Urdaburu','Listorreta'],'akarregi':['Akarregi'],'saibi':['Saibigain','Urkiola Anboto Saibi']}
R={}
for k,qs in Q.items():
    R[k]=[];seen=set()
    for q in qs:
        j=json.loads(get('https://commons.wikimedia.org/w/api.php?'+urllib.parse.urlencode(dict(action='query',format='json',generator='search',gsrsearch=q+' filetype:bitmap',gsrnamespace=6,gsrlimit=20,prop='imageinfo',iiprop='url|extmetadata|size',iiurlwidth=640))) or '{}')
        for p in sorted(j.get('query',{}).get('pages',{}).values(),key=lambda p:p['index']):
            if p['title'] in seen:continue
            seen.add(p['title']);ii=p['imageinfo'][0];m=ii['extmetadata'];n=f"{k}_{len(R[k])}.jpg"
            R[k].append(dict(t=p['title'],q=q,w=ii['width'],h=ii['height'],th=ii['thumburl'],page=ii['descriptionurl'],art=m.get('Artist',{}).get('value','')[:200],lic=m.get('LicenseShortName',{}).get('value',''),d=m.get('ImageDescription',{}).get('value','')[:200],f=n))
            if ii['width']>1000:open('out/'+n,'wb').write(get(ii['thumburl']));time.sleep(.3)
json.dump(R,open('out/r.json','w'),ensure_ascii=False)
