#!/usr/bin/env python3
"""Builds the website from data/ and web/ into a folder ready to publish.

  python3 tools/build.py --check                 only validate data/ (fast; run before every commit)
  python3 tools/build.py --out dist --hd ../assets/hd     full site, one page per route and per district
  python3 tools/build.py --out preview --preview  single-page build (#addresses), as used in the Claude preview

Standard library only, so it runs the same on a laptop and in GitHub Actions.
"""
import argparse, glob, hashlib, html, json, math, os, re, shutil, sys
from datetime import date

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
SITE_URL = 'https://euskadioinez.com'
PROV = {'bi': 'Bizkaia', 'gi': 'Gipuzkoa', 'ar': 'Araba'}
ICONS = {'peak', 'coast', 'falls', 'forest'}
TAGS = {'summit', 'coast', 'family'}
TYPES = {'loop', 'oab', 'line'}
LEVELS = {'oficial', 'calculada', 'recorrida'}
LANGS = ('es', 'eu', 'en')
# what the page keeps in memory for every route (tracks, photos and Wikiloc go to their own files)
LIGHT = ['id', 'of', 'lab', 'r', 'name', 'ic', 'tags', 'type', 'top', 'll', 'start', 'gq', 'months', 'lead', 'note', 'refs', 'src',
         'km', 'gain', 'time', 'diff', 'status', 'od']


def load():
    com = json.load(open(f'{ROOT}/data/comarcas.json', encoding='utf-8'))
    mapa = json.load(open(f'{ROOT}/data/mapa.json', encoding='utf-8'))
    routes = []
    for f in sorted(glob.glob(f'{ROOT}/data/rutas/*.json')):
        try:
            r = json.load(open(f, encoding='utf-8'))
        except json.JSONDecodeError as e:
            raise SystemExit(f'ERROR {os.path.basename(f)}: JSON no válido: {e}')
        r['_file'] = os.path.basename(f)
        routes.append(r)
    return com, mapa, routes


def flights(out, hd):
    """Routes with a flight: web/vuelo/<id>.json says where the names go; the films live next to the aerial photos (assets/vuelo)."""
    reg, base = json.load(open(f'{ROOT}/data/vuelos.json', encoding='utf-8')) if os.path.exists(f'{ROOT}/data/vuelos.json') else {}, (SITE or {}).get('vuelos')
    wait, res, src = [], {}, os.path.join(os.path.dirname(os.path.abspath(hd)), 'vuelo') if hd else ''
    for f in sorted(glob.glob(f'{out}/vuelo/*.json')):
        i = os.path.basename(f)[:-5]
        j = json.load(open(f, encoding='utf-8'))
        e = {'t': round(j['n'] / j['fps']), 'd': j.get('date', '2027-01-01')}
        if base and i in reg:
            # the film is in its own house (data/sitio.json, "vuelos"); data/vuelos.json keeps its weight and version
            res[i] = {**e, **reg[i], 'r': 1}
            continue
        for side in 'hv':
            e[side] = {}
            for x in ('av1', 'h264'):
                p = f'{src}/{i}-{side}.{x}.mp4'
                if os.path.exists(p):
                    shutil.copy(p, f'{out}/vuelo/')
                    e[side][x] = os.path.getsize(p)
        if all(e[s].get('h264') and os.path.exists(f'{out}/vuelo/{i}-{s}.jpg') and os.path.exists(f'{out}/vuelo/{i}-{s}0.jpg') for s in 'hv'):
            res[i] = e
        else:
            # names without a film yet: they wait in web/vuelo and do not travel
            os.remove(f); wait.append(i)
    if wait:
        print(f'vuelos sin vídeo todavía: {len(wait)}')
    return res


def summits(out, hd, preview):
    """Views from the tops (assets/cima, painted by tools/vuelos/cima.py): only the complete ones travel. In the preview, just one."""
    src, res = os.path.join(os.path.dirname(os.path.abspath(hd)), 'cima') if hd else '', {}
    for f in sorted(glob.glob(f'{src}/*.json')) if src else []:
        i = os.path.basename(f)[:-5]
        big, med, rest = [f'{i}-{t}.webp' for t in range(4)], [f'{i}-{t}m.webp' for t in range(4)], [f'{i}-s.webp', f'{i}-p.webp', f'{i}.json']
        if not all(os.path.exists(f'{src}/{x}') for x in big + med + rest):
            print('vista incompleta:', i); continue
        if preview and i != 'pagasarri':
            continue
        os.makedirs(f'{out}/cima', exist_ok=True)
        h, size = hashlib.sha1(), lambda l: sum(os.path.getsize(f'{src}/{x}') for x in l)
        if preview:   # little room there: the light set for everyone
            big = []
        for x in big + med + rest:
            shutil.copy(f'{src}/{x}', f'{out}/cima/'); h.update(open(f'{src}/{x}', 'rb').read())
        res[i] = {'k': h.hexdigest()[:8], 'b': size(big or med), 'm': size(med), **({} if big else {'o': 1})}
    return res


def validate(com, routes, hd=None):
    errs, warns = [], []
    ck = {c['k'] for c in com}
    ids = {}
    for r in routes:
        f = r['_file']; rid = r.get('id')
        E = lambda m: errs.append(f'{f}: {m}')
        W = lambda m: warns.append(f'{f}: {m}')
        if not rid or not re.fullmatch(r'[a-z0-9]+(-[a-z0-9]+)*', rid):
            E('"id" vacío o con caracteres no permitidos (solo a-z, 0-9 y guiones)'); continue
        if f != rid + '.json':
            E(f'el archivo debería llamarse {rid}.json')
        if rid in ids:
            E(f'id repetido (también en {ids[rid]})')
        ids[rid] = f
    by = {r['id']: r for r in routes if r.get('id')}
    for r in routes:
        f = r['_file']; rid = r.get('id')
        if not rid: continue
        E = lambda m: errs.append(f'{f}: {m}')
        W = lambda m: warns.append(f'{f}: {m}')
        var = bool(r.get('of'))
        if var:
            p = by.get(r['of'])
            if not p: E(f'"of" apunta a una ruta que no existe: {r["of"]}')
            elif p.get('of'): E('una variante no puede colgar de otra variante')
            if not isinstance(r.get('lab'), dict) or any(not r['lab'].get(l) for l in LANGS): E('las variantes necesitan "lab" en es, eu y en')
        else:
            if not r.get('name'): E('falta "name"')
            ll = r.get('ll')
            if not (isinstance(ll, list) and len(ll) == 2): E('falta "ll" [lat, lon] de la cima o punto principal')
        if r.get('r') not in ck: E(f'comarca "{r.get("r")}" no existe en data/comarcas.json')
        if r.get('ic') not in ICONS: E(f'"ic" debe ser uno de {sorted(ICONS)}')
        if not set(r.get('tags', [])) <= TAGS: E(f'"tags" solo admite {sorted(TAGS)}')
        if r.get('type') not in TYPES: E(f'"type" debe ser uno de {sorted(TYPES)}')
        m = r.get('months')
        if not (isinstance(m, list) and len(m) == 12 and all(x in (0, 1, 2) for x in m)): E('"months" necesita 12 valores 0, 1 o 2')
        if not r.get('start'): E('falta "start" (punto de salida)')
        lead = r.get('lead') or {}
        for l in LANGS:
            if not lead.get(l): E(f'falta el texto "lead" en {l}')
        if r.get('note'):
            for l in LANGS:
                if not r['note'].get(l): E(f'"note" sin texto en {l}')
        for k in ('km', 'gain'):
            if not isinstance(r.get(k), (int, float)) or r[k] < 0: E(f'"{k}" no es un número válido')
        if r.get('diff') not in (1, 2, 3): E('"diff" debe ser 1, 2 o 3')
        if not r.get('time'): E('falta "time"')
        t = r.get('track') or []
        if len(t) < 2: E('falta el trazado ("track")')
        else:
            bad = [p for p in t if not (isinstance(p, list) and len(p) == 3 and -3.7 < p[0] < -1.5 and 42.3 < p[1] < 43.6)]
            if bad: E(f'{len(bad)} puntos del trazado fuera de Euskadi o mal formados, p. ej. {bad[0]}')
            elif r.get('type') in ('loop', 'oab'):
                gap = ((t[0][0] - t[-1][0]) * 81400) ** 2 + ((t[0][1] - t[-1][1]) * 111000) ** 2
                if gap > 300 ** 2: W('es circular o ida y vuelta, pero el trazado no termina donde empieza')
            # what the page says has to be what the drawn line measures
            if not bad and isinstance(r.get('km'), (int, float)) and r['km']:
                real = sum(math.hypot((q[0] - p[0]) * 111.32 * math.cos(math.radians(p[1])), (q[1] - p[1]) * 110.57) for p, q in zip(t, t[1:]))
                if abs(real - r['km']) / r['km'] > .2 and not r.get('input'): E(f'la ficha dice {r["km"]} km, pero el trazado mide {real:.1f} km')
        d = r.get('drv')
        if d is None: W('sin tiempos en coche ("drv")')
        elif not (isinstance(d, list) and len(d) == 3 and all(isinstance(x, int) for x in d)): E('"drv" necesita 3 minutos: [Bilbao, Donostia, Vitoria]')
        s = r.get('status') or {}
        if s.get('level') not in LEVELS: E(f'"status.level" debe ser uno de {sorted(LEVELS)}')
        if s.get('level') == 'recorrida' and not re.fullmatch(r'\d{4}-\d{2}-\d{2}', str(s.get('date', ''))): E('una ruta "recorrida" necesita "status.date" (AAAA-MM-DD)')
        for p in r.get('photos', []):
            if not os.path.exists(f'{ROOT}/web/ph/{p.get("f")}'): E(f'foto que no está en web/ph: {p.get("f")}')
            if not p.get('art') or not p.get('lic') or not p.get('page'): E(f'foto {p.get("f")} sin autor, licencia o enlace')
        if not var and not r.get('photos'): W('sin fotos')
        if hd is not None:
            pk = r.get('of') or rid
            pack = hd.get('pack', {}).get(pk)
            if not pack: W('sin ortofoto de detalle (se verá solo el relieve general)')
    return errs, warns


def light(r):
    return {k: r[k] for k in LIGHT if k in r}


def esc(s):
    return html.escape(str(s), quote=True)


def head(title, desc, url, img, extra=''):
    return (f'<title>{esc(title)}</title>\n<meta name="description" content="{esc(desc)}">\n'
            f'<link rel="canonical" href="{url}">\n<meta property="og:type" content="website">\n<meta property="og:site_name" content="Euskadi oinez">\n'
            f'<meta property="og:title" content="{esc(title)}">\n<meta property="og:description" content="{esc(desc)}">\n<meta property="og:url" content="{url}">\n'
            + (f'<meta property="og:image" content="{img}">\n<meta name="twitter:card" content="summary_large_image">\n' if img else '')
            + '<link rel="icon" href="icon.svg" type="image/svg+xml">\n<link rel="apple-touch-icon" href="icon-180.png">\n<link rel="manifest" href="manifest.webmanifest">\n'
            + extra)


def site_config():
    """data/sitio.json: settings for the whole site. cloudflare_analytics is the public token of Cloudflare Web Analytics."""
    p = os.path.join(ROOT, 'data', 'sitio.json')
    cfg = json.load(open(p, encoding='utf-8')) if os.path.exists(p) else {}
    tok = (cfg.get('cloudflare_analytics') or '').strip()
    if tok and not re.fullmatch(r'[0-9a-f]{32}', tok):
        sys.exit('data/sitio.json: cloudflare_analytics debe ser un token de 32 caracteres hexadecimales')
    vu = (cfg.get('vuelos') or '').strip()
    if vu and not re.fullmatch(r'https://[\w.-]+/([\w-]+/)*', vu):
        sys.exit('data/sitio.json: vuelos debe ser una dirección https que acabe en /')
    rs = (cfg.get('vuelos_reserva') or '').strip()   # the same films somewhere else, for when the first place does not answer
    if rs and not re.fullmatch(r'https://[\w.-]+/([\w-]+/)*', rs):
        sys.exit('data/sitio.json: vuelos_reserva debe ser una dirección https que acabe en /')
    av = (cfg.get('avisos') or '').strip()   # Euskalmet's warnings, left there every half hour by .github/workflows/avisos.yml
    if av and not re.fullmatch(r'https://[\w./-]+\.json', av):
        sys.exit('data/sitio.json: avisos debe ser la dirección https de un .json')
    vo = cfg.get('votos') or None   # {"url": "https://votos.euskadioinez.com/"}: without it nobody can vote
    if vo and not (re.fullmatch(r'https://[\w.-]+/', vo.get('url', ''))):
        sys.exit('data/sitio.json: votos necesita "url" (https, acabada en /)')
    return {'cloudflare_analytics': tok, 'vuelos': vu, 'reserva': rs, 'avisos': av, 'votos': vo}


def alert_zones(url, preview):
    """Which of Euskalmet's warning areas each route is in (tools/avisos_zonas.json). The preview cannot reach them and shows an example"""
    z = json.load(open(f'{ROOT}/tools/avisos_zonas.json', encoding='utf-8')); k = list(z['zonas'])
    return {'u': '' if preview else url, 'Z': z['zonas'], 'R': {r: ''.join(str(k.index(x)) for x in v) for r, v in z['rutas'].items()}}


SITE = None


def stats_tag():
    tok = SITE['cloudflare_analytics'] if SITE else ''
    return (f'<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon=\'{{"token":"{tok}","spa":true}}\'></script>\n'
            if tok else '')


def stamp(out, preview):
    """Every text file carries the build's fingerprint (__V__), so a visitor never mixes two versions of the site."""
    h = hashlib.sha1()
    for f in ['app.js', 'content.js', 'map.js', 'xp.js', 'malla.js', 'vuelo.js', 'cima.js', 'mas.js', 'stage.js', 'mt.json', 'app.css', 'data.js', 'routes.json', 'wl.json', 'ph/index.json', 'sw.js']:
        h.update(open(f'{out}/{f}', 'rb').read())
    v = h.hexdigest()[:10]
    for f in ['app.js', 'mas.js', 'map.js', 'vuelo.js', 'stage.js', 'sw.js']:
        t = open(f'{out}/{f}', encoding='utf-8').read()
        write(f'{out}/{f}', t.replace('?v=__V__', '') if preview else t.replace('__V__', v))
    return v


PREVIEW_JS = r"""(()=>{const I=__I__,P={},N={avif:'image/avif',json:'application/json'};
const load=n=>P[n]??=fetch('mtp/'+n+(n[0]==='j'?'.bin':'.avif')).then(r=>r.arrayBuffer()),C={};
const get=u=>C[u]??=(async()=>{const e=I[u.slice(3)];if(!e)throw 0;const b=await load(e[0]);return new Blob([b.slice(e[1],e[1]+e[2])],{type:N[u.split('.').pop()]})})();
const url=u=>get(u).then(b=>b.u??=URL.createObjectURL(b)),mt=u=>{u=String(u).split('?')[0];const i=u.lastIndexOf('/mt/');return u.startsWith('mt/')?u:i>=0?u.slice(i+1):null};
const f0=window.fetch;window.fetch=(u,o)=>{const m=typeof u==='string'&&mt(u);return m?get(m).then(b=>new Response(b)):f0(u,o)};
const D=Object.getOwnPropertyDescriptor(HTMLImageElement.prototype,'src'),dec=HTMLImageElement.prototype.decode;
Object.defineProperty(HTMLImageElement.prototype,'src',{...D,set(v){const m=mt(v);if(!m){D.set.call(this,v);return}this._m=m;this._p=url(m).then(b=>{if(this._m===m)D.set.call(this,b)})}});
HTMLImageElement.prototype.decode=function(){return (this._p||Promise.resolve()).then(()=>dec.call(this))};
addEventListener('error',e=>{const t=e.target,m=t instanceof HTMLImageElement&&!t._r&&mt(t.getAttribute('src')||'');if(m){t._r=1;e.stopImmediatePropagation();t.src=m}},true)})();"""


def pack_preview(out):
    """The preview has a file limit: the portraits travel in a few packs and a small script hands them out."""
    ids = sorted(json.load(open(f'{out}/mt.json')))
    idx = {}; os.makedirs(f'{out}/mtp')
    for ext, per in (('c.avif', 95), ('s.avif', 95), ('json', 95), ('avif', 8), ('t.avif', 12)):
        for n in range(0, len(ids), per):
            name = f'{ext.replace(".", "")}{n // per}'; o = 0
            with open(f'{out}/mtp/{name}' + ('.bin' if ext == 'json' else '.avif'), 'wb') as f:
                for i in ids[n:n + per]:
                    b = open(f'{out}/mt/{i}.{ext}', 'rb').read(); f.write(b); idx[f'{i}.{ext}'] = [name, o, len(b)]; o += len(b)
    shutil.rmtree(f'{out}/mt'); shutil.rmtree(f'{out}/og', ignore_errors=True)
    return PREVIEW_JS.replace('__I__', json.dumps(idx, separators=(',', ':')))


def page(tpl, headhtml, body, paths):
    headhtml = headhtml + (stats_tag() if paths else '')
    out = tpl.replace('<!--HEAD-->', headhtml).replace('<!--LIST-->', body)
    out = out.replace('<!--HTMLATTR-->', ' data-paths="1"' if paths else '')
    if paths:
        out = out.replace('<meta charset="utf-8">', '<meta charset="utf-8">\n<base href="/">', 1)
    return out


def write(path, text):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, 'w', encoding='utf-8') as f:
        f.write(text)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--out')
    ap.add_argument('--hd', help='carpeta hd/ con las ortofotos de detalle (rama assets)')
    ap.add_argument('--preview', action='store_true', help='una sola página con direcciones #, sin páginas por ruta')
    ap.add_argument('--check', action='store_true')
    ap.add_argument('--strict', action='store_true', help='los avisos también paran la construcción')
    a = ap.parse_args()
    global SITE
    SITE = site_config()

    com, mapa, routes = load()
    drafts = [r['id'] for r in routes if r.get('input') and not r.get('track')]
    for d in drafts: print('aviso', d + '.json: borrador sin preparar (falta el trazado), no se publica todavía')
    routes = [r for r in routes if r.get('id') not in drafts]
    hdidx = json.load(open(f'{a.hd}/index.json')) if a.hd else None
    errs, warns = validate(com, routes, hdidx)
    for w in warns: print('aviso', w)
    for e in errs: print('ERROR', e)
    print(f'{len(routes)} rutas, {len(errs)} errores, {len(warns)} avisos')
    if errs or (a.strict and warns):
        sys.exit(1)
    if a.check or not a.out:
        return

    out = a.out
    if os.path.exists(out):
        shutil.rmtree(out)
    shutil.copytree(f'{ROOT}/web', out, ignore=shutil.ignore_patterns('index.html', '.*'))
    shutil.copy(f'{ROOT}/data/cerca.json', f'{out}/cerca.json')
    shutil.copy(f'{ROOT}/data/opendata.json', f'{out}/opendata.json')
    if a.preview:
        SITE['vuelos'] = ''   # films from outside do not load there
        shutil.rmtree(f'{out}/ph/t', ignore_errors=True)   # the preview has a file limit; cards fall back to the full photos
    if a.hd:
        shutil.copytree(a.hd, f'{out}/hd', ignore=shutil.ignore_patterns('src', '.*', 'g_?_?.jpg'))
    else:
        os.makedirs(f'{out}/hd', exist_ok=True)
        write(f'{out}/hd/index.json', '{}')
        print('aviso: sin --hd, la web no tendrá ortofotos de detalle')

    main_routes = [r for r in routes if not r.get('of')]
    order = {c['k']: i for i, c in enumerate(com)}
    routes.sort(key=lambda r: (order[r['r']], r.get('of') or '', r['id']))
    fly = flights(out, a.hd)
    data = dict(FLY=fly, CIMA=summits(out, a.hd, a.preview), FLYB='vuelo/', FLYR=SITE['vuelos'], **({'FLYS': SITE['reserva']} if SITE['vuelos'] and SITE['reserva'] else {}), COM=com, H=[light(r) for r in routes], DRV={r['id']: r['drv'] for r in routes if r.get('drv')},
                WAY={r['id']: r['way'] for r in routes if r.get('way')}, MAP=mapa, BUILT=date.today().isoformat(), STATS=bool(SITE['cloudflare_analytics']),
                PARK={k: v for k, v in json.load(open(f'{ROOT}/data/aparca.json', encoding='utf-8')).items() if any(r['id'] == k for r in routes)},
                PARKN=json.load(open(f'{ROOT}/data/aparca_notas.json', encoding='utf-8')), **({'VOTOS': SITE['votos']} if SITE['votos'] and not a.preview else {}),
                **({'AV': alert_zones(SITE['avisos'], a.preview)} if SITE['avisos'] else {}))
    write(f'{out}/data.js', 'window.EO=' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';\n')
    write(f'{out}/routes.json', json.dumps({r['id']: r['track'] for r in routes}, separators=(',', ':')))
    write(f'{out}/wl.json', json.dumps({r['id']: r['wikiloc'] for r in routes if r.get('wikiloc')}, ensure_ascii=False, separators=(',', ':')))
    write(f'{out}/ph/index.json', json.dumps({r['id']: r['photos'] for r in routes if r.get('photos')}, ensure_ascii=False, separators=(',', ':')))

    tpl = open(f'{ROOT}/web/index.html', encoding='utf-8').read()
    v = stamp(out, a.preview)
    tpl = tpl.replace('?v=__V__', '' if a.preview else '?v=' + v)
    if a.preview:
        os.remove(f'{out}/sw.js')
    write(f'{out}/manifest.webmanifest', json.dumps(dict(name='Euskadi oinez', short_name='Euskadi oinez', description='Rutas de un día por Euskadi, con mapa y GPS',
          start_url='./', scope='./', display='standalone', background_color='#1a4a7c', theme_color='#1a4a7c', lang='es',
          icons=[dict(src=f'icon-{n}.png', sizes=f'{n}x{n}', type='image/png', purpose='any maskable') for n in (192, 512)]), ensure_ascii=False))
    home_title = 'Euskadi oinez · Rutas de senderismo de un día por Euskadi'
    home_desc = f'{len(main_routes)} rutas de un día por los montes y la costa de Bizkaia, Gipuzkoa y Araba, en un mapa 3D: trazado, perfil, mejor época y GPX.'
    byk = {c['k']: c for c in com}
    if a.preview:
        h = head(home_title, home_desc, SITE_URL + '/', None,
                 '<meta name="claude:search" content="Interactive 3D relief map of the Basque Country with day hikes grouped by district, alternative ascents, profiles, best months and GPX downloads.">\n')
        write(f'{out}/index.html', page(tpl, h + '<script>' + pack_preview(out) + '</script>\n', '', False))
        print('vista previa en', out)
        return

    def photo_url(r):
        i = r.get('of') or r['id']
        if os.path.exists(f'{ROOT}/web/og/{i}.jpg'): return f'{SITE_URL}/og/{i}.jpg'
        ph = r.get('photos') or (next((x for x in routes if x['id'] == r.get('of')), {}) or {}).get('photos') or []
        return f'{SITE_URL}/ph/{ph[0]["f"]}' if ph else None

    def link(path, text):
        return f'<a href="/{path}">{esc(text)}</a>'

    # home
    lst = ''.join(f'<li>{link("comarcas/" + c["k"] + "/", c["n"]["es"])} ({PROV[c["p"]]}): '
                  + ', '.join(link('rutas/' + r['id'] + '/', r['name']) for r in main_routes if r['r'] == c['k']) + '</li>' for c in com)
    body = f'<section class="intro"><p class="kick">Bizkaia · Gipuzkoa · Araba</p><h1>Rutas de un día por los montes y la costa de Euskadi</h1><p class="dek">{esc(home_desc)}</p><ul class="seo">{lst}</ul></section>'
    big = next((photo_url(r) for r in main_routes if r['id'] == 'txindoki'), None) or photo_url(main_routes[0])
    write(f'{out}/index.html', page(tpl, head(home_title, home_desc, SITE_URL + '/', big), body, True))
    write(f'{out}/404.html', page(tpl, head('Euskadi oinez', home_desc, SITE_URL + '/', None, '<meta name="robots" content="noindex">\n'), '', True))
    urls = ['/']
    # districts
    for c in com:
        rs = [r for r in main_routes if r['r'] == c['k']]
        t = f'{c["n"]["es"]}: rutas de senderismo · Euskadi oinez'
        d = f'{c["d"]["es"]} {len(rs)} rutas de un día en {c["n"]["es"]} ({PROV[c["p"]]}).'
        body = (f'<section class="intro"><p class="kick">{PROV[c["p"]]}</p><h1>{esc(c["n"]["es"])}</h1><p class="dek">{esc(c["d"]["es"])}</p><ul class="seo">'
                + ''.join(f'<li>{link("rutas/" + r["id"] + "/", r["name"])}: {r["km"]} km, +{r["gain"]} m, {esc(r["time"])}</li>' for r in rs) + '</ul></section>')
        img = next((photo_url(r) for r in rs if photo_url(r)), None)
        write(f'{out}/comarcas/{c["k"]}/index.html', page(tpl, head(t, d, f'{SITE_URL}/comarcas/{c["k"]}/', img), body, True))
        urls.append(f'/comarcas/{c["k"]}/')
    # routes
    DIFF = {1: 'fácil', 2: 'moderada', 3: 'difícil'}
    for r in routes:
        p = next((x for x in routes if x['id'] == r.get('of')), None) if r.get('of') else None
        name = r.get('name') or p['name']
        full = name + (' · ' + r['lab']['es'] if r.get('lab') else '')
        c = byk[r['r']]
        t = f'{full}: ruta de senderismo en {c["n"]["es"]} · Euskadi oinez'
        d = f'{r["lead"]["es"]} {r["km"]} km, +{r["gain"]} m, {r["time"].replace("≈ ", "")}, dificultad {DIFF[r["diff"]]}. Salida: {r["start"]}.'
        ld = {'@context': 'https://schema.org', '@type': 'TouristAttraction', 'name': full, 'description': r['lead']['es'],
              'url': f'{SITE_URL}/rutas/{r["id"]}/', 'geo': {'@type': 'GeoCoordinates', 'latitude': (r.get('ll') or p['ll'])[0], 'longitude': (r.get('ll') or p['ll'])[1]},
              'isAccessibleForFree': True, 'touristType': 'Senderismo'}
        img = photo_url(r)
        if img: ld['image'] = img
        if r['id'] in fly:
            f = fly[r['id']]
            vb = SITE['vuelos'] if f.get('r') else f'{SITE_URL}/vuelo/'
            ld['subjectOf'] = {'@type': 'VideoObject', 'name': f'Vuelo por la ruta de {full}', 'description': f'La ruta de {full} vista desde el aire, sobre la malla 3D de geoEuskadi.',
                               'thumbnailUrl': f'{vb}{r["id"]}-h.jpg', 'contentUrl': f'{vb}{r["id"]}-h.h264.mp4', 'uploadDate': f['d'], 'duration': f'PT{f["t"]}S'}
        extra = '<script type="application/ld+json">' + json.dumps(ld, ensure_ascii=False).replace('</', '<\\/') + '</script>\n'
        body = (f'<article class="intro"><p class="kick">{link("comarcas/" + c["k"] + "/", c["n"]["es"])} · {PROV[c["p"]]}</p><h1>{esc(full)}</h1>'
                f'<p class="lead">{esc(r["lead"]["es"])}</p><ul class="seo"><li>Distancia: {r["km"]} km</li><li>Desnivel: +{r["gain"]} m</li><li>Tiempo: {esc(r["time"])}</li>'
                f'<li>Dificultad: {DIFF[r["diff"]]}</li><li>Salida: {esc(r["start"])}</li></ul></article>')
        write(f'{out}/rutas/{r["id"]}/index.html', page(tpl, head(t, d, f'{SITE_URL}/rutas/{r["id"]}/', img, extra), body, True))
        urls.append(f'/rutas/{r["id"]}/')
    for k, t, d in [('rutas', 'Todas las rutas de senderismo por Euskadi', f'Las {len(main_routes)} rutas de un día por Bizkaia, Gipuzkoa y Araba, con distancia, subida, tiempo y dificultad.'),
                    ('mapa', 'Mapa 3D de rutas por Euskadi', 'Todas las rutas sobre el relieve de Euskadi en 3D.'),
                    ('bocineros', 'Los montes bocineros de Bizkaia: las cinco rutas', 'Gorbeia, Oiz, Sollube, Ganekogorta y Kolitza: las cinco cimas desde las que se llamaba a las Juntas Generales, con su ruta, su perfil y su GPX.'),
                    ('guia', 'Antes de salir: consejos para el monte en Euskadi', 'Tiempo, seguridad, ganado, caza, transporte público y qué llevar para andar por el monte en Euskadi.'),
                    ('recomienda', 'Recomienda una ruta · Euskadi oinez', 'Envíanos una ruta de un día por Euskadi que hayas recorrido y comprobado.'),
                    ('legal', 'Aviso legal y privacidad · Euskadi oinez', 'Información orientativa, responsabilidad en el monte y qué datos se tratan al usar Euskadi oinez.')]:
        write(f'{out}/{k}/index.html', page(tpl, head(t, d, f'{SITE_URL}/{k}/', None), f'<section class="intro"><h1>{esc(t)}</h1><p class="dek">{esc(d)}</p></section>', True))
        urls.append(f'/{k}/')
    write(f'{out}/comarcas/index.html', page(tpl, head('Rutas por comarca · Euskadi oinez', 'Las 21 comarcas de Bizkaia, Gipuzkoa y Araba con sus rutas de un día.', f'{SITE_URL}/comarcas/', None),
          f'<section class="intro"><h1>Rutas por comarca</h1><ul class="seo">{lst}</ul></section>', True))
    urls.append('/comarcas/')
    write(f'{out}/guardadas/index.html', page(tpl, head('Guardadas · Euskadi oinez', home_desc, f'{SITE_URL}/guardadas/', None, '<meta name="robots" content="noindex">\n'), '', True))
    today = date.today().isoformat()
    write(f'{out}/sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
          + ''.join(f'<url><loc>{SITE_URL}{u}</loc><lastmod>{today}</lastmod></url>\n' for u in urls) + '</urlset>\n')
    write(f'{out}/robots.txt', f'User-agent: *\nAllow: /\nSitemap: {SITE_URL}/sitemap.xml\n')
    write(f'{out}/.nojekyll', '')
    n = sum(len(fs) for _, _, fs in os.walk(out))
    print(f'web en {out}: {len(urls)} páginas, {n} archivos')


if __name__ == '__main__':
    main()
