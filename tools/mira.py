import sys,json,datetime as dt;sys.path.insert(0,'tools');import avisos as A
g=A.reader(A.token());S=lambda x,n=1500:json.dumps(x,ensure_ascii=False)[:n]
def t(p,n=1500):
    try:r=g(p)
    except SystemExit as e:print('SALIDA',e);raise
    except Exception as e:r=f'ERROR {type(e).__name__} {e}'
    print('>>',p,S(r,n));return r
z=t('euskalmet/alerts/zones',4000);t('euskalmet/alerts/zones/BIZKAIA_COAST');t('euskalmet/alerts')
d=dt.date.today();n=0
for k in json.load(open('tools/avisos_zonas.json'))['zonas']:
    for b in (0,1):
        r=t(f'euskalmet/alerts/zones/{k}/forecast/at/{d-dt.timedelta(b):%Y/%m/%d}',900)
        if isinstance(r,list) and r and n<4:n+=1;[t(x['key'] if x['key'].startswith('euskalmet/') else 'euskalmet/'+x['key'].lstrip('/')) for x in r[:3] if x.get('key')]
