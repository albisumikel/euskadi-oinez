#!/usr/bin/env python3
"""Where to eat and sleep near each route, from Open Data Euskadi (CC BY 4.0) -> data/opendata.json

  python3 tools/opendata.py restaurantes.json alojamientos.json

  https://opendata.euskadi.eus/contenidos/ds_recursos_turisticos/restaurantes_sidrerias_bodegas/opendata/restaurantes.json
  https://opendata.euskadi.eus/contenidos/ds_recursos_turisticos/alojamientos_rurales_euskadi/opendata/alojamientos.json

Both files change every day in the catalogue; run this again now and then (the workflow "Datos" does it)."""
import glob, html, json, math, os, re, sys
from datetime import date
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
KIND = {'Restaurante': 'rest', 'Sidreria': 'sidr', 'Asador': 'asad', 'Bodega': 'bode', 'Bodega Txakoli': 'txak', 'Casas Rurales': 'casa', 'Agroturismos': 'agro'}


def dist(a, b): return math.hypot((a[1] - b[1]) * 111.32 * math.cos(math.radians(a[0])), (a[0] - b[0]) * 110.57)


def clean(s): return re.sub(r'\s+', ' ', html.unescape(html.unescape(s or ''))).strip()


def title(s):
    s = clean(s)
    if s.isupper() and len(s) > 3: s = ' '.join(w if w in ('S.L.', 'II', 'III') else w.capitalize() for w in s.split())
    return s


def load(f, key):
    out = []; seen = set()
    for x in json.load(open(f)):
        k = KIND.get(x.get(key, ''))
        try: ll = (float(x['latwgs84']), float(x['lonwgs84']))
        except (ValueError, KeyError): continue
        if not k or not (42.3 < ll[0] < 43.6 and -3.6 < ll[1] < -1.6): continue
        n = title(x['documentName']); mark = (n.lower(), clean(x.get('municipality')))
        if mark in seen: continue
        seen.add(mark)
        u = x.get('friendlyUrl') or x.get('physicalUrl') or ''
        o = {'n': n, 'k': k, 'l': clean(x.get('municipality') or x.get('locality')), 'll': [round(ll[0], 5), round(ll[1], 5)], 'u': u.replace('https://turismoa.euskadi.eus/', '')}
        p = re.sub(r'[^\d+ ]', ' ', (x.get('phone') or '').split('/')[0]).strip()
        if len(re.sub(r'\D', '', p)) >= 9: o['t'] = re.sub(r'\s+', ' ', p)
        if str(x.get('capacity', '')).isdigit() and k in ('casa', 'agro'): o['c'] = int(x['capacity'])
        out.append(o)
    return out


def main(rest, aloj):
    G = {'c': load(rest, 'restorationType'), 'a': load(aloj, 'lodgingType')}; P = []; idx = {}; R = {}
    for p in sorted(glob.glob(f'{ROOT}/data/rutas/*.json')):
        r = json.load(open(p))
        if not r.get('track') or r.get('of'): continue
        ends = [(r['track'][0][1], r['track'][0][0])] + ([(r['track'][-1][1], r['track'][-1][0])] if r['type'] == 'line' else [])
        e = {}
        for g, lim in (('c', 8), ('a', 10)):
            # a walk that ends somewhere else gets half of its places at each end; a winery only goes first if there is nowhere to eat
            pick = []
            for s in ends:
                near = sorted((dist(s, x['ll']) + (5 if x['k'] in ('bode', 'txak') else 0), dist(s, x['ll']), i) for i, x in enumerate(G[g]))
                pick += [(d, i) for _, d, i in near if d <= lim and i not in [j for _, j in pick]][:6 // len(ends)]
            pick.sort()
            if pick:
                e[g] = []
                for d, i in pick:
                    if (g, i) not in idx: idx[g, i] = len(P); P.append(G[g][i])
                    e[g].append([idx[g, i], round(d, 1)])
        R[r['id']] = e
    json.dump({'upd': date.today().isoformat(), 'P': P, 'R': R}, open(f'{ROOT}/data/opendata.json', 'w'), ensure_ascii=False, separators=(',', ':'))
    print(len(G['c']), 'sitios para comer,', len(G['a']), 'alojamientos;', len(P), 'cerca de alguna ruta;', 'sin comer:', [i for i, e in R.items() if 'c' not in e], 'sin dormir:', [i for i, e in R.items() if 'a' not in e])


if __name__ == '__main__': main(*sys.argv[1:3])
