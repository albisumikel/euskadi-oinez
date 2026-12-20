import json,html,cv2,numpy as np
b=open('/mnt/user-data/uploads/Downloads/euskadi_galeria.bin','rb').read()
n=int(b[:8]);head=json.loads(b[8:8+n]);base=8+n
P=json.load(open('ph2/photos.json'))
PH=json.load(open('/home/claude/site/ph/index.json'))
oldt={v['t'] for v in json.load(open('ph/sel.json')).values()}
cnt={}
for p in head:
    if p['t'] in oldt: continue
    k=p['k'];c=next(x for x in P[k] if x['t']==p['t'])
    j=cnt.get(k,0)+1;cnt[k]=j;f=f'{k}_{j}.jpg'
    open(f'/home/claude/site/ph/{f}','wb').write(b[base+p['off']:base+p['off']+p['len']])
    art=html.unescape(c['art']).strip() or 'Wikimedia Commons'
    PH.setdefault(k,[]).append(dict(f=f,page=c['page'],art=art[:60],lic=c['lic'],alt=c['t'].replace('File:','').rsplit('.',1)[0][:90]))
json.dump(PH,open('/home/claude/site/ph/index.json','w'),ensure_ascii=False)
print(len(PH),sum(len(v) for v in PH.values()))
