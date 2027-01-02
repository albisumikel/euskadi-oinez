#!/usr/bin/env python3
"""Parking near every start, from OpenStreetMap (data/aparca.json).

  python3 tools/aparcar.py park.json [park2.json ...]     Overpass results: nwr["amenity"="parking"](around:900,start); out center tags;

Keeps, for each route, the parking a visitor would use first: open to everybody, closest to the start, a proper
car park before spaces along the street. Hand-written notes live in data/aparca_notas.json and always win."""
import glob, json, math, os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NO = {'private', 'customers', 'permit', 'residents', 'no', 'employees', 'permissive_no', 'delivery'}


def dist(a, b):
    return math.hypot((a[1] - b[1]) * 111320 * math.cos(math.radians(a[0])), (a[0] - b[0]) * 110570)


def main(files):
    P = {}
    for f in files:
        for e in json.load(open(f)):
            t = e['tags']; c = e.get('center', e)
            if t.get('access') in NO or any(w in t.get('name', '').lower() for w in ('eléctric', 'elektrik', 'motos', 'bus', 'caravan', 'bici')) or t.get('parking') in ('garage_boxes', 'sheds', 'carports'): continue
            P[e['type'], e['id']] = ((c['lat'], c['lon']), t)
    out = {}
    for p in sorted(glob.glob(f'{ROOT}/data/rutas/*.json')):
        r = json.load(open(p))
        if not r.get('track'): continue
        s = (r['track'][0][1], r['track'][0][0]); best = None
        for (k, (ll, t)) in P.items():
            d = dist(s, ll)
            if d > 950: continue
            street = t.get('parking') in ('street_side', 'lane', 'on_kerb', 'half_on_kerb', 'shoulder')
            n = int(t['capacity']) if t.get('capacity', '').isdigit() else 0
            # a short street bay must be much closer than a car park to be the one we show; a tiny one is a last resort
            cost = d + (260 if street else 0) + (200 if 0 < n < 6 else 0) + (150 if t.get('fee') == 'yes' else 0) + (60 if t.get('parking') in ('underground', 'multi-storey') else 0)
            if best is None or cost < best[0]: best = (cost, d, ll, t, street, n, k)
        if not best: out[r['id']] = {}; continue
        _, d, ll, t, street, n, k = best
        near = [x for x in P.values() if dist(s, x[0]) < 400 and x[0] != ll]
        o = {'ll': [round(ll[0], 5), round(ll[1], 5)], 'd': round(d / 10) * 10, 'k': 'street' if street else {'underground': 'under', 'multi-storey': 'under'}.get(t.get('parking'), 'lot')}
        if n: o['n'] = n
        if t.get('fee') in ('yes', 'no'): o['fee'] = t['fee'] == 'yes'
        u = t.get('surface')
        if u in ('asphalt', 'paved', 'concrete', 'paving_stones', 'grass_paver'): o['s'] = 'hard'
        elif u in ('gravel', 'unpaved', 'ground', 'dirt', 'compacted', 'fine_gravel', 'grass', 'earth'): o['s'] = 'soft'
        nm = t.get('name')
        if nm and not nm.lower().startswith(('parking', 'aparcamiento', 'aparkalek')) and len(nm) < 40: o['name'] = nm
        if t.get('capacity:disabled', '').isdigit() and t['capacity:disabled'] != '0': o['dis'] = int(t['capacity:disabled'])
        if len(near) >= 3: o['more'] = len(near)
        o['osm'] = f'{k[0]}/{k[1]}'
        out[r['id']] = o
    json.dump(out, open(f'{ROOT}/data/aparca.json', 'w'), ensure_ascii=False, separators=(',', ':'))
    for i, o in out.items(): print(i, o)
    print(len(out), 'rutas,', sum(1 for o in out.values() if o), 'con aparcamiento')


if __name__ == '__main__': main(sys.argv[1:])
