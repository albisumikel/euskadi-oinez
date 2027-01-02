#!/usr/bin/env python3
"""Prepares new or changed routes: everything a route needs except the words.

A route is "pending" when its file in data/rutas/ has an "input" block and either has no "track" yet,
has "input.rebuild": true, or has "input.photos_pick" to apply. For each one:

  1. trazado: your GPX (input.gpx) or BRouter on hiking paths through input.waypoints
  2. relieve: IGN MDT05 elevation along the line -> km, desnivel, tiempo, dificultad, cota de la cima
  3. señalización: share of the line on OSM hiking relations (GR/PR/SL) -> status oficial / calculada
  4. tiempos en coche desde Bilbao, Donostia y Vitoria (OSRM)
  5. ortofoto y relieve de detalle (IGN PNOA + MDT) -> hd/p_<id>.jpg, hd/p_<id>_h.png, hd/index.json
  6. fotos: Commons candidates near the summit go to input.photo_candidates; once you list the ones you
     want in input.photos_pick (numbers), the next run downloads them into web/ph/

Needs internet access (it runs in GitHub Actions) and: pip install numpy opencv-python-headless tifffile pillow

  python3 tools/nueva_ruta.py --hd ../assets/hd            all pending routes
  python3 tools/nueva_ruta.py --hd ../assets/hd --only kripan
"""
import argparse, concurrent.futures as cf, glob, io, json, math, os, re, sys, time, urllib.parse, urllib.request
import xml.etree.ElementTree as ET

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
from eo import geo, jsonfmt  # noqa: E402

UA = 'EuskadiOinez/1.0 (https://euskadioinez.com; rutas@euskadioinez.com)'
CITIES = [(43.2627, -2.9349), (43.3183, -1.9812), (42.8467, -2.6726)]   # Bilbao, Donostia, Vitoria
REPORT = []


def say(*a):
    s = ' '.join(str(x) for x in a); print(s, flush=True); REPORT.append(s)


def get(url, data=None, tries=4, timeout=90):
    last = None
    for i in range(tries):
        try:
            req = urllib.request.Request(url, data=data, headers={'User-Agent': UA})
            with urllib.request.urlopen(req, timeout=timeout) as r:
                return r.read()
        except Exception as e:  # network hiccups, 429/502 from the free services
            last = e; time.sleep(3 * (i + 1))
    raise RuntimeError(f'{url[:120]}: {last}')


def getj(url, data=None):
    return json.loads(get(url, data))


# ---------------------------------------------------------------- 1. line
def read_gpx(path):
    t = ET.parse(path).getroot(); ns = {'g': t.tag.split('}')[0][1:]} if t.tag.startswith('{') else {}
    q = './/g:trkpt' if ns else './/trkpt'
    pts = [[float(p.get('lon')), float(p.get('lat'))] for p in t.findall(q, ns)]
    if len(pts) < 2:
        q = './/g:rtept' if ns else './/rtept'
        pts = [[float(p.get('lon')), float(p.get('lat'))] for p in t.findall(q, ns)]
    if len(pts) < 2: raise RuntimeError(f'{path}: no track points')
    return pts


def brouter(wps):
    ll = '|'.join(f'{lon},{lat}' for lat, lon in wps)
    j = getj('https://brouter.de/brouter?' + urllib.parse.urlencode(dict(lonlats=ll, profile='hiking-mountain', alternativeidx=0, format='geojson')))
    return [[p[0], p[1]] for p in j['features'][0]['geometry']['coordinates']]


def line_for(r):
    inp = r['input']
    if inp.get('gpx'):
        return read_gpx(os.path.join(ROOT, inp['gpx'])), 'gpx'
    w = [tuple(x) for x in inp['waypoints']]
    if len(w) < 2: raise RuntimeError('input.waypoints needs at least 2 points [lat, lon]')
    if r['type'] == 'oab': seq = w + w[-2::-1]           # there and back the same way
    elif r['type'] == 'loop': seq = w + [w[0]]
    else: seq = w
    return brouter(seq), 'brouter'


def densify(c, step=15):
    out = []
    for a, b in zip(c[:-1], c[1:]):
        n = max(1, int(geo.dist_m(a, b) // step))
        for j in range(n): out.append([a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n])
    out.append(list(c[-1]))
    return out


# ---------------------------------------------------------------- IGN
def wcs(cov, s, w, n, e):
    q = ('https://servicios.idee.es/wcs-inspire/mdt?SERVICE=WCS&VERSION=2.0.1&REQUEST=GetCoverage'
         f'&COVERAGEID={cov}&FORMAT=image/tiff&SUBSET=Lat({s:.5f},{n:.5f})&SUBSET=Long({w:.5f},{e:.5f})')
    return get(q, timeout=180)


def wmts_tile(z, x, y):
    u = ('https://www.ign.es/wmts/pnoa-ma?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=OI.OrthoimageCoverage&STYLE=default'
         f'&FORMAT=image/jpeg&TILEMATRIXSET=GoogleMapsCompatible&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}')
    return get(u)


def mosaic(z, x0, x1, y0, y1):
    import numpy as np, cv2
    W, H = (x1 - x0 + 1) * 256, (y1 - y0 + 1) * 256
    img = np.zeros((H, W, 3), np.uint8); jobs = [(x, y) for y in range(y0, y1 + 1) for x in range(x0, x1 + 1)]
    with cf.ThreadPoolExecutor(6) as ex:
        for (x, y), b in zip(jobs, ex.map(lambda t: wmts_tile(z, *t), jobs)):
            t = cv2.imdecode(np.frombuffer(b, np.uint8), cv2.IMREAD_COLOR)
            if t is None: raise RuntimeError(f'tile {z}/{x}/{y} unreadable')
            img[(y - y0) * 256:(y - y0 + 1) * 256, (x - x0) * 256:(x - x0 + 1) * 256] = t[:256, :256]
    return img


# ---------------------------------------------------------------- 3. waymarks
def waymarked(c):
    lons = [p[0] for p in c]; lats = [p[1] for p in c]
    s, w, n, e = min(lats) - .01, min(lons) - .01, max(lats) + .01, max(lons) + .01
    q = f'[out:json][timeout:120];relation["route"="hiking"]({s},{w},{n},{e});out geom;'
    try:
        j = getj('https://overpass-api.de/api/interpreter', data=urllib.parse.urlencode({'data': q}).encode())
    except Exception as ex:
        say('   aviso: Overpass no respondió, la ruta queda como "calculada":', ex); return 0.0, []
    cell = {}; G = 0.0003  # ~25-30 m grid
    for rel in j.get('elements', []):
        lab = (rel.get('tags', {}).get('ref') or rel.get('tags', {}).get('name') or '')[:40]
        for m in rel.get('members', []):
            g = m.get('geometry') or []
            pts = [[p['lon'], p['lat']] for p in g]
            for p in densify(pts, 10) if len(pts) > 1 else []:
                cell.setdefault((round(p[0] / G), round(p[1] / G)), set()).add(lab)
    on = 0; refs = {}
    dc = densify(c, 15)
    for p in dc:
        k = (round(p[0] / G), round(p[1] / G)); hit = set()
        for dx in (-1, 0, 1):
            for dy in (-1, 0, 1):
                hit |= cell.get((k[0] + dx, k[1] + dy), set())
        if hit:
            on += 1
            for l in hit: refs[l] = refs.get(l, 0) + 1
    share = on / max(1, len(dc))
    top = [l for l, n in sorted(refs.items(), key=lambda x: -x[1]) if l and n > len(dc) * 0.15][:4]
    return round(share, 2), top


# ---------------------------------------------------------------- 4. driving
def drive(start):
    pts = CITIES + [start]
    u = 'https://router.project-osrm.org/table/v1/driving/' + ';'.join(f'{lon},{lat}' for lat, lon in pts) + '?sources=0;1;2&destinations=3&annotations=duration'
    j = getj(u)
    return [max(5, int(round(j['durations'][i][0] / 60 / 5) * 5)) for i in range(3)]


# ---------------------------------------------------------------- 6. photos
def commons_candidates(r, ll, n=16):
    A = 'https://commons.wikimedia.org/w/api.php?format=json&action=query'
    titles = []
    g = getj(A + f'&list=geosearch&gscoord={ll[0]}|{ll[1]}&gsradius=3000&gslimit=40&gsnamespace=6')
    titles += [x['title'] for x in g['query']['geosearch']]
    s = getj(A + '&list=search&srnamespace=6&srlimit=15&srsearch=' + urllib.parse.quote(r.get('name') or r['id']))
    titles += [x['title'] for x in s['query']['search'] if x['title'] not in titles]
    titles = [t for t in titles if re.search(r'\.jpe?g$', t, re.I)][:40]
    out = []
    for i in range(0, len(titles), 20):
        ii = getj(A + '&prop=imageinfo&iiprop=url|extmetadata|size&iiurlwidth=1280&titles=' + urllib.parse.quote('|'.join(titles[i:i + 20])))
        for p in ii['query']['pages'].values():
            if not p.get('imageinfo'): continue
            m = p['imageinfo'][0]; md = m.get('extmetadata', {})
            if m.get('width', 0) < 900: continue
            art = re.sub('<[^>]+>', '', md.get('Artist', {}).get('value', '')).strip()[:80] or 'Wikimedia Commons'
            out.append(dict(title=p['title'], thumb=m.get('thumburl'), page=m.get('descriptionurl'),
                            art=art, lic=md.get('LicenseShortName', {}).get('value', '')))
    out.sort(key=lambda c: titles.index(c['title']) if c['title'] in titles else 99)   # nearest first, as geosearch returned them
    return out[:n]


def fetch_photos(r, picks):
    import numpy as np, cv2
    cands = r['input'].get('photo_candidates') or []
    photos = r.get('photos') or []
    os.makedirs(f'{ROOT}/web/ph/t', exist_ok=True)
    for i in picks:
        c = cands[int(i)]
        if not c.get('lic') or not c.get('page'): say('   aviso: foto sin licencia, se salta:', c.get('title')); continue
        b = get(c['thumb'])
        im = cv2.imdecode(np.frombuffer(b, np.uint8), cv2.IMREAD_COLOR)
        if im.shape[1] > 1000: im = cv2.resize(im, (1000, round(im.shape[0] * 1000 / im.shape[1])), interpolation=cv2.INTER_AREA)
        f = f"{r['id']}_{len(photos)}.jpg"
        cv2.imwrite(f'{ROOT}/web/ph/{f}', im, [cv2.IMWRITE_JPEG_QUALITY, 82, cv2.IMWRITE_JPEG_PROGRESSIVE, 1])
        s = 480 / max(im.shape[:2]); t = cv2.resize(im, (round(im.shape[1] * s), round(im.shape[0] * s)), interpolation=cv2.INTER_AREA)
        cv2.imwrite(f'{ROOT}/web/ph/t/{f}', t, [cv2.IMWRITE_JPEG_QUALITY, 78, cv2.IMWRITE_JPEG_PROGRESSIVE, 1])
        alt = (r.get('name') or r['id']) + ' · ' + re.sub(r'\.jpe?g$', '', c['title'].replace('File:', ''), flags=re.I).replace('_', ' ')
        photos.append(dict(f=f, page=c['page'], art=c['art'], lic=c['lic'], alt=alt[:120]))
        say(f'   foto {f}: {c["title"]} ({c["lic"]}, {c["art"]})')
    return photos


# ---------------------------------------------------------------- one route
def prepare(path, hd, meta, skip_patch=False):
    import numpy as np, cv2
    from eo import patch
    r = json.load(open(path, encoding='utf-8')); rid = r['id']; inp = r['input']
    say(f'## {rid}')
    if not r.get('track') or inp.get('rebuild'):
        c, src = line_for(r)
        lats = [p[1] for p in c]; lons = [p[0] for p in c]
        bbox = (min(lats), min(lons), max(lats), max(lons))
        # detail areas: z16 around the line, z15 wider; the elevation for the numbers comes from the z16 one (MDT05)
        oT = patch.tile_range(bbox, 16, 700, 8, 14); wT = patch.tile_range(bbox, 15, 3000, 8, 16)
        dem_o = patch.read_dem(wcs('Elevacion4258_5', *patch.tile_bbox(*oT, 16)))
        dc = densify(c, 15)
        ele = [patch.dem_at(dem_o, p[0], p[1]) for p in dc]
        if sum(e is None for e in ele) > len(ele) * 0.02: raise RuntimeError('el relieve MDT05 no cubre el trazado')
        last = next(e for e in ele if e is not None)
        for i, e in enumerate(ele):
            if e is None: ele[i] = last
            last = ele[i]
        track = [[round(p[0], 5), round(p[1], 5), int(round(e))] for p, e in zip(dc, ele)]
        nums = geo.numbers(track, r['type'])
        top = max(track, key=lambda p: p[2])
        r.update(nums); r['top'] = geo.fmt_top(top[2])
        if not r.get('of') and not inp.get('keep_ll'): r['ll'] = [top[1], top[0]]
        r['track'] = geo.rdp(track, 4)
        say(f'   trazado ({src}): {nums["km"]} km, +{nums["gain"]} m, {nums["time"]}, dificultad {nums["diff"]}, cima {r["top"]}')
        # summit check: is the highest DEM point near the intended top much higher than the line?
        if r['type'] == 'oab' and inp.get('waypoints'):
            la, lo = inp['waypoints'][-1]
            near = [patch.dem_at(dem_o, lo + dx * 0.0004, la + dy * 0.0003) for dx in range(-4, 5) for dy in range(-4, 5)]
            near = [x for x in near if x is not None]
            if near and max(near) - top[2] > 25:
                say(f'   AVISO: cerca del objetivo hay un punto a {max(near):.0f} m y la ruta solo llega a {top[2]} m: revisa el último punto')
        share, refs = waymarked(track)
        st = r.get('status') or {}
        if src == 'gpx' and inp.get('official'):   # the line published by the body that waymarks the trail (see "od")
            r['status'] = dict(level='oficial', share=1.0)
        elif src == 'gpx' and inp.get('walked'):
            r['status'] = dict(level='recorrida', date=inp['walked'], share=share)
        elif st.get('level') != 'recorrida':
            r['status'] = dict(level='oficial' if share >= 0.7 else 'calculada', share=share)
        if refs: r['refs'] = list(dict.fromkeys((r.get('refs') or []) + refs))[:4]
        say(f'   señalización: {share:.0%} sobre senderos marcados {refs} -> {r["status"]["level"]}')
        try:
            r['drv'] = drive(track[0][1::-1])
            say(f'   en coche: Bilbao {r["drv"][0]} min, Donostia {r["drv"][1]} min, Vitoria {r["drv"][2]} min')
        except Exception as ex:
            say('   aviso: sin tiempos en coche (OSRM):', ex)
        if not skip_patch and not r.get('of'):
            pk = rid
            tex_o, hp_o, ent_o = patch.build(mosaic(16, oT[0], oT[1], oT[2], oT[3]), 16, oT[0], oT[2], dem_o, meta, band=False)
            dem_w = patch.read_dem(wcs('Elevacion4258_25', *patch.tile_bbox(*wT, 15)))
            tex_w, hp_w, ent_w = patch.build(mosaic(15, wT[0], wT[1], wT[2], wT[3]), 15, wT[0], wT[2], dem_w, meta, band=True)
            tj, tp = patch.stack([tex_o, tex_w]); hj, hpos = patch.stack([hp_o, hp_w])
            cv2.imwrite(f'{hd}/p_{pk}.jpg', tj, [cv2.IMWRITE_JPEG_QUALITY, 76, cv2.IMWRITE_JPEG_PROGRESSIVE, 1])
            cv2.imwrite(f'{hd}/p_{pk}_h.png', hj)
            idx = json.load(open(f'{hd}/index.json'))
            idx.setdefault('ortho', {})[pk] = ent_o; idx.setdefault('wide', {})[pk] = ent_w
            idx.setdefault('pack', {})[pk] = dict(o=dict(t=tp[0], h=hpos[0]), w=dict(t=tp[1], h=hpos[1]), hf=f'p_{pk}_h')
            json.dump(idx, open(f'{hd}/index.json', 'w'), separators=(',', ':'))
            say(f'   ortofoto de detalle: {tj.shape[1]}x{tj.shape[0]} px, {os.path.getsize(f"{hd}/p_{pk}.jpg") / 1e6:.1f} MB')
        inp['rebuild'] = False
    if not r.get('photos') and not inp.get('photo_candidates') and not r.get('of'):
        try:
            inp['photo_candidates'] = commons_candidates(r, r['ll'])
            say(f'   {len(inp["photo_candidates"])} fotos candidatas en Commons: elige las buenas en input.photos_pick (números desde 0)')
            for i, c in enumerate(inp['photo_candidates']): say(f'     {i}: {c["title"]} · {c["page"]}')
        except Exception as ex:
            say('   aviso: Commons no respondió:', ex)
    if inp.get('photos_pick'):
        r['photos'] = fetch_photos(r, inp.pop('photos_pick'))
    jsonfmt.write(path, r)


def pending(r):
    inp = r.get('input')
    return bool(inp) and (not r.get('track') or inp.get('rebuild') or inp.get('photos_pick') or (not r.get('photos') and not r.get('of') and 'photo_candidates' not in inp))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--hd', required=True)
    ap.add_argument('--only')
    ap.add_argument('--no-patch', action='store_true')
    ap.add_argument('--report')
    a = ap.parse_args()
    meta = json.load(open(f'{ROOT}/web/meta.json'))
    todo = []
    for f in sorted(glob.glob(f'{ROOT}/data/rutas/*.json')):
        r = json.load(open(f, encoding='utf-8'))
        if (a.only and r['id'] == a.only) or (not a.only and pending(r)): todo.append(f)
    say(f'{len(todo)} rutas pendientes')
    bad = 0
    for f in todo:
        try:
            prepare(f, a.hd, meta, a.no_patch)
        except Exception as ex:
            bad += 1; say(f'   ERROR: {ex}')
    if a.report:
        with open(a.report, 'a', encoding='utf-8') as fh: fh.write('\n'.join(REPORT) + '\n')
    sys.exit(1 if bad else 0)


if __name__ == '__main__':
    main()
