import json,urllib.request as u
from concurrent.futures import ThreadPoolExecutor as T
def f(x):
  for n in range(3):
    try:
      r=u.urlopen(u.Request(x[0],method='HEAD',headers={'User-Agent':'euskadioinez-check','Accept-Encoding':'identity'}),timeout=30);s=int(r.headers.get('content-length') or 0);return (r.status,s,x)
    except Exception as e:z=(str(e),0,x)
  return z
R=list(T(6).map(f,json.load(open('l.json'))))
B=[r for r in R if r[0]!=200 or (r[2][1] and r[1]!=r[2][1])]
from collections import Counter
print('TOTAL',len(R),'MAL',len(B));print('MAL',Counter((str(r[0]),r[2][0].split('/')[2],r[2][0].split('.')[-1][:3]) for r in B))
for r in B[:40]:print('MAL',r)
D=u.urlopen(u.Request('https://euskadioinez.com/data.js',headers={'User-Agent':'euskadioinez-check'})).read().decode()
d=json.JSONDecoder()
for k in('"FLY"','"CIMA"'):o,_=d.raw_decode(D[D.index(k)+len(k)+1:]);print('TOTAL',k,len(o))
