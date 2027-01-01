import json,requests,time,io,sys
from concurrent.futures import ThreadPoolExecutor
S=requests.Session();S.headers['User-Agent']='euskadioinez.com (rutas@euskadioinez.com)'
def get(u,**p):
    for n in range(6):
        try:
            r=S.get(u,params=p,timeout=40)
            if r.status_code==200:return r
            print(r.status_code,r.text[:120])
        except Exception as e:print(e)
        time.sleep(2+n*4)
def alturas():
    import numpy as np,cv2
    x0=(1003*256+240)*2;y0=748*256*2;W,H=5400,4608
    for name,url in dict(h='https://s3.amazonaws.com/elevation-tiles-prod/terrarium/12/{x}/{y}.png').items():
        T=[(x,y) for x in range(x0//256,(x0+W-1)//256+1) for y in range(y0//256,(y0+H-1)//256+1)]
        im=np.zeros((20*256,24*256,3),np.uint8)
        def one(t):
            r=get(url.format(x=t[0],y=t[1]))
            a=cv2.imdecode(np.frombuffer(r.content,np.uint8),1) if r else None
            if a is None:print('falta',t);return
            i,j=(t[0]-x0//256)*256,(t[1]-y0//256)*256;im[j:j+256,i:i+256]=a
        with ThreadPoolExecutor(6) as e:list(e.map(one,T))
        a,b=x0%256,y0%256;q=im[b:b+H,a:a+W].astype(np.int32);cv2.imwrite('salida/h.png',np.clip(q[...,2]*256+q[...,1]+q[...,0]/256-32768+1000,0,65535).astype(np.uint16))
alturas()
