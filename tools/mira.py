import sys,json,datetime as dt,urllib.request,urllib.error,collections,concurrent.futures as F
T=open('/tmp/t').read()
def g(p):
    try:return json.loads(urllib.request.urlopen(urllib.request.Request('https://api.euskadi.eus/euskalmet/'+p,headers={'Authorization':'Bearer '+T,'Accept':'application/json','User-Agent':'euskadioinez.com'}),timeout=12).read().decode('utf-8','replace'))
    except Exception as e:return f'E {e}'
t=dt.date.today();D=f'{t:%Y/%m/%d}'
c=set('COAST INTERIOR EBRO EBRO_VALLEY EBRO_BASIN EBRO_CORE SOUTH NORTH CENTER CENTRE OFFSHORE SEA COASTAL_ZONE COAST_ZONE CANTABRIAN_INTERIOR INTERIOR_CANTABRIAN ALAVA NAVARRA NAFARROA IPARRALDE MARITIME ARABA_BASIN WEST EAST ALL EUSKADI BASQUE_COUNTRY MOUNTAIN MOUNTAINS CANTABRIAN_MOUNTAINS PLAIN LLANADA VITORIA RIOJA RIOJA_ALAVESA SOUTHERN_VALLEYS WESTERN_VALLEYS VITORIA_GASTEIZ EBRO_MOUNTAINS DONOSTIALDEA GREAT_BILBAO'.split())
for a in ('ARABA','ALAVA'):
    for b in ('COAST','INTERIOR','NORTH','SOUTH','CENTER','CANTABRIAN','TRANSITION','CORE','VALLEYS','WEST'):c|={f'{a}_{b}',f'{b}_{a}'}
c|={'TRANSITION_NORTH','TRANSITION_SOUTH','CORE_EBRO','EBRO_TRANSITION'}
with F.ThreadPoolExecutor(5) as x:R=dict(zip(c,x.map(lambda z:g(f'alerts/zones/{z}/forecast/at/{D}'),c)))
print('ZONAS',[z for z,r in R.items() if isinstance(r,list) and r],collections.Counter(type(r).__name__ for r in R.values()))
Z='BIZKAIA_COAST BIZKAIA_INTERIOR GIPUZKOA_COAST GIPUZKOA_INTERIOR TRANSITION CORE'.split()
q=[(z,d) for d in range(1,75) for z in Z]
def one(a):
    z,n=a;d=t-dt.timedelta(n);return z,d,g(f'alerts/zones/{z}/forecast/at/{d:%Y/%m/%d}/for/{d:%Y%m%d}')
with F.ThreadPoolExecutor(6) as x:A=list(x.map(one,q))
sv=collections.Counter();full=0;ca=collections.Counter();seen=set()
for z,d,r in A:
    if not isinstance(r,dict):sv[str(r)[:40]]+=1;continue
    sv[r.get('severity')]+=1
    for i in r.get('items') or []:
        ca[(i.get('cause'),i.get('severity'),tuple(sorted(i)))]+=1
        k=(i.get('cause'),z)
        if i.get('cause') not in [s[0] for s in seen] or (z=='CORE' and k not in seen):seen.add(k);print(z,d,r.get('severity'),json.dumps({**r,'items':[i]},ensure_ascii=False)[:1300])
print(sv);print(ca)
