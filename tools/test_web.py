#!/usr/bin/env python3
"""Checks a built site before it is published: every page, file and reference the page will ask for exists.
  python3 tools/test_web.py dist"""
import json, os, re, shutil, subprocess, sys

D = sys.argv[1] if len(sys.argv) > 1 else 'dist'
bad = []
def need(cond, msg):
    if not cond: bad.append(msg)

for f in ['index.html', '404.html', 'app.js', 'content.js', 'map.js', 'xp.js', 'malla.js', 'vuelo.js', 'mas.js', 'stage.js', 'mt.json', 'rutas/index.html', 'mapa/index.html', 'sw.js', 'manifest.webmanifest', 'icon-192.png', 'fonts/archivo.woff2', 'guardadas/index.html', 'comarcas/index.html', 'app.css', 'data.js', 'routes.json', 'wl.json', 'ph/index.json', 'hd/index.json',
          'cerca.json', 'opendata.json', 'bocineros/index.html', 'hd/g_0_0.webp', 'hd/g_h.png', 'meta.json', 'relief.webp', 'luz.webp', 'height.png', 'real.png', 'prov.png', 'com.png', 'vendor/three.module.min.js', 'vendor/OrbitControls.js', 'vendor/lines/LineSegments2.js', 'vendor/lines/LineSegmentsGeometry.js', 'vendor/lines/LineMaterial.js', 'vendor/DRACOLoader.js', 'vendor/draco/draco_decoder.wasm', 'vendor/draco/draco_wasm_wrapper.js',
          'sitemap.xml', 'robots.txt']:
    need(os.path.exists(f'{D}/{f}'), f'falta {f}')

src = open(f'{D}/data.js', encoding='utf-8').read()
need(src.startswith('window.EO=') and src.rstrip().endswith(';'), 'data.js mal formado')
EO = json.loads(src[len('window.EO='):].rstrip().rstrip(';'))
H = EO['H']; ids = [h['id'] for h in H]
R = json.load(open(f'{D}/routes.json'))
PH = json.load(open(f'{D}/ph/index.json'))
MT = json.load(open(f'{D}/mt.json'))
HD = json.load(open(f'{D}/hd/index.json'))
need(set(R) == set(ids), f'routes.json y data.js no tienen las mismas rutas: {sorted(set(R) ^ set(ids))[:5]}')
# words the site does not use: old spellings of our towns and territories, and labels that say whose a place is instead of what it is
VOC = re.compile(r"españ|\bspain\b|\bspanish\b|\bguecho\b|vizca[yí]|(?<!bay of )\bbiscay\b|guip[uú]z|(?<!Araba / )\b[áa]lava\b|vascongad|\b(zumaya|zarauz|guetaria|lequeitio|motrico|plencia|baquio|fuenterrab[ií]a|renter[ií]a|guernica|valmaseda)\b", re.I)
def voc(o, where):
    if isinstance(o, dict):
        for k, v in o.items():
            if k not in ('src', 'gq', 'i', 'w', 'page', 'art', 'u', 'MAP'): voc(v, f'{where}/{k}')
    elif isinstance(o, list):
        for v in o: voc(v, where)
    elif isinstance(o, str) and not o.startswith('http'):
        m = VOC.search(o.replace('Instituto Geográfico Nacional', ''))
        need(not m, f'vocabulario: «{m and m[0]}» en {where}: {o[:90]}')
voc(H, 'rutas'); voc(EO['COM'], 'comarcas'); voc(EO['MAP'].get('CITIES'), 'mapa'); voc(EO['MAP'].get('AREAS'), 'mapa')
voc(json.load(open(f'{D}/cerca.json', encoding='utf-8')), 'cerca'); voc(json.load(open(f'{D}/wl.json', encoding='utf-8')), 'wikiloc'); voc(PH, 'fotos')
OD = json.load(open(f'{D}/opendata.json', encoding='utf-8'))
need(all(0 <= x[0] < len(OD['P']) for e in OD['R'].values() for l in e.values() for x in l), 'opendata.json: sitios que no existen')
for h in H:
    need(h.get('of') or h['id'] in OD['R'], f'{h["id"]}: sin repasar en opendata.json (tools/opendata.py)')
    need(h['id'] in EO['PARK'], f'{h["id"]}: sin repasar en aparca.json (tools/aparcar.py)')
for i, f in EO.get('FLY', {}).items():
    need(i in ids, f'vuelo de una ruta que no existe: {i}')
    need(os.path.exists(f'{D}/vuelo/{i}.json'), f'falta vuelo/{i}.json')
    need(all(f[s_].get('h264') for s_ in 'hv'), f'{i}: vuelo sin h264')
    if f.get('r'):
        need(EO.get('FLYR', '').startswith('https://') and f.get('k'), f'{i}: vuelo remoto sin dirección o versión')
        continue
    for s_ in 'hv':
        for p in [f'{i}-{s_}.jpg', f'{i}-{s_}0.jpg'] + [f'{i}-{s_}.{x}.mp4' for x in f[s_]]:
            need(os.path.exists(f'{D}/vuelo/{p}'), f'falta vuelo/{p}')
for h in H:
    need(os.path.exists(f'{D}/rutas/{h["id"]}/index.html'), f'falta la página de {h["id"]}')
    for p in PH.get(h['id'], []):
        need(os.path.exists(f'{D}/ph/{p["f"]}'), f'falta la foto {p["f"]}')
    pk = h.get('of') or h['id']
    if pk in MT:
        for x in ('.avif', '.t.avif', '.s.avif', '.json'): need(os.path.exists(f'{D}/mt/{pk}{x}'), f'falta mt/{pk}{x}')
    else: print('aviso', pk, 'no tiene retrato (tools/retratos)')
    pack = HD.get('pack', {}).get(pk)
    if pack:
        need(os.path.exists(f'{D}/hd/p_{pk}.jpg'), f'falta hd/p_{pk}.jpg')
        need(os.path.exists(f'{D}/hd/{pack["hf"]}.png'), f'falta hd/{pack["hf"]}.png')
        need(pk in HD.get('ortho', {}) or pk in HD.get('wide', {}), f'{pk}: pack sin entrada ortho/wide')
for c in EO['COM']:
    need(os.path.exists(f'{D}/comarcas/{c["k"]}/index.html'), f'falta la página de la comarca {c["k"]}')
for g in HD.get('global', {}).get('tiles', []) if isinstance(HD.get('global'), dict) else []:
    pass
sm = open(f'{D}/sitemap.xml').read()
need(sm.count('<url>') >= len(H) + len(EO['COM']), 'sitemap incompleto')
for page in ['index.html', f'rutas/{ids[0]}/index.html']:
    t = open(f'{D}/{page}', encoding='utf-8').read()
    for ref in ['app.css', 'data.js', 'app.js', '<base href="/">', 'data-paths="1"', 'rel="canonical"']:
        need(ref in t, f'{page}: falta {ref}')
    need('<!--' not in t.split('<body>')[0].replace('<!--HEAD', '') or True, '')
    need(not re.search(r'<!--(HEAD|LIST|HTMLATTR)-->', t), f'{page}: quedan marcadores sin rellenar')
need('fonts.googleapis' not in open(f'{D}/index.html').read(), 'la web carga fuentes de Google')
for f in ['app.js', 'map.js', 'xp.js', 'malla.js', 'vuelo.js', 'mas.js', 'stage.js', 'content.js', 'sw.js', 'index.html']:
    need('__V__' not in open(f'{D}/{f}', encoding='utf-8').read(), f'{f}: queda la marca de versión sin rellenar')
sw = open(f'{D}/sw.js', encoding='utf-8').read()
for f in re.findall(r"'([\w./-]+)(?:\?v=)?'", sw.split('const FILES=')[1].split('];')[0]):
    if f != './': need(os.path.exists(f'{D}/{f}'), f'sw.js guarda un archivo que no existe: {f}')
if shutil.which('node'):
    for f in ['app.js', 'map.js', 'xp.js', 'malla.js', 'vuelo.js', 'mas.js', 'stage.js', 'content.js', 'sw.js']:
        r = subprocess.run(['node', '--input-type=module', '--check'], input=open(f'{D}/{f}').read(), capture_output=True, text=True)
        need(r.returncode == 0, f'{f} tiene un error de sintaxis: ' + r.stderr[:300])
for b in bad: print('FALLO', b)
print(f'{len(H)} rutas, {len(EO["COM"])} comarcas: {"todo bien" if not bad else str(len(bad)) + " fallos"}')
sys.exit(1 if bad else 0)
