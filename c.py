import json,urllib.request,time,os
os.makedirs('out',exist_ok=True);UA={'User-Agent':'EuskadiOinez/1.0 (https://euskadioinez.com; rutas@euskadioinez.com)'}
for k,l in json.load(open('l2.json')).items():
    for f,u in l:
        for i in range(5):
            try:open('out/'+f,'wb').write(urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=60).read());break
            except Exception as e:print(f,e);time.sleep(6*(i+1))
        time.sleep(1.2)
open('out/fin','w').write('2')
