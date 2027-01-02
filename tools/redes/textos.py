"""python3 textos.py salida.json: for every route, where its video goes, its caption, link, hashtags and photo credits"""
import glob, json, os, re, sys
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
R = {r['id']: r for r in (json.load(open(f, encoding='utf-8')) for f in sorted(glob.glob(f'{ROOT}/data/rutas/*.json')))}
CC = {c['k']: c for c in json.load(open(f'{ROOT}/data/comarcas.json', encoding='utf-8'))}; COM = {k: c['n']['es'] for k, c in CC.items()}
PROV = {'ar': 'Araba', 'bi': 'Bizkaia', 'gi': 'Gipuzkoa'}
tag = lambda s: re.sub(r'[^0-9a-zñáéíóú]', '', s.lower())
es = lambda v: v['es'] if isinstance(v, dict) else v[0] if isinstance(v, list) else v
O = {}
for i, r in R.items():
    b = R.get(r.get('of'), r); n = r.get('name') or b['name']; lab = es(r['lab']) if r.get('lab') else ''
    t = r['time'].replace('≈ ', ''); km = f"{r['km']:.1f}".rstrip('0').rstrip('.').replace('.', ',')
    up = f", {r['gain']} metros de subida" if r['gain'] >= 100 else ', casi llano'
    note = r.get('note') or b.get('note'); txt = [f"{es(r['lead'])}", f"Son {km} km{up} y alrededor de {t}." if 'h' in t else f"Son {km} km{up} y alrededor de {t}."]
    if note: txt.append(es(note))
    if r['status']['level'] == 'calculada': txt.append('El trazado es estimado, así que compáralo con otras fuentes antes de ir.')
    txt.append('El vuelo en 3D, el mapa y el GPX están en euskadioinez.com, gratis y sin registro.')
    tags = list(dict.fromkeys([tag(w) for w in re.split(r' · |–| / ', n)] + [tag(COM[r['r']].split(' / ')[0].split('-')[0])] + ['euskadi', 'mendia', 'senderismo']))
    ph = [f"{(p.get('art') or 'Wikimedia Commons').strip()} ({p['lic']})" for p in (r.get('photos') or b.get('photos') or []) if p.get('lic')]
    O[i] = dict(dir=PROV[CC[r['r']]['p']], name=n, lab=lab, com=COM[r['r']], file=re.sub(r'[^\w .-]', ' ', n.replace('–', '-').replace(' · ', ' ')).replace('  ', ' ').strip() + (f' {re.sub(r"[^\w -]", "", lab[0].lower() + lab[1:])}' if lab else ''),
                text='\n\n'.join(txt), tags=' '.join('#' + x for x in [x for x in tags if x and len(x) < 17][:5]), link=f'https://euskadioinez.com/rutas/{i}/', fotos=list(dict.fromkeys(ph)))
json.dump(O, open(sys.argv[1], 'w'), ensure_ascii=False, indent=1); print(len(O), len({o['file'] for o in O.values()}))
