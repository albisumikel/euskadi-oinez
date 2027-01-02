#!/usr/bin/env python3
"""Puts the ratings service in Cloudflare (free plan) or updates it. Runs in GitHub (branch "votos"); safe to repeat.
Needs CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID. Writes votos.json: what the web needs to know ("votos" in data/sitio.json)."""
import glob, json, os, secrets, sys, time, urllib.error, urllib.request, uuid
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
T, A = os.environ['CLOUDFLARE_API_TOKEN'].strip(), os.environ['CLOUDFLARE_ACCOUNT_ID'].strip()
ZONE, HOST, NAME = 'euskadioinez.com', 'votos.euskadioinez.com', 'euskadi-oinez-votos'


def call(method, path, body=None, ctype='application/json', ok=()):
    data = body if isinstance(body, bytes) else json.dumps(body).encode() if body is not None else None
    r = urllib.request.Request('https://api.cloudflare.com/client/v4' + path, data=data, method=method, headers={'Authorization': 'Bearer ' + T, 'Content-Type': ctype})
    try: return json.loads(urllib.request.urlopen(r, timeout=60).read())['result']
    except urllib.error.HTTPError as e:
        if e.code in ok: return None
        sys.exit(f'Cloudflare dice {e.code} en {method} {path.replace(A, "…")}: {e.read().decode()[:400]}\nSi es un problema de permisos, revisa los del token (votos/LEEME.md).')


def main():
    acc = f'/accounts/{A}'
    db = next((d for d in call('GET', f'{acc}/d1/database?name={NAME}') if d['name'] == NAME), None) or call('POST', f'{acc}/d1/database', {'name': NAME, 'primary_location_hint': 'weur'})
    for q in open(f'{HERE}/esquema.sql').read().split(';'):
        if q.strip(): call('POST', f'{acc}/d1/database/{db["uuid"]}/query', {'sql': q.strip()})
    print('base de datos lista')
    w = next((x for x in call('GET', f'{acc}/challenges/widgets?per_page=50') if x['name'] == NAME), None) or call('POST', f'{acc}/challenges/widgets', {'name': NAME, 'domains': [ZONE], 'mode': 'managed'})
    w = call('GET', f'{acc}/challenges/widgets/{w["sitekey"]}'); print('::add-mask::' + w['secret']); print('control de robots listo')
    have = {s['name'] for s in call('GET', f'{acc}/workers/scripts/{NAME}/secrets', ok=(404,)) or []}
    routes = sorted(os.path.basename(p)[:-5] for p in glob.glob(f'{ROOT}/data/rutas/*.json'))
    b = [{'type': 'd1', 'name': 'DB', 'id': db['uuid']}, {'type': 'plain_text', 'name': 'ROUTES', 'text': ','.join(routes)}, {'type': 'secret_text', 'name': 'TURNSTILE_SECRET', 'text': w['secret']}]
    if 'SALT' not in have: b.append({'type': 'secret_text', 'name': 'SALT', 'text': secrets.token_hex(32)})   # made once: with another one every device could vote again
    meta = {'main_module': 'worker.js', 'compatibility_date': '2026-06-01', 'bindings': b, 'keep_bindings': ['secret_text'], 'observability': {'enabled': False}}
    k = uuid.uuid4().hex; part = lambda n, f, t, d: f'--{k}\r\nContent-Disposition: form-data; name="{n}"{f}\r\nContent-Type: {t}\r\n\r\n'.encode() + d + b'\r\n'
    call('PUT', f'{acc}/workers/scripts/{NAME}', part('metadata', '', 'application/json', json.dumps(meta).encode()) + part('worker.js', '; filename="worker.js"', 'application/javascript+module', open(f'{HERE}/worker.js', 'rb').read()) + f'--{k}--\r\n'.encode(), f'multipart/form-data; boundary={k}')
    z = next((x for x in call('GET', f'/zones?name={ZONE}') if x['name'] == ZONE), None) or sys.exit('El token no ve el dominio euskadioinez.com')
    call('PUT', f'{acc}/workers/domains', {'environment': 'production', 'hostname': HOST, 'service': NAME, 'zone_id': z['id']}); print('dirección lista:', HOST)
    json.dump({'url': f'https://{HOST}/'}, open('votos.json', 'w'))
    for n in range(20):   # the address takes a moment the first time
        try:
            print('responde:', urllib.request.urlopen(urllib.request.Request(f'https://{HOST}/v1', headers={'User-Agent': 'Mozilla/5.0'}), timeout=15).read()[:200]); break
        except Exception as e: print('todavía no:', e); time.sleep(15)
    else: sys.exit('La dirección no responde')
    def http(path, body=None):
        r = urllib.request.Request(f'https://{HOST}/v1/{path}', data=body and json.dumps(body).encode(), headers={'Origin': f'https://{ZONE}', 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0'}); t = time.time()
        try: q = urllib.request.urlopen(r, timeout=20); return q.status, json.loads(q.read()), round((time.time() - t) * 1000)
        except urllib.error.HTTPError as e: return e.code, json.loads(e.read() or b'{}'), round((time.time() - t) * 1000)
    me = str(uuid.uuid4()); need = lambda what, got, want: print(what, got) or got[0] == want or sys.exit(f'esperaba {want}: no se puede usar')
    for n in range(12):   # the new version takes a few seconds to reach every server
        k = http('pase')
        if k[0] == 200: break
        time.sleep(5)
    need('pase', k[:1] + k[2:], 200); k = k[1]['k']
    need('sin esperar', http('prueba', {'s': 5, 'd': me, 'k': k}), 403); time.sleep(2)
    need('sin pase', http('prueba', {'s': 5, 'd': me}), 403)
    need('pase falso', http('prueba', {'s': 5, 'd': me, 'k': k[:-1] + ('0' if k[-1] != '0' else '1')}), 403)
    need('desde un centro de datos', http('txindoki', {'s': 5, 'd': me, 'k': k}), 403)
    need('voto bueno', http('prueba', {'s': 5, 'd': me, 'k': k}), 200)
    for t in ('votes', 'limits'): call('POST', f'{acc}/d1/database/{db["uuid"]}/query', {'sql': f"DELETE FROM {t} WHERE route='prueba'"})
    print('votos guardados:', call('POST', f'{acc}/d1/database/{db["uuid"]}/query', {'sql': 'SELECT COUNT(*) n FROM votes'})[0]['results'])


if __name__ == '__main__': main()
