"""python3 cerca.py sitios.json: data/cerca.json, the places to visit near each start.
Names and kinds are ours: the official name of each municipality and a plain word for what each place is. Wikipedia only gives position, picture and link."""
import json,sys,re,math,collections,os
ROOT=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
D=json.load(open(sys.argv[1]));E,T=D['e'],D['t'];OFI=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'nombres.json')))
K={'playa':'playa|playa de arena dorada|playa urbana','cueva':'cueva|cueva con arte prehistórico','faro':'faro','castillo':'castillo|fortaleza','ermita':'ermita|eremitorio','santuario':'santuario|basílica menor','monasterio':'monasterio|convento','museo':'museo|ecomuseo|museo de arte|museo arqueológico|casa museo','puente':'puente|puente de arco|puente de piedra','torre':'casa torre|torre','cascada':'cascada','embalse':'embalse','lago':'lago|laguna|humedal','dolmen':'dolmen|sitio megalítico|necrópolis|menhir','parque':'parque natural|jardín botánico|biotopo protegido|área protegida','casco':'conjunto histórico|ciudad amurallada','puerto':'puerto|puerto pesquero','iglesia':'iglesia|iglesia parroquial católica|catedral','yacimiento':'yacimiento arqueológico|castro','palacio':'palacio','ferreria':'ferrería|molino|molino de agua'}
K={x:k for k,v in K.items() for x in v.split('|')};ORD='cueva playa castillo santuario faro cascada casco monasterio museo puente parque torre lago dolmen ermita puerto palacio yacimiento ferreria embalse iglesia'.split()
NO=re.compile(r'desaparecid|ruinas de la fábrica|cárcel|prisión|cuartel|franc|batalla|guerra',re.I)
hav=lambda a,b:6371*2*math.asin(math.sqrt(math.sin(math.radians(b[0]-a[0])/2)**2+math.cos(math.radians(a[0]))*math.cos(math.radians(b[0]))*math.sin(math.radians(b[1]-a[1])/2)**2))
S=json.load(open(sys.argv[2]));OUT={};MUN=collections.Counter();MAL=collections.Counter()
for rid,L in D['r'].items():
  q={}
  for p in L:
    if not p.get('q') or p['q'] not in E or 'll' not in p:continue
    x=q.setdefault(p['q'],{'ll':p['ll']});
    if p.get('i') and not re.search(r'\.svg|flag|bandera|escudo|arms|armas|blas[oó]n|ikur|mapa|map[_.-]|locat|localiz|kokap|situaci|armarri',p['i']+p.get('f',''),re.I) and ('i' not in x or p['w']=='es'):x['i']=p['i']
  t,o=[],[]
  for Q,x in q.items():
    e=E[Q];ty=[(T.get(k) or '').lower() for k in e['t']];l=e['l'];d=hav(S[rid],x['ll'])
    if e['fin'] or d<.15:continue
    mun=any(k.startswith('municipio de') or k=='municipio' for k in ty) and not any('antiguo' in k for k in ty)
    es=l.get('es') or l.get('eu');eu=l.get('eu') or es;en=l.get('en') or es
    if not es:continue
    if mun:
      MUN[es]+=1;n=OFI.get(es)
      if n is None:MAL[es]+=1;continue
      if not n:continue
      n=[n]*3 if isinstance(n,str) else n;k='ciudad' if es in('Bilbao','Vitoria-Gasteiz','Vitoria','San Sebastián') else 'pueblo';t.append((d,Q,n,k,x))
    else:
      k=[K[y] for y in ty if y in K]
      if not k or NO.search(es) or 'i' not in x or not(e['s']):continue
      k=min(k,key=ORD.index);o.append((ORD.index(k)*.9+d,Q,[es,eu,en],k,x))
  t.sort(key=lambda a:a[0]+(0 if 'i' in a[4] else 4));o.sort(key=lambda a:a[0]);pk=[];seen=collections.Counter()
  for a in o:
    if seen[a[3]]>=1:continue
    seen[a[3]]+=1;pk.append(a)
    if len(pk)==3:break
  sel=t[:6-len(pk)]+pk
  OUT[rid]=[{'n':a[2],'k':a[3],'ll':[round(v,5) for v in a[4]['ll']],'i':a[4].get('i'),'w':E[a[1]]['s']} for a in sel]
# names as the places call themselves today; Wikipedia's titles often keep old spellings
FIX=[('Faro de Guetaria','Faro de Getaria'),('Faro de Zumaya','Faro de Zumaia'),('Faro de Cabo Machichado','Faro de Matxitxako'),('Faro del Monte Igueldo','Faro de Igeldo'),('Motrico (playa)','Playa de Mutriku'),('Playa de Zarauz','Playa de Zarautz'),('Villa de Zarauz','Casco antiguo de Zarautz'),('Playa de Plencia','Playa de Plentzia'),('Playa de las Arenas (Guecho)','Playa de Las Arenas / Areeta'),('Playa de Baquio','Playa de Bakio'),('Baquio','Bakio'),('Malcorbe','Playa de Malkorbe'),('Arriatera','Arrietara'),
('Museo de la Miel de Murguía (Álava)','Museo de la Miel (Murgia)'),('Parque natural de las Peñas de Aya','Parque natural de Aiako Harria'),('Jardín botánico de Olárizu','Jardín botánico de Olarizu'),('castillo de Guevara','Castillo de Gebara'),('Castle of Guevara-Gebara','Castle of Gebara'),('Tower-palace of Guevara','Tower-palace of the Gebara family'),('Castillo de Corres','Castillo de Korres'),('castillo de Záitegui','Castillo de Zaitegi'),('Záitegui Castle','Zaitegi Castle'),('castillo de la Emperatriz Eugenia de Montijo','Castillo de Arteaga'),('castle of the Empress Eugenia de Montijo','Arteaga Castle'),('Eugenia de Montijo enperatrizaren gaztelua','Arteagako gaztelua'),
('cuevas de Valdegovia','Cuevas de Valdegovía / Gaubea'),('cueva de Balzola','Cueva de Baltzola'),('Casa de Juntas de Avellaneda','Casa de Juntas de Abellaneda'),('Avellanedako','Abellanedako'),('Avellaneda Assembly','Abellaneda Assembly'),('Castillo de Marutegui','Castillo de Marutegi'),('Casco Viejo de Vitoria','Casco medieval de Vitoria-Gasteiz'),('Convento de la Concepción (Éibar)','Convento de la Concepción (Eibar)'),('Sanctuary of Nuestra Señora de la Encina, Arceniega','Sanctuary of La Encina, Artziniega'),('Basílica de la Asunción de Nuestra Señora de Lequeitio','Basilica of the Assumption, Lekeitio'),('Santuario de Nuestra Señora de Estíbaliz','Santuario de Estíbaliz / Estibalitz'),('santuario de Nuestra Señora de Escolumbe','Santuario de Nuestra Señora de Eskolunbe'),
('Convent of San Antonio, Vitoria','Convent of San Antonio, Vitoria-Gasteiz'),('Convent of Santa Cruz, Vitoria','Convent of Santa Cruz, Vitoria-Gasteiz'),('Cathedral of Santa María de Vitoria','Cathedral of Santa María, Vitoria-Gasteiz'),('Convento de San Antonio (Vitoria)','Convento de San Antonio (Vitoria-Gasteiz)'),('Satrustegi Tower, Donostia-San Sebastián','Satrustegi Tower'),('Torre-Palacio del Conde de Orgaz, Fontecha','Tower of Orgaz, Fontecha'),('puente de Asteguieta','Puente de Asteguieta / Aztegieta'),('conjunto monumental de Quejana','Conjunto monumental de Quejana / Kexaa'),('Convent and Palace of Quejana','Convent and Palace of Quejana / Kexaa'),('Palacio De Los Zanbrana - Herran','Palacio de los Zambrana-Herrán'),('Motako Gaztelua-Castillo de la Mota','Castle of La Mota'),('Santimamiñe kobazuloa','Santimamiñe Cave'),('Larraizko baseliza','Ermita de Larraitz'),('San Antonio baseliza (Maroño)','Ermita de San Antonio (Maroño)'),('Ondarraitz hondartza','Playa de Ondarraitz (Hendaia)'),('Angostoko santutegia','Santuario de Angosto'),('La Toberíako ur-jauziak','Cascadas de La Tobería'),('Iriaun gaztelua','Castillo de Iriaun'),('Kurtzeganeko zutarria','Menhir de Kurtzegan'),('Tximistako zubia','Puente de Tximista'),('Tunel de Abaro','Túnel de Abaro'),('Alde Zaharra','Alde Zaharra')]
EUK={'Ermita de Larraitz':'Larraizko baseliza','Ermita de San Antonio (Maroño)':'San Antonio baseliza (Maroño)','Playa de Ondarraitz (Hendaia)':'Ondarraitz hondartza (Hendaia)','Santuario de Angosto':'Angostoko santutegia','Cascadas de La Tobería':'La Toberiako ur-jauziak','Castillo de Iriaun':'Iriaun gaztelua','Menhir de Kurtzegan':'Kurtzeganeko zutarria','Puente de Tximista':'Tximistako zubia','Castillo de Zaitegi':'Zaitegiko gaztelua','Playa de Mutriku':'Mutrikuko portuko hondartza'}
FIX=dict(FIX);KF={'Cueva de San Elías':'cueva','Casa de Juntas de Abellaneda':'museo','Túnel de Abaro':'cueva'}
def nom(t):
  t=re.sub(r'\s+',' ',FIX.get(t,t)).strip();t=re.sub(r'(?<=\w) (De|Del|De La|De Las|De Los|Y)(?= )',lambda m:m[0].lower(),t);return t[:1].upper()+t[1:]
for v in OUT.values():
  for x in v:
    if x['k'] in('pueblo','ciudad'):continue
    x['n']=[nom(t) for t in x['n']];x['k']=KF.get(x['n'][0],x['k'])
    if x['n'][0] in EUK:x['n'][1]=EUK[x['n'][0]]
    # a beach or a cave called just by its name, in the three languages
    if x['k']=='playa' and not re.search('(?i)playa',x['n'][0]):x['n'][0]='Playa de '+x['n'][0]
    if x['k']=='playa' and not re.search('(?i)hondartza|areatza',x['n'][1]):x['n'][1]+=' (hondartza)'
    if x['k']=='playa' and not re.search('(?i)beach',x['n'][2]):x['n'][2]=re.sub('^Playa de ','',x['n'][2])+' beach'
# a start with few places around takes the ones its neighbours have
ALL={tuple(x['n']):x for v in OUT.values() for x in v}
for r,v in OUT.items():
  c=sorted((hav(S[r],x['ll']),n) for n,x in ALL.items() if not any(tuple(y['n'])==n for y in v))
  for d,n in c:
    if len(v)>=6 or d>11:break
    k=ALL[n]['k']
    if d>.15 and (k=='pueblo' or sum(y['k']==k for y in v)==0):v.append(ALL[n])
MALO=re.compile(r"españ|spain|spanish|guecho|vizca|biscay|guip[uú]z|[aá]lava\b|zarauz\b|zumaya|guetaria|lequeitio|motrico|plencia|baquio|igueldo|guevara",re.I)
for v in OUT.values():
  for x in v:
    for t in x['n']:
      if MALO.search(t) and 'Araba' not in t and 'Eskuernaga' not in t:print('REVISAR',t)
print('pocos:',{k:len(v) for k,v in OUT.items() if len(v)<5})
json.dump(OUT,open(f'{ROOT}/data/cerca.json','w'),ensure_ascii=False,separators=(',',':'))
print('sin nombre oficial:',dict(MAL));
