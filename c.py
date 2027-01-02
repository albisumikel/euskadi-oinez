import json,urllib.request,urllib.parse,urllib.error,time,os,io,sys
from PIL import Image
Image.MAX_IMAGE_PIXELS=None
os.makedirs('out',exist_ok=True);UA={'User-Agent':'EuskadiOinez/1.0 (https://euskadioinez.com; rutas@euskadioinez.com)'}
L=json.load(open('l.json'))[int(sys.argv[1])::int(sys.argv[2])]
def get(u):
    for i in range(4):
        try:return urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=90).read()
        except urllib.error.HTTPError as e:
            if e.code in(400,404):return None
            w=min(90,int(e.headers.get('Retry-After') or 0) or 10*(i+1));print(e.code,w,u[-60:],flush=True);time.sleep(w)
        except Exception as e:print(e);time.sleep(5)
ok=0
for f,t in L:
    q='https://commons.wikimedia.org/wiki/Special:FilePath/'+urllib.parse.quote(t.replace(' ','_'))
    b=get(q+'?width=3840') or get(q)
    try:
        im=Image.open(io.BytesIO(b));im=im.convert('RGB');k=max(1,im.height/2160)
        if k>1:im=im.resize((round(im.width/k),2160),Image.LANCZOS)
        im.save('out/'+f,quality=88);ok+=1
    except Exception as e:print('FALLO',f,t,e)
    time.sleep(1.1)
print(ok,'de',len(L))
