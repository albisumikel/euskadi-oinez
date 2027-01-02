import json,urllib.request,urllib.parse,time,os
os.makedirs('out',exist_ok=True); print('== f')
for f,t in json.load(open('l.json')):
    for i in range(4):
        try: b=urllib.request.urlopen(urllib.request.Request('https://commons.wikimedia.org/wiki/Special:FilePath/'+urllib.parse.quote(t.replace(' ','_'))+'?width=1280',headers={'User-Agent':'EuskadiOinez/1.0 (https://euskadioinez.com; rutas@euskadioinez.com)'}),timeout=90).read(); open('out/'+f,'wb').write(b); print(f,len(b)); break
        except Exception as e: print(f,e); time.sleep(8*(i+1))
    time.sleep(1)
