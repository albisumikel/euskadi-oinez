#!/usr/bin/env python3
"""python3 avisos.py salida.json: the official weather warnings of Euskalmet, from its API, in the short form that the web reads.
Runs every hour in GitHub (.github/workflows/avisos.yml) with two secrets: EUSKALMET_KEY (the private key, whole) and EUSKALMET_EMAIL.
{"t": when, "z": {zone: [[day, severity 1-3, cause, text es, text eu], ...]}}   only what is in force from today on.
If a zone cannot be read nothing is written: the web then says that it does not know, which is better than "no warnings"."""
import datetime as dt, json, os, re, sys, time, urllib.error, urllib.request
from zoneinfo import ZoneInfo
API, TZ = 'https://api.euskadi.eus', ZoneInfo('Europe/Madrid')
HERE = os.path.dirname(os.path.abspath(__file__))
SEV = {'YELLOW': 1, 'ORANGE': 2, 'RED': 3}
QUIET = {'NONE', 'GREEN', 'NO_RISK', ''}
LEVEL = ((3, r'alarma roj|aviso roj'), (2, r'alerta naranj|aviso naranj'), (1, r'aviso amarill'))   # each warning says its own level; the API only gives the zone's highest
OVER = re.compile(r'se da por finalizad|^-? ?fin de(l)? (aviso|alerta|alarma)', re.I)


def text(raw):
    """The API sends Latin-1 without saying so"""
    try: return raw.decode('utf-8')
    except UnicodeDecodeError: return raw.decode('cp1252', 'replace')


def clean(s): return re.sub(r'^-\s*', '', ' '.join(str(s or '').split()))


def token():
    import jwt
    k = os.environ['EUSKALMET_KEY'].strip().replace('\\n', '\n')
    if 'BEGIN' not in k:
        b = re.sub(r'\s', '', k); k = '-----BEGIN PRIVATE KEY-----\n' + '\n'.join(b[i:i + 64] for i in range(0, len(b), 64)) + '\n-----END PRIVATE KEY-----'
    now = int(time.time())
    return jwt.encode({'aud': 'met01.apikey', 'iss': 'euskadioinez.com', 'iat': now, 'exp': now + 1800, 'version': '1.0.0', 'email': os.environ['EUSKALMET_EMAIL'].strip()}, k, algorithm='RS256')


def reader(tok):
    def get(path):
        r = urllib.request.Request(f'{API}/{path.lstrip("/")}', headers={'Authorization': 'Bearer ' + tok, 'Accept': 'application/json', 'User-Agent': 'euskadioinez.com'})
        for n in range(3):
            try: return json.loads(text(urllib.request.urlopen(r, timeout=15).read()))
            except urllib.error.HTTPError as e:
                if e.code == 404: return None
                if e.code in (401, 403): sys.exit(f'Euskalmet no acepta la clave ({e.code}). Revisa los secretos EUSKALMET_KEY y EUSKALMET_EMAIL: {e.read().decode("utf-8", "replace")[:200]}')
                if n == 2: raise
            except (urllib.error.URLError, TimeoutError):
                if n == 2: raise
            time.sleep(3 * (n + 1))
    return get


def day_of(x):
    """A day in any of the forms the API may use: 2027-01-02, 2027/01/02, 20270102, a timestamp, or an object that holds one"""
    if isinstance(x, dict): return next((d for d in map(day_of, x.values()) if d), None)
    m = re.search(r'(20\d\d)[-/]?([01]\d)[-/]?([0-3]\d)', str(x or ''))
    return '-'.join(m.groups()) if m else None


def zone_alerts(get, zone, today):
    """What is in force in a zone. The forecast made today wins over the one made yesterday, day by day"""
    best = {}
    for back in (1, 0):
        d = today - dt.timedelta(days=back)
        idx = get(f'euskalmet/alerts/zones/{zone}/forecast/at/{d:%Y/%m/%d}')
        if not idx: continue   # an area that does not exist answers with an empty list: that is not "no warnings"
        made = {}
        for e in idx if isinstance(idx, list) else []:
            k = str(e.get('key') or '').lstrip('/')
            if not k: continue
            a = get(k if k.startswith('euskalmet/') else 'euskalmet/' + k)
            if not isinstance(a, dict): raise ValueError(f'aviso sin contenido: {k}')
            # the day is in the address; the "for" field is midnight here told in UTC, that is, the day before
            day = day_of(k.split('/for/')[1]) if '/for/' in k else None
            if not day: raise ValueError(f'aviso sin día: {k}')
            made.setdefault(day, [])
            sv = str(a.get('severity') or '').upper()
            if sv in QUIET: continue
            if sv not in SEV: raise ValueError(f'nivel desconocido: {sv}')
            for it in a.get('items') or [{}]:
                t = it.get('descriptionByLang') or {}
                es, eu = clean(t.get('SPANISH')), clean(t.get('BASQUE'))
                if OVER.search(es): continue
                own = next((n for n, r in LEVEL if re.search(r, es[:60], re.I)), SEV[sv])
                made[day].append([day, own, str(it.get('cause') or ''), es, eu])
        best.update(made)
    if today.isoformat() not in best: raise ValueError(f'sin avisos de hoy para {zone}')
    out = []
    for day in sorted(best):
        if day >= today.isoformat():
            for a in best[day]:
                if a not in out: out.append(a)
    return out


def main():
    get, today = reader(token()), dt.datetime.now(TZ).date()
    zones = json.load(open(f'{HERE}/avisos_zonas.json', encoding='utf-8'))['zonas']
    z = {k: zone_alerts(get, k, today) for k in zones}
    json.dump({'t': int(time.time()), 'z': z}, open(sys.argv[1], 'w'), ensure_ascii=False, separators=(',', ':'))
    print({k: len(v) for k, v in z.items()})


if __name__ == '__main__': main()
